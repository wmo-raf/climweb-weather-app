import {
  depthReadings, humidityBand, rainObservation, soilMoistureBand, temperatureObservation, weekRange, wettestDays,
} from './observations';
import { FARMING_CONFIG } from './settings';

const english = require('@/lib/localization/translations/english.json').translations;
const t = (key: string, options: Record<string, unknown> = {}) => {
  const value = key.split('.').reduce<any>((obj, k) => obj?.[k], english);
  return typeof value === 'string' ? value.replace(/{{(\w+)}}/g, (_: string, n: string) => String(options[n])) : key;
};

describe('soilMoistureBand', () => {
  test.each([
    [0, 'extremeDry'],
    [9.9, 'extremeDry'],
    [10, 'veryDry'],
    [49.9, 'moderate'],
    [50, 'slightlyWet'],
    [90, 'saturated'],
    [100, 'saturated'],
  ])('%p%% is %s (lower bound inclusive, upper exclusive, 100 is Saturated)', (pct, key) => {
    expect(soilMoistureBand(pct).band.key).toBe(key);
  });

  test.each([
    [-5, 'extremeDry', 0],
    [130, 'saturated', 100],
    [100.0001, 'saturated', 100],
  ])('%p%% is clamped to 0–100', (pct, key, clamped) => {
    const result = soilMoistureBand(pct);
    expect(result.band.key).toBe(key);
    expect(result.percent).toBe(clamped);
  });

  test('ten bands cover 0–100 without gaps, each with English and Swahili names', () => {
    const bands = FARMING_CONFIG.soilMoisture.bands;
    expect(bands).toHaveLength(10);
    expect(bands[0].min).toBe(0);
    expect(bands[bands.length - 1].max).toBe(100);
    bands.forEach((b, i) => { if (i > 0) expect(b.min).toBe(bands[i - 1].max); });
    const swahili = require('@/lib/localization/translations/swahili.json').translations;
    for (const b of bands) {
      expect(typeof english.farming.moisture.bands[b.key]).toBe('string');
      expect(typeof swahili.farming.moisture.bands[b.key]).toBe('string');
      expect(typeof english.farming.moisture.observation[b.key]).toBe('string');
    }
    expect(swahili.farming.moisture.bands.moderate).toBe('Unyevunyevu Wastani');
  });

  test('the marker sits at the value on a bar of equal segments', () => {
    expect(soilMoistureBand(0).position).toBe(0);
    expect(soilMoistureBand(45).position).toBeCloseTo(0.45);
    expect(soilMoistureBand(100).position).toBe(1);
    const uneven = [{ min: 0, max: 50, key: 'low' }, { min: 50, max: 100, key: 'high' }];
    expect(soilMoistureBand(25, uneven).position).toBeCloseTo(0.25);
    expect(soilMoistureBand(75, uneven).position).toBeCloseTo(0.75);
  });
});

describe('temperatureObservation', () => {
  const at = (...celsius: number[]) => depthReadings(Object.fromEntries([10, 50, 100].map((d, i) => [d, celsius[i]]).filter(([, c]) => c !== undefined)));

  test('names where the warmest layer is', () => {
    expect(temperatureObservation(at(31, 29, 27))).toEqual({ key: 'surfaceWarmest' });
    expect(temperatureObservation(at(25, 27, 29))).toEqual({ key: 'deepWarmest' });
    expect(temperatureObservation(at(31, 33, 29))).toEqual({ key: 'middleWarmest', depth: '50 cm' });
  });

  test('under 1° of spread is similar', () => {
    expect(temperatureObservation(at(28, 28.5, 28.9))).toEqual({ key: 'similar' });
    expect(temperatureObservation(at(28, 28.5, 29))).toEqual({ key: 'deepWarmest' });
  });

  test('a missing depth is skipped; one depth alone says nothing', () => {
    expect(depthReadings({ 10: 31, 100: 27 }).map(r => r.label)).toEqual(['10 cm', '100 cm']);
    expect(temperatureObservation(depthReadings({ 10: 31, 100: 27 }))).toEqual({ key: 'surfaceWarmest' });
    expect(temperatureObservation(depthReadings({ 50: 29 }))).toBeUndefined();
  });
});

describe('wettest days', () => {
  const week = (...mm: (number | null)[]) => mm.map((v, i) => ({ date: `2026-12-0${i + 1}`, mm: v }));

  test('names the wettest day, and the next when it has at least half as much', () => {
    expect(wettestDays(week(0, 2, 9.5, 11, 3, 0, 1.5))).toEqual(['2026-12-03', '2026-12-04']);
    expect(wettestDays(week(0, 2, 4, 11, 3, 0, 1.5))).toEqual(['2026-12-04']);
  });

  test('in date order, ties to the earlier day', () => {
    expect(wettestDays(week(0, 0, 0, 0, 8, 10, 0))).toEqual(['2026-12-05', '2026-12-06']);
    expect(wettestDays(week(5, 0, 5, 0, 5, 0, 0))).toEqual(['2026-12-01', '2026-12-03']);
  });

  test('days under 1 mm are never named', () => {
    expect(wettestDays(week(0.5, 0.8, 0.9, 0.5, 0.4, 0.3, 0.2))).toEqual([]);
    expect(wettestDays(week(0, 0, 4, 0.9, 0, 0, null))).toEqual(['2026-12-03']);
  });

  test('a week under 1 mm is little or no rain; drizzle all week has a total but no named days', () => {
    expect(rainObservation(0.6, week(0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0))).toEqual({ kind: 'littleOrNone' });
    expect(rainObservation(4.2, week(0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6))).toEqual({ kind: 'total' });
    expect(rainObservation(27, week(0, 2, 9.5, 11, 3, 0, 1.5))).toEqual({ kind: 'wettest', dates: ['2026-12-03', '2026-12-04'] });
  });
});

describe('humidityBand', () => {
  test.each([
    [0, 'dry'], [39.9, 'dry'], [40, 'comfortable'], [69.9, 'comfortable'], [70, 'humid'], [100, 'humid'],
  ])('%p%% is %s', (pct, band) => {
    expect(humidityBand(pct)).toBe(band);
  });
});

describe('weekRange', () => {
  test('within a month and across months', () => {
    expect(weekRange(t, '2026-12-01', '2026-12-07')).toBe('Tue 1 – Mon 7 Dec');
    expect(weekRange(t, '2026-12-28', '2027-01-03')).toBe('Mon 28 Dec – Sun 3 Jan');
  });
});
