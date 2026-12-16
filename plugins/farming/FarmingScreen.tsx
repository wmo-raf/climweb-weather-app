import React, { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { DateTime } from 'luxon';
import { useRouter, Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import AppBar from '@/components/AppBar';
import ReadMoreCard from '@/components/ReadMoreCard';
import SoilMoistureCard from './SoilMoistureCard';
import SoilTemperatureCard from './SoilTemperatureCard';
import WeekAheadCard from './WeekAheadCard';
import StatusCard from '@/components/StatusCard';
import SunTimesCard from '@/components/SunTimesCard';

import { NAME_OF_THE_NHMS } from '@/config';
import { AGROMET_BULLETINS_URL, SEASONAL_FORECAST_URL } from './settings';
import { useBreakpoint } from '@/lib/hooks/breakpoint.hook';
import { useAgrometWeekQuery } from './agromet.hook';
import { useTheme } from '@/lib/hooks/use-theme';
import { SCREENS } from '@/lib/layout/constants';
import { depthReadings } from './observations';
import { useLocationName } from '@/lib/hooks/location-name.hook';
import { useLocationStore } from '@/lib/store/location.store';
import { ThemeColors, Fonts, navRailWidth, Spacing } from '@/lib/theme';

// "For farming" — the week's soil moisture, soil temperature by depth, rain
// and humidity, and today's sun times, for the selected place. Observations
// only, no advice. Opened from More conditions, inside the More tab's stack.
// A card or row hides when its value is missing or the source fails.
export default function FarmingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const isXL = useBreakpoint() === 'xl';

  const location = useLocationName();
  const lat = useLocationStore(s => s.lat);
  const lon = useLocationStore(s => s.lon);
  const { data: week, isLoading, dataUpdatedAt } = useAgrometWeekQuery(lat, lon);

  const hasPlace = lat !== undefined && lon !== undefined;
  const readings = depthReadings(week?.soilTempWeekAvg ?? {});
  const hasData = week !== undefined;

  const readMoreLinks = [
    { icon: 'calendar-month', label: t('farming.readMore.seasonalForecast'), url: SEASONAL_FORECAST_URL },
    { icon: 'file-document-outline', label: t('farming.readMore.agrometBulletins'), url: AGROMET_BULLETINS_URL },
  ];

  return (
    // No bottom edge: the tab bar already pads for the home indicator.
    <SafeAreaView style={[styles.wrapper, isXL && styles.xlPadding]} edges={['top', 'left', 'right']}>
      <AppBar location={t('farming.title')} subtitle={location} backLabel={t('More conditions')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.cards}>
          {!hasPlace && (
            <StatusCard
              icon="map-marker-off-outline"
              title={t('location.notSet.title')}
              text={t('location.notSet.text')}
              actionLabel={t('location.notSet.action')}
              onRetry={() => router.push(SCREENS.Search.toString() as Href)}
            />
          )}
          {hasPlace && isLoading && (
            <View style={styles.loader}>
              <ActivityIndicator animating={true} color={colors.primary} size="large" />
            </View>
          )}
          <SoilMoistureCard percent={week?.soilMoistureWeekAvg} />
          <SoilTemperatureCard readings={readings} />
          {week && <WeekAheadCard week={week} />}
          {hasPlace && <SunTimesCard lat={lat} lon={lon} />}
          <ReadMoreCard title={t('readMore.title', { name: NAME_OF_THE_NHMS })} links={readMoreLinks} />
        </View>
        {hasData && !!dataUpdatedAt && (
          <Text style={styles.updated}>
            {t('common.updated', { time: DateTime.fromMillis(dataUpdatedAt).toFormat('yyyy-MM-dd HH:mm') })}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.bgAlt,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  cards: {
    gap: 10,
  },
  loader: {
    marginVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  // textSubtle, not textMuted: the footer still needs 4.5:1 contrast.
  updated: {
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  xlPadding: {
    paddingLeft: navRailWidth,
  },
});
