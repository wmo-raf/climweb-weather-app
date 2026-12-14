import { namingThresholds, parseCoverage } from '../lib/geo/gps-policy';
import { csv, nonNegativeInt } from './parse';

export const PRIMARY_API_URL= process.env.EXPO_PUBLIC_PRIMARY_API_URL as string;
export const FALLBACK_API_URL= process.env.EXPO_PUBLIC_FALLBACK_API_URL as string;
export const APP_USER_AGENT= process.env.EXPO_PUBLIC_APP_USER_AGENT as string;
export const APP_TIMEZONE = process.env.EXPO_PUBLIC_APP_TIMEZONE as string;
// App language on a fresh install: the "code" of one of the language files
// in lib/localization/translations. Users can change it on the Welcome
// screen or in Settings. Unset or unknown means English.
export const DEFAULT_LANGUAGE = process.env.EXPO_PUBLIC_DEFAULT_LANGUAGE;
// CAP alert feeds and senders now come from each language file
// (cap_feed_url, fallback_cap_feed_url, cap_sender_id).
if (__DEV__ && (process.env.EXPO_PUBLIC_PRIMARY_ALERTS_URL || process.env.EXPO_PUBLIC_FALLBACK_ALERTS_URL || process.env.EXPO_PUBLIC_APP_ALERTS_SENDER_ID)) {
  console.warn('EXPO_PUBLIC_PRIMARY_ALERTS_URL, EXPO_PUBLIC_FALLBACK_ALERTS_URL and EXPO_PUBLIC_APP_ALERTS_SENDER_ID are no longer used; set cap_feed_url, fallback_cap_feed_url and cap_sender_id in the language files instead.');
}
export const FORECAST_PROVIDER = process.env.EXPO_PUBLIC_FORECAST_PROVIDER ?? 'yr';
export const ALERTS_PROVIDER = process.env.EXPO_PUBLIC_ALERTS_PROVIDER ?? 'cap';
// MET Norway Sunrise 3.0 (lib/sun). The service ("Celestial") can also be
// self-hosted, so a deployment may point this at its own instance.
export const SUNRISE_API_URL = process.env.EXPO_PUBLIC_SUNRISE_API_URL ?? 'https://api.met.no/weatherapi/sunrise/3.0';

// "true"/"false", any case; anything else keeps the default.
const flag = (value: string | undefined, fallback: boolean): boolean => {
  const v = value?.trim().toLowerCase();
  return v === 'true' ? true : v === 'false' ? false : fallback;
};
// Whether the forecast is too sparse for an hour-by-hour view (steps every
// 2 hours or more). On: Today shows the wind and sunrise/sunset cards, and
// tapping a day in Five Days opens the day-detail screen (day parts, plus a
// table when the steps allow). Off: Today shows "Today, hour by hour" and a
// day opens the hourly table.
export const SPARSE_FORECAST = flag(process.env.EXPO_PUBLIC_SPARSE_FORECAST, true);
if (__DEV__ && (process.env.EXPO_PUBLIC_SHOW_TODAY_HOURLY_SUMMARY || process.env.EXPO_PUBLIC_SHOW_TODAY_WIND_AND_SUN)) {
  console.warn('EXPO_PUBLIC_SHOW_TODAY_HOURLY_SUMMARY and EXPO_PUBLIC_SHOW_TODAY_WIND_AND_SUN are no longer used; set EXPO_PUBLIC_SPARSE_FORECAST instead.');
}
// XYZ raster tile URL template for the alert detail mini-map (AlertAreaMap).
// Defaults to the public OSM tile server, which is fine for development but
// not for production traffic (see OSM's tile usage policy) — deployments
// should point this at their own OSM tile server instead.
export const OSM_TILE_URL = process.env.EXPO_PUBLIC_OSM_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// MapLibre style.json URL for the same map (a vector basemap, e.g. from a
// tileserver-gl instance). When set it replaces the raster tiles above.
export const MAP_STYLE_URL = process.env.EXPO_PUBLIC_MAP_STYLE_URL || undefined;
// Extra attribution the map's data needs on top of OpenStreetMap's, e.g.
// "© OpenMapTiles" for OpenMapTiles-based tiles or styles such as MET
// Norway's. Shown with either the raster tiles or a style.
export const MAP_ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION || undefined;

// In-app store review prompt (lib/review). The OS decides whether the prompt
// actually appears; these only control when the app asks. All optional.
// Distinct days the app must have been opened on before asking.
export const REVIEW_MIN_DAYS_USED = nonNegativeInt(process.env.EXPO_PUBLIC_REVIEW_MIN_DAYS_USED, 5);
// Days since first launch before asking.
export const REVIEW_MIN_DAYS_SINCE_INSTALL = nonNegativeInt(process.env.EXPO_PUBLIC_REVIEW_MIN_DAYS_SINCE_INSTALL, 7);
// Minimum gap between two asks.
export const REVIEW_MIN_DAYS_BETWEEN_PROMPTS = nonNegativeInt(process.env.EXPO_PUBLIC_REVIEW_MIN_DAYS_BETWEEN_PROMPTS, 90);
// Lifetime cap on asks (the OS has its own cap on top of this).
export const REVIEW_MAX_PROMPTS = nonNegativeInt(process.env.EXPO_PUBLIC_REVIEW_MAX_PROMPTS, 3);
// Development builds only: log why each check didn't ask, and show an alert
// instead of the real prompt when it would ask. Ignored in release builds.
export const REVIEW_DEBUG = process.env.EXPO_PUBLIC_REVIEW_DEBUG === 'true';

// Default display units for a fresh install, per deployment. Users can
// change them in Settings > Units. Values: temperature celsius|fahrenheit;
// wind kmh|ms|knots|mph; precipitation mm|in. Invalid values fall back to
// celsius / kmh / mm (see lib/store/units-store.ts).
export const DEFAULT_TEMPERATURE_UNIT = process.env.EXPO_PUBLIC_DEFAULT_TEMPERATURE_UNIT ?? 'celsius';
export const DEFAULT_WIND_UNIT = process.env.EXPO_PUBLIC_DEFAULT_WIND_UNIT ?? 'kmh';
export const DEFAULT_PRECIPITATION_UNIT = process.env.EXPO_PUBLIC_DEFAULT_PRECIPITATION_UNIT ?? 'mm';

// More tab plugins (plugins/<id>) to show after Favourites, in this order,
// e.g. "at-sea,farming". Unset shows Favourites alone. Each plugin's own
// settings live in plugins/<id>/settings.ts.
export const MORE_PLUGINS = csv(process.env.EXPO_PUBLIC_MORE_PLUGINS, []);
// Short name of the national weather service, for "Read more from …".
export const NAME_OF_THE_NHMS = process.env.EXPO_PUBLIC_NAME_OF_THE_NHMS || 'TMA';

// Exact GPS forecasts use country-specific display-name thresholds.
export const GPS_NAMING_THRESHOLDS = namingThresholds(
  process.env.EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM,
  process.env.EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM,
);
export const GPS_COVERAGE = parseCoverage(process.env.EXPO_PUBLIC_APP_COUNTRY_BBOX);
