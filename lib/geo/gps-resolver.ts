import type { NearestPlaceResult, Place } from './places';
import type { Coordinates } from './gps-policy';

export function resolveGpsPlace(
  point: Coordinates,
  nearest: NearestPlaceResult | undefined,
  thresholds: { place: number; near: number },
  labels: { current: string; near: (name: string) => string },
): Place {
  let name = labels.current;
  if (nearest && nearest.distanceKm <= thresholds.place) {
    name = nearest.place.name;
  } else if (nearest && nearest.distanceKm <= thresholds.near) {
    name = labels.near(nearest.place.name);
  }
  return { name, latitude: point.lat, longitude: point.long };
}
