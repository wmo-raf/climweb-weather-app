import { DateTime } from 'luxon';

import { FARMING_CONFIG, FarmingConfig, MoistureBand } from './settings';
import { DailyRain } from './agromet';

// Plain observations for the For farming page: which band a figure is in and
// the one line that goes with it. States what the data shows, never advice.

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export type MoistureBandResult = {
  band: MoistureBand;
  index: number;
  // The value clamped to 0–100.
  percent: number;
  // Where the marker sits on a bar of equal segments, one per band, 0–1.
  position: number;
};

// The band a soil moisture percentage falls in. Out-of-range values are
// clamped to 0–100; `min` is inclusive and `max` exclusive, except that the
// top band also takes its `max`, so 100% is Saturated.
export function soilMoistureBand(
  percent: number,
  bands: MoistureBand[] = FARMING_CONFIG.soilMoisture.bands,
): MoistureBandResult {
  const value = clamp(percent, 0, 100);
  let index = bands.findIndex(b => value >= b.min && value < b.max);
  if (index === -1) index = value < bands[0].min ? 0 : bands.length - 1;
  const band = bands[index];
  const within = band.max > band.min ? clamp((value - band.min) / (band.max - band.min), 0, 1) : 0;
  return { band, index, percent: value, position: (index + within) / bands.length };
}

export type DepthReading = { depthCm: number; label: string; celsius: number };

// The configured depths that have a value, top first.
export function depthReadings(
  byDepth: Record<number, number>,
  depths: FarmingConfig['soilTemperature']['depths'] = FARMING_CONFIG.soilTemperature.depths,
): DepthReading[] {
  return depths
    .filter(d => typeof byDepth[d.depthCm] === 'number')
    .map(d => ({ depthCm: d.depthCm, label: d.label, celsius: byDepth[d.depthCm] }));
}

export type TemperatureObservation =
  | { key: 'similar' | 'surfaceWarmest' | 'deepWarmest' }
  | { key: 'middleWarmest'; depth: string };

// How soil temperature changes with depth, or undefined with fewer than two
// depths to compare. Under `similarWithinC` of spread it's "similar";
// otherwise it names where the warmest layer is.
export function temperatureObservation(
  readings: DepthReading[],
  similarWithinC: number = FARMING_CONFIG.soilTemperature.similarWithinC,
): TemperatureObservation | undefined {
  if (readings.length < 2) return undefined;
  const values = readings.map(r => r.celsius);
  if (Math.max(...values) - Math.min(...values) < similarWithinC) return { key: 'similar' };
  const warmest = values.indexOf(Math.max(...values));
  if (warmest === 0) return { key: 'surfaceWarmest' };
  if (warmest === readings.length - 1) return { key: 'deepWarmest' };
  return { key: 'middleWarmest', depth: readings[warmest].label };
}

// The wettest one or two days, in date order: the wettest day with at least
// `wetDayFromMm`, plus the next wettest when it has at least
// `secondDayShare` of the wettest day's rain. Ties go to the earlier day.
export function wettestDays(days: DailyRain[], rain: FarmingConfig['rain'] = FARMING_CONFIG.rain): string[] {
  const wet = days
    .filter((d): d is { date: string; mm: number } => typeof d.mm === 'number' && d.mm >= rain.wetDayFromMm)
    .sort((a, b) => b.mm - a.mm || a.date.localeCompare(b.date));
  if (!wet.length) return [];
  const [first, second] = wet;
  const named = second && second.mm >= first.mm * rain.secondDayShare ? [first, second] : [first];
  return named.map(d => d.date).sort();
}

export type RainObservation =
  | { kind: 'littleOrNone' }
  | { kind: 'wettest'; dates: string[] }
  | { kind: 'total' };

// The line under the week's rain total.
export function rainObservation(
  total: number,
  days: DailyRain[],
  rain: FarmingConfig['rain'] = FARMING_CONFIG.rain,
): RainObservation {
  if (total < rain.littleOrNoneBelowMm) return { kind: 'littleOrNone' };
  const dates = wettestDays(days, rain);
  return dates.length ? { kind: 'wettest', dates } : { kind: 'total' };
}

export type HumidityBand = 'dry' | 'comfortable' | 'humid';

export function humidityBand(percent: number, bands: FarmingConfig['humidity'] = FARMING_CONFIG.humidity): HumidityBand {
  if (percent < bands.dryBelow) return 'dry';
  if (percent >= bands.humidFrom) return 'humid';
  return 'comfortable';
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

const SHORT_DAY_KEYS = ['', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MONTH_KEYS = ['', 'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// "Mon 1 – Sun 7 Dec", or "Mon 29 Dec – Sun 4 Jan" across months.
export function weekRange(t: Translate, start: string, end: string): string {
  const a = DateTime.fromISO(start);
  const b = DateTime.fromISO(end);
  const parts = {
    startDay: t(`time.daysShort.${SHORT_DAY_KEYS[a.weekday]}`),
    startDate: a.day,
    startMonth: t(`time.months.${MONTH_KEYS[a.month]}`),
    endDay: t(`time.daysShort.${SHORT_DAY_KEYS[b.weekday]}`),
    endDate: b.day,
    endMonth: t(`time.months.${MONTH_KEYS[b.month]}`),
  };
  return t(a.month === b.month ? 'farming.week.range' : 'farming.week.rangeAcrossMonths', parts);
}
