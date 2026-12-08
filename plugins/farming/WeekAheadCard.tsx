import React, { JSX, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';

import { AgrometWeek } from './agromet';
import { humidityBand, rainObservation, weekRange } from './observations';
import { WEEKDAY_LABEL_KEYS } from '@/lib/forecast/day-parts';
import { convertPrecipitation, PRECIPITATION_SYMBOLS, PrecipitationUnit } from '@/lib/units';
import { ThemeColors, Fonts, Radius, shadow, Spacing } from '@/lib/theme';
import { useTheme } from '@/lib/hooks/use-theme';
import { useUnits } from '@/lib/hooks/use-units';

type WeekAheadCardProps = {
  week: AgrometWeek;
};

// A week's rain to the nearest mm (two decimals' worth of inches would be
// false precision too).
const weekRain = (mm: number, unit: PrecipitationUnit) => {
  const value = convertPrecipitation(mm, unit);
  return { text: `${unit === 'in' ? value.toFixed(1) : Math.round(value)} ${PRECIPITATION_SYMBOLS[unit]}`, count: unit === 'in' ? Number(value.toFixed(1)) : Math.round(value) };
};

// "The week ahead": the week's rain total with the wettest days named, and
// its average humidity in one word. No day-by-day list. A missing figure
// hides its section; with neither, the card is left out.
function WeekAheadCard({ week }: WeekAheadCardProps): JSX.Element | null {
  const { t } = useTranslation();
  const units = useUnits();
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const { rainWeekTotal: rain, humidityWeekAvg: humidity, period } = week;
  if (rain === undefined && humidity === undefined) return null;

  const dayName = (date: string) => t(WEEKDAY_LABEL_KEYS[DateTime.fromISO(date).weekday] ?? '');

  let rainLines: { big: string; spokenBig: string; line?: string } | undefined;
  if (rain !== undefined) {
    const observation = rainObservation(rain, week.rainDaily);
    if (observation.kind === 'littleOrNone') {
      const text = t('farming.week.rain.littleOrNone');
      rainLines = { big: text, spokenBig: text };
    } else {
      const amount = weekRain(rain, units.prefs.precipitation);
      const line = observation.kind === 'wettest'
        ? observation.dates.length === 1
          ? t('farming.week.rain.wettestOne', { day: dayName(observation.dates[0]) })
          : t('farming.week.rain.wettestTwo', { first: dayName(observation.dates[0]), second: dayName(observation.dates[1]) })
        : undefined;
      rainLines = {
        big: t('farming.week.rain.total', { amount: amount.text }),
        spokenBig: t('farming.week.rain.total', { amount: t(`units.spoken.${units.prefs.precipitation}`, { count: amount.count }) }),
        line,
      };
    }
  }

  const humidityValue = humidity !== undefined ? Math.round(humidity) : undefined;
  const humidityWord = humidity !== undefined ? t(`farming.week.humidity.bands.${humidityBand(humidity)}`) : undefined;

  return (
    <View style={styles.card} testID="week-ahead-card">
      <View style={styles.labelRow}>
        <Icon source="calendar-week" size={24} color={colors.primary} />
        <Text style={styles.title} accessibilityRole="header">{t('farming.week.title')}</Text>
      </View>
      {period && <Text style={styles.range}>{weekRange(t, period.start, period.end)}</Text>}

      {rainLines && (
        <View
          style={styles.section}
          accessible={true}
          accessibilityLabel={[t('farming.week.rain.label'), rainLines.spokenBig, rainLines.line].filter(Boolean).join('. ')}
          testID="week-rain"
        >
          <Text style={styles.sectionLabel}>{t('farming.week.rain.label')}</Text>
          <Text style={styles.big}>{rainLines.big}</Text>
          {rainLines.line && <Text style={styles.line}>{rainLines.line}</Text>}
        </View>
      )}

      {humidityValue !== undefined && (
        <View
          style={[styles.section, rainLines && styles.divider]}
          accessible={true}
          accessibilityLabel={`${t('farming.week.humidity.label')}. ${t('farming.week.humidity.value', { value: humidityValue })}. ${humidityWord}`}
          testID="week-humidity"
        >
          <Text style={styles.sectionLabel}>{t('farming.week.humidity.label')}</Text>
          <Text style={styles.big}>{t('farming.week.humidity.value', { value: humidityValue })}</Text>
          <Text style={styles.line}>{humidityWord}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    padding: Spacing.lg,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radius.large,
    ...shadow.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: Fonts.sans.bold,
    color: colors.textStrong,
  },
  range: {
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
    marginTop: Spacing.xs,
  },
  section: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: Fonts.sans.bold,
    color: colors.text,
  },
  big: {
    fontSize: 24,
    fontFamily: Fonts.sans.bold,
    color: colors.textStrong,
    marginTop: Spacing.xs,
  },
  line: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
    marginTop: Spacing.xs,
  },
});

export default WeekAheadCard;
