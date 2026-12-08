import * as ExpoLocation from 'expo-location';
import type { Place } from './places';
import { snapToPlace } from './places';
import geonames from '@/assets/geonames.json';
import { GPS_LOCATION_ENHANCED, GPS_NAMING_THRESHOLDS, GPS_COVERAGE } from '@/config';
import { withinCoverage } from './gps-policy';
import { resolveGpsPlace } from './gps-resolver';
import i18n from '@/lib/localization/i18n';

export type Location = { lat: number; long: number };
export type LocationErrorKey = 'places.locationError.permission' | 'places.locationError.coverage' | 'places.locationError.message';

export class LocationError extends Error {
  constructor(public readonly key: LocationErrorKey) {
    super(key);
  }
}

export const locationErrorKey = (error: unknown): LocationErrorKey =>
  error instanceof LocationError ? error.key : 'places.locationError.message';

export async function placeByCurrentLocation(): Promise<Place> {
  const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new LocationError('places.locationError.permission');
  const { coords } = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.LocationAccuracy.Highest });
  const point = { lat: coords.latitude, long: coords.longitude };
  if (!GPS_LOCATION_ENHANCED) {
    const closest = snapToPlace(point);
    if (!closest) throw new LocationError('places.locationError.message');
    return closest;
  }
  if (!withinCoverage(point, GPS_COVERAGE)) {
    if (__DEV__) console.info('GPS coverage check failed:', {
      latitude: point.lat,
      longitude: point.long,
      coverage: GPS_COVERAGE ?? 'Invalid or missing bounding box',
    });
    throw new LocationError('places.locationError.coverage');
  }
  return resolveGpsPlace(point, geonames, GPS_NAMING_THRESHOLDS, {
    current: i18n.t('places.currentLocation'),
    near: name => i18n.t('places.nearPlace', { name }),
  });
}
