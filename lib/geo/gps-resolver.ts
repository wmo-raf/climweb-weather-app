import type { Place } from './places';
import { distanceKm, type Coordinates } from './gps-policy';

export function resolveGpsPlace(
  point: Coordinates,
  places: readonly Place[],
  thresholds: { place: number; near: number },
  labels: { current: string; near: (name: string) => string },
): Place {
  let nearest: Place | undefined;
  let distance = Infinity;
  for (const place of places) {
    const candidate = distanceKm(point, { lat: place.latitude, long: place.longitude });
    if (candidate < distance) {
      distance = candidate;
      nearest = place;
    }
  }
  const name = nearest && distance <= thresholds.place ? nearest.name :
    nearest && distance <= thresholds.near ? labels.near(nearest.name) : labels.current;
  return { name, latitude: point.lat, longitude: point.long };
}
