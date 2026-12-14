# Configuration Guide

## Overview

This document describes how to configure the ClimWeb Weather App, including language setup and available translation keys.

## App Icon & Splash Screen

The launcher icon and splash screen image are both configured in [app.json](app.json) and driven by image files in the `assets/` directory.

### Files to replace

| File | Used for |
|------|----------|
| `assets/ic_launcher.png` | Launcher icon (home screen, app drawer) and splash screen image |

Replace `assets/ic_launcher.png` with your own image. The same file is used for both purposes; if you need them to differ, follow the steps in [Using separate images](#using-separate-images) below.

### Image requirements

| Property | Requirement |
|----------|-------------|
| Format | PNG |
| Size | 1024 × 1024 px (Expo recommendation for the app icon) |
| Transparency | Supported for the icon; avoid it for the splash screen |
| Background | Ensure the icon looks correct on both light and dark backgrounds, or use a solid-colour background |

### How the images are wired up

Open [app.json](app.json). There are two relevant entries:

```jsonc
{
  "expo": {
    "icon": "./assets/ic_launcher.png",   // line 7 — launcher icon
    ...
    "plugins": [
      [
        "expo-splash-screen",
        {
          "image": "./assets/ic_launcher.png",  // line 56 — splash screen image
          "resizeMode": "contain",
          "backgroundColor": "#ffffff"
        }
      ]
    ]
  }
}
```

Changing the file on disk is enough — the paths in `app.json` already point to it. No other code changes are needed.

### Using separate images

If the launcher icon and splash screen should use different images:

1. Add the splash screen image to `assets/` (e.g. `assets/splash.png`).
2. Update the `expo-splash-screen` plugin entry in [app.json](app.json):

```json
[
  "expo-splash-screen",
  {
    "image": "./assets/splash.png",
    "resizeMode": "contain",
    "backgroundColor": "#ffffff"
  }
]
```

The `expo.icon` value at line 7 continues to control the launcher icon independently.

### Android adaptive icon (optional)

Android 8.0+ supports adaptive icons, which allow the system to apply a shaped mask (circle, squircle, etc.). To use one, add an `adaptiveIcon` block inside the `android` section of [app.json](app.json):

```json
"android": {
  "adaptiveIcon": {
    "foregroundImage": "./assets/ic_launcher_foreground.png",
    "backgroundColor": "#ffffff"
  }
}
```

- `foregroundImage` — 1024 × 1024 px PNG; the system applies a mask, so keep the logo centred within the safe zone (roughly the inner 66% of the image).
- `backgroundColor` — fills the background layer behind the foreground image.

When `adaptiveIcon` is present, Android uses it instead of the top-level `expo.icon`.

### Rebuild required

Icon and splash screen changes only take effect after a new native build. Since the `ios/`/`android/` native projects are generated from `app.json` and are not committed to the repo, simply replacing the image file is not enough — Expo needs to regenerate the native projects so the new icon/splash assets actually get baked in. Run a clean prebuild first, then build:

```bash
npx expo prebuild --clean

# Development build
npm run android
npm run ios
```

Skipping `npx expo prebuild --clean` after changing the logo/icon is the most common reason the old icon still shows up after a rebuild — Expo may reuse the previously generated native project and not pick up the new asset otherwise.

---

## Localization & Language Setup

### Architecture

The app uses **i18next** for internationalization (i18n):

- **[lib/localization/i18n.ts](lib/localization/i18n.ts)** - i18n configuration and initialization
- **[lib/localization/translations/index.ts](lib/localization/translations/index.ts)** - finds the language files and builds `LANGUAGES` from them
- **[lib/localization/translations](lib/localization/translations)** - the language files
- **[app/settings/language.tsx](app/settings/language.tsx)** and **[app/Welcome.tsx](app/Welcome.tsx)** - language pickers

Languages are **discovered, not registered**. Every `*.json` file in `lib/localization/translations/` that follows the schema below is an app language, collected when the app is bundled. Everything else comes from those files:

- **Which languages exist:** their `code`s. They make up `LANGUAGES` and the i18n resources.
- **Language pickers** (Welcome, Settings): English first, then by `name`.
- **CAP alert feeds:** each language's own feed (see [Languages](#languages) under Alerts).

A file that doesn't follow the schema, or repeats a `code`, is skipped, with a warning in development.

The Swahili file is a machine-translated draft. It has not been checked by a native speaker and should be reviewed before relying on it for a production deployment.

### Language files

```json
{
  "code": "sw",
  "name": "Swahili",
  "native_name": "Kiswahili",
  "cap_feed_url": "https://cap-sources.s3.amazonaws.com/tz-tma-sw/rss.xml",
  "fallback_cap_feed_url": "",
  "cap_sender_id": "met@meteo.go.tz",
  "cap_language_aliases": ["swa"],
  "translations": {
    "settings": { "title": "Mipangilio" }
  }
}
```

| Field | Meaning |
|---|---|
| `code` | App language code (2–3 lowercase letters). Used by i18next, by `EXPO_PUBLIC_DEFAULT_LANGUAGE`, and to match CAP `<info>` languages |
| `name` | English name of the language |
| `native_name` | Name shown in the language pickers |
| `cap_feed_url` | CAP alerts RSS feed for this language. Empty uses the default language's feed, fallback and sender |
| `fallback_cap_feed_url` | Optional. Used when `cap_feed_url` is down, e.g. the WMO alerts feed |
| `cap_sender_id` | The `<sender>` of this language's CAP messages; only its messages are shown. Required when `cap_feed_url` is set |
| `cap_language_aliases` | Optional. Other codes CAP feeds use in `<language>` for this language, besides `code` and its regional variants. For example `["swa"]` for a feed using 3-letter codes |
| `translations` | The app's text, with the same (nested) keys as `english.json` |

Field rules are in [schema.ts](lib/localization/translations/schema.ts). `npx jest lib/localization` checks every JSON file in the folder against them:
- it fails on keys that `english.json` doesn't have;
- it fails on missing keys, except a file's listed known gaps (`KNOWN_GAPS` in [languages.test.ts](lib/localization/translations/languages.test.ts)).

So a broken file fails the tests instead of silently disappearing from the app. Missing keys show in English.

### Default language

A fresh install starts in the language set by `EXPO_PUBLIC_DEFAULT_LANGUAGE`, the `code` of one of the language files. If it is unset or has no language file, the app starts in English (or, with no English file, the first language), and logs a warning in development for an unknown code. Once a user picks a language on the Welcome screen or in Settings, their choice is saved and used instead. A saved language whose file has been removed falls back to the default.

```env
EXPO_PUBLIC_DEFAULT_LANGUAGE=sw
```

The default language's CAP feed is also used by languages without a feed of their own.

### How to Add a Language

1. **Add the language file.** Copy [english.json](lib/localization/translations/english.json) to a new file in `lib/localization/translations/` (e.g. `french.json`). Set `code`, `name`, `native_name`, and the feed fields if the language has its own CAP feed. Then translate every value under `translations`, keeping the keys exactly as they are; they're case-sensitive.
2. **Verify.** Run `npx jest lib/localization`, then restart Metro (`npx expo start -c`). The language appears in the Welcome and Settings pickers. There's nothing to register.

To remove a language, delete its file.

### Translation Keys Reference

#### Navigation & UI
- **`Settings`** - Settings page title
- **`Language`** - Language selection label

#### About Pages
- **`About us`** - About Us page title
- **`About the app`** - About the App page title
- **`how.we.started`** - Section title for "How we started" story
- **`how.we.started.desc`** - Description of the organization's history
- **`our.mandate`** - Organization mandate title
- **`our.mandate.desc`** - Detailed mandate description
- **`our.mission`** - Organization mission title
- **`our.mission.desc`** - Detailed mission description
- **`our.vision`** - Organization vision title
- **`our.vision.desc`** - Detailed vision description
- **`app.and.forecasts`** - Section title about the app and forecasts
- **`app.and.forecasts.desc`** - Description of app development and forecast authority

#### Organization Info
- **`Department of Climate Change and Meteorological Services (DCCMS)`** - Full organization name
- **`partners`** - Label for project partners section
- **`Icons`** - Weather icons section title
- **`icons.disclaimer`** - Attribution text for weather icons
- **`warning.icons.disclaimer`** - Attribution for weather warning icons
- **`Geographical Data`** - Section title for geographical data
- **`geographical.data.disclaimer`** - Attribution for geographical data source

#### Privacy Policy
- **`Privacy Policy`** - Privacy Policy page title, and the Settings row that links to it
- **`privacy.intro`** - Opening statement naming who develops the app and its privacy commitment
- **`privacy.dataCollected.title`** - "Information We Collect" section title
- **`privacy.dataCollected.text`** - Statement that no personal data is collected or required to use the app
- **`privacy.location.title`** - "Use of Location Data" section title
- **`privacy.location.text`** - Explanation of how device location is used to fetch forecasts/alerts
- **`privacy.favourites.title`** - "Your Favourite Places" section title
- **`privacy.favourites.text`** - Explanation that saved favourite places are stored on-device only
- **`privacy.security.title`** - "Data Security" section title
- **`privacy.security.text`** - Statement on data security practices
- **`privacy.children.title`** - "Children's Privacy" section title
- **`privacy.children.text`** - Statement that no personal data is collected from children or any user
- **`privacy.thirdParty.title`** - "Third-Party Services" section title
- **`privacy.thirdParty.text`** - Disclaimer about links to third-party sites
- **`privacy.changes.title`** - "Changes to This Policy" section title
- **`privacy.changes.text`** - Statement on how policy updates are communicated
- **`privacy.contact.title`** - "Contact Us" section title
- **`privacy.contact.text`** - Who to contact with privacy questions

When adapting this page for a different deployment, update the organization name(s) in `privacy.intro` and `privacy.contact.text` (see [app/PrivacyPolicy.tsx](app/PrivacyPolicy.tsx)) to match whoever operates that deployment — these currently name WMO-RAF and Norway MET, mirroring the same attribution used in `app.and.forecasts.desc` on the About the App page.

#### Weather Information
- **`Today`** - Today's weather section
- **`Min`** - Minimum temperature label
- **`Max`** - Maximum temperature label
- **`Temp`** - Temperature label
- **`Km/h`** - Wind speed unit (kilometers per hour)
- **`Rain`** - Rainfall label
- **`mm`** - Rainfall unit (millimeters)
- **`Wind`** - Wind label
- **`Time`** - Time label
- **`Sun`** - Sunday day name
- **`Mon`** - Monday day name
- **`Tue`** - Tuesday day name
- **`Wed`** - Wednesday day name
- **`Thu`** - Thursday day name
- **`Fri`** - Friday day name
- **`Sat`** - Saturday day name

#### Weather Conditions (from meteorological API)
Weather condition keys describe various weather phenomena. Each follows the pattern: `[intensity]_[phenomenon][_modifier]`

Examples:
- **`clearsky_day`** - Clear sky during daytime
- **`clearsky_night`** - Clear sky during nighttime
- **`cloudy`** - Overcast/cloudy conditions
- **`rain`** - Rainfall
- **`rainandthunder`** - Rain with thunderstorms
- **`heavysnow`** - Heavy snowfall
- **`lightrain`** - Light rainfall
- **`sleet`** - Sleet (rain and snow mix)
- **`fog`** - Foggy conditions

Additional variants exist for:
- Different intensities: `light`, `heavy`
- Times of day: `_day`, `_night`, `_polartwilight`
- Phenomena: `rain`, `snow`, `sleet`, `thunder`, `showers`

#### User Interactions
- **`select.language.placeholder`** - Placeholder text for language dropdown
- **`Search location`** - Search field label/placeholder
- **`Not available`** - Generic unavailable message
- **`Loading`** - Loading indicator text
- **`Forecast not available at the moment. Please try again later.`** - Forecast unavailability message
- **`Forecast unavailable`** - Short forecast unavailable label
- **`There was an error getting the forecast`** - Error message for forecast retrieval
- **`English`** - English language name

## Forecast Source Configuration

Climweb Weather App supports configurable forecast sources through environment variables and a provider interface. There are two deployment paths:

1. **Yr-compatible API** — the source follows the Yr / MET Norway Locationforecast response format. Only the URL needs to change.
2. **Custom API** — the source uses a different format. A custom provider is implemented, registered in the factory, and selected via an environment variable.

The rest of the app — screens, components, and the Redux store — is not aware of which provider is active.

---

### 1. Using a Yr-compatible forecast API

If the forecast API follows the Yr / MET Norway Locationforecast response structure, only the URL and supporting environment variables need to be configured. No code changes are required.

#### Required environment variables

```env
EXPO_PUBLIC_PRIMARY_API_URL=https://example.com/weatherapi/locationforecast/2.0/compact
EXPO_PUBLIC_FALLBACK_API_URL=https://fallback.example.com/weatherapi/locationforecast/2.0/compact
EXPO_PUBLIC_APP_USER_AGENT=Climweb Weather App/1.0 contact@example.com
EXPO_PUBLIC_APP_TIMEZONE=Africa/Blantyre
```

`EXPO_PUBLIC_FORECAST_PROVIDER` can be omitted or explicitly set to `yr`, which is the default.

#### URL format

The configured URL must accept requests with the following query parameters:

```txt
?lat=<latitude>&lon=<longitude>&altitude=<altitude>
```

For example:

```txt
https://example.com/weatherapi/locationforecast/2.0/compact?lat=-13.9626&lon=33.7741&altitude=1050
```

#### Primary and fallback APIs

The app uses the primary API first, through the shared request policy (`REQUEST_POLICY` in [lib/network/request-policy.ts](lib/network/request-policy.ts)):

1. **Retry:** a failed request is retried up to 3 times, waiting longer each time (about 0.2 s, 0.4 s, 0.8 s, at most 2 s).
2. **Circuit breaker:** if all the retries fail, the circuit opens. For the next 10 seconds the primary API isn't called at all. After that it's tried again, and the circuit closes once it answers.
3. **Fallback:** whenever the primary fails after its retries, or the circuit is open, the fallback API is used instead. Without `EXPO_PUBLIC_FALLBACK_API_URL`, the error is shown.

A response that isn't a forecast (for example an HTML error page sent with status 200) counts as a failure. Configure both URLs to keep the app serving forecasts during outages.

#### User-Agent

Some APIs based on the Yr / MET Norway pattern require a valid `User-Agent` header that identifies the application and provides a contact address. Use a value specific to the deploying organization:

```env
EXPO_PUBLIC_APP_USER_AGENT=Kenya Meteorological Department Weather App/1.0 forecast@meteo.go.ke
```

#### Timezone

Forecast days are grouped and daily summaries are calculated in the configured timezone. Set this to the local timezone for the deployment region:

```env
EXPO_PUBLIC_APP_TIMEZONE=Africa/Dar_es_Salaam
```

The whole app works in this timezone, whatever the phone is set to: "today", day names, parts of the day, the Today and Five Days screens, At sea, sun times, alert times and "updated" stamps. It's set once at startup as Luxon's default zone ([lib/time/app-timezone.ts](../lib/time/app-timezone.ts)), and code never names a zone itself. An invalid value logs a warning in development builds and the app falls back to the phone's timezone. Tests run in `Africa/Dar_es_Salaam` whatever the machine's zone ([jest.setup.ts](../jest.setup.ts)).

#### Units

The app reads the units the API declares in `properties.meta.units` (for example `celsius`, `m/s`, `mm`) and converts every value to its internal units — °C, m/s and mm — when the forecast is fetched. A backend that sends Fahrenheit, km/h, knots or inches therefore works without code changes. A unit the app doesn't recognise is used as-is, with a console warning.

What users *see* is a separate choice: users change it in **Settings → Units**, and each deployment sets the default for a fresh install:

```env
EXPO_PUBLIC_DEFAULT_TEMPERATURE_UNIT=celsius   # celsius | fahrenheit
EXPO_PUBLIC_DEFAULT_WIND_UNIT=kmh              # kmh | ms | knots | mph
EXPO_PUBLIC_DEFAULT_PRECIPITATION_UNIT=mm      # mm | in
```

All three are optional; unset or invalid values fall back to `celsius`, `kmh` and `mm`.

#### Time resolution

The response shape is fixed, but its time resolution can vary. MET's forecast is hourly for the first days, then 6-hourly. A national WRF run served in the same shape is typically 3-hourly, with 6-hour and 12-hour blocks and no 1-hour block. Both work with the default `yr` provider, from the same URL variables, with no code changes:

```env
EXPO_PUBLIC_PRIMARY_API_URL=https://wrf.example.org/forecast.json
```

- **Steps:** a step's symbol and rain come from its shortest block (`next_1_hours`, else `next_6_hours`, else `next_12_hours`), and the step records that block's length as its `period`. That's how the day-detail screen knows a WRF step's rain covers 6 hours, not 3.
- **Steps with no block** (often the last ones of a run) keep their temperature and wind, with no symbol or rain.
- **Days:** times are read as UTC and grouped into days in `EXPO_PUBLIC_APP_TIMEZONE`. A day's symbol is the block that covers most of local daytime (06:00–18:00) still ahead. For a full day that's the 12-hour block from 06:00 local, and for a day already under way it's the block covering the rest of its daytime.
- **Gusts** are hidden when the API sends none, as WRF output usually doesn't.

Sparse forecasts such as WRF's suit the day-detail pages better than hour by hour; see Sparse Forecast. Use an `https://` URL in production: Android release builds refuse plain `http://`.

---

### 2. Using a different forecast API

If the forecast source does not follow the Yr / MET Norway response format, a custom provider must be implemented. The custom provider is responsible for fetching data from the API and converting it into the app’s forecast data structure.

#### The provider interface

All forecast providers — built-in and custom — implement the same interface, defined in [lib/forecast/interfaces/forecast-provider.interface.ts](lib/forecast/interfaces/forecast-provider.interface.ts):

```ts
export interface ForecastProviderInterface {
  getForecast(lat: number, lon: number, alt?: number): Promise<ForecastRecord>;
}
```

`ForecastRecord` is the app’s internal forecast representation. It is provider-agnostic and stored directly in Redux. Its values must be in canonical units — temperatures in °C, wind speed in m/s, precipitation in mm — so a custom provider should convert with the helpers in [lib/units/index.ts](lib/units/index.ts) (`toCelsius`, `toMetresPerSecond`, `toMillimetres`). Its structure is defined in [lib/forecast/types.ts](lib/forecast/types.ts):

```ts
export interface ForecastRecord {
  days: ForecastDayRecord[];
}

export interface ForecastDayRecord {
  day: string;            // ISO date string, start of day in configured timezone
  weatherSymbol?: string;
  maxTemperature?: number;
  minTemperature?: number;
  windSpeed?: number;     // km/h
  steps: ForecastStepRecord[];
}

export interface ForecastStepRecord {
  time: string;                 // ISO string in configured timezone
  temperature?: number;         // °C
  windSpeed?: number;           // km/h
  precipitation: number | "-";  // mm, or "-" if unavailable
  weatherSymbol: string;        // symbol code
}
```

The custom provider must fetch data from its API and return a fully populated `ForecastRecord`. All unit conversions, symbol selection, and day grouping should happen inside the provider.

#### Example custom provider

```ts
import { ForecastProviderInterface } from ‘@/lib/forecast/interfaces’;
import { ForecastRecord } from ‘@/lib/forecast/types’;

export class CustomForecastProvider implements ForecastProviderInterface {
  async getForecast(lat: number, lon: number, alt?: number): Promise<ForecastRecord> {
    // 1. Fetch data from the custom API
    // 2. Convert to ForecastRecord
    // 3. Return the result
  }
}
```

#### Registering the custom provider

Open [lib/forecast/providers/factory.ts](lib/forecast/providers/factory.ts) and add a case for the new provider:

```ts
import { CustomForecastProvider } from ‘./custom-forecast.provider’;

export function createForecastProvider(): ForecastProviderInterface {
  switch (FORECAST_PROVIDER) {
    case "my-provider": return new CustomForecastProvider();
    case "yr":
    default:            return new YrForecastProvider();
  }
}
```

Then set the provider key in the environment:

```env
EXPO_PUBLIC_FORECAST_PROVIDER=my-provider
```

---

### 3. Quick reference

```txt
Yr-compatible API  →  set EXPO_PUBLIC_PRIMARY_API_URL (and optionally FALLBACK)
Different API      →  implement ForecastProviderInterface, register in factory.ts,
                      set EXPO_PUBLIC_FORECAST_PROVIDER
```

---

### 4. Recommended setup flow

For a new deployment:

1. Confirm whether the forecast API follows the Yr / MET Norway Locationforecast format.
2. If it does, set `EXPO_PUBLIC_PRIMARY_API_URL`, `EXPO_PUBLIC_FALLBACK_API_URL`, `EXPO_PUBLIC_APP_USER_AGENT`, and `EXPO_PUBLIC_APP_TIMEZONE`. Leave `EXPO_PUBLIC_FORECAST_PROVIDER` unset or set it to `yr`.
3. Test forecast loading for several locations across the deployment region.
4. If the source uses a different format, implement `ForecastProviderInterface`, register the provider in `factory.ts`, and set `EXPO_PUBLIC_FORECAST_PROVIDER` to the registered key.

The screens, components, and Redux store do not need to change regardless of which provider is used.

---

## Alerts Source Configuration

Climweb Weather App supports configurable alert sources through environment variables and a provider interface. There are two deployment paths:

1. **CAP-standard RSS feed** — the source publishes alerts as a CAP RSS feed. Only the URL needs to change.
2. **Custom source** — the source uses a different format. A custom provider is implemented, registered in the factory, and selected via an environment variable.

The rest of the app — screens, components, and the Redux store — is not aware of which provider is active.

---

### 1. Using a CAP-standard alerts feed

If the alerts source publishes a CAP RSS feed (each item linking to a CAP XML document), only the feed URLs and sender need to be configured, in the language files (see [Languages](#languages) below). No code changes are required.

In the default language's file (`english.json` unless `EXPO_PUBLIC_DEFAULT_LANGUAGE` says otherwise), which every language without its own feed uses:

```json
"cap_feed_url": "https://example.com/alerts/rss.xml",
"fallback_cap_feed_url": "https://fallback.example.com/alerts/rss.xml",
"cap_sender_id": "alerts@example.com"
```

If neither the language nor the default language has a feed, the app shows no alerts. `EXPO_PUBLIC_ALERTS_PROVIDER` can be omitted or explicitly set to `cap`, which is the default.

The old `EXPO_PUBLIC_PRIMARY_ALERTS_URL`, `EXPO_PUBLIC_FALLBACK_ALERTS_URL` and `EXPO_PUBLIC_APP_ALERTS_SENDER_ID` are no longer read. A development build warns if they are still set.

#### Sender ID filtering

Each language shows only alerts whose `<sender>` matches its language file's `cap_sender_id`, for messages from both its feed and its fallback feed. `cap_sender_id` is required whenever `cap_feed_url` is set; a file without one is skipped.

Agencies can use a **different sender per feed**. For example, TMA's English feed comes from `severe@meteo.go.tz` and its Swahili feed from `met@meteo.go.tz`, so each language file needs its own `cap_sender_id`. A wrong sender silently hides every warning for that language, so check the `<sender>` in a recent message from each feed. A fallback feed should use the same sender as its main feed.

#### Primary and fallback feed URLs

The app reads the primary URL first, through the same shared request policy as the forecast API (`REQUEST_POLICY` in [lib/network/request-policy.ts](lib/network/request-policy.ts)):

1. **Retry:** a failed request is retried up to 3 times, waiting longer each time (about 0.2 s, 0.4 s, 0.8 s, at most 2 s).
2. **Circuit breaker:** if all the retries fail, the circuit opens. For the next 10 seconds the primary isn't called at all. After that it's tried again, and the circuit closes once it answers.
3. **Fallback:** whenever the primary fails after its retries, or the circuit is open, the fallback URL is read instead. Without a fallback URL, the error is shown.

A "not modified" (HTTP 304) answer counts as success. Each primary feed has its own retry and breaker, so one language's feed being down doesn't affect the others.

#### Languages

Each app language reads its **own** CAP feed, set in that language's file (see [Language files](#language-files)):

- The same URL can be repeated across languages, for example one feed carrying several languages, or the WMO feed as every language's fallback. Languages with the same feed and sender share one download.
- Switching the app language switches the feed and the alert text straight away. Each language's alerts are cached separately, so switching back is instant.

For each alert, the app shows the `<info>` block whose `<language>` matches the app language. Only the main part of the tag counts, so `sw` and `sw-TZ` both match Swahili. Other codes match when the language file lists them in `cap_language_aliases` (the shipped files list the 3-letter codes, such as `swa`). If there isn't one, it shows the first `<info>` block. If the chosen block has no `<area>`, the area of another block is used for the map. An alert counts as covering the user's location if **any** of its `<info>` blocks' areas does.

| Agency publishes | Set `cap_feed_url` to |
|---|---|
| One feed with an `<info>` block per language | The same URL in every language file (or only in the default language's) |
| A separate feed per language | Each language's own URL and sender |
| One feed in one language | That URL in the default language's file (alerts show in the feed's language) |

---

### 2. Using a different alerts source

If the alerts source does not publish a CAP RSS feed, a custom provider must be implemented. The custom provider is responsible for fetching alerts and converting them into `CAPAlert[]`.

#### The provider interface

All alerts providers — built-in and custom — implement the same interface, defined in [lib/alerts/interfaces/alerts-provider.interface.ts](lib/alerts/interfaces/alerts-provider.interface.ts):

```ts
export interface AlertsProviderInterface {
  getAlerts(language: string): Promise<CAPAlert[]>;
}
```

`CAPAlert` is the app's internal alert representation. Its structure is defined in [lib/alerts/alert.ts](lib/alerts/alert.ts) and follows the CAP (Common Alerting Protocol) schema. The custom provider must fetch data from its source and return a fully populated `CAPAlert[]`.

#### Example custom provider

```ts
import { AlertsProviderInterface } from '@/lib/alerts/interfaces';
import { CAPAlert } from '@/lib/alerts/alert';

export class CustomAlertsProvider implements AlertsProviderInterface {
  async getAlerts(language: string): Promise<CAPAlert[]> {
    // 1. Fetch data from the custom source (for `language`, if it has per-language data)
    // 2. Convert to CAPAlert[], setting each <info> block's `language`
    // 3. Return the result
  }
}
```

#### Registering the custom provider

Open [lib/alerts/providers/factory.ts](lib/alerts/providers/factory.ts) and add a case for the new provider:

```ts
import { CustomAlertsProvider } from './custom-alerts.provider';

export function createAlertsProvider(): AlertsProviderInterface {
  switch (ALERTS_PROVIDER) {
    case "my-provider": return new CustomAlertsProvider();
    case "cap":
    default:            return new CAPAlertsProvider();
  }
}
```

Then set the provider key in the environment:

```env
EXPO_PUBLIC_ALERTS_PROVIDER=my-provider
```

---

### 3. Quick reference

```txt
CAP-standard feed  →  set cap_feed_url, cap_sender_id (and optionally
                      fallback_cap_feed_url) in the language files
Different source   →  implement AlertsProviderInterface, register in factory.ts,
                      set EXPO_PUBLIC_ALERTS_PROVIDER
```

---

### 4. Recommended setup flow

For a new deployment:

1. Confirm whether the alerts source publishes a CAP RSS feed.
2. If it does, set `cap_feed_url`, `cap_sender_id` and optionally `fallback_cap_feed_url` in the default language's file, and in any other language file with its own feed. Check each feed's `<sender>` in a recent message. Leave `EXPO_PUBLIC_ALERTS_PROVIDER` unset or set it to `cap`.
3. Test alert loading and verify that relevant alerts appear for locations within the deployment region.
4. If the source uses a different format, implement `AlertsProviderInterface`, register the provider in `factory.ts`, and set `EXPO_PUBLIC_ALERTS_PROVIDER` to the registered key.

The screens, components, and Redux store do not need to change regardless of which provider is used.

---

## Alert Area Map (Mini-map)

The alert detail card ([components/AlertAreaMap.tsx](../components/AlertAreaMap.tsx)) shows a small inset map of the alert's CAP polygon, so "is this near me" is visible at a glance instead of requiring reading place names. It's built on [MapLibre](https://maplibre.org/) (`@maplibre/maplibre-react-native`) rendering OpenStreetMap-compatible raster tiles — no base vector style, no Google/Apple/Mapbox account or API key required for the map itself. `AlertAreaMap.web.tsx` renders nothing on web (Metro's platform-extension resolution picks it automatically for web builds) since MapLibre's native SDK has no web implementation.

A polygon that fails validation (not closed, self-intersecting, etc.) is split into simple pieces with turf's `unkinkPolygon`, and the pieces are drawn if there are at most 3 and all of them are valid, so a sender's slip in drawing the outline doesn't hide the map. An outline that splits into more pieces is too scrambled to mean anything and is dropped. Otherwise the polygon is dropped, as is one with non-finite or out-of-range coordinates. If an alert has no polygon left, the map is silently omitted — never shown broken or misleading.

Note this is a native module (not part of Expo Go) — it requires a custom dev client / prebuild, which this project already uses (`expo-dev-client`). A native rebuild (`expo prebuild --clean` or a new EAS/dev-client build) is needed after pulling in this dependency; a JS-only reload won't pick it up.

### Configuring the tile server

The raster tile URL is set via `EXPO_PUBLIC_OSM_TILE_URL` in `.env` (see [.env.example](../.env.example)):

```env
EXPO_PUBLIC_OSM_TILE_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png'
```

The default points at OpenStreetMap's public tile server, which is fine for development but not for production traffic — OSM's [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) asks that apps with meaningful traffic not hit their servers directly. **For production, point this at your own deployment's OSM tile server** (e.g. a self-hosted `tileserver-gl`/`OpenMapTiles` instance) — any standard `{z}/{x}/{y}` XYZ raster endpoint works, no code changes needed, just set the env var for that build. Attribution ("Map data © OpenStreetMap contributors") is required regardless of which OSM-based tile source is used, and is already shown under the map.

For example, MET Norway's [tileserver-gl](https://github.com/maptiler/tileserver-gl) instance serves its styles as raster tiles too. Its data comes from OpenMapTiles, so it also needs that credit (see [Map attribution](#map-attribution)):

```env
EXPO_PUBLIC_OSM_TILE_URL='https://osmfliser.met.no/styles/basic-preview/{z}/{x}/{y}.png'
EXPO_PUBLIC_MAP_ATTRIBUTION='© OpenMapTiles'
```

#### Using a vector style instead

To use a vector basemap, set a MapLibre `style.json` URL. It replaces the raster tiles; the alert polygon is still drawn on top. For example, from MET Norway's server:

```env
EXPO_PUBLIC_MAP_STYLE_URL='https://osmfliser.met.no/styles/basic-preview/style.json'
EXPO_PUBLIC_MAP_ATTRIBUTION='© OpenMapTiles'
```

- Other styles on that server: `basic-without-adminlines` (no subnational boundaries), `basic-worldbank` (World Bank country borders) and `grayscale`. See https://osmfliser.met.no/.
- The server is in Norway, so expect a second or two before tiles first load. The share card waits for the map to finish loading before taking its picture.
- The app's native map needs no CORS setup. CORS only applies to browsers, and the map isn't shown on web.

#### Map attribution

"© OpenStreetMap contributors" is always shown under the map. If the tiles or style need another credit, set it in `EXPO_PUBLIC_MAP_ATTRIBUTION`; it's shown first, e.g. "© OpenMapTiles · © OpenStreetMap contributors". It applies to both the raster tiles and a style. OpenMapTiles-based sources, such as MET Norway's, need "© OpenMapTiles".

---

## More Tab Plugins

The More tab always shows **Favourites** first. Extra pages, such as At sea and For farming, are plugins in [plugins/](../plugins/), and a deployment chooses which to show:

```env
# Plugins to show after Favourites, in this order (folder names under plugins/).
EXPO_PUBLIC_MORE_PLUGINS='at-sea,farming'
```

- Unset or empty shows Favourites alone.
- Unknown names are skipped, with a warning in development builds.
- A plugin that isn't listed can't be opened by a link either: `/More/<name>` redirects to More conditions.

Each plugin's settings live in its own `plugins/<name>/settings.ts`, described below. To write a plugin, see [plugins/README.md](../plugins/README.md).

---

## At Sea Page

**More › At sea** gives one advisory for the day and the sky and wind for each part of it, for a marine area the user picks, in words only (no numbers, units or compass points). It's the `at-sea` plugin, in [plugins/at-sea/](../plugins/at-sea/); add `at-sea` to `EXPO_PUBLIC_MORE_PLUGINS` to show it. **Its defaults are TMA's (Tanzania).** Another deployment should set its own areas, thresholds and links.

From the top: any warnings for the user's location (the same alert banner as the other screens), the area search ("Where are you going?"), the summary banner, "Today, part by part", the sun card ("Plan to be back before dark.") and Read more.

- **Parts of the day**: Morning 06–12, Afternoon 12–18, Evening 18–00 and Night 00–06 (the night after the evening), in `EXPO_PUBLIC_APP_TIMEZONE`. In sparse mode each part is one six-hour block (see Sparse Forecast); otherwise a part takes the forecast steps that start inside it. Parts that are over, or have no data, are hidden.
  - **Sky**: in sparse mode the block's symbol (the model's own six-hour summary); otherwise the most significant weather symbol in the part (thunder, then rain by intensity, then cloud, then clear). Shown with its icon and its own name from the language files ("Partly cloudy", "Rain showers"). Night uses night icons.
  - **Wind**: the highest wind reading in the part (in sparse mode, its six-hour block's highest, not its average), in knots, against the area's water type: light, moderate or strong. An arrow after the word, at the end of the row, shows which way that wind blows (its block's direction in sparse mode); screen readers hear it as "from the east" and so on.
- **Rain**: the total over the next 24 hours, without counting overlapping 6-hour amounts twice: none, light, moderate or heavy.
- **Advice**: light wind and no or light rain are okay; moderate wind or rain is "take care"; strong wind or heavy rain is "danger". The banner takes the worst, names the parts that set it ("Danger this afternoon", "Take care most of the day"), or says "{level} today" when only the rain does.
- **Marine areas and thresholds** come from [plugins/at-sea/config.json](../plugins/at-sea/config.json), which a deployment replaces with its own (the app templates overwrite it when building a flavour with At sea enabled). "Where are you going?" works like the place search: tapping it suggests the three areas nearest the selected place, and typing searches them all and shows up to four matches, nearest first (any case, accents ignored). The area nearest the selected place is picked to start with (the first area when no place is set), and the user's choice is remembered on the device for that place. The forecast and sun times are for the area's point. TMA's config lists Tanzania's coasts and lakes, with placeholder points a few kilometres offshore until TMA confirms its own.

  ```json
  {
    "thresholds": {
      "wind_kt": {
        "lake": { "moderate": 10, "strong": 15 },
        "ocean": { "moderate": 10, "strong": 20 }
      },
      "rain_24h_mm": { "light": 0.1, "moderate": 25, "heavy": 50 }
    },
    "areas": [
      {
        "id": "darEsSalaam",
        "type": "ocean",
        "lat": -6.8,
        "lon": 39.4,
        "name": { "en": "Dar es Salaam coast", "sw": "Pwani ya Dar es Salaam" }
      }
    ]
  }
  ```

  - `thresholds`: wind in knots (below `moderate` is light) per water type, and rain in mm over the next 24 hours (below `light` is no rain). Every value is required: the type-check fails on a config.json that leaves one out.
  - `id`: stable; the user's choice is saved under it, so don't rename an area's id between releases.
  - `type`: `ocean` or `lake`, which picks the wind thresholds.
  - `lat`/`lon`: the forecast point, on the water where boats go.
  - `name`: per language code (`en`, `sw`, …). A language without one shows the English name, then the id.
  - Areas are listed in file order. Invalid entries are left out (with a warning in development); with none left, the page says the forecast isn't available.
- **Forecast** values come from the configured forecast provider, through the same client and cache as Today and Five Days, so the page works offline from the cached forecast ("Updated …").
- **Sun times** come from MET Norway's [Sunrise 3.0 API](https://api.met.no/weatherapi/sunrise/3.0/documentation). They're requested with `EXPO_PUBLIC_APP_USER_AGENT` as the User-Agent, in the UTC offset of `EXPO_PUBLIC_APP_TIMEZONE`, and cached per place and date ([lib/sun/sunrise.ts](../lib/sun/sunrise.ts)). MET's service (Celestial) can be self-hosted. To use your own instance, point `EXPO_PUBLIC_SUNRISE_API_URL` at it.
- **Alerts**: active warnings whose area covers the user's location show at the top, in the same alert banner as the other screens (worst first; with several, "+N more" opens the Alerts tab). They don't change the generated advice below them.
- **Read more** links open in the system browser. The card title is "Read more from `EXPO_PUBLIC_NAME_OF_THE_NHMS`" (default `TMA`).

```env
EXPO_PUBLIC_SUNRISE_API_URL='https://api.met.no/weatherapi/sunrise/3.0'
EXPO_PUBLIC_NAME_OF_THE_NHMS='TMA'
EXPO_PUBLIC_MARINE_FORECAST_URL='https://www.meteo.go.tz/services/marine-weather-forecast'
EXPO_PUBLIC_TSUNAMI_CENTRE_URL='https://www.meteo.go.tz/services/tsunami-centre'
```

All of these are optional. The values above are the defaults.

---

## For Farming Page

**More › For farming** shows the week ahead for the selected place: soil moisture, soil temperature by depth, rain and humidity, plus today's sun times. It states what the data shows and gives no advice. It's the `farming` plugin, in [plugins/farming/](../plugins/farming/); add `farming` to `EXPO_PUBLIC_MORE_PLUGINS` to show it. **Its defaults are TMA's (Tanzania).**

Top to bottom:

- **Soil moisture · weekly average** (highlighted): the band name as the headline, the percentage under it (with the band's Swahili name in other languages), a ten-segment scale from brown to blue with a marker at the value, and one observation line.
- **Soil temperature**: the week's average at 10, 50 and 100 cm, as stacked soil layers, and one line on how it changes with depth ("Similar at all depths" under 1° of spread).
- **The week ahead**: the date range, the week's rain total with the wettest one or two days named ("Little or no rain expected" under 1 mm), and the average humidity with one word: Dry, Comfortable or Humid.
- **Sun times**: the shared card, "About {n} hours of daylight today."
- **Read more**: Seasonal forecast and Agromet bulletins.

A figure that's missing hides its card or row, never shows empty.

### Data

By default the figures come from the app's own forecast API (`EXPO_PUBLIC_PRIMARY_API_URL`, then `EXPO_PUBLIC_FALLBACK_API_URL`), with the same request, retries and fallback as the forecast. The response is read as a MET Norway-style (Locationforecast) forecast whose instant details also carry soil variables, as TMA's WRF feed does. The code is behind the `AgrometDataSource` interface in [plugins/farming/agromet/](../plugins/farming/agromet/) (`yr.ts`).

- **Soil data at another URL, same shape:** set `EXPO_PUBLIC_AGROMET_API_URL`, and optionally `EXPO_PUBLIC_AGROMET_FALLBACK_API_URL`. The forecast's fallback isn't used for it.
- **A differently shaped response:** add an `AgrometDataSource` implementation in `agromet/`, add it to `createAgrometDataSource` in `agromet/index.ts`, and set `EXPO_PUBLIC_AGROMET_PROVIDER` to its name (`EXPO_PUBLIC_SOIL_PROVIDER` is still read). The page doesn't change.

The week is 7 local days (`EXPO_PUBLIC_APP_TIMEZONE`) from the forecast's first step; the first day counts from that step on.

| Figure | Variable (TMA) | How |
|---|---|---|
| Soil moisture | instant `soil_moisture_0_10cm` (%) | mean of the week's steps × `percentFactor` |
| Soil temperature, 10 cm | instant `soil_temperature_0_10cm` | mean of the week's steps |
| Soil temperature, 50 cm | instant `soil_temperature_10_40cm` | mean of the week's steps |
| Soil temperature, 100 cm | instant `soil_temperature_40_100cm` | mean of the week's steps |
| Rain | `precipitation_amount` of `next_1_hours`, `next_6_hours` or `next_12_hours` | each step's shortest period; periods that overlap one already counted (a 3-hourly feed's 6-hour periods) are skipped. A period spanning midnight is shared between the days by hours. A day is missing unless its hours are all covered, and the total unless every day is there. |
| Humidity | instant `relative_humidity` (%) | mean of the week's steps |

Temperatures and rain are converted using the units in `meta.units`. An average needs at least half the week's steps to have a value (`minHourlyCoverage`). Data is cached per place, refetched at most hourly, and the last week stays cached for offline use, with "Updated [time]".

### config.json

[plugins/farming/config.json](../plugins/farming/config.json) holds what the page shows and how it words it. A deployment's templates overwrite it.

- `soilMoisture.variable`: the instant moisture variable (`soil_moisture_0_10cm`).
- `soilMoisture.percentFactor`: the value × this = the percent the bands use. 1 for a source that sends percent (TMA); 100 for one that sends m³/m³.
- `soilMoisture.secondLanguage`: the language whose band name shows next to the percentage in other languages (`"sw"`), or `null` for none.
- `soilMoisture.bands`: TMA's ten bands, `{ min, max, key }` in percent, lowest first. **`min` is inclusive and `max` exclusive, and the top band also takes 100, for TMA to confirm.** Out-of-range values are clamped to 0–100. Each `key` names its strings under `farming.moisture.bands` and `farming.moisture.observation`.
- `soilTemperature.depths`: the rows, top first. `variable` is the source's layer, `layer` its true range (for reference), and `label` what the row shows ("{label} deep"). To show the true depths, set `label` to the layer, e.g. `"10–40 cm"`.
- `soilTemperature.similarWithinC`: under this spread (°C), "Similar at all depths".
- `rain.littleOrNoneBelowMm`: a week under this is "Little or no rain expected" (1).
- `rain.wetDayFromMm`, `rain.secondDayShare`: a day needs 1 mm to be named among the wettest. The second-wettest is named too when it has at least half the wettest day's rain.
- `humidity.dryBelow`, `humidity.humidFrom`: weekly mean relative humidity. Below 40% is Dry, from 70% Humid, and in between Comfortable.

### Environment

```env
EXPO_PUBLIC_AGROMET_PROVIDER='yr'
# Unset: the forecast API and its fallback.
EXPO_PUBLIC_AGROMET_API_URL=''
EXPO_PUBLIC_AGROMET_FALLBACK_API_URL=''
EXPO_PUBLIC_SEASONAL_FORECAST_URL='https://www.meteo.go.tz/publications/seasonal-weather-forecast'
EXPO_PUBLIC_AGROMET_BULLETINS_URL='https://www.meteo.go.tz/publications/agrometeorological-bulletins'
```

All of these are optional. The values above are the defaults. The Open-Meteo settings (`EXPO_PUBLIC_OPEN_METEO_API_URL`, `EXPO_PUBLIC_OPEN_METEO_API_KEY`) and the old `EXPO_PUBLIC_OPEN_METEO_SOIL_*_VAR`, `EXPO_PUBLIC_SOIL_MOISTURE_*` and `EXPO_PUBLIC_SOIL_TEMPERATURE_*` variables are no longer read.

---

## Sparse Forecast

One optional flag says whether the forecast is too sparse for an hour-by-hour view, i.e. whether its steps are 2 hours or more apart. It takes `'true'` or `'false'`; any other value keeps the default.

```env
EXPO_PUBLIC_SPARSE_FORECAST='true'
```

Set it to match the forecast source: `'true'` for a 3-hourly WRF run, `'false'` for an hourly source such as MET's Locationforecast. It chooses the pages, and how the forecast's readings are grouped. With `'false'` everything works on the provider's own readings, as before.

| | `'true'` (default) | `'false'` |
|---|---|---|
| Today, below the day parts | The sunrise/sunset card | "Today, hour by hour": the next five hours, tapping through to the hourly forecast (phone layout only) |
| Tapping a day in Five Days | The day-detail screen | The hourly table |

### Six-hour blocks

With `'true'`, each day's readings are grouped into local six-hour blocks, 00–06, 06–12, 12–18 and 18–24 in `EXPO_PUBLIC_APP_TIMEZONE`, and the sparse pages (Today, the day-detail screen, At sea) work on the blocks. A reading belongs to the block its time falls in. For each block ([lib/forecast/providers/yr-forecast.provider.ts](../lib/forecast/providers/yr-forecast.provider.ts), `toSixHourBlocks`):

| Value | From the block's readings |
|---|---|
| Temperature | the average |
| Wind speed | the average; the highest is kept as well, for At sea's wind advice |
| Wind direction | the most common 8-point compass sector (N, NE, …), shown as its centre; a tie goes to the stronger wind, then the earlier reading |
| Gusts | the highest |
| Symbol | `next_6_hours` of the 6-hour period nearest the block (below): the model's own six-hour summary |
| Rain | `next_6_hours` amount of that same period |

The period nearest the block is the one that overlaps it the most. When a reading starts at the block's start, that's its period, exactly the block's six hours: always the case for a 3-hourly WRF run in a UTC+3 deployment. When readings fall elsewhere, the block gets the period that overlaps it most, so its symbol and rain partly describe hours outside the block:

| Readings | Block 06–12 gets | Inside the block |
|---|---|---|
| On the block starts (WRF in UTC+3) | 06–12 | all 6 hours |
| An hour off (3-hourly UTC in UTC+2: 02, 05, 08 …) | 05–11 | 5 hours |
| Two hours off (6-hourly UTC in UTC+2: 02, 08, 14, 20) | 08–14 | 4 hours |
| Three hours off (MET's 6-hourly range in Tanzania: 03, 09, 15, 21) | 03–09 | 3 hours |

A tie goes to the earlier period, so with readings three hours off each block gets the period starting three hours before it, and no period's rain is counted for two blocks. The search crosses midnight (a 21:00–03:00 period can serve the next day's 00–06 block). A block that no period overlaps has no symbol and no rain; development builds warn.

The day's high and low (Five Days, the day-detail summary) and its top wind still come from the raw readings, as does the day's symbol in Five Days. On Today, blocks that have ended are left out, the current block is shown whole, and the Night part is tonight: the 00–06 block after the evening (the first block of tomorrow), so it shows all day.

The day-detail screen shows a summary card (the day's temperature range from the raw readings, symbol and a plain line), then the day parts, following the day's steps, which in this mode are its six-hour blocks: Night 00–06, Morning 06–12, Afternoon 12–18, Evening 18–24. Each part shows its block's average temperature and its condition in words, with no rain amount. There is no hour-by-hour breakdown: the day parts are the breakdown.

| Steps that day | Day parts | Note |
|---|---|---|
| Blocks spread across the day | Night, Morning, Afternoon, Evening | — |
| Blocks 12 hours apart (a 12-hourly source) | Day and Night | "Less detail is available this far ahead." |
| One block | none; the summary shows the day's range, or the one value and its period when the day had one reading | "Only one forecast time is available for this day." |

A day that mixes step lengths is treated as its longest step. Each part uses only the steps that start inside its own window. The rules are in [lib/forecast/day-detail.ts](../lib/forecast/day-detail.ts).

This is a build-time value: rebuild or restart the bundler (`npx expo start --clear`) after changing it. It replaces `EXPO_PUBLIC_SHOW_TODAY_HOURLY_SUMMARY` and `EXPO_PUBLIC_SHOW_TODAY_WIND_AND_SUN`, which are no longer read; development builds warn if either is still set.

---

## Sunrise and Sunset

The sun card ([components/SunTimesCard.tsx](../components/SunTimesCard.tsx)), shared by Today, At sea and For farming, shows "Sun up", "Sun down" and the hours of daylight. The times come from MET Norway's [Sunrise 3.0 API](https://api.met.no/weatherapi/sunrise/3.0/documentation) through [lib/sun/sunrise.ts](../lib/sun/sunrise.ts). They are never calculated on the device.

```env
EXPO_PUBLIC_SUNRISE_API_URL='https://api.met.no/weatherapi/sunrise/3.0'
```

- Requests send `EXPO_PUBLIC_APP_USER_AGENT`. MET refuses requests without one.
- Responses are cached per place and date until their `Expires` time, then checked again with `If-Modified-Since`. The cache is also what's shown offline.
- When there's no network and nothing cached for today, the card is hidden.
- The service can be self-hosted, so a deployment can point the URL at its own instance.

---

## In-app Review Prompt

The app occasionally asks users to rate it, using the platform's native review prompt ([expo-store-review](https://docs.expo.dev/versions/latest/sdk/storereview/)). The logic lives in [lib/review/](lib/review/); the rules are in [lib/review/policy.ts](lib/review/policy.ts).

### When the app asks

All of these must hold, checked a few seconds after Today shows a freshly loaded forecast:

- The app was first opened at least `EXPO_PUBLIC_REVIEW_MIN_DAYS_SINCE_INSTALL` days ago, and has been opened on at least `EXPO_PUBLIC_REVIEW_MIN_DAYS_USED` distinct days.
- The forecast just loaded successfully (not an error or a stale cached copy, which also means the device is online).
- **No warning is active for the user's location.**
- It hasn't asked in this app version, hasn't asked in the last `EXPO_PUBLIC_REVIEW_MIN_DAYS_BETWEEN_PROMPTS` days, and has asked fewer than `EXPO_PUBLIC_REVIEW_MAX_PROMPTS` times in total.
- At most one attempt per session.

The OS then decides whether the prompt actually appears (iOS shows it at most 3 times a year; Android has its own quota), and never reports back whether it did. The app never asks a question before the prompt — both Apple and Google prohibit that.

```env
EXPO_PUBLIC_REVIEW_MIN_DAYS_USED=5
EXPO_PUBLIC_REVIEW_MIN_DAYS_SINCE_INSTALL=7
EXPO_PUBLIC_REVIEW_MIN_DAYS_BETWEEN_PROMPTS=90
EXPO_PUBLIC_REVIEW_MAX_PROMPTS=3
```

All optional; the values above are the defaults.

### "Rate this app" in Settings

Settings › About shows a **Rate this app** row that opens the store's review page, once the store links are set in `app.json`:

```json
{
  "expo": {
    "ios": { "appStoreUrl": "https://apps.apple.com/app/id<APP_STORE_ID>" },
    "android": { "playStoreUrl": "https://play.google.com/store/apps/details?id=<PACKAGE_NAME>" }
  }
}
```

Without them the row is hidden (the automatic prompt doesn't need them).

### Testing

`expo-store-review` is a native module: rebuild the development client after pulling this change.

1. **Rules:** `npx jest lib/review` covers every condition.
2. **Timing, in a development build:** set `EXPO_PUBLIC_REVIEW_DEBUG=true` and the thresholds to `0` in `.env`, restart Metro, and open Today. Instead of the real prompt you get an alert when all conditions are met; skipped checks are logged as `[review] not asking: …`. **Settings › Reset review prompt (dev)** clears the counters. `EXPO_PUBLIC_REVIEW_DEBUG` is ignored in release builds.
3. **Real prompt, iOS:** with debug off and thresholds at `0`, a development build always shows the prompt (submitting is disabled). TestFlight builds never show it — that's expected.
4. **Real prompt, Android:** the prompt only appears when the app is installed from Google Play — use internal app sharing or an internal testing track, signed in with a tester account that hasn't already reviewed the app. Development builds and sideloaded APKs silently show nothing.

---

## Default Locations (No-Permission Screen)

When the app has not been granted location permission, it displays the **No Location** screen ([app/NoLocation.tsx](app/NoLocation.tsx)). This screen shows a list of pre-configured cities that the user can tap to load a forecast without needing device location access.

The list of cities is read from [assets/cities.json](assets/cities.json). No code changes are required to update the list — only the JSON file needs to be edited.

### City object structure

Each entry in `cities.json` must have the following fields:

```json
{
  "name": "City Name",
  "lat": 0.000,
  "lon": 0.000
}
```

| Field  | Type   | Description                        |
|--------|--------|------------------------------------|
| `name` | string | Display name shown on the screen   |
| `lat`  | number | Latitude in decimal degrees        |
| `lon`  | number | Longitude in decimal degrees       |

### How to update the default cities

Open [assets/cities.json](assets/cities.json) and replace or extend the array:

```json
[
  {
    "name": "Addis Ababa",
    "lat": 9.03,
    "lon": 38.74
  },
  {
    "name": "Nairobi",
    "lat": -1.286,
    "lon": 36.817
  }
]
```

Changes take effect on the next app build. No environment variables or code changes are needed.

### Recommended setup flow

For a new deployment:

1. Open [assets/cities.json](assets/cities.json).
2. Replace the existing entries with cities that are relevant to the deployment region.
3. Confirm that each city has a valid `lat` / `lon` pair (decimal degrees).
4. Rebuild the app. The No Location screen will show the updated list.

---

## Country Bounding Box

The app uses a bounding box to determine whether a device location falls within the deployment country. If the location is outside the box, the place-snapping feature ([lib/geo/places.ts](lib/geo/places.ts)) is skipped and no nearest place is returned.

The bounding box is configured via a single environment variable:

```env
EXPO_PUBLIC_APP_COUNTRY_BBOX=lon_min,lat_min,lon_max,lat_max
```

The value is a comma-separated string of four decimal-degree values in the order: minimum longitude, minimum latitude, maximum longitude, maximum latitude. This matches the standard bounding box convention (lower-left corner followed by upper-right corner).

#### Example — Kenya

```env
EXPO_PUBLIC_APP_COUNTRY_BBOX=33.9098987609,-4.67677,41.899578,-0.202
```

#### Example — Malawi

```env
EXPO_PUBLIC_APP_COUNTRY_BBOX=32.6881653175,-16.8012997372,35.7719047381,-9.23059905359
```

Bounding boxes for any country can be obtained from [boundingbox.klokantech.com](https://boundingbox.klokantech.com) or the GeoNames dataset. Use the CSV export format, which produces values in the same order expected here.

---

## Location Data

The app uses location data for two purposes:

- **Place snapping** — when the device reports a GPS coordinate, the app resolves it to the nearest named place. This uses [assets/geonames.json](assets/geonames.json).
- **Location search / autocomplete** — the search bar lets users type a place name and pick from matching results. This uses [lib/autocomplete/dataset.json](lib/autocomplete/dataset.json) and [lib/autocomplete/trie.json](lib/autocomplete/trie.json).

Both are generated from a [GeoNames](https://www.geonames.org) country dump using the script at [lib/geo/convert-geonames.ts](lib/geo/convert-geonames.ts).

### Default behaviour

By default the app is configured for **Ethiopia**. The following files are pre-generated and bundled:

| File | Purpose |
|------|---------|
| `assets/geonames.json` | Full place list used for GPS snapping |
| `lib/autocomplete/dataset.json` | Simplified `{ id, title, region }` records for search |
| `lib/autocomplete/trie.json` | Serialized trie for fast prefix search |

These files are generated from the GeoNames source files bundled at [lib/geo/ET.txt](lib/geo/ET.txt), [lib/geo/admin1CodesASCII.txt](lib/geo/admin1CodesASCII.txt), and [lib/geo/admin2Codes.txt](lib/geo/admin2Codes.txt). No action is needed to use the Ethiopia defaults.

### Configuring location data for a different country

#### 1. Download GeoNames source files

Go to [download.geonames.org/export/dump](https://download.geonames.org/export/dump/) and download:

- **`<CC>.zip`** — the country dump for your country code (e.g. `KE.zip` for Kenya, `MW.zip` for Malawi). Extract the `.txt` file inside.
- **`admin1CodesASCII.txt`** — first-order administrative division names (global, one file covers all countries).
- **`admin2Codes.txt`** — second-order administrative division names (global).

Place the files anywhere accessible; the script accepts paths as arguments.

#### 2. Run the conversion script

```bash
npx tsx lib/geo/convert-geonames.ts <country.txt> \
  --admin1 <path/to/admin1CodesASCII.txt> \
  --admin2 <path/to/admin2Codes.txt> \
  --feature-class P
```

`--feature-class P` restricts output to populated places, which is the recommended setting for weather apps. Omit it to include all GeoNames feature classes.

The script writes all three output files automatically:

| Output | Path |
|--------|------|
| Full place list | `assets/geonames.json` |
| Autocomplete dataset | `lib/autocomplete/dataset.json` |
| Autocomplete trie | `lib/autocomplete/trie.json` |

#### Example — Kenya

```bash
npx tsx lib/geo/convert-geonames.ts KE.txt \
  --admin1 admin1CodesASCII.txt \
  --admin2 admin2Codes.txt \
  --feature-class P
```

#### Available options

| Option | Default | Description |
|--------|---------|-------------|
| `[input]` | `lib/geo/ET.txt` | GeoNames country dump `.txt` file |
| `--admin1 <file>` | `lib/geo/admin1CodesASCII.txt` | Admin level 1 names file |
| `--admin2 <file>` | `lib/geo/admin2Codes.txt` | Admin level 2 names file |
| `--feature-class <list>` | all classes | Comma-separated GeoNames feature classes, e.g. `P,T,H` |
| `--output <file>` | `assets/geonames.json` | Destination for the full place list |

Run with `--help` to see all options.

#### 3. Update the country bounding box

After regenerating the location data, update `EXPO_PUBLIC_APP_COUNTRY_BBOX` to match the new country. See [Country Bounding Box](#country-bounding-box) above.

### Recommended setup flow

For a new deployment:

1. Download `<CC>.txt`, `admin1CodesASCII.txt`, and `admin2Codes.txt` from GeoNames.
2. Run the conversion script with `--feature-class P` and your country file.
3. Verify the output: `assets/geonames.json` should contain the expected places.
4. Update `EXPO_PUBLIC_APP_COUNTRY_BBOX` to the new country's bounding box.
5. Rebuild the app.


## Exact GPS location forecasts

GPS forecasts always use the device coordinates.
Coverage uses `EXPO_PUBLIC_APP_COUNTRY_BBOX` (west,south,east,north, inclusive).
Missing or invalid coverage rejects GPS rather than querying an unsupported point.
The two optional thresholds are `EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM` (1)
and `EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM` (5). Both must be nonnegative
and the first must not exceed the second. Invalid values use defaults.
The bundled GeoNames index supplies the nearest place offline: within the
first threshold use its name; within the second use a localized "Near" label;
otherwise use localized "Current Location". The stored coordinates remain
the actual GPS fix and drive the existing forecast request. Manual search
still uses the selected indexed place and its coordinates.
