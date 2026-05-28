import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { getUserId } from '../../types/user';
import { useAppTheme } from '../../context/ThemeContext';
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
  theme,
  accent,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  theme: 'light' | 'dark';
  accent?: string;
}) {
  const styles = getStyles(theme);
  return (
    <View style={styles.summaryCard}>
      <Ionicons name={icon} size={22} color={accent || Colors[theme].primary} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function ChartSection({ title, subtitle, children, theme }: { title: string; subtitle?: string; children: React.ReactNode; theme: 'light' | 'dark' }) {
  const styles = getStyles(theme);
  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {subtitle ? <Text style={styles.chartSubtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

function AthleteStats({ data, theme }: { data: DashboardResponse; theme: 'light' | 'dark' }) {
  const s = data.summary;
  const weekly = (data.charts.weeklyActivity as { label: string; completed: number; scheduled: number }[]) || [];
  const topExercises = (data.charts.topExercises as { label: string; value: number }[]) || [];

  return (
    <>
      <View style={getStyles(theme).summaryGrid}>
        <SummaryCard theme={theme} icon="checkmark-done" label="Sesiones hechas" value={s.totalCompleted ?? 0} />
        <SummaryCard theme={theme} icon="trophy" label="Récords (PR)" value={s.bestLifts ?? 0} accent={Colors[theme].accent} />
        <SummaryCard theme={theme} icon="pulse" label="Adherencia sem." value={`${s.weeklyAdherence ?? 0}%`} />
        <SummaryCard theme={theme} icon="calendar" label="Esta semana" value={`${s.completedThisWeek ?? 0}/${s.scheduledThisWeek ?? 0}`} />
      </View>
      <ChartSection theme={theme} title="Actividad semanal" subtitle="Sesiones completadas vs programadas (últimas 4 semanas)">
        <WeeklyActivityChart
          data={weekly}
          theme={theme}
          completedColor={Colors[theme].primary}
          scheduledColor={Colors[theme].border}
        />
      </ChartSection>
      <ChartSection theme={theme} title="Ejercicios más practicados" subtitle="Según tus registros de entrenamiento">
        <SimpleBarChart
          data={topExercises}
          color={Colors[theme].secondary}
          theme={theme}
          emptyMessage="Completa sesiones para ver tus ejercicios más frecuentes"
        />
      </ChartSection>
    </>
  );
}

function CoachInsights({ insights, theme }: { insights: string[]; theme: 'light' | 'dark' }) {
  const styles = getStyles(theme);
  if (!insights.length) return null;
  return (
    <View style={styles.insightsBox}>
      <View style={styles.insightsHeader}>
        <Ionicons name="bulb" size={18} color={Colors[theme].accent} />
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

function CoachStats({ data, theme }: { data: DashboardResponse; theme: 'light' | 'dark' }) {
  const s = data.summary;
  const weeklyTeam = (data.charts.weeklyTeamActivity as { label: string; completed: number; scheduled: number }[]) || [];
  const topAthletes = (data.charts.topAthletes as { label: string; value: number }[]) || [];
  const athletesAtRisk = (data.charts.athletesAtRisk as { label: string; value: number; secondaryLabel?: string }[]) || [];
  const planWeekly = (data.charts.planWeeklySnapshot as { label: string; value: number }[]) || [];

  return (
    <>
      <CoachInsights insights={data.insights || []} theme={theme} />

      <View style={getStyles(theme).summaryGrid}>
        <SummaryCard theme={theme} icon="people" label="Atletas activos" value={`${s.activeAthletesThisWeek ?? 0}/${s.athletesManaged ?? 0}`} />
        <SummaryCard theme={theme} icon="alert-circle" label="Pendientes" value={s.pendingSessionsThisWeek ?? 0} accent="#e65100" />
        <SummaryCard theme={theme} icon="pulse" label="Equipo esta sem." value={`${s.teamWeeklyAdherence ?? 0}%`} />
        <SummaryCard theme={theme} icon="clipboard" label="Planes activos" value={s.activePlans ?? 0} />
      </View>

      <ChartSection
        theme={theme}
        title="Actividad del equipo"
        subtitle="Sesiones que tus atletas han completado vs las programadas (últimas 4 semanas)"
      >
        <WeeklyActivityChart
          data={weeklyTeam}
          theme={theme}
          completedColor={Colors[theme].primary}
          scheduledColor={Colors[theme].border}
        />
      </ChartSection>

      <ChartSection
        theme={theme}
        title="Atletas que necesitan seguimiento"
        subtitle="Sesiones pendientes de esta semana — ideal para un mensaje o recordatorio"
      >
        <SimpleBarChartWithMeta
          data={athletesAtRisk}
          color="#e65100"
          theme={theme}
          unit=" pend."
          emptyMessage="¡Genial! Ningún atleta con sesiones pendientes esta semana"
        />
      </ChartSection>

      <ChartSection theme={theme} title="Más activos esta semana" subtitle="Quién está cumpliendo mejor el plan">
        <SimpleBarChart
          data={topAthletes}
          color={Colors[theme].primary}
          theme={theme}
          unit=" ses."
          emptyMessage="Aún no hay entrenos registrados esta semana"
        />
      </ChartSection>

      <ChartSection
        theme={theme}
        title="Rendimiento por plan"
        subtitle="Cumplimiento de la semana actual en cada plan"
      >
        <SimpleBarChart
          data={planWeekly}
          color={Colors[theme].secondary}
          theme={theme}
          unit="%"
          maxValue={100}
          emptyMessage="Programa sesiones esta semana para ver el rendimiento por plan"
        />
      </ChartSection>
    </>
  );
}

function AdminStats({ data, theme }: { data: DashboardResponse; theme: 'light' | 'dark' }) {
  const s = data.summary;
  const usersByRole = (data.charts.usersByRole as { label: string; value: number }[]) || [];
  const dailyActivity = (data.charts.dailyActivity as { label: string; value: number }[]) || [];

  return (
    <>
      <View style={getStyles(theme).summaryGrid}>
        <SummaryCard theme={theme} icon="people" label="Usuarios" value={s.totalUsers ?? 0} />
        <SummaryCard theme={theme} icon="clipboard" label="Planes activos" value={s.activePlans ?? 0} />
        <SummaryCard theme={theme} icon="shield-checkmark" label="Verificados" value={s.verifiedUsers ?? 0} />
        <SummaryCard theme={theme} icon="fitness" label="Logs totales" value={s.completedLogs ?? 0} accent={Colors[theme].accent} />
      </View>
      <ChartSection theme={theme} title="Usuarios por rol" subtitle="Distribución de cuentas activas en la plataforma">
        <SimpleBarChart data={usersByRole} color={Colors[theme].primary} theme={theme} />
      </ChartSection>
      <ChartSection theme={theme} title="Actividad diaria" subtitle="Sesiones registradas en los últimos 7 días">
        <SimpleBarChart
          data={dailyActivity}
          color={Colors[theme].secondary}
          theme={theme}
          emptyMessage="Sin registros de entrenamiento esta semana"
        />
      </ChartSection>
    </>
  );
}

export default function StatsPanel() {
  const { user } = useAuth();
  const { activeTheme } = useAppTheme();
  const styles = getStyles(activeTheme);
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
        <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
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
        <AthleteStats data={data} theme={activeTheme} />
      ) : data.role === 'coach' ? (
        <CoachStats data={data} theme={activeTheme} />
      ) : (
        <AdminStats data={data} theme={activeTheme} />
      )}
    </ScrollView>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].surface },
    content: { paddingBottom: 32 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors[theme].surface },
    header: { padding: 20, backgroundColor: Colors[theme].background, borderBottomWidth: 1, borderColor: Colors[theme].border },
    title: { fontSize: 22, fontWeight: '800', color: Colors[theme].text },
    subtitle: { fontSize: 14, color: Colors[theme].icon, marginTop: 4 },
    summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
    summaryCard: {
      width: '47%',
      backgroundColor: Colors[theme].background,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      alignItems: 'flex-start',
      gap: 4,
    },
    summaryValue: { fontSize: 22, fontWeight: '800', color: Colors[theme].text },
    summaryLabel: { fontSize: 12, color: Colors[theme].icon },
    chartCard: {
      marginHorizontal: 16,
      marginBottom: 16,
      backgroundColor: Colors[theme].background,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    chartTitle: { fontSize: 16, fontWeight: '700', color: Colors[theme].text, marginBottom: 4 },
    chartSubtitle: { fontSize: 12, color: Colors[theme].icon, marginBottom: 16 },
    error: { textAlign: 'center', color: Colors[theme].icon, marginTop: 40, paddingHorizontal: 24 },
    insightsBox: {
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 4,
      backgroundColor: Colors[theme].background,
      borderRadius: 12,
      padding: 14,
      borderLeftWidth: 4,
      borderLeftColor: Colors[theme].accent,
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    insightsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    insightsTitle: { fontSize: 14, fontWeight: '700', color: Colors[theme].text },
    insightLine: { fontSize: 13, color: Colors[theme].icon, lineHeight: 20, marginBottom: 4 },
  });
