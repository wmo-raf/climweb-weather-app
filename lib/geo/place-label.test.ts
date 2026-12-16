import { localizedPlaceName, displayLocationName } from './place-label';
import { resolveGpsPlace } from './gps-resolver';
const place = { name: 'Awash', names: { am: 'አዋሽ', om: 'Awaash' }, latitude: 9, longitude: 38 };
const translate = (key: string, options?: { name: string }) => options ? 'Near ' + options.name : 'Current Location';
test('uses the selected language and canonical fallback', () => {
  expect(localizedPlaceName(place, 'am')).toBe('አዋሽ');
  expect(localizedPlaceName(place, 'om-ET')).toBe('Awaash');
  expect(localizedPlaceName(place, 'sw')).toBe('Awash');
});
test('relabels GPS selections without changing the forecast coordinates', () => {
  const gps = resolveGpsPlace({ lat: 9.02, long: 38 }, { place, distanceKm: 2 }, { place: 1, near: 5 }, { current: 'Current Location', near: name => 'Near ' + name });
  expect(displayLocationName(gps.name, gps.label, 'om', translate)).toBe('Near Awaash');
  expect(displayLocationName(gps.name, gps.label, 'am', translate)).toBe('Near አዋሽ');
  expect([gps.latitude, gps.longitude]).toEqual([9.02, 38]);
});
