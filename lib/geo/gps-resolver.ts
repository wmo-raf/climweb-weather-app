import type { NearestPlaceResult, Place } from './places';
import type { Coordinates } from './gps-policy';
import type { PlaceLabel } from './place-label';

export function resolveGpsPlace(
  point: Coordinates,
  nearest: NearestPlaceResult | undefined,
  thresholds: { place: number; near: number },
  labels: { current: string; near: (name: string) => string },
): Place {
  let name = labels.current;
  let label: PlaceLabel = { kind: 'current' };
  if (nearest && nearest.distanceKm <= thresholds.place) {
    name = nearest.place.name;
    label = { kind: 'place', name: nearest.place.name, names: nearest.place.names };
  } else if (nearest && nearest.distanceKm <= thresholds.near) {
    name = labels.near(nearest.place.name);
    label = { kind: 'near', name: nearest.place.name, names: nearest.place.names };
  }
  return { name, latitude: point.lat, longitude: point.long, label };
}
