export type Coordinates = { lat: number; long: number };
export type Coverage = [number, number, number, number];

export function parseCoverage(raw?: string): Coverage | undefined {
  const parts = raw?.split(',') ?? [];
  if (parts.length !== 4 || parts.some(p => !p.trim())) return;
  const [west, south, east, north] = parts.map(Number);
  if (![west, south, east, north].every(Number.isFinite) ||
      west < -180 || east > 180 || south < -90 || north > 90 ||
      west >= east || south >= north) return;
  return [west, south, east, north];
}

export function namingThresholds(rawPlace?: string, rawNear?: string) {
  const parse = (raw: string | undefined, fallback: number) => {
    const n = raw?.trim() ? Number(raw) : fallback;
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const place = parse(rawPlace, 1);
  const near = parse(rawNear, 5);
  return place <= near ? { place, near } : { place: 1, near: 5 };
}

export function withinCoverage(point: Coordinates, bbox?: Coverage): boolean {
  return !!bbox && Number.isFinite(point.lat) && Number.isFinite(point.long) &&
    point.long >= bbox[0] && point.long <= bbox[2] &&
    point.lat >= bbox[1] && point.lat <= bbox[3];
}

export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
    Math.sin((b.long - a.long) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
