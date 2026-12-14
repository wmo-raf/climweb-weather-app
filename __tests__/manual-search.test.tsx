import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Search } from '@/components/Search';
import { AutocompleteDropdown } from '@/lib/autocomplete';
import { placeByCurrentLocation } from '@/lib/geo/location';

jest.mock('@/lib/autocomplete', () => ({ AutocompleteDropdown: () => null }));
jest.mock('@/assets/geonames.json', () => [{ name: 'Indexed town', latitude: 9, longitude: 38, admin1: 'Region' }]);
jest.mock('@/lib/geo/location', () => ({ placeByCurrentLocation: jest.fn(), locationErrorKey: jest.fn() }));
jest.mock('@/lib/hooks/use-theme', () => ({ useTheme: () => require('@/lib/theme').Colors.light }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-paper', () => {
  const Dialog = Object.assign(() => null, { Title: () => null, Content: () => null, Actions: () => null });
  return { Dialog, Portal: () => null, Button: () => null, Text: () => null, Icon: () => null };
});

test('manual autocomplete selection passes the original indexed place unchanged', () => {
  const select = jest.fn();
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => { renderer = TestRenderer.create(<Search location="" setLocation={select} />); });
  const dropdown = renderer.root.findByType(AutocompleteDropdown);
  expect(dropdown.props.useFilter).toBe(true);
  act(() => dropdown.props.onSelectItem({ id: 0, title: 'Indexed town' }));
  expect(select).toHaveBeenCalledWith({ name: 'Indexed town', latitude: 9, longitude: 38, admin1: 'Region' });
  expect(placeByCurrentLocation).not.toHaveBeenCalled();
  act(() => renderer.unmount());
});
