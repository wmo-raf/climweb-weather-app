import geonames from '../../assets/geonames.json'
import type { Location } from '@/lib/geo/location';

import type { PlaceLabel, PlaceNames } from './place-label';

export type Place = {
  names?: PlaceNames;
  label?: PlaceLabel;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number|null;
  admin1?: string|null;
  admin2?: string|null;
  feature?: string|null;
}

export function snapToPlace(location: Location): Place | undefined {
  if (!insideCountry(location)) {
    return;
  }
  return findNearestPlace(location)?.place;
}

export type NearestPlaceResult = {
  place: Place;
  distanceKm: number;
};

// The caller controls coverage validation. This lookup supplies the GPS display label.
export function findNearestPlace(
  location: Location,
  places: readonly Place[] = geonames,
): NearestPlaceResult | undefined {
  let closest: NearestPlaceResult | undefined;
  for (const place of places) {
    const distanceKm = getDistance(location, { lat: place.latitude, long: place.longitude });
    if (Number.isFinite(distanceKm) && (!closest || distanceKm < closest.distanceKm)) {
      closest = { place, distanceKm };
    }
  }
  return closest;
}

function getDistance(point1: Location, point2: Location): number {
  const radlat1 = (Math.PI * point1.lat) / 180;
  const radlat2 = (Math.PI * point2.lat) / 180;
  const theta = point1.long - point2.long;
  const radtheta = (Math.PI * theta) / 180;

  let dist =
    Math.sin(radlat1) * Math.sin(radlat2) +
    Math.cos(radlat1) * Math.cos(radlat2) * Math.cos(radtheta);
  if (point1.lat === point2.lat && point1.long === point2.long) return 0;
  dist = Math.max(-1, Math.min(1, dist));

  dist = Math.acos(dist);
  dist = (dist * 180) / Math.PI;
  dist = dist * 60 * 1.1515;
  dist = dist * 1.609344;

  return dist;
}

function insideCountry(position: Location): boolean {
  // lon_min, lat_min, lon_max, lat_max
  const raw = process.env.EXPO_PUBLIC_APP_COUNTRY_BBOX ?? '';
  const bbox = raw.split(',').map(Number);

  return (
    position.lat > bbox[1] &&
    position.lat < bbox[3] &&
    position.long > bbox[0] &&
    position.long < bbox[2]
  );
}
