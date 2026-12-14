import configFile from './config.json';
import { FALLBACK_API_URL, PRIMARY_API_URL } from '@/config';

// For farming plugin settings. What the page shows and how it words it come
// from config.json in this folder, which a deployment (an app flavour built
// from the templates) replaces with its own; the data source and Read more
// links from the .env. The bundled config.json and link defaults are TMA's
// (Tanzania).

// Weekly soil, rain and humidity figures (agromet/). By default they come
// from the app's forecast API (EXPO_PUBLIC_PRIMARY_API_URL, then
// EXPO_PUBLIC_FALLBACK_API_URL), read as a MET Norway-style
// (Locationforecast) response whose instant details carry the soil
// variables config.json names, as TMA's WRF feed does.
//
// A deployment whose soil data lives elsewhere sets EXPO_PUBLIC_AGROMET_API_URL
// (and optionally EXPO_PUBLIC_AGROMET_FALLBACK_API_URL); one whose response
// is shaped differently adds an AgrometDataSource (agromet/) and names it in
// EXPO_PUBLIC_AGROMET_PROVIDER. EXPO_PUBLIC_SOIL_PROVIDER is the older name,
// still read.
export const AGROMET_PROVIDER = process.env.EXPO_PUBLIC_AGROMET_PROVIDER ?? process.env.EXPO_PUBLIC_SOIL_PROVIDER ?? 'yr';
const OWN_AGROMET_API_URL = process.env.EXPO_PUBLIC_AGROMET_API_URL || undefined;
export const AGROMET_API_URL = OWN_AGROMET_API_URL ?? PRIMARY_API_URL;
// The forecast's fallback goes with the forecast API; an own agromet API has
// only the fallback set for it.
export const AGROMET_FALLBACK_API_URL = OWN_AGROMET_API_URL
  ? process.env.EXPO_PUBLIC_AGROMET_FALLBACK_API_URL ?? ''
  : FALLBACK_API_URL ?? '';

// "Read more" links.
export const SEASONAL_FORECAST_URL = process.env.EXPO_PUBLIC_SEASONAL_FORECAST_URL ?? 'https://www.meteo.go.tz/publications/seasonal-weather-forecast';
export const AGROMET_BULLETINS_URL = process.env.EXPO_PUBLIC_AGROMET_BULLETINS_URL ?? 'https://www.meteo.go.tz/publications/agrometeorological-bulletins';

// One soil moisture band, in percent. `min` is inclusive and `max`
// exclusive, except that the top band also takes its `max` (100% is
// Saturated) — for TMA to confirm. `key` names the band's strings under
// farming.moisture.bands / .observation.
export type MoistureBand = { min: number; max: number; key: string };

export type FarmingConfig = {
  soilMoisture: {
    // Instant variable in the forecast response.
    variable: string;
    // value × percentFactor = the percent the bands use. 1 for a source that
    // sends percent (TMA); 100 for one that sends m³/m³.
    percentFactor: number;
    // Language code whose band name shows under the headline in every other
    // language ("45% · Unyevunyevu Wastani"); null shows the percentage only.
    secondLanguage: string | null;
    // Lowest first, covering 0–100 without gaps.
    bands: MoistureBand[];
  };
  soilTemperature: {
    // Depths shown, top first. `variable` is the source's layer for the
    // depth, `layer` that layer's true range (for reference), and `label`
    // what the row says ("{label} deep"), so it can show the true range.
    depths: { depthCm: number; variable: string; layer: string; label: string }[];
    // Under this spread (°C) across depths, "Similar at all depths".
    similarWithinC: number;
  };
  rain: {
    // A week total under this (mm) is "Little or no rain expected".
    littleOrNoneBelowMm: number;
    // A day needs this much (mm) to be named among the wettest.
    wetDayFromMm: number;
    // The second-wettest day is named too when it has at least this share
    // of the wettest day's rain.
    secondDayShare: number;
  };
  // Weekly mean relative humidity (%): below dryBelow is Dry, from humidFrom
  // up is Humid, in between Comfortable.
  humidity: { dryBelow: number; humidFrom: number };
  // A weekly average needs at least this share of the week's forecast steps
  // to have a value; otherwise it's missing and its card or row hides.
  minHourlyCoverage: number;
};

// Typed against the file: a config.json missing a value fails the type-check.
export const FARMING_CONFIG: FarmingConfig = configFile;
