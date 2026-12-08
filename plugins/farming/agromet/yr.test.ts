import { coveredMean, weekTotal } from './data-source';
import { parseYrWeek } from './yr';
import { FARMING_CONFIG } from '../settings';
import { YrForecast, YrForecastTimestep } from '@/lib/forecast/types';

// TMA's WRF forecast for Dar es Salaam (the stub at
// forti-forecast-stub.vercel.app, 2 Dec 2026): 3-hourly steps from 12:00 UTC
// (15:00 local) with overlapping next_6_hours periods; the first two steps
// have no instant details, the last two no period.
const tma: YrForecast = require('./tma-forecast.test.json');

// A small feed: steps every `hours` from `start` (UTC), each with the given
// instant details and next_6_hours rain.
const feed = (start: string, steps: { soil?: number; rh?: number; rain?: number }[], hours = 6, units: Record<string, string> = {}): YrForecast => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [39.2, -6.87] },
  properties: {
    meta: { updated_at: start, units },
    timeseries: steps.map(({ soil, rh, rain }, i): YrForecastTimestep => ({
      time: new Date(Date.parse(start) + i * hours * 3_600_000).toISOString().replace('.000', ''),
      data: {
        instant: { details: { relative_humidity: rh, soil_moisture_0_10cm: soil, soil_temperature_0_10cm: soil } as never },
        ...(rain !== undefined ? { next_6_hours: { details: { precipitation_amount: rain } } } : {}),
      },
    })),
  },
} as YrForecast);

describe('parseYrWeek with TMA’s feed', () => {
  const week = parseYrWeek(tma);

  test('covers 7 local days from the first step', () => {
    expect(week.period).toEqual({ start: '2026-12-02', end: '2026-12-08' });
    expect(week.rainDaily.map(d => d.date)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08']);
  });

  test('soil moisture from 0–10 cm, already in percent', () => {
    expect(week.soilMoistureWeekAvg).toBeCloseTo(17.48, 2);
  });

  test('soil temperature: 10 cm from 0–10, 50 cm from 10–40, 100 cm from 40–100', () => {
    expect(week.soilTempWeekAvg[10]).toBeCloseTo(26.57, 2);
    expect(week.soilTempWeekAvg[50]).toBeCloseTo(26.40, 2);
    expect(week.soilTempWeekAvg[100]).toBeCloseTo(26.08, 2);
  });

  test('humidity is the mean of the instant readings', () => {
    expect(week.humidityWeekAvg).toBeCloseTo(74.47, 2);
  });

  test('rain counts each hour once, though the 6-hour periods overlap', () => {
    expect(week.rainDaily.map(d => d.mm)).toEqual([0, 0, 0, 0, 0, 0, 1.3]);
    expect(week.rainWeekTotal).toBeCloseTo(1.3);
  });
});

describe('parseYrWeek', () => {
  test('a 6-hour period across midnight is shared between the days by hours', () => {
    // 18:00 UTC = 21:00 in Dar: three hours of the 21:00–03:00 period fall on each day.
    const days = Array.from({ length: 29 }, (_, i) => ({ soil: 20, rh: 60, rain: i === 0 ? 6 : 0 }));
    const week = parseYrWeek(feed('2026-12-01T18:00:00Z', days));
    expect(week.rainDaily[0]).toEqual({ date: '2026-12-01', mm: 3 });
    expect(week.rainDaily[1]).toEqual({ date: '2026-12-02', mm: 3 });
    expect(week.rainWeekTotal).toBeCloseTo(6);
  });

  test('a forecast that ends before the week does leaves the last day and the total missing', () => {
    const week = parseYrWeek(feed('2026-12-01T03:00:00Z', Array.from({ length: 20 }, () => ({ soil: 20, rh: 60, rain: 1 }))));
    expect(week.rainDaily[6].mm).toBeNull();
    expect(week.rainWeekTotal).toBeUndefined();
    expect(week.soilMoistureWeekAvg).toBe(20);
  });

  test('a variable present in under half the steps is missing; a depth without data is left out', () => {
    const steps = Array.from({ length: 28 }, (_, i) => ({ soil: i < 10 ? 20 : undefined, rh: 60, rain: 0 }));
    const week = parseYrWeek(feed('2026-12-01T03:00:00Z', steps));
    expect(week.soilMoistureWeekAvg).toBeUndefined();
    expect(week.soilTempWeekAvg).toEqual({});
    expect(week.humidityWeekAvg).toBe(60);
  });

  test('converts units the response declares, and applies the moisture factor', () => {
    const steps = Array.from({ length: 28 }, () => ({ soil: 0.3, rh: 60, rain: 0 }));
    const config = { ...FARMING_CONFIG, soilMoisture: { ...FARMING_CONFIG.soilMoisture, percentFactor: 100 } };
    const week = parseYrWeek(feed('2026-12-01T03:00:00Z', steps, 6, { soil_temperature_0_10cm: 'fahrenheit' }), config);
    expect(week.soilMoistureWeekAvg).toBeCloseTo(30);
    expect(week.soilTempWeekAvg[10]).toBeCloseTo((0.3 - 32) * 5 / 9);
  });

  test('an empty or malformed response gives no figures', () => {
    expect(parseYrWeek({} as YrForecast)).toEqual({
      period: undefined, soilMoistureWeekAvg: undefined, soilTempWeekAvg: {}, rainWeekTotal: undefined, rainDaily: [], humidityWeekAvg: undefined,
    });
  });
});

describe('weekly helpers', () => {
  test('coveredMean ignores missing values but needs enough of them', () => {
    expect(coveredMean([1, 2, null, 3], 0.5)).toBe(2);
    expect(coveredMean([1, null, null, null], 0.5)).toBeUndefined();
    expect(coveredMean([], 0.5)).toBeUndefined();
    expect(coveredMean([NaN, 'x', 4, 6], 0.5)).toBe(5);
  });

  test('weekTotal needs every day', () => {
    expect(weekTotal([{ date: 'a', mm: 1 }, { date: 'b', mm: 2.5 }])).toBe(3.5);
    expect(weekTotal([{ date: 'a', mm: 1 }, { date: 'b', mm: null }])).toBeUndefined();
    expect(weekTotal([])).toBeUndefined();
  });
});
