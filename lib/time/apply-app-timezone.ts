// Imported first by app/_layout.tsx, so the app timezone is Luxon's default
// before any other module is evaluated (imports run before the importing
// module's own code).
import { applyAppTimezone } from './app-timezone';

applyAppTimezone();
