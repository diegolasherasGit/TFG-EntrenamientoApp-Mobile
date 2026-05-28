import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useThemeColor } from '../../src/hooks/useThemeColor';
import api from '../../src/api/axiosConfig';
import { useRouter } from 'expo-router';

// ───────────────────────────────────────────────
// Coach Dashboard Component
// ───────────────────────────────────────────────
function CoachDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [plansCount, setPlansCount] = useState(0);
  const [athletesCount, setAthletesCount] = useState(0);
  const [upcomingWorkouts, setUpcomingWorkouts] = useState<any[]>([]);

  const colors = {
    background: useThemeColor({}, 'background'),
    surface: useThemeColor({}, 'surface'),
    text: useThemeColor({}, 'text'),
    primary: useThemeColor({}, 'primary'),
    icon: useThemeColor({}, 'icon'),
    border: useThemeColor({}, 'border'),
    secondary: useThemeColor({}, 'secondary'),
    accent: useThemeColor({}, 'accent'),
  };

  useEffect(() => {
    const fetchCoachData = async () => {
      try {
        setLoading(true);
        const [plansRes, calendarRes] = await Promise.all([
          api.get(`/training/plans/coach/${getUserId(user)}`).catch(() => ({ data: { plans: [] } })),
          api.get(`/training/workouts/calendar/my-calendar?userId=${getUserId(user)}&role=coach`).catch(() => ({ data: [] })),
        ]);

        const plans = plansRes.data.plans || plansRes.data || [];
        setPlansCount(plans.length);

        // Contar atletas únicos de todos los planes
        const uniqueAthletes = new Set<string>();
        plans.forEach((p: any) => {
          (p.athletes || []).forEach((a: any) => {
            const id = typeof a === 'string' ? a : a._id || a.id;
            if (id) uniqueAthletes.add(id);
          });
        });
        setAthletesCount(uniqueAthletes.size);

        // Próximos workouts (desde hoy)
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const allWorkouts = Array.isArray(calendarRes.data) ? calendarRes.data : [];
        const upcoming = allWorkouts
          .filter((w: any) => new Date(w.date) >= today)
          .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(0, 3);
        setUpcomingWorkouts(upcoming);
      } catch (e) {
        console.error('Error fetching coach dashboard:', e);
      } finally {
        setLoading(false);
      }
    };

    if (getUserId(user)) fetchCoachData();
  }, [user]);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Text style={[styles.welcomeText, { color: colors.text }]}>Hola, Coach {user?.name || ''} 👋</Text>
        <Text style={[styles.statsSubtitle, { color: colors.icon }]}>Panel de entrenador</Text>
      </View>

      <View style={styles.statsGrid}>
        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: colors.background }]}
          onPress={() => router.push('/(tabs)/workouts' as any)}
          accessibilityRole="button"
          accessibilityLabel="Ver mis planes"
        >
          <Ionicons name="clipboard" size={28} color={colors.primary} />
          {loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.primary }]}>{plansCount}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.icon }]}>Planes</Text>
        </TouchableOpacity>
        <View style={[styles.statCard, { backgroundColor: colors.background }]}>
          <Ionicons name="people" size={28} color={colors.secondary} />
          {loading ? (
            <ActivityIndicator style={styles.loader} color={colors.secondary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.secondary }]}>{athletesCount}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.icon }]}>Atletas</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Próximas Sesiones</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/calendar' as any)}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Ver calendario</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border, justifyContent: 'center' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : upcomingWorkouts.length > 0 ? (
        upcomingWorkouts.map((w, idx) => (
          <TouchableOpacity
            key={w._id || idx}
            style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => router.push(`/coach/workout/${w._id || w.id}` as any)}
          >
            <View style={[styles.workoutIconContainer, { backgroundColor: colors.accent || colors.secondary }]}>
              <Ionicons name="barbell" size={28} color="#fff" />
            </View>
            <View style={styles.workoutInfo}>
              <Text style={[styles.workoutTitle, { color: colors.text }]}>{w.name || 'Sesión'}</Text>
              <Text style={[styles.workoutMeta, { color: colors.icon }]}>
                {w.plan?.name || 'Plan'} • {new Date(w.date).toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.icon} />
          </TouchableOpacity>
        ))
      ) : (
        <View style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Text style={[styles.workoutMeta, { color: colors.icon, textAlign: 'center', width: '100%' }]}>No hay sesiones próximas programadas.</Text>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ───────────────────────────────────────────────
// Athlete Dashboard Component (existing)
// ───────────────────────────────────────────────
function AthleteDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<any>(null);
  const [nextWorkout, setNextWorkout] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const colors = {
    background: useThemeColor({}, 'background'),
    surface: useThemeColor({}, 'surface'),
    text: useThemeColor({}, 'text'),
    primary: useThemeColor({}, 'primary'),
    icon: useThemeColor({}, 'icon'),
    border: useThemeColor({}, 'border'),
    secondary: useThemeColor({}, 'secondary'),
    accent: useThemeColor({}, 'accent'),
  };

  const [totalTimeMinutes, setTotalTimeMinutes] = useState(0);
  const [progressData, setProgressData] = useState({ scheduled: 0, completed: 0 });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const userId = getUserId(user);
        if (userId) {
          try {
            const [statsRes, calendarRes, logsRes] = await Promise.all([
              api.get(`/training/stats/user/${userId}`).catch(() => ({ data: null })),
              api.get(`/training/workouts/calendar/my-calendar?userId=${userId}&role=${user.role}`).catch(() => ({ data: [] })),
              api.get(`/training/logs/athlete/${userId}`).catch(() => ({ data: { logs: [] } }))
            ]);

            if (statsRes.data) setStats(statsRes.data);

            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

            const startOfWeek = new Date(today);
            const day = startOfWeek.getDay() || 7;
            startOfWeek.setDate(startOfWeek.getDate() - (day - 1));
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(endOfWeek.getDate() + 6);
            endOfWeek.setHours(23, 59, 59, 999);

            const allWorkouts = Array.isArray(calendarRes.data) ? calendarRes.data : [];
            const allLogs = logsRes.data?.logs || [];

            // Calcular tiempo total estimado de las sesiones completadas
            let minutes = 0;
            allLogs.forEach((l: any) => {
              if (l.completed) {
                minutes += l.workout?.estimatedDuration || 60;
              }
            });
            setTotalTimeMinutes(minutes);

            // Próximo entrenamiento (desde medianoche de hoy para no ocultarlo)
            const upcoming = allWorkouts.filter((w: any) => new Date(w.date) >= today);
            if (upcoming.length > 0) {
              upcoming.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
              setNextWorkout(upcoming[0]);
            }

            const scheduledThisWeek = allWorkouts.filter((w: any) => {
              const d = new Date(w.date);
              return d >= startOfWeek && d <= endOfWeek;
            }).length;
            const completedThisWeek = allLogs.filter((l: any) => {
              const d = new Date(l.date || l.createdAt);
              return d >= startOfWeek && d <= endOfWeek && l.completed;
            }).length;
            setProgressData({ scheduled: scheduledThisWeek, completed: completedThisWeek });

          } catch (e) {
            console.error('Error in dashboard requests:', e);
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const totalTime = totalTimeMinutes > 0 ? (totalTimeMinutes / 60).toFixed(1) + 'h' : '0h';
  const goal = progressData.scheduled > 0 ? progressData.scheduled : 0;
  const progressPercent = goal > 0 ? Math.min(100, Math.round((progressData.completed / goal) * 100)) : 0;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Text style={[styles.welcomeText, { color: colors.text }]}>Hola, {user?.name || 'Atleta'} 👋</Text>
        <Text style={[styles.statsSubtitle, { color: colors.icon }]}>Resumen de tu actividad</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: colors.background }]}>
          <Ionicons name="flash" size={24} color={colors.primary} />
          {loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.primary }]}>{stats?.totalWorkouts || 0}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.icon }]}>Entrenos</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.background }]}>
          <Ionicons name="time" size={24} color={colors.primary} />
          {loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.primary }]}>{totalTime}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.icon }]}>Tiempo Estimado</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Próximo Entrenamiento</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/calendar' as any)}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Ver calendario</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border, justifyContent: 'center' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : nextWorkout ? (
        <TouchableOpacity
          testID="athlete-next-workout"
          style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border }]}
          onPress={() => router.push(`/athlete/workout/${nextWorkout.id || nextWorkout._id}` as any)}
        >
          <View style={[styles.workoutIconContainer, { backgroundColor: colors.primary }]}>
            <Ionicons name="fitness" size={32} color="#fff" />
          </View>
          <View style={styles.workoutInfo}>
            <Text style={[styles.workoutTitle, { color: colors.text }]}>{nextWorkout?.plan?.name || nextWorkout.name || 'Entrenamiento'}</Text>
            <Text style={[styles.workoutMeta, { color: colors.icon }]}>{new Date(nextWorkout.date).toLocaleDateString()}</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={colors.icon} />
        </TouchableOpacity>
      ) : (
        <View style={[styles.nextWorkoutCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Text style={[styles.workoutMeta, { color: colors.icon, textAlign: 'center', width: '100%' }]}>No tienes programados más entrenamientos.</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.progressCardCompact, { backgroundColor: colors.background, borderColor: colors.border }]}
        onPress={() => router.push('/(tabs)/stats' as any)}
        testID="athlete-weekly-progress"
      >
        <View style={styles.progressCompactHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Progreso semanal</Text>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Ver estadísticas</Text>
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />
        ) : goal === 0 ? (
          <Text style={[styles.progressCompactText, { color: colors.icon }]}>
            Sin sesiones programadas esta semana.
          </Text>
        ) : (
          <>
            <Text style={[styles.progressCompactText, { color: colors.icon }]}>
              {progressData.completed} de {goal} sesiones ({progressPercent}%)
            </Text>
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${progressPercent}%`, backgroundColor: colors.primary }]} />
            </View>
          </>
        )}
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ───────────────────────────────────────────────
// Main Export — Role-based routing
// ───────────────────────────────────────────────
export default function DashboardScreen() {
  const { user } = useAuth();

  if (user?.role === 'coach') {
    return <CoachDashboard />;
  }
  return <AthleteDashboard />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loader: {
    marginVertical: 4
  },
  header: {
    padding: 24,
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
  },
  statsSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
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
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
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
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  nextWorkoutCard: {
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    minHeight: 90,
  },
  workoutIconContainer: {
    width: 56,
    height: 56,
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
  },
  workoutMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  progressCardCompact: {
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  progressCompactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressCompactText: {
    fontSize: 13,
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
});
