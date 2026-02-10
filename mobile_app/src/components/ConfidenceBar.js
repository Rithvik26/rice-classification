import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

/**
 * Horizontal bar chart row showing class name and probability.
 */
export default function ConfidenceBar({ name, probability, isTop }) {
  const pct = (probability * 100).toFixed(1);
  const barWidth = `${Math.max(probability * 100, 2)}%`;

  return (
    <View style={styles.row}>
      <Text style={[styles.label, isTop && styles.labelTop]}>{name}</Text>
      <View style={styles.barContainer}>
        <View
          style={[
            styles.bar,
            { width: barWidth },
            isTop ? styles.barTop : styles.barOther,
          ]}
        />
      </View>
      <Text style={[styles.pct, isTop && styles.pctTop]}>{pct}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: {
    width: 90,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  labelTop: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  barContainer: {
    flex: 1,
    height: 20,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 10,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  bar: {
    height: '100%',
    borderRadius: 10,
  },
  barTop: {
    backgroundColor: COLORS.primary,
  },
  barOther: {
    backgroundColor: COLORS.earthLight,
  },
  pct: {
    width: 52,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'right',
  },
  pctTop: {
    fontWeight: '700',
    color: COLORS.primary,
  },
});
