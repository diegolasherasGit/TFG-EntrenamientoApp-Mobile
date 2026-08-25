import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { getUserId } from '../../types/user';
import api from '../../api/axiosConfig';
import SimpleBarChart from '../charts/SimpleBarChart';
import SimpleBarChartWithMeta from '../charts/SimpleBarChartWithMeta';
import WeeklyActivityChart from '../charts/WeeklyActivityChart';

type DashboardResponse = {
  role: 'athlete' | 'coach' | 'admin';
  summary: Record<string, number>;
  charts: Record<string, unknown>;
  insights?: string[];
};

function SummaryCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: string;
}) {
  return (
    <View style={styles.summaryCard}>
      <Ionicons name={icon} size={22} color={accent || Colors.primary} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function ChartSection({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {subtitle ? <Text style={styles.chartSubtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

function AthleteStats({ data }: { data: DashboardResponse }) {
  const s = data.summary;
  const weekly = (data.charts.weeklyActivity as { label: string; completed: number; scheduled: number }[]) || [];
  const topExercises = (data.charts.topExercises as { label: string; value: number }[]) || [];

  return (
    <>
      <View style={styles.summaryGrid}>
        <SummaryCard icon="checkmark-done" label="Sesiones hechas" value={s.totalCompleted ?? 0} />
        <SummaryCard icon="time" label="Horas totales" value={`${s.totalHours ?? 0}h`} accent={Colors.accent} />
        <SummaryCard icon="pulse" label="Adherencia sem." value={`${s.weeklyAdherence ?? 0}%`} />
        <SummaryCard icon="calendar" label="Esta semana" value={`${s.completedThisWeek ?? 0}/${s.scheduledThisWeek ?? 0}`} />
      </View>
      <ChartSection title="Actividad semanal" subtitle="Sesiones completadas vs programadas (últimas 4 semanas)">
        <WeeklyActivityChart
          data={weekly}
          completedColor={Colors.primary}
          scheduledColor={Colors.border}
        />
      </ChartSection>
      <ChartSection title="Ejercicios más practicados" subtitle="Según tus registros de entrenamiento">
        <SimpleBarChart
          data={topExercises}
          color={Colors.secondary}
          emptyMessage="Completa sesiones para ver tus ejercicios más frecuentes"
        />
      </ChartSection>
    </>
  );
}

function CoachInsights({ insights }: { insights: string[] }) {
  if (!insights.length) return null;
  return (
    <View style={styles.insightsBox}>
      <View style={styles.insightsHeader}>
        <Ionicons name="bulb" size={18} color={Colors.accent} />
        <Text style={styles.insightsTitle}>Resumen rápido</Text>
      </View>
      {insights.map((text) => (
        <Text key={text} style={styles.insightLine}>
          • {text}
        </Text>
      ))}
    </View>
  );
}

function CoachStats({ data }: { data: DashboardResponse }) {
  const s = data.summary;
  const weeklyTeam = (data.charts.weeklyTeamActivity as { label: string; completed: number; scheduled: number }[]) || [];
  const topAthletes = (data.charts.topAthletes as { label: string; value: number }[]) || [];
  const athletesAtRisk = (data.charts.athletesAtRisk as { label: string; value: number; secondaryLabel?: string }[]) || [];
  const planWeekly = (data.charts.planWeeklySnapshot as { label: string; value: number }[]) || [];

  return (
    <>
      <CoachInsights insights={data.insights || []} />

      <View style={styles.summaryGrid}>
        <SummaryCard icon="people" label="Escaladores/as activos" value={`${s.activeAthletesThisWeek ?? 0}/${s.athletesManaged ?? 0}`} />
        <SummaryCard icon="alert-circle" label="Pendientes" value={s.pendingSessionsThisWeek ?? 0} accent="#e65100" />
        <SummaryCard icon="pulse" label="Equipo esta sem." value={`${s.teamWeeklyAdherence ?? 0}%`} />
        <SummaryCard icon="clipboard" label="Planes activos" value={s.activePlans ?? 0} />
      </View>

      <ChartSection
        title="Actividad del equipo"
        subtitle="Sesiones que tus escaladores/as han completado vs las programadas (últimas 4 semanas)"
      >
        <WeeklyActivityChart
          data={weeklyTeam}
          completedColor={Colors.primary}
          scheduledColor={Colors.border}
        />
      </ChartSection>

      <ChartSection
        title="Escaladores/as que necesitan seguimiento"
        subtitle="Sesiones pendientes de esta semana — ideal para un mensaje o recordatorio"
      >
        <SimpleBarChartWithMeta
          data={athletesAtRisk}
          color="#e65100"
          unit=" pend."
          emptyMessage="¡Genial! Ningún escalador/a con sesiones pendientes esta semana"
        />
      </ChartSection>

      <ChartSection title="Más activos esta semana" subtitle="Quién está cumpliendo mejor el plan">
        <SimpleBarChart
          data={topAthletes}
          color={Colors.primary}
          unit=" ses."
          emptyMessage="Aún no hay entrenos registrados esta semana"
        />
      </ChartSection>

      <ChartSection
        title="Rendimiento por plan"
        subtitle="Cumplimiento de la semana actual en cada plan"
      >
        <SimpleBarChart
          data={planWeekly}
          color={Colors.secondary}
          unit="%"
          maxValue={100}
          emptyMessage="Programa sesiones esta semana para ver el rendimiento por plan"
        />
      </ChartSection>
    </>
  );
}

function AdminStats({ data }: { data: DashboardResponse }) {
  const s = data.summary;
  const usersByRole = (data.charts.usersByRole as { label: string; value: number }[]) || [];
  const dailyActivity = (data.charts.dailyActivity as { label: string; value: number }[]) || [];

  return (
    <>
      <View style={styles.summaryGrid}>
        <SummaryCard icon="people" label="Usuarios" value={s.totalUsers ?? 0} />
        <SummaryCard icon="clipboard" label="Planes activos" value={s.activePlans ?? 0} />
        <SummaryCard icon="shield-checkmark" label="Verificados" value={s.verifiedUsers ?? 0} />
        <SummaryCard icon="fitness" label="Logs totales" value={s.completedLogs ?? 0} accent={Colors.accent} />
      </View>
      <ChartSection title="Usuarios por rol" subtitle="Distribución de cuentas activas en la plataforma">
        <SimpleBarChart data={usersByRole} color={Colors.primary} />
      </ChartSection>
      <ChartSection title="Actividad diaria" subtitle="Sesiones registradas en los últimos 7 días">
        <SimpleBarChart
          data={dailyActivity}
          color={Colors.secondary}
          emptyMessage="Sin registros de entrenamiento esta semana"
        />
      </ChartSection>
    </>
  );
}

export default function StatsPanel() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!user) return;
    try {
      const res = await api.get('/training/stats/dashboard');
      setData(res.data);
    } catch (e) {
      console.error('Error loading dashboard stats', e);
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, [getUserId(user)]);

  const displayRole = data?.role ?? user?.role;

  const roleTitle =
    displayRole === 'coach'
      ? 'Estadísticas del entrenador'
      : displayRole === 'admin'
        ? 'Estadísticas de la plataforma'
        : 'Tu progreso';

  const roleSubtitle =
    displayRole === 'coach'
      ? '¿Quién entrena, quién va rezagado y cómo va el equipo?'
      : displayRole === 'admin'
        ? 'Visión global del sistema'
        : 'Adherencia, volumen y ejercicios habituales';

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{roleTitle}</Text>
        <Text style={styles.subtitle}>{roleSubtitle}</Text>
      </View>

      {!data ? (
        <Text style={styles.error}>No se pudieron cargar las estadísticas.</Text>
      ) : data.role === 'athlete' ? (
        <AthleteStats data={data} />
      ) : data.role === 'coach' ? (
        <CoachStats data={data} />
      ) : (
        <AdminStats data={data} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    content: { paddingBottom: 32 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surface },
    header: { padding: 20, backgroundColor: Colors.background, borderBottomWidth: 1, borderColor: Colors.border },
    title: { fontSize: 22, fontWeight: '800', color: Colors.text },
    subtitle: { fontSize: 14, color: Colors.icon, marginTop: 4 },
    summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
    summaryCard: {
      width: '47%',
      backgroundColor: Colors.background,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'flex-start',
      gap: 4,
    },
    summaryValue: { fontSize: 22, fontWeight: '800', color: Colors.text },
    summaryLabel: { fontSize: 12, color: Colors.icon },
    chartCard: {
      marginHorizontal: 16,
      marginBottom: 16,
      backgroundColor: Colors.background,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    chartTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 4 },
    chartSubtitle: { fontSize: 12, color: Colors.icon, marginBottom: 16 },
    error: { textAlign: 'center', color: Colors.icon, marginTop: 40, paddingHorizontal: 24 },
    insightsBox: {
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 4,
      backgroundColor: Colors.background,
      borderRadius: 12,
      padding: 14,
      borderLeftWidth: 4,
      borderLeftColor: Colors.accent,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    insightsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    insightsTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
    insightLine: { fontSize: 13, color: Colors.icon, lineHeight: 20, marginBottom: 4 },
  });
