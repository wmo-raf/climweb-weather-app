import { Settings } from 'luxon';

// Tests run in a fixed app timezone, as the app does (lib/time/app-timezone.ts),
// whatever the machine's zone or the local .env says. A test for another
// deployment mocks APP_TIMEZONE and calls applyAppTimezone() itself.
export const TEST_APP_TIMEZONE = 'Africa/Dar_es_Salaam';

process.env.EXPO_PUBLIC_APP_TIMEZONE = TEST_APP_TIMEZONE;
Settings.defaultZone = TEST_APP_TIMEZONE;
