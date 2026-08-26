import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast, ToastHost } from '../../src/context/ToastContext';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter, useFocusEffect } from 'expo-router';
import { useConfirm } from '../../src/context/ConfirmContext';
import { Calendar } from 'react-native-calendars';
import type { Href } from 'expo-router';
import { downloadAndShareExcel } from '../../src/utils/exportExcel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ───────────────────────────────────────────────
// Coach Plan Management
// ───────────────────────────────────────────────
function CoachWorkoutsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const styles = coachStyles;
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeDatePicker, setActiveDatePicker] = useState<'start' | 'end' | null>(null);

  // Recarga al enfocar la pantalla, no solo al montar: así, al volver de
  // archivar un plan desde su detalle, deja de aparecer en la lista sin
  // tener que hacer pull-to-refresh a mano.
  useFocusEffect(
    useCallback(() => {
      if (getUserId(user)) fetchCoachPlans();
    }, [user])
  );

  const fetchCoachPlans = async () => {
    try {
      const res = await api.get(`/training/plans/coach/${getUserId(user)}`);
      setPlans(res.data.plans || res.data);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error('Vaya...', 'No hemos podido cargar tus planes. Inténtalo de nuevo en un momento.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreatePlan = async () => {
    if (!planName.trim() || !startDate.trim() || !endDate.trim()) {
      toast.error('Faltan algunos datos', 'Indica el nombre y las fechas del plan para continuar.');
      return;
    }
    // Un plan no puede empezar y terminar el mismo día (ni al revés)
    if (startDate >= endDate) {
      toast.error('Fechas no válidas', 'La fecha de fin debe ser posterior a la de inicio (no pueden ser el mismo día).');
      return;
    }
    setCreating(true);
    try {
      await api.post('/training/plans', {
        name: planName,
        description: planDesc,
        startDate,
        endDate
      });
      setModalVisible(false);
      setPlanName('');
      setPlanDesc('');
      setStartDate('');
      setEndDate('');
      fetchCoachPlans();
    } catch (error) {
      console.error('Error creating plan:', error);
      toast.error('No se pudo crear', 'No hemos podido crear el plan. Inténtalo de nuevo.');
    } finally {
      setCreating(false);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadAndShareExcel('/training/logs/export/coach', 'entrenamientos_atletas.xlsx');
    } catch (error: any) {
      if (error?.response?.status === 404) {
        toast.error('Nada que exportar', 'Todavía no tienes escaladores/as inscritos en tus planes.');
      } else {
        console.error('Error exporting logs:', error);
        toast.error('No se pudo exportar', 'No hemos podido generar el Excel. Inténtalo de nuevo.');
      }
    } finally {
      setExporting(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      testID="coach-plan-card"
      style={styles.planCard} 
      onPress={() => router.push(`/coach/plan/${item.id || item._id}`)}
      activeOpacity={0.8}
    >
      <View style={[styles.planColorBar, { backgroundColor: Colors.primary }]} />
      <View style={styles.planContent}>
        <Text style={styles.planTitle} numberOfLines={1}>{item.name}</Text>
        {item.description && <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text>}
        <View style={styles.planMeta}>
          <View style={styles.metaBadge}>
            <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
            <Text style={styles.metaText}>
              {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
            </Text>
          </View>
          {item.athletes?.length > 0 && (
            <View style={[styles.metaBadge, { backgroundColor: Colors.secondary + '20' }]}>
              <Ionicons name="people-outline" size={14} color={Colors.secondary} />
              <Text style={[styles.metaText, { color: Colors.secondary }]}>{item.athletes.length} escalador/a(s)</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.planAction}>
        <Ionicons name="chevron-forward" size={20} color={Colors.icon} />
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Mis Planes</Text>
            <Text style={styles.subtitle}>Gestiona tus planes de entrenamiento</Text>
          </View>
          <TouchableOpacity
            testID="export-athletes-btn"
            style={styles.exportBtn}
            onPress={handleExport}
            disabled={exporting}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <>
                <Ionicons name="download-outline" size={18} color={Colors.primary} />
                <Text style={styles.exportBtnText}>Exportar</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={plans}
        keyExtractor={(item) => item.id || item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCoachPlans(); }} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="clipboard-outline" size={64} color={Colors.icon} style={{ marginBottom: 16, opacity: 0.5 }} />
            <Text style={styles.emptyTitle}>Sin planes</Text>
            <Text style={styles.emptyText}>Crea tu primer plan para empezar</Text>
          </View>
        }
      />

      <TouchableOpacity testID="fab-create-plan" style={[styles.fab, { bottom: 30 + insets.bottom }]} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Crear Nuevo Plan</Text>
                <Text style={styles.modalSubtitle}>Diseña un plan de entrenamiento</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={Colors.icon} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nombre del Plan *</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="fitness" size={20} color={Colors.icon} style={styles.inputIcon} />
                  <TextInput 
                    testID="coach-plan-name-input" 
                    style={styles.input} 
                    placeholder="Ej. Hipertrofia 4 días" 
                    placeholderTextColor={Colors.icon}
                    value={planName}
                    onChangeText={setPlanName}
                    maxLength={100}
                  />
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Descripción (opcional)</Text>
                <View style={[styles.inputWrapper, { height: 100 }]}>
                  <Ionicons name="document-text-outline" size={20} color={Colors.icon} style={[styles.inputIcon, { alignSelf: 'flex-start', marginTop: 12 }]} />
                  <TextInput 
                    testID="coach-plan-desc-input"
                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                    placeholder="Descripción corta del plan" 
                    placeholderTextColor={Colors.icon} 
                    multiline
                    maxLength={1000}
                    value={planDesc}
                    onChangeText={setPlanDesc}
                  />
                </View>
              </View>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Fecha Inicio *</Text>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      testID="coach-plan-start-input"
                      style={[styles.input, styles.dateInput]}
                      placeholder="Fecha"
                      placeholderTextColor={Colors.icon} 
                      value={startDate} 
                      onChangeText={setStartDate}
                      editable={false}
                    />
                    <TouchableOpacity 
                      testID="coach-plan-start-calendar-btn"
                      style={styles.inputIconButton} 
                      onPress={() => setActiveDatePicker(activeDatePicker === 'start' ? null : 'start')}
                    >
                      <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.label}>Fecha Fin *</Text>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      testID="coach-plan-end-input"
                      style={[styles.input, styles.dateInput]}
                      placeholder="Fecha"
                      placeholderTextColor={Colors.icon} 
                      value={endDate} 
                      onChangeText={setEndDate}
                      editable={false}
                    />
                    <TouchableOpacity 
                      testID="coach-plan-end-calendar-btn"
                      style={styles.inputIconButton} 
                      onPress={() => setActiveDatePicker(activeDatePicker === 'end' ? null : 'end')}
                    >
                      <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {activeDatePicker !== null && (
                <View style={styles.calendarContainer}>
                  <View style={styles.calendarHeader}>
                    <Text style={styles.calendarTitle}>
                      {activeDatePicker === 'start' ? 'Seleccionar Fecha Inicio' : 'Seleccionar Fecha Fin'}
                    </Text>
                    <TouchableOpacity onPress={() => setActiveDatePicker(null)} style={styles.calendarCloseButton}>
                      <Ionicons name="close" size={20} color={Colors.icon} />
                    </TouchableOpacity>
                  </View>
                  <Calendar
                    current={new Date().toISOString().split('T')[0]}
                    onDayPress={(day: any) => {
                      if (activeDatePicker === 'start') {
                        setStartDate(day.dateString);
                      } else {
                        setEndDate(day.dateString);
                      }
                      setActiveDatePicker(null);
                    }}
                    theme={{
                      calendarBackground: Colors.surface,
                      textSectionTitleColor: Colors.text,
                      dayTextColor: Colors.text,
                      todayTextColor: Colors.primary,
                      selectedDayTextColor: '#fff',
                      monthTextColor: Colors.text,
                      selectedDayBackgroundColor: Colors.primary,
                      dotColor: Colors.primary,
                      arrowColor: Colors.primary,
                      textDisabledColor: Colors.icon,
                    }}
                  />
                </View>
              )}

              <TouchableOpacity testID="save-plan-btn" style={styles.saveButton} onPress={handleCreatePlan} disabled={creating}>
                {creating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Crear Plan</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
        <ToastHost />
      </Modal>
    </View>
  );
}

// ───────────────────────────────────────────────
// Athlete Workouts Screen (existing)
// ───────────────────────────────────────────────
function AthleteWorkoutsScreen() {
  const styles = athleteStyles;
  const { user } = useAuth();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'my_plans' | 'explore'>('my_plans');
  const [myPlans, setMyPlans] = useState<any[]>([]);
  const [explorePlans, setExplorePlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolling, setEnrolling] = useState<string | null>(null);

  // Recarga al enfocar, no solo al montar: si el coach archiva un plan en el
  // que el atleta está inscrito, deja de aparecer en "Mis Planes" sin
  // necesidad de pull-to-refresh a mano.
  useFocusEffect(
    useCallback(() => {
      if (getUserId(user)) fetchData();
    }, [user])
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      const [myRes, exploreRes] = await Promise.all([
        api.get(`/training/plans/athlete/${getUserId(user)}`),
        api.get(`/training/plans`)
      ]);
      setMyPlans(myRes.data.plans || []);

      // Filtrar los planes de explorar: no mostrar en los que ya está apuntado
      const myIds = new Set((myRes.data.plans || []).map((p: any) => p._id));
      const available = (exploreRes.data.plans || []).filter((p: any) => !myIds.has(p._id));
      setExplorePlans(available);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleEnroll = async (plan: any) => {
    const ok = await confirm({
      title: 'Inscribirte en el plan',
      message: `¿Quieres inscribirte en "${plan.name}"?`,
      confirmText: 'Inscribirme',
      icon: 'add-circle-outline',
    });
    if (!ok) return;
    setEnrolling(plan._id);
    try {
      await api.post(`/training/plans/${plan._id}/enroll`, { athleteId: getUserId(user) });
      toast.success('¡Ya estás dentro!', 'Te has inscrito en el plan. ¡A entrenar!');
      fetchData();
    } catch (error: any) {
      console.error('Error inscribiendose:', error);
      toast.error('No se pudo completar', error.response?.data?.message || 'No hemos podido completar tu inscripción. Inténtalo de nuevo.');
    } finally {
      setEnrolling(null);
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const isExplore = activeTab === 'explore';
    return (
      <TouchableOpacity
        testID={isExplore ? undefined : `athlete-plan-${item._id}`}
        style={styles.planCard}
        onPress={() => {
          if (isExplore) handleEnroll(item);
          else router.push(`/athlete/plan/${item._id}` as Href);
        }}
      >
        <View style={[styles.colorBar, { backgroundColor: isExplore ? Colors.secondary : Colors.primary }]} />
        <View style={styles.planContent}>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle} numberOfLines={1}>{item.name}</Text>
          </View>
          {item.description ? <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text> : null}
          {item.coach?.name && (
            <Text style={styles.coachName}>Por: {item.coach.name}</Text>
          )}
        </View>
        <View style={styles.actionIcon}>
          {enrolling === item._id ? (
            <ActivityIndicator color={Colors.primary} />
          ) : isExplore ? (
            <Ionicons name="add-circle" size={28} color={Colors.secondary} />
          ) : (
            <Ionicons name="chevron-forward" size={24} color={Colors.icon} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const currentData = activeTab === 'my_plans' ? myPlans : explorePlans;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            testID="athlete-tab-my-plans"
            style={[styles.tab, activeTab === 'my_plans' && styles.activeTab]}
            onPress={() => setActiveTab('my_plans')}
          >
            <Text style={[styles.tabText, activeTab === 'my_plans' && styles.activeTabText]}>Mis Planes</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="athlete-tab-explore"
            style={[styles.tab, activeTab === 'explore' && styles.activeTab]}
            onPress={() => setActiveTab('explore')}
          >
            <Text style={[styles.tabText, activeTab === 'explore' && styles.activeTabText]}>Explorar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={currentData}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {activeTab === 'my_plans'
              ? 'No estás inscrito en ningún plan. Ve a "Explorar" para descubrir nuevos planes.'
              : 'No hay planes públicos disponibles en este momento.'}
          </Text>
        }
      />
    </View>
  );
}

// ───────────────────────────────────────────────
// Main Export — Role-based routing
// ───────────────────────────────────────────────
export default function WorkoutsScreen() {
  const { user } = useAuth();

  if (user?.role === 'coach') {
    return <CoachWorkoutsScreen />;
  }
  return <AthleteWorkoutsScreen />;
}

// ───────────────────────────────────────────────
// Styles — Coach
// ───────────────────────────────────────────────
const coachStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: Colors.background, marginBottom: 10 },
  headerTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 32, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: Colors.icon, marginTop: 4, fontWeight: '500' },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    minWidth: 60,
    justifyContent: 'center',
  },
  exportBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '700' },
  listContent: { padding: 16, paddingBottom: 100 },
  planCard: {
    backgroundColor: Colors.background,
    borderRadius: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  planColorBar: { width: 6, height: '100%' },
  planContent: { flex: 1, padding: 16 },
  planTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  planSubtitle: { fontSize: 14, color: Colors.icon, marginBottom: 12 },
  planMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  metaText: { fontSize: 12, fontWeight: '600', color: Colors.link },
  planAction: { padding: 16, paddingLeft: 8 },
  emptyContainer: { 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: 60, 
    paddingHorizontal: 40 
  },
  emptyTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: Colors.text, 
    marginTop: 8 
  },
  emptyText: { 
    fontSize: 14, 
    color: Colors.icon, 
    textAlign: 'center', 
    marginTop: 4 
  },
  fab: {
    position: 'absolute', 
    right: 20, 
    bottom: 30,
    backgroundColor: Colors.primary,
    width: 56, 
    height: 56, 
    borderRadius: 28,
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, 
    shadowRadius: 8, 
    elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { 
    backgroundColor: Colors.background, 
    borderTopLeftRadius: 28, 
    borderTopRightRadius: 28, 
    padding: 24, 
    maxHeight: '85%' 
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: 24 
  },
  modalTitle: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: Colors.text,
    letterSpacing: -0.3
  },
  modalSubtitle: { 
    fontSize: 14, 
    color: Colors.icon, 
    marginTop: 4,
    fontWeight: '500'
  },
  modalCloseButton: {
    padding: 4,
    backgroundColor: Colors.surface,
    borderRadius: 12,
  },
  modalScroll: { paddingBottom: 20 },
  row: { flexDirection: 'row' },
  inputGroup: { marginBottom: 20 },
  label: { 
    fontSize: 13, 
    fontWeight: '600', 
    color: Colors.secondary, 
    marginBottom: 8, 
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
  },
  inputIcon: { marginRight: 12 },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
  },
  dateInput: {
    fontSize: 14,
  },
  inputIconButton: {
    padding: 4,
    marginLeft: 4,
  },
  calendarContainer: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  calendarHeader: {
    padding: 16,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calendarTitle: {
    fontWeight: '700',
    color: Colors.text,
    fontSize: 16,
  },
  calendarCloseButton: {
    padding: 4,
    backgroundColor: Colors.surface,
    borderRadius: 10,
  },
  saveButton: { 
    backgroundColor: Colors.primary, 
    borderRadius: 14, 
    height: 56, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginTop: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: { 
    color: '#fff', 
    fontSize: 16, 
    fontWeight: '700',
    letterSpacing: 0.3
  }
});

// ───────────────────────────────────────────────
// Styles — Athlete
// ───────────────────────────────────────────────
const athleteStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: Colors.background, borderBottomWidth: 1, borderColor: Colors.border },
  tabsContainer: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 8, padding: 4 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 6 },
  activeTab: { backgroundColor: Colors.background, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors.icon },
  activeTabText: { color: Colors.link },
  listContent: { padding: 16 },
  planCard: {
    backgroundColor: Colors.background,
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
  colorBar: { width: 6, height: '100%' },
  planContent: { flex: 1, padding: 16 },
  planHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  planTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginRight: 8 },
  planSubtitle: { fontSize: 13, color: Colors.icon },
  coachName: { fontSize: 12, color: Colors.link, marginTop: 4, fontStyle: 'italic' },
  actionIcon: { paddingLeft: 10 },
  emptyText: { textAlign: 'center', marginVertical: 30, color: Colors.icon, fontSize: 15, paddingHorizontal: 20 }
});
