import React, { JSX, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

import { DepthReading, temperatureObservation } from './observations';
import { ThemeColors, Fonts, Radius, shadow, Spacing, touchTarget } from '@/lib/theme';
import { useTheme } from '@/lib/hooks/use-theme';
import { useUnits } from '@/lib/hooks/use-units';

type SoilTemperatureCardProps = {
  // The depths that have a value, top first; the card is left out when none do.
  readings: DepthReading[];
};

// Darker with depth: theme tokens soilLayer1..3 (deeper rows reuse the last).
const LAYER_TOKENS: (keyof ThemeColors)[] = ['soilLayer1', 'soilLayer2', 'soilLayer3'];

// "Soil temperature": the week's average at each depth as stacked soil
// layers, in the user's units, and one line on how it changes with depth.
function SoilTemperatureCard({ readings }: SoilTemperatureCardProps): JSX.Element | null {
  const { t } = useTranslation();
  const units = useUnits();
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (!readings.length) return null;

  const observation = temperatureObservation(readings);

  return (
    <View style={styles.card} testID="soil-temperature-card">
      <View style={styles.labelRow}>
        <Icon source="thermometer" size={24} color={colors.primary} />
        <Text style={styles.label} accessibilityRole="header">{t('farming.temperature.label')}</Text>
      </View>
      <Text style={styles.subtitle}>{t('farming.temperature.subtitle')}</Text>

      <View style={styles.layers}>
        {readings.map((reading, i) => {
          const depth = t('farming.temperature.depth', { depth: reading.label });
          return (
            <View
              key={reading.depthCm}
              style={[styles.layer, { backgroundColor: colors[LAYER_TOKENS[Math.min(i, LAYER_TOKENS.length - 1)]] }]}
              accessible={true}
              accessibilityLabel={`${depth}, ${units.tempSpoken(reading.celsius)}`}
              testID={`soil-depth-${reading.depthCm}`}
            >
              <Text style={styles.depth}>{depth}</Text>
              <Text style={styles.value}>{`${units.tempValue(reading.celsius)}°`}</Text>
            </View>
          );
        })}
      </View>

      {observation && (
        <Text style={styles.observation}>
          {t(`farming.temperature.observation.${observation.key}`, 'depth' in observation ? { depth: observation.depth } : undefined)}
        </Text>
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
  label: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: Fonts.sans.bold,
    color: colors.textStrong,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
    marginTop: Spacing.xs,
  },
  layers: {
    marginTop: Spacing.md,
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  layer: {
    minHeight: touchTarget.nav, // 48
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  depth: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: Fonts.sans.medium,
    color: colors.soilLayerText,
  },
  value: {
    fontSize: 20,
    fontFamily: Fonts.sans.bold,
    color: colors.soilLayerText,
  },
  observation: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
    color: colors.text,
    marginTop: Spacing.md,
  },
});

export default SoilTemperatureCard;
