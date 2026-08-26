import { Colors } from '../../constants/theme';
import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import api from '../../src/api/axiosConfig';
import { useRouter, useFocusEffect } from 'expo-router';
import { formatWorkoutTime, getWorkoutSortValue } from '../../src/utils/training';
import type { Href } from 'expo-router';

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
  const [activeWorkoutsThisWeek, setActiveWorkoutsThisWeek] = useState(0);

  const colors = {
    background: Colors.background,
    surface: Colors.surface,
    text: Colors.text,
    primary: Colors.primary,
    icon: Colors.icon,
    border: Colors.border,
    secondary: Colors.secondary,
    accent: Colors.accent,
  };

  useFocusEffect(
    useCallback(() => {
    const fetchCoachData = async () => {
      try {
        setLoading(true);
        const [plansRes, calendarRes] = await Promise.all([
          api.get(`/training/plans/coach/${getUserId(user)}`).catch(() => ({ data: { plans: [] } })),
          api.get(`/training/workouts/calendar/my-calendar?userId=${getUserId(user)}&role=coach`).catch(() => ({ data: [] })),
        ]);

        const plans = plansRes.data.plans || plansRes.data || [];
        setPlansCount(plans.length);

        // Contar escaladores/as únicos de todos los planes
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
          .sort((a: any, b: any) => getWorkoutSortValue(a) - getWorkoutSortValue(b))
          .slice(0, 3);
        setUpcomingWorkouts(upcoming);

        // Calcular workouts activos esta semana
        const startOfWeek = new Date(today);
        const day = startOfWeek.getDay() || 7;
        startOfWeek.setDate(startOfWeek.getDate() - (day - 1));
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);

        const thisWeekWorkouts = allWorkouts.filter((w: any) => {
          const d = new Date(w.date);
          return d >= startOfWeek && d <= endOfWeek;
        }).length;
        setActiveWorkoutsThisWeek(thisWeekWorkouts);
      } catch (e) {
        console.error('Error fetching coach dashboard:', e);
      } finally {
        setLoading(false);
      }
    };

    if (getUserId(user)) fetchCoachData();
  }, [user])
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.surface }]} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text testID="coach-welcome" style={[styles.welcomeText, { color: colors.text }]}>
            Hola, {user?.name?.split(' ')[0] || 'Coach'}
          </Text>
          <Text style={[styles.statsSubtitle, { color: colors.icon }]}>Panel de entrenador</Text>
        </View>
        <TouchableOpacity
          style={[styles.avatarCircle, { backgroundColor: colors.primary + '20' }]}
          onPress={() => router.push('/(tabs)/profile' as Href)}
          activeOpacity={0.8}
        >
          <Text style={[styles.avatarText, { color: colors.primary }]}>{user?.name?.charAt(0).toUpperCase() || 'C'}</Text>
        </TouchableOpacity>
      </View>

      {/* STATS ROW */}
      <View style={styles.statsContainer}>
        <TouchableOpacity
          style={[styles.premiumStatCard, { backgroundColor: colors.background }]}
          onPress={() => router.push('/(tabs)/workouts' as Href)}
          activeOpacity={0.8}
        >
          <View style={[styles.statIconWrapper, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="clipboard" size={22} color={colors.primary} />
          </View>
          <View>
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[styles.premiumStatValue, { color: colors.text }]}>{plansCount}</Text>
            )}
            <Text style={[styles.premiumStatLabel, { color: colors.icon }]}>Planes</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.premiumStatCard, { backgroundColor: colors.background }]}>
          <View style={[styles.statIconWrapper, { backgroundColor: colors.secondary + '15' }]}>
            <Ionicons name="people" size={22} color={colors.secondary} />
          </View>
          <View>
            {loading ? (
              <ActivityIndicator size="small" color={colors.secondary} />
            ) : (
              <Text style={[styles.premiumStatValue, { color: colors.text }]}>{athletesCount}</Text>
            )}
            <Text style={[styles.premiumStatLabel, { color: colors.icon }]}>Escaladores/as</Text>
          </View>
        </View>
      </View>

      {/* HERO CARD - NEXT WORKOUT */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Próxima sesión</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/calendar' as Href)}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Calendario</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={[styles.heroCard, { backgroundColor: colors.background, justifyContent: 'center', minHeight: 180 }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : upcomingWorkouts.length > 0 ? (
        <TouchableOpacity
          style={[styles.heroCard, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/coach/workout/${upcomingWorkouts[0]._id || upcomingWorkouts[0].id}` as Href)}
          activeOpacity={0.9}
        >
          <View style={styles.heroCardHeader}>
            <View style={styles.heroTag}>
              <Ionicons name="calendar-outline" size={14} color={colors.primary} />
              <Text style={[styles.heroTagText, { color: colors.primary }]}>
                {new Date(upcomingWorkouts[0].date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                {formatWorkoutTime(upcomingWorkouts[0]) ? ` • ${formatWorkoutTime(upcomingWorkouts[0])}` : ''}
              </Text>
            </View>
            <View style={styles.heroActionCircle}>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </View>
          </View>

          <View style={styles.heroCardBody}>
            <Text style={styles.heroPlanName} numberOfLines={1}>{upcomingWorkouts[0]?.plan?.name || 'Entrenamiento'}</Text>
            <Text style={styles.heroWorkoutTitle} numberOfLines={2}>{upcomingWorkouts[0].name || 'Sesión programada'}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={[styles.heroCard, styles.heroCardEmpty, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons name="calendar-outline" size={48} color={colors.icon} style={{ marginBottom: 12 }} />
          <Text style={[styles.heroWorkoutTitle, { color: colors.text, textAlign: 'center' }]}>Sin sesiones</Text>
          <Text style={[styles.workoutMeta, { color: colors.icon, textAlign: 'center', marginTop: 4 }]}>
            No hay sesiones próximas programadas.
          </Text>
        </View>
      )}

      {/* WEEKLY ACTIVITY */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Actividad esta semana</Text>
      </View>

      <TouchableOpacity
        style={[styles.premiumProgressCard, { backgroundColor: colors.background }]}
        onPress={() => router.push('/(tabs)/calendar' as Href)}
        activeOpacity={0.9}
      >
        <View style={styles.progressTopRow}>
          <View>
            <Text style={[styles.progressTitle, { color: colors.text }]}>Sesiones programadas</Text>
            {loading ? (
              <ActivityIndicator color={colors.primary} size="small" style={{ marginTop: 4, alignSelf: 'flex-start' }} />
            ) : (
              <Text style={[styles.progressSubtitle, { color: colors.icon }]}>{activeWorkoutsThisWeek} sesiones esta semana</Text>
            )}
          </View>
          <View style={[styles.statIconWrapper, { backgroundColor: colors.secondary + '15', width: 40, height: 40 }]}>
            <Ionicons name="barbell" size={18} color={colors.secondary} />
          </View>
        </View>
      </TouchableOpacity>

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
    background: Colors.background,
    surface: Colors.surface,
    text: Colors.text,
    primary: Colors.primary,
    icon: Colors.icon,
    border: Colors.border,
    secondary: Colors.secondary,
    accent: Colors.accent,
    success: Colors.success,
  };

  const [streak, setStreak] = useState(0);
  const [progressData, setProgressData] = useState({ scheduled: 0, completed: 0 });

  useFocusEffect(
    useCallback(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const userId = getUserId(user);
        if (userId) {
          try {
            const [statsRes, calendarRes, logsRes] = await Promise.all([
              api.get(`/training/stats/user/${userId}`).catch(() => ({ data: null })),
              api.get(`/training/workouts/calendar/my-calendar?userId=${userId}&role=${user?.role}`).catch(() => ({ data: [] })),
              api.get(`/training/logs/athlete/${userId}?limit=200`).catch(() => ({ data: { logs: [] } }))
            ]);

            const allLogs = logsRes.data?.logs || [];
            const realTotalWorkouts = allLogs.filter((l: any) => l.completed).length;

            if (statsRes.data) {
              setStats({ ...statsRes.data, totalWorkouts: realTotalWorkouts });
            } else {
              setStats({ totalWorkouts: realTotalWorkouts });
            }

            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

            const startOfWeek = new Date(today);
            const day = startOfWeek.getDay() || 7;
            startOfWeek.setDate(startOfWeek.getDate() - (day - 1));
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(endOfWeek.getDate() + 6);
            endOfWeek.setHours(23, 59, 59, 999);

            const allWorkouts = Array.isArray(calendarRes.data) ? calendarRes.data : [];

            // Racha: sesiones programadas completadas de forma consecutiva,
            // contando hacia atrás desde la más reciente. La sesión de hoy
            // todavía pendiente no rompe la racha (aún hay tiempo de hacerla).
            const completedWorkoutIds = new Set(
              allLogs
                .filter((l: any) => l.completed)
                .map((l: any) => (typeof l.workout === 'object' ? l.workout?._id : l.workout))
                .filter(Boolean)
            );
            const endOfToday = new Date(today);
            endOfToday.setHours(23, 59, 59, 999);
            const pastSessions = allWorkouts
              .filter((w: any) => new Date(w.date) <= endOfToday)
              .sort((a: any, b: any) => getWorkoutSortValue(b) - getWorkoutSortValue(a));
            let streak = 0;
            for (const w of pastSessions) {
              if (completedWorkoutIds.has(w._id || w.id)) {
                streak++;
              } else if (new Date(w.date) >= today) {
                continue;
              } else {
                break;
              }
            }
            setStreak(streak);

            // Próximo entrenamiento (desde medianoche de hoy para no ocultarlo)
            const upcoming = allWorkouts.filter((w: any) => new Date(w.date) >= today);
            if (upcoming.length > 0) {
              upcoming.sort((a: any, b: any) => getWorkoutSortValue(a) - getWorkoutSortValue(b));
              
              // Agrupar workouts por fecha
              const workoutsByDate: { [date: string]: any[] } = {};
              upcoming.forEach((w: any) => {
                const dateKey = new Date(w.date).toISOString().split('T')[0];
                if (!workoutsByDate[dateKey]) workoutsByDate[dateKey] = [];
                workoutsByDate[dateKey].push(w);
              });

              // Encontrar el siguiente workout a mostrar
              let nextWorkoutToShow: any = null;
              let isCompleted = false;

              for (const [dateKey, dayWorkouts] of Object.entries(workoutsByDate)) {
                // Ordenar workouts del día
                dayWorkouts.sort((a: any, b: any) => getWorkoutSortValue(a) - getWorkoutSortValue(b));
                
                // Contar cuántos están completados
                const completedCount = dayWorkouts.filter((w: any) => 
                  allLogs.some((l: any) => (l.workout?._id === w._id || l.workout === w._id) && l.completed)
                ).length;
                
                // Si hay workouts incompletos, mostrar el siguiente
                if (completedCount < dayWorkouts.length) {
                  nextWorkoutToShow = dayWorkouts[completedCount];
                  isCompleted = false;
                  break;
                } else {
                  // Todos los workouts del día están completados
                  // Si es el último día con workouts, marcar como completado
                  nextWorkoutToShow = dayWorkouts[dayWorkouts.length - 1];
                  isCompleted = true;
                }
              }

              if (nextWorkoutToShow) {
                setNextWorkout({...nextWorkoutToShow, isCompleted});
              }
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
  }, [user])
  );

  const goal = progressData.scheduled > 0 ? progressData.scheduled : 0;
  const progressPercent = goal > 0 ? Math.min(100, Math.round((progressData.completed / goal) * 100)) : 0;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.surface }]} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text testID="athlete-welcome" style={[styles.welcomeText, { color: colors.text }]}>
            Hola, {user?.name?.split(' ')[0] || 'Escalador/a'}
          </Text>
          <Text style={[styles.statsSubtitle, { color: colors.icon }]}>¿Listo para superar tus límites?</Text>
        </View>
        <TouchableOpacity
          style={[styles.avatarCircle, { backgroundColor: colors.primary + '20' }]}
          onPress={() => router.push('/(tabs)/profile' as Href)}
          activeOpacity={0.8}
        >
          <Text style={[styles.avatarText, { color: colors.primary }]}>{user?.name?.charAt(0).toUpperCase() || 'A'}</Text>
        </TouchableOpacity>
      </View>

      {/* STATS ROW */}
      <View style={styles.statsContainer}>
        <View style={[styles.premiumStatCard, { backgroundColor: colors.background }]}>
          <View style={[styles.statIconWrapper, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="flash" size={22} color={colors.primary} />
          </View>
          <View>
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[styles.premiumStatValue, { color: colors.text }]}>{stats?.totalWorkouts || 0}</Text>
            )}
            <Text style={[styles.premiumStatLabel, { color: colors.icon }]}>Entrenos</Text>
          </View>
        </View>

        <View style={[styles.premiumStatCard, { backgroundColor: colors.background }]}>
          <View style={[styles.statIconWrapper, { backgroundColor: colors.secondary + '15' }]}>
            <Ionicons name="flame" size={22} color={colors.secondary} />
          </View>
          <View>
            {loading ? (
              <ActivityIndicator size="small" color={colors.secondary} />
            ) : (
              <Text testID="athlete-streak-value" style={[styles.premiumStatValue, { color: colors.text }]}>{streak}</Text>
            )}
            <Text style={[styles.premiumStatLabel, { color: colors.icon }]}>Racha</Text>
          </View>
        </View>
      </View>

      {/* HERO CARD - NEXT WORKOUT */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Siguiente paso</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/calendar' as Href)}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Calendario</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={[styles.heroCard, { backgroundColor: colors.background, justifyContent: 'center', minHeight: 180 }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : nextWorkout ? (
        <TouchableOpacity
          testID="athlete-next-workout"
          style={[styles.heroCard, { backgroundColor: nextWorkout.isCompleted ? colors.success : colors.primary }]}
          onPress={() => router.push(`/athlete/workout/${nextWorkout.id || nextWorkout._id}` as Href)}
          activeOpacity={0.9}
        >
          <View style={styles.heroCardHeader}>
            <View style={styles.heroTag}>
              <Ionicons name={nextWorkout.isCompleted ? "checkmark-circle" : "calendar-outline"} size={14} color={nextWorkout.isCompleted ? colors.success : colors.primary} />
              <Text style={[styles.heroTagText, { color: nextWorkout.isCompleted ? colors.success : colors.primary }]}>
                {nextWorkout.isCompleted
                  ? `Completado${formatWorkoutTime(nextWorkout) ? ` • ${formatWorkoutTime(nextWorkout)}` : ''}`
                  : `${new Date(nextWorkout.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}${formatWorkoutTime(nextWorkout) ? ` • ${formatWorkoutTime(nextWorkout)}` : ''}`}
              </Text>
            </View>
            <View style={styles.heroActionCircle}>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </View>
          </View>

          <View style={styles.heroCardBody}>
            <Text style={styles.heroPlanName} numberOfLines={1}>{nextWorkout?.plan?.name || 'Entrenamiento'}</Text>
            <Text style={styles.heroWorkoutTitle} numberOfLines={2}>{nextWorkout.name || 'Sesión programada'}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={[styles.heroCard, styles.heroCardEmpty, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons name="checkmark-circle-outline" size={48} color={colors.icon} style={{ marginBottom: 12 }} />
          <Text style={[styles.heroWorkoutTitle, { color: colors.text, textAlign: 'center' }]}>¡Todo al día!</Text>
          <Text style={[styles.workoutMeta, { color: colors.icon, textAlign: 'center', marginTop: 4 }]}>
            No tienes sesiones pendientes por ahora.
          </Text>
        </View>
      )}

      {/* WEEKLY PROGRESS */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tu semana</Text>
      </View>

      <TouchableOpacity
        style={[styles.premiumProgressCard, { backgroundColor: colors.background }]}
        onPress={() => router.push('/(tabs)/stats' as Href)}
        testID="athlete-weekly-progress"
        activeOpacity={0.9}
      >
        <View style={styles.progressTopRow}>
          <View>
            <Text style={[styles.progressTitle, { color: colors.text }]}>Progreso esta semana</Text>
            {loading ? (
              <ActivityIndicator color={colors.primary} size="small" style={{ marginTop: 4, alignSelf: 'flex-start' }} />
            ) : goal === 0 ? (
              <Text style={[styles.progressSubtitle, { color: colors.icon }]}>Sin sesiones programadas</Text>
            ) : (
              <Text style={[styles.progressSubtitle, { color: colors.icon }]}>{progressData.completed} de {goal} completadas</Text>
            )}
          </View>
          <Text style={[styles.progressPercentText, { color: colors.primary }]}>{progressPercent}%</Text>
        </View>

        <View style={styles.modernProgressBarContainer}>
          <View style={[styles.modernProgressBar, { width: `${progressPercent}%`, backgroundColor: colors.primary }]} />
        </View>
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
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 32,
    marginTop: 10,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  statsSubtitle: {
    fontSize: 15,
    marginTop: 6,
    fontWeight: '500',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },

  /* Hero Card Styles */
  heroCard: {
    marginHorizontal: 24,
    borderRadius: 28,
    padding: 24,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    minHeight: 180,
    justifyContent: 'space-between',
  },
  heroCardEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    shadowOpacity: 0,
    elevation: 0,
  },
  heroCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTag: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroTagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroActionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCardBody: {
    marginTop: 30,
  },
  heroPlanName: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroWorkoutTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  workoutMeta: {
    fontSize: 14,
    fontWeight: '500',
  },

  /* Premium Stats Row */
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 16,
  },
  premiumStatCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    gap: 14,
  },
  statIconWrapper: {
    width: 46,
    height: 46,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  premiumStatLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },

  /* Weekly Progress Premium */
  premiumProgressCard: {
    marginHorizontal: 24,
    padding: 24,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  progressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  progressSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
  progressPercentText: {
    fontSize: 28,
    fontWeight: '800',
  },
  modernProgressBarContainer: {
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  modernProgressBar: {
    height: '100%',
    borderRadius: 5,
  },

});
