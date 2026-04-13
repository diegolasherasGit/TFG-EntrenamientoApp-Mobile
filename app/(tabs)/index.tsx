import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';

export default function DashboardScreen() {
  const { user } = useAuth();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Hola, {user?.name || 'Atleta'} 👋</Text>
        <Text style={styles.statsSubtitle}>Resumen de tu actividad semanal</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="flash" size={24} color={Colors.light.primary} />
          <Text style={styles.statValue}>12</Text>
          <Text style={styles.statLabel}>Entrenos</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="time" size={24} color={Colors.light.primary} />
          <Text style={styles.statValue}>8h 45m</Text>
          <Text style={styles.statLabel}>Tiempo Total</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Próximo Entrenamiento</Text>
        <TouchableOpacity>
          <Text style={styles.seeAll}>Ver todos</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.nextWorkoutCard}>
        <View style={styles.workoutIconContainer}>
          <Ionicons name="fitness" size={32} color="#fff" />
        </View>
        <View style={styles.workoutInfo}>
          <Text style={styles.workoutTitle}>Fuerza de Dedos - Fase A</Text>
          <Text style={styles.workoutMeta}>45 min • Dificultad: Alta</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={Colors.light.icon} />
      </TouchableOpacity>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Progreso</Text>
      </View>

      <View style={styles.progressCard}>
        <Text style={styles.progressText}>Vas por el 65% de tu objetivo mensual. ¡Sigue así!</Text>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: '65%' }]} />
        </View>
      </View>
    </ScrollView>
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
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.light.text,
  },
  statsSubtitle: {
    fontSize: 14,
    color: Colors.light.icon,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: Colors.light.background,
    width: '48%',
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.light.primary,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.icon,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  seeAll: {
    fontSize: 14,
    color: Colors.light.primary,
    fontWeight: '600',
  },
  nextWorkoutCard: {
    backgroundColor: Colors.light.background,
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  workoutIconContainer: {
    width: 56,
    height: 56,
    backgroundColor: Colors.light.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  workoutMeta: {
    fontSize: 12,
    color: Colors.light.icon,
    marginTop: 2,
  },
  progressCard: {
    backgroundColor: Colors.light.secondary,
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 20,
    marginBottom: 40,
  },
  progressText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    lineHeight: 20,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.light.accent,
    borderRadius: 4,
  },
});
