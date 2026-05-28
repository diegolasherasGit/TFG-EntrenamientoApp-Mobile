import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../constants/theme';

export type BarDatumWithMeta = { label: string; value: number; secondaryLabel?: string };

type Props = {
  data: BarDatumWithMeta[];
  color: string;
  theme: 'light' | 'dark';
  unit?: string;
  emptyMessage?: string;
};

/** Barras con texto auxiliar a la derecha (ej. "2/4" sesiones) */
export default function SimpleBarChartWithMeta({
  data,
  color,
  theme,
  unit = '',
  emptyMessage = 'Sin datos',
}: Props) {
  const styles = getStyles(theme);
  const max = Math.max(...data.map((d) => d.value), 1);

  if (!data.length) {
    return <Text style={styles.empty}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.container}>
      {data.map((item) => {
        const widthPct = max > 0 ? Math.max(4, (item.value / max) * 100) : 0;
        return (
          <View key={item.label} style={styles.row}>
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${widthPct}%`, backgroundColor: color }]} />
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.value}>
                {item.value}
                {unit}
              </Text>
              {item.secondaryLabel ? (
                <Text style={styles.secondary}>{item.secondaryLabel}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    container: { gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { width: 72, fontSize: 12, fontWeight: '600', color: Colors[theme].text },
    track: {
      flex: 1,
      height: 14,
      backgroundColor: Colors[theme].border,
      borderRadius: 7,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: 7 },
    metaCol: { width: 44, alignItems: 'flex-end' },
    value: { fontSize: 12, fontWeight: '700', color: Colors[theme].text },
    secondary: { fontSize: 9, color: Colors[theme].icon },
    empty: { fontSize: 14, color: Colors[theme].icon, textAlign: 'center', paddingVertical: 16 },
  });
