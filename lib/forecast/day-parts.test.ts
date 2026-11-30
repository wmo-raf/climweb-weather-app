import { DateTime } from 'luxon';

import { ForecastDayRecord, ForecastStepRecord } from './types';
import { getDayParts } from './day-parts';

// getDayParts reads SPARSE_FORECAST when called, so tests set it on the module.
const config = require('@/config') as { SPARSE_FORECAST: boolean };
const saved = config.SPARSE_FORECAST;
afterAll(() => { config.SPARSE_FORECAST = saved; });

const step = (hour: number, temperature: number, extra: Partial<ForecastStepRecord> = {}): ForecastStepRecord => {
  const time = DateTime.fromObject({ year: 2026, month: 11, day: 27, hour }).toISO()!; // in the app timezone
  return { time, temperature, precipitation: 0, weatherSymbol: 'cloudy', ...extra };
};

// A six-hour block at a local time in Dar es Salaam (UTC+3), as the parser
// writes them.
const block = (date: string, hour: number, temperature: number): ForecastStepRecord => ({
  time: `${date}T${String(hour).padStart(2, '0')}:00:00.000+03:00`, temperature, precipitation: 0, weatherSymbol: 'cloudy', period: 6,
});

const day = (steps: ForecastStepRecord[], date = '2026-11-27'): ForecastDayRecord => ({ day: `${date}T00:00:00.000+03:00`, steps });

describe('getDayParts', () => {
  test('sparse mode: each part is one six-hour block, and Night is tonight\'s 00–06', () => {
    config.SPARSE_FORECAST = true;
    // Today's 00–06 (current before 06:00) is not Night; tomorrow's is.
    const parts = getDayParts(day([
      block('2026-11-27', 0, 19), block('2026-11-27', 6, 24), block('2026-11-27', 12, 29), block('2026-11-27', 18, 23),
      block('2026-11-28', 0, 18),
    ]));
    expect([parts.morning?.temperature, parts.afternoon?.temperature, parts.evening?.temperature, parts.night?.temperature])
      .toEqual([24, 29, 23, 18]);
  });

  test('sparse mode: no Night without tonight\'s block', () => {
    config.SPARSE_FORECAST = true;
    expect(getDayParts(day([block('2026-11-27', 0, 19), block('2026-11-27', 18, 23)])).night).toBeUndefined();
  });

  test('hourly mode keeps Evening 18–21 and Night 21–24', () => {
    config.SPARSE_FORECAST = false;
    const parts = getDayParts(day([step(19, 25), step(22, 21), step(2, 18)]));
    expect([parts.evening?.temperature, parts.night?.temperature]).toEqual([25, 21]);
  });
});
