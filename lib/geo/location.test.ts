import * as ExpoLocation from 'expo-location';
import { placeByCurrentLocation } from './location';
import { useLocationStore } from '@/lib/store/location.store';

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  LocationAccuracy: { Highest: 6 },
}));
jest.mock('@/config', () => ({
  GPS_COVERAGE: [33, 3, 48, 15],
  GPS_NAMING_THRESHOLDS: { place: 1, near: 5 },
}));
jest.mock('@/assets/geonames.json', () => [{ name: 'Town', latitude: 9, longitude: 38 }]);
jest.mock('@/lib/localization/i18n', () => ({
  __esModule: true,
  default: { t: (key: string, options?: { name: string }) => options ? 'Near ' + options.name : 'Current Location' },
}));
jest.mock('@/lib/storage', () => {
  const values = new Map<string, string>();
  return { jsonStorage: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } };
});

const permission = ExpoLocation.requestForegroundPermissionsAsync as jest.Mock;
const position = ExpoLocation.getCurrentPositionAsync as jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(jest.requireMock('@/config'), { GPS_COVERAGE: [33, 3, 48, 15] });
  permission.mockResolvedValue({ status: 'granted' });
  position.mockResolvedValue({ coords: { latitude: 9.02, longitude: 38 } });
  process.env.EXPO_PUBLIC_APP_COUNTRY_BBOX = '33,3,48,15';
  useLocationStore.setState({ name: '', lat: undefined, lon: undefined, label: undefined, loading: false, error: undefined });
});

test('denial does not query coordinates', async () => {
  permission.mockResolvedValue({ status: 'denied' });
  await expect(placeByCurrentLocation()).rejects.toMatchObject({ key: 'places.locationError.permission' });
  expect(position).not.toHaveBeenCalled();
});
test('rejects an out-of-coverage position', async () => {
  position.mockResolvedValue({ coords: { latitude: 0, longitude: 38 } });
  await expect(placeByCurrentLocation()).rejects.toMatchObject({ key: 'places.locationError.coverage' });
});
test('persists the actual GPS point, including across rehydration', async () => {
  await useLocationStore.getState().getPreciseLocation();
  const expected = { name: 'Near Town', lat: 9.02, lon: 38, label: { kind: 'near', name: 'Town' } };
  expect(useLocationStore.getState()).toMatchObject(expected);
  const persisted = await useLocationStore.persist.getOptions().storage!.getItem('location-store');
  expect(persisted?.state).toEqual(expected);
  useLocationStore.setState({ name: "Temporary", lat: 0, lon: 0 });
  await useLocationStore.persist.getOptions().storage!.setItem("location-store", persisted!);
  await useLocationStore.persist.rehydrate();
  expect(useLocationStore.getState()).toMatchObject(expected);
});
test('manual place selection retains indexed coordinates and never queries GPS', () => {
  useLocationStore.getState().setLocation({ name: 'Town', lat: 9, lon: 38 });
  expect(useLocationStore.getState()).toMatchObject({ name: 'Town', lat: 9, lon: 38 });
  expect(permission).not.toHaveBeenCalled();
  expect(position).not.toHaveBeenCalled();
});

test('an unsuccessful GPS attempt leaves a manually selected location intact', async () => {
  useLocationStore.getState().setLocation({ name: 'Manual', lat: 9, lon: 38 });
  permission.mockResolvedValue({ status: 'denied' });
  await useLocationStore.getState().getPreciseLocation();
  expect(useLocationStore.getState()).toMatchObject({
    name: 'Manual', lat: 9, lon: 38, loading: false, error: 'places.locationError.permission',
  });
});

test('missing or invalid coverage retains the selected location', async () => {
  Object.assign(jest.requireMock('@/config'), { GPS_COVERAGE: undefined });
  useLocationStore.getState().setLocation({ name: 'Manual', lat: 9, lon: 38 });
  await useLocationStore.getState().getPreciseLocation();
  expect(useLocationStore.getState()).toMatchObject({
    name: 'Manual', lat: 9, lon: 38, loading: false, error: 'places.locationError.coverage',
  });
});

test('nearby indexed place supplies only the name, including within the first threshold', async () => {
  position.mockResolvedValue({ coords: { latitude: 9.000123, longitude: 38.000456 } });
  await expect(placeByCurrentLocation()).resolves.toEqual({
    name: 'Town', latitude: 9.000123, longitude: 38.000456, label: { kind: 'place', name: 'Town' },
  });
});
