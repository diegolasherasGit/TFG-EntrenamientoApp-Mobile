import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';

const WORKOUT_PLANS = [
  { id: '1', title: 'Resistencia Básica', sessions: 12, level: 'Principiante', color: '#4caf50' },
  { id: '2', title: 'Potencia de Bloque', sessions: 8, level: 'Intermedio', color: '#ff9800' },
  { id: '3', title: 'Fuerza Máxima Dedos', sessions: 15, level: 'Avanzado', color: '#f44336' },
];

export default function WorkoutsScreen() {
  const renderItem = ({ item }: { item: typeof WORKOUT_PLANS[0] }) => (
    <TouchableOpacity style={styles.planCard}>
      <View style={[styles.colorBar, { backgroundColor: item.color }]} />
      <View style={styles.planContent}>
        <View style={styles.planHeader}>
          <Text style={styles.planTitle}>{item.title}</Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>{item.level}</Text>
          </View>
        </View>
        <Text style={styles.planSubtitle}>{item.sessions} sesiones programadas</Text>
      </View>
      <Ionicons name="add-circle" size={28} color={Colors.light.primary} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis Planes</Text>
        <Text style={styles.subtitle}>Selecciona un plan para empezar a entrenar</Text>
      </View>
      <FlatList
        data={WORKOUT_PLANS}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.surface,
  },
  header: {
    padding: 24,
    backgroundColor: Colors.light.background,
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.light.icon,
    marginTop: 4,
  },
  listContent: {
    padding: 16,
  },
  planCard: {
    backgroundColor: Colors.light.background,
    borderRadius: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  colorBar: {
    width: 6,
    height: '100%',
  },
  planContent: {
    flex: 1,
    padding: 16,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginRight: 8,
  },
  levelBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  levelText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.light.icon,
    textTransform: 'uppercase',
  },
  planSubtitle: {
    fontSize: 13,
    color: Colors.light.icon,
  },
});
