import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../constants/theme';

export type WeeklyDatum = { label: string; completed: number; scheduled: number };

type Props = {
  data: WeeklyDatum[];
  theme: 'light' | 'dark';
  completedColor: string;
  scheduledColor: string;
};

/** Barras agrupadas: completadas vs programadas por semana */
export default function WeeklyActivityChart({
  data,
  theme,
  completedColor,
  scheduledColor,
}: Props) {
  const styles = getStyles(theme);
  const max = Math.max(...data.flatMap((d) => [d.completed, d.scheduled]), 1);

  if (!data.length) {
    return <Text style={styles.empty}>Sin actividad registrada</Text>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: completedColor }]} />
          <Text style={styles.legendText}>Completadas</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: scheduledColor }]} />
          <Text style={styles.legendText}>Programadas</Text>
        </View>
      </View>
      <View style={styles.barsRow}>
        {data.map((week) => (
          <View key={week.label} style={styles.column}>
            <View style={styles.barPair}>
              <View style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${Math.max(8, (week.completed / max) * 100)}%`,
                      backgroundColor: completedColor,
                    },
                  ]}
                />
              </View>
              <View style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${Math.max(8, (week.scheduled / max) * 100)}%`,
                      backgroundColor: scheduledColor,
                    },
                  ]}
                />
              </View>
            </View>
            <Text style={styles.weekLabel}>{week.label}</Text>
            <Text style={styles.counts}>
              {week.completed}/{week.scheduled}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    container: { gap: 12 },
    legend: { flexDirection: 'row', gap: 16, justifyContent: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 12, color: Colors[theme].icon },
    barsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 140, paddingTop: 8 },
    column: { flex: 1, alignItems: 'center' },
    barPair: { flexDirection: 'row', gap: 4, height: 100, alignItems: 'flex-end' },
    barCol: { width: 14, height: '100%', justifyContent: 'flex-end' },
    bar: { width: '100%', minHeight: 4, borderRadius: 4 },
    weekLabel: { fontSize: 10, fontWeight: '600', color: Colors[theme].text, marginTop: 6 },
    counts: { fontSize: 9, color: Colors[theme].icon },
    empty: { fontSize: 14, color: Colors[theme].icon, textAlign: 'center', paddingVertical: 16 },
  });
