import { DateTime } from 'luxon';

import { YrForecast, YrForecastPeriod, YrForecastTimestep } from '@/lib/forecast/types';
import { YrLocationForecastProvider } from '@/lib/forecast/providers/yr-location-forecast.provider';
import { requestPolicy } from '@/lib/network/request-policy';
import { toCelsius, toMillimetres } from '@/lib/units';
import { AGROMET_API_URL, AGROMET_FALLBACK_API_URL, FARMING_CONFIG, FarmingConfig } from '../settings';
import { AgrometDataSource, AgrometWeek, DailyRain, coveredMean, weekTotal } from './data-source';

// The week's figures from a MET Norway-style (Locationforecast) response at
// any time resolution, such as TMA's WRF feed (3-hourly):
// - soil moisture and soil temperature: the instant details config.json
//   names, averaged over the week's steps
// - humidity: instant relative_humidity, averaged the same way
// - rain: the steps' period amounts (next_1/6/12_hours), each counted once
//   and shared between the days it spans
//
// The week is 7 local days (the app timezone, Luxon's default zone) from the
// forecast's first step, the first of them from that step on.

export const WEEK_DAYS = 7;

const HOUR_MS = 3_600_000;
const PERIODS = [['next_1_hours', 1], ['next_6_hours', 6], ['next_12_hours', 12]] as const;

type Units = Record<string, string | undefined>;
type Block = { start: number; end: number; mm: number };

const instant = (step: YrForecastTimestep, name: string): unknown =>
  (step.data?.instant?.details as Record<string, unknown> | undefined)?.[name];

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

// Each step's shortest period with a rain amount, skipping any that starts
// before the last one taken ends: a 3-hourly feed's next_6_hours periods
// overlap, and each hour's rain must count once.
function rainBlocks(steps: YrForecastTimestep[], units: Units): Block[] {
  const blocks: Block[] = [];
  let coveredUntil = -Infinity;
  for (const step of steps) {
    const start = DateTime.fromISO(step.time).toMillis();
    if (start < coveredUntil) continue;
    const found = PERIODS
      .map(([key, hours]) => [step.data?.[key] as YrForecastPeriod | undefined, hours] as const)
      .find(([period]) => isNumber(period?.details?.precipitation_amount));
    if (!found) continue;
    const [period, hours] = found;
    blocks.push({ start, end: start + hours * HOUR_MS, mm: toMillimetres(period!.details!.precipitation_amount!, units.precipitation_amount) });
    coveredUntil = start + hours * HOUR_MS;
  }
  return blocks;
}

// A day's rain: its share of each block, by hours overlapped. Null unless the
// blocks cover all of the day that's inside the week.
function dayRain(from: number, to: number, blocks: Block[]): number | null {
  let mm = 0;
  let covered = 0;
  for (const block of blocks) {
    const overlap = Math.min(to, block.end) - Math.max(from, block.start);
    if (overlap <= 0) continue;
    mm += block.mm * (overlap / (block.end - block.start));
    covered += overlap;
  }
  return covered >= to - from ? mm : null;
}

export function parseYrWeek(raw: YrForecast, config: FarmingConfig = FARMING_CONFIG): AgrometWeek {
  const all = Array.isArray(raw?.properties?.timeseries) ? raw.properties.timeseries : [];
  const units: Units = raw?.properties?.meta?.units ?? {};
  const empty: AgrometWeek = { period: undefined, soilMoistureWeekAvg: undefined, soilTempWeekAvg: {}, rainWeekTotal: undefined, rainDaily: [], humidityWeekAvg: undefined };
  if (!all.length) return empty;

  const first = DateTime.fromISO(all[0].time);
  const weekStart = first.toMillis();
  const firstDay = first.startOf('day');
  const weekEnd = firstDay.plus({ days: WEEK_DAYS }).toMillis();
  const steps = all.filter(step => {
    const t = DateTime.fromISO(step.time).toMillis();
    return t >= weekStart && t < weekEnd;
  });

  const coverage = config.minHourlyCoverage;
  const mean = (name: string) => coveredMean(steps.map(step => instant(step, name)), coverage);

  const moisture = mean(config.soilMoisture.variable);

  const soilTempWeekAvg: Record<number, number> = {};
  for (const depth of config.soilTemperature.depths) {
    const celsius = mean(depth.variable);
    if (celsius !== undefined) soilTempWeekAvg[depth.depthCm] = toCelsius(celsius, units[depth.variable]);
  }

  const blocks = rainBlocks(all, units);
  const rainDaily: DailyRain[] = Array.from({ length: WEEK_DAYS }, (_, i) => {
    const day = firstDay.plus({ days: i });
    const from = Math.max(day.toMillis(), weekStart);
    return { date: day.toISODate()!, mm: dayRain(from, day.plus({ days: 1 }).toMillis(), blocks) };
  });

  return {
    period: { start: rainDaily[0].date, end: rainDaily[WEEK_DAYS - 1].date },
    soilMoistureWeekAvg: moisture !== undefined ? moisture * config.soilMoisture.percentFactor : undefined,
    soilTempWeekAvg,
    rainWeekTotal: weekTotal(rainDaily),
    rainDaily,
    humidityWeekAvg: mean('relative_humidity'),
  };
}

// The same request, retries and fallback as the forecast, against the
// agromet API (the forecast API unless EXPO_PUBLIC_AGROMET_API_URL is set).
export class YrAgrometDataSource implements AgrometDataSource {
  private readonly provider = new YrLocationForecastProvider(undefined, AGROMET_API_URL, requestPolicy('Agromet API'), AGROMET_FALLBACK_API_URL);

  async getWeek(lat: number, lon: number): Promise<AgrometWeek> {
    return parseYrWeek(await this.provider.getForecast(lat, lon));
  }
}
