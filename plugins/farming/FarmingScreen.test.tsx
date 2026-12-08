import React from 'react';
import TestRenderer, { act, ReactTestInstance } from 'react-test-renderer';

import type { AgrometWeek } from './agromet';

// Kept out of app/ (here in the plugin) so expo-router doesn't treat it as a route.

const mockQuery: { data?: AgrometWeek; isLoading: boolean } = { isLoading: false };
const mockLanguage = { current: 'en' };

jest.mock('react-i18next', () => {
  const translate = (file: string) => (key: string, options: Record<string, unknown> = {}) => {
    const dict = require(`@/lib/localization/translations/${file}`).translations as Record<string, any>;
    const plural = typeof options.count === 'number' ? (options.count === 1 ? '_one' : '_other') : '';
    const lookup = (k: string) => (typeof dict[k] === 'string' ? dict[k] : k.split('.').reduce<any>((obj, p) => obj?.[p], dict));
    const value = lookup(key + plural) ?? lookup(key);
    return typeof value === 'string' ? value.replace(/{{(\w+)}}/g, (_: string, n: string) => String(options[n])) : key;
  };
  const files: Record<string, string> = { en: 'english.json', sw: 'swahili.json' };
  return {
    useTranslation: () => ({
      t: translate(files[mockLanguage.current]),
      i18n: { language: mockLanguage.current, getFixedT: (lng: string) => translate(files[lng]) },
    }),
  };
});
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useNavigation: () => ({ canGoBack: () => true, goBack: jest.fn(), addListener: () => () => {} }),
}));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), isLoaded: () => true }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/lib/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/lib/hooks/use-units', () => ({
  useUnits: () => ({
    prefs: { precipitation: 'mm' },
    tempValue: (v: number) => Math.round(v),
    tempSpoken: (v: number) => `${Math.round(v)} degrees Celsius`,
  }),
}));
jest.mock('@/lib/store/location.store', () => ({
  useLocationStore: (select: (s: object) => unknown) => select({ name: 'Morogoro', lat: -6.82, lon: 37.66 }),
}));
jest.mock('./agromet.hook', () => ({
  useAgrometWeekQuery: () => ({ ...mockQuery, dataUpdatedAt: mockQuery.data ? Date.now() : 0 }),
}));
jest.mock('@/components/SunTimesCard', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: () => <View testID="sun-times-card" /> };
});

// eslint-disable-next-line import/first
import FarmingScreen from './FarmingScreen';

const render = () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(<FarmingScreen /> as unknown as Parameters<typeof TestRenderer.create>[0]);
  });
  return renderer.root;
};

const host = (root: ReactTestInstance, testID: string) => root.findAll(n => n.props.testID === testID && typeof n.type === 'string');
const has = (root: ReactTestInstance, testID: string) => host(root, testID).length > 0;
const textOf = (node: ReactTestInstance): string =>
  node.children.map(c => (typeof c === 'string' ? c : textOf(c))).join('');
const pageText = (root: ReactTestInstance) => textOf(root);

const DAYS = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'];
const week = (over: Partial<AgrometWeek> = {}): AgrometWeek => ({
  period: { start: DAYS[0], end: DAYS[6] },
  soilMoistureWeekAvg: 45,
  soilTempWeekAvg: { 10: 31.2, 50: 29, 100: 27.4 },
  rainWeekTotal: 28,
  rainDaily: [0, 2, 10, 11, 3, 0, 2].map((mm, i) => ({ date: DAYS[i], mm })),
  humidityWeekAvg: 78,
  ...over,
});

beforeEach(() => { mockLanguage.current = 'en'; });

describe('For farming page', () => {
  test('a full week shows every card, in English with the Swahili band name', () => {
    mockQuery.data = week();
    const root = render();

    const moisture = host(root, 'soil-moisture-card')[0];
    expect(moisture.props.accessibilityLabel).toBe(
      'Soil moisture, weekly average, 45 percent, Moderate. On average this week, moisture is moderate: between slightly dry and slightly wet.');
    expect(textOf(moisture)).toContain('Moderate45% · Unyevunyevu Wastani');
    expect(textOf(moisture)).toContain('Extreme dry');

    expect(host(root, 'soil-depth-10')[0].props.accessibilityLabel).toBe('10 cm deep, 31 degrees Celsius');
    expect(host(root, 'soil-depth-100')[0].props.accessibilityLabel).toBe('100 cm deep, 27 degrees Celsius');
    expect(textOf(host(root, 'soil-temperature-card')[0])).toContain('Warmest near the surface, cooler deeper down.');

    const weekCard = textOf(host(root, 'week-ahead-card')[0]);
    expect(weekCard).toContain('Tue 1 – Mon 7 Dec');
    expect(weekCard).toContain('28 mm in total');
    expect(weekCard).toContain('Most falls Thursday and Friday.');
    expect(weekCard).toContain('78% on average');
    expect(weekCard).toContain('Humid');
    expect(host(root, 'week-rain')[0].props.accessibilityLabel).toBe('Rain this week. 28 millimetres in total. Most falls Thursday and Friday.');

    expect(has(root, 'sun-times-card')).toBe(true);
    expect(root.findAll(n => typeof n.type === 'string' && /^Updated /.test(textOf(n))).length).toBeGreaterThan(0);
  });

  test('in Swahili the headline is the Swahili band name and the subline the percentage', () => {
    mockLanguage.current = 'sw';
    mockQuery.data = week();
    const moisture = textOf(host(render(), 'soil-moisture-card')[0]);
    expect(moisture).toContain('Unyevunyevu Wastani45%');
    expect(moisture).not.toContain('45% ·');
  });

  test('a missing figure hides only its own card or row', () => {
    mockQuery.data = week({ soilMoistureWeekAvg: undefined });
    let root = render();
    expect(has(root, 'soil-moisture-card')).toBe(false);
    expect(has(root, 'soil-temperature-card')).toBe(true);

    mockQuery.data = week({ soilTempWeekAvg: { 10: 31, 100: 27 } });
    root = render();
    expect(has(root, 'soil-depth-10')).toBe(true);
    expect(has(root, 'soil-depth-50')).toBe(false);
    expect(has(root, 'soil-depth-100')).toBe(true);

    mockQuery.data = week({ soilTempWeekAvg: {} });
    expect(has(render(), 'soil-temperature-card')).toBe(false);

    mockQuery.data = week({ rainWeekTotal: undefined });
    root = render();
    expect(has(root, 'week-rain')).toBe(false);
    expect(has(root, 'week-humidity')).toBe(true);

    mockQuery.data = week({ rainWeekTotal: undefined, humidityWeekAvg: undefined });
    root = render();
    expect(has(root, 'week-ahead-card')).toBe(false);
    expect(pageText(root)).not.toMatch(/undefined|NaN/);
  });

  test('a dry week says little or no rain instead of a total', () => {
    mockQuery.data = week({ rainWeekTotal: 0.4, rainDaily: DAYS.map(date => ({ date, mm: 0 })) });
    const weekCard = textOf(host(render(), 'week-ahead-card')[0]);
    expect(weekCard).toContain('Little or no rain expected');
    expect(weekCard).not.toContain('in total');
    expect(weekCard).not.toContain('Most falls');
  });

  test('no advice, and Read more has exactly the two links', () => {
    mockQuery.data = week();
    const root = render();
    expect(pageText(root)).not.toMatch(/plant|sprout|sow|spray|field work|grain|seed/i);
    expect(root.findAll(n => typeof n.type === 'string' && textOf(n) === 'Read more from TMA').length).toBeGreaterThan(0);
    expect(root.findAll(n => n.props.accessibilityRole === 'link' && typeof n.type !== 'string', { deep: false }).map(n => n.props.accessibilityLabel))
      .toEqual(['Seasonal forecast', 'Agromet bulletins']);
  });

  test('with no data the page shows only the sun card and Read more', () => {
    mockQuery.data = undefined; // failed request, nothing cached
    const root = render();

    expect(has(root, 'soil-moisture-card')).toBe(false);
    expect(has(root, 'soil-temperature-card')).toBe(false);
    expect(has(root, 'week-ahead-card')).toBe(false);
    expect(has(root, 'sun-times-card')).toBe(true);
    expect(root.findAll(n => typeof n.type === 'string' && /^Updated /.test(textOf(n)))).toHaveLength(0);
  });
});
