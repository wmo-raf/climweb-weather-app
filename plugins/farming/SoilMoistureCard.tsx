import React, { JSX, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

import { soilMoistureBand } from './observations';
import { FARMING_CONFIG } from './settings';
import { ThemeColors, Fonts, Radius, shadow, Spacing } from '@/lib/theme';
import { useTheme } from '@/lib/hooks/use-theme';

type SoilMoistureCardProps = {
  // Weekly average, in percent; the card is left out when there's none.
  percent?: number;
};

// Brown (extreme dry) to blue (saturated): theme tokens soilMoisture1..10.
const SEGMENT_TOKENS = Array.from({ length: 10 }, (_, i) => `soilMoisture${i + 1}` as keyof ThemeColors);

// "Soil moisture · weekly average": the band name as the headline, the value
// (and the band in config.json's second language) under it, a ten-segment
// scale with a marker at the value, and one observation line. All from
// soilMoistureBand, so they can't disagree.
function SoilMoistureCard({ percent }: SoilMoistureCardProps): JSX.Element | null {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (percent === undefined) return null;

  const { band, position, percent: clamped } = soilMoistureBand(percent);
  const bands = FARMING_CONFIG.soilMoisture.bands;
  const value = Math.round(clamped);
  const bandKey = `farming.moisture.bands.${band.key}`;
  const bandName = t(bandKey);

  // In English: "45% · Unyevunyevu Wastani"; in the second language itself,
  // the headline is already in it, so just "45%".
  const second = FARMING_CONFIG.soilMoisture.secondLanguage;
  const secondName = second && i18n?.language !== second && i18n?.getFixedT ? i18n.getFixedT(second)(bandKey) : undefined;
  const valueText = t('farming.moisture.value', { value });
  const subline = secondName ? `${valueText} · ${secondName}` : valueText;

  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`${t('farming.moisture.spoken', { value, band: bandName })}. ${t(`farming.moisture.observation.${band.key}`)}`}
      testID="soil-moisture-card"
    >
      <View style={styles.labelRow}>
        <Icon source="water" size={24} color={colors.primary} />
        <Text style={styles.label}>{t('farming.moisture.label')}</Text>
      </View>
      <Text style={styles.headline}>{bandName}</Text>
      <Text style={styles.subline}>{subline}</Text>

      <View style={styles.scale}>
        <View style={styles.markerRow}>
          <View style={[styles.marker, { left: `${position * 100}%` }]} testID="soil-moisture-marker">
            <Icon source="menu-down" size={28} color={colors.textStrong} />
          </View>
        </View>
        <View style={styles.track}>
          {bands.map((b, i) => (
            <View key={b.key} style={[styles.segment, { backgroundColor: colors[SEGMENT_TOKENS[Math.min(i, SEGMENT_TOKENS.length - 1)]] }]} />
          ))}
        </View>
        <View style={styles.scaleLabels}>
          <Text style={[styles.scaleLabel, styles.scaleStart]}>{t('farming.moisture.scale.dry')}</Text>
          <Text style={[styles.scaleLabel, styles.scaleMiddle]}>{t('farming.moisture.scale.middle')}</Text>
          <Text style={[styles.scaleLabel, styles.scaleEnd]}>{t('farming.moisture.scale.wet')}</Text>
        </View>
      </View>

      <Text style={styles.observation}>{t(`farming.moisture.observation.${band.key}`)}</Text>
    </View>
  );
}

const MARKER_SIZE = 28;

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  // Highlighted like Today's current-conditions card.
  card: {
    padding: Spacing.lg,
    backgroundColor: colors.bgTint,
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
  label: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: Fonts.sans.bold,
    color: colors.textStrong,
  },
  headline: {
    fontSize: 28,
    fontFamily: Fonts.sans.bold,
    color: colors.textStrong,
    marginTop: Spacing.md,
  },
  subline: {
    fontSize: 18,
    fontFamily: Fonts.sans.medium,
    color: colors.text,
    marginTop: Spacing.xs,
  },
  scale: {
    marginTop: Spacing.md,
  },
  // The marker hangs over the bar from here, centred on the value.
  markerRow: {
    height: MARKER_SIZE - 8,
  },
  marker: {
    position: 'absolute',
    top: -8,
    width: MARKER_SIZE,
    marginLeft: -MARKER_SIZE / 2,
    alignItems: 'center',
  },
  track: {
    flexDirection: 'row',
    gap: 2,
    height: 16,
    padding: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radius.small,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
  },
  scaleLabels: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  scaleLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
  },
  scaleStart: { textAlign: 'left' },
  scaleMiddle: { textAlign: 'center' },
  scaleEnd: { textAlign: 'right' },
  observation: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
    marginTop: Spacing.md,
  },
});

export default SoilMoistureCard;
