// Weekly agromet figures behind one interface, so the For farming page doesn't
// care where they come from. Today that's a MET Norway-style forecast (yr.ts);
// a differently shaped source is another implementation plus
// EXPO_PUBLIC_AGROMET_PROVIDER (see index.ts).
//
// Every figure is optional: a missing one hides its card or row on the page,
// never shows as an empty value.

export type DailyRain = {
  date: string;        // local date, yyyy-MM-dd
  mm: number | null;
};

export type AgrometWeek = {
  // The week the figures cover, as local dates (yyyy-MM-dd), inclusive.
  period?: { start: string; end: string };
  // Average soil moisture over the week, in percent (see config.json's
  // soilMoisture.percentFactor).
  soilMoistureWeekAvg?: number;
  // Average soil temperature over the week by depth (cm) -> °C. A depth with
  // no value is left out.
  soilTempWeekAvg: Record<number, number>;
  // Total rain over the week (mm), and each day's, to name the wettest days.
  rainWeekTotal?: number;
  rainDaily: DailyRain[];
  // Average relative humidity over the week (%).
  humidityWeekAvg?: number;
};

export interface AgrometDataSource {
  getWeek(lat: number, lon: number): Promise<AgrometWeek>;
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

// The mean of the values present, or undefined when fewer than `minCoverage`
// (a share, 0–1) of them are: a "weekly average" of a few hours would mislead.
export function coveredMean(values: readonly unknown[], minCoverage: number): number | undefined {
  const present = values.filter(isNumber);
  if (!present.length || present.length < values.length * minCoverage) return undefined;
  return present.reduce((sum, v) => sum + v, 0) / present.length;
}

// The week's total, or undefined unless every day has a value: a total with
// days missing would read as less rain than is forecast.
export function weekTotal(days: readonly DailyRain[]): number | undefined {
  if (!days.length || !days.every(day => isNumber(day.mm))) return undefined;
  return days.reduce((sum, day) => sum + (day.mm as number), 0);
}
