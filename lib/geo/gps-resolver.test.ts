import { distanceKm, namingThresholds, parseCoverage, withinCoverage } from './gps-policy';
import { resolveGpsPlace } from './gps-resolver';

const point = { lat: 0, long: 0 };
const thresholds = { place: 1, near: 5 };
const labels = { current: 'Current Location', near: (name: string) => 'Near ' + name };
const at = (km: number) => ({ name: 'Town', latitude: km / 6371 * 180 / Math.PI, longitude: 0 });

test.each([[0, 'Town'], [0.99, 'Town'], [1.01, 'Near Town'], [4.99, 'Near Town'], [5.01, 'Current Location']])(
  'names a GPS point %s km away without snapping', (km, name) => {
    expect(resolveGpsPlace(point, [at(km)], thresholds, labels)).toEqual({ name, latitude: 0, longitude: 0 });
  },
);
test('chooses the nearest place, and handles an empty index', () => {
  expect(resolveGpsPlace(point, [at(10), at(0.5)], thresholds, labels).name).toBe('Town');
  expect(resolveGpsPlace(point, [], thresholds, labels).name).toBe('Current Location');
});
test('uses custom thresholds and validates configuration', () => {
  expect(namingThresholds('2', '8')).toEqual({ place: 2, near: 8 });
  expect(namingThresholds('8', '2')).toEqual(thresholds);
  expect(namingThresholds('junk', '-1')).toEqual(thresholds);
  expect(resolveGpsPlace(point, [at(1.5)], { place: 2, near: 8 }, labels).name).toBe('Town');
  expect(distanceKm(point, point)).toBe(0);
});
test('validates the bounding box including its edges', () => {
  const bbox = parseCoverage('33,3.4,47.98,14.89');
  expect(withinCoverage({ lat: 3.4, long: 33 }, bbox)).toBe(true);
  expect(withinCoverage({ lat: 3.39, long: 33 }, bbox)).toBe(false);
  expect(withinCoverage({ lat: NaN, long: 33 }, bbox)).toBe(false);
  expect(parseCoverage('33,,47,15')).toBeUndefined();
  expect(parseCoverage('47,3,33,15')).toBeUndefined();
  expect(withinCoverage(point, undefined)).toBe(false);
});
