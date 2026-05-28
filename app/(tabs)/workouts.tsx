import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Modal, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../src/context/ThemeContext';
import { Calendar } from 'react-native-calendars';

// ───────────────────────────────────────────────
// Coach Plan Management
// ───────────────────────────────────────────────
function CoachWorkoutsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { activeTheme } = useAppTheme();
  const styles = getCoachStyles(activeTheme);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeDatePicker, setActiveDatePicker] = useState<'start' | 'end' | null>(null);

  useEffect(() => {
    fetchCoachPlans();
  }, []);

  const fetchCoachPlans = async () => {
    try {
      const res = await api.get(`/training/plans/coach/${getUserId(user)}`);
      setPlans(res.data.plans || res.data);
    } catch (error) {
      console.error('Error fetching plans:', error);
      Alert.alert('Error', 'No se pudieron cargar los planes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreatePlan = async () => {
    if (!planName.trim() || !startDate.trim() || !endDate.trim()) {
      Alert.alert('Error', 'El nombre y las fechas son obligatorios.');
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
      Alert.alert('Error', 'No se pudo crear el plan.');
    } finally {
      setCreating(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity testID="coach-plan-card" style={styles.planCard} onPress={() => router.push(`/coach/plan/${item.id || item._id}`)}>
      <View style={styles.planContent}>
        <Text style={styles.planTitle}>{item.name}</Text>
        {item.description && <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text>}
        <View style={styles.planMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={14} color={Colors[activeTheme].primary} />
            <Text style={styles.dateText}>
              {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
            </Text>
          </View>
          {item.athletes?.length > 0 && (
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={14} color={Colors[activeTheme].secondary} />
              <Text style={styles.athleteCount}>{item.athletes.length} atleta(s)</Text>
            </View>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={24} color={Colors[activeTheme].icon} />
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis Planes</Text>
      </View>
      <FlatList
        data={plans}
        keyExtractor={(item) => item.id || item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCoachPlans(); }} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No has creado planes todavía.</Text>}
      />

      <TouchableOpacity testID="fab-create-plan" style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={30} color="#fff" />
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
              <Text style={styles.modalTitle}>Crear Nuevo Plan</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nombre del Plan *</Text>
                <TextInput testID="coach-plan-name-input" style={styles.input} placeholder="Ej. Hipertrofia 4 días" placeholderTextColor={Colors[activeTheme].icon} value={planName} onChangeText={setPlanName} />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Descripción</Text>
                <TextInput 
                  testID="coach-plan-desc-input"
                  style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                  placeholder="Descripción corta del plan" 
                  placeholderTextColor={Colors[activeTheme].icon} 
                  multiline 
                  value={planDesc} 
                  onChangeText={setPlanDesc} 
                />
              </View>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Fecha Inicio *</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput 
                      testID="coach-plan-start-input" 
                      style={[styles.input, { flex: 1 }]} 
                      placeholder="YYYY-MM-DD" 
                      placeholderTextColor={Colors[activeTheme].icon} 
                      value={startDate} 
                      onChangeText={setStartDate} 
                    />
                    <TouchableOpacity 
                      testID="coach-plan-start-calendar-btn"
                      style={{ padding: 10 }} 
                      onPress={() => setActiveDatePicker(activeDatePicker === 'start' ? null : 'start')}
                    >
                      <Ionicons name="calendar-outline" size={22} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.label}>Fecha Fin *</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput 
                      testID="coach-plan-end-input" 
                      style={[styles.input, { flex: 1 }]} 
                      placeholder="YYYY-MM-DD" 
                      placeholderTextColor={Colors[activeTheme].icon} 
                      value={endDate} 
                      onChangeText={setEndDate} 
                    />
                    <TouchableOpacity 
                      testID="coach-plan-end-calendar-btn"
                      style={{ padding: 10 }} 
                      onPress={() => setActiveDatePicker(activeDatePicker === 'end' ? null : 'end')}
                    >
                      <Ionicons name="calendar-outline" size={22} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {activeDatePicker !== null && (
                <View style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors[activeTheme].border }}>
                  <View style={{ padding: 12, backgroundColor: Colors[activeTheme].background, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontWeight: '700', color: Colors[activeTheme].text }}>
                      {activeDatePicker === 'start' ? 'Seleccionar Fecha Inicio' : 'Seleccionar Fecha Fin'}
                    </Text>
                    <TouchableOpacity onPress={() => setActiveDatePicker(null)}>
                      <Ionicons name="close" size={20} color={Colors[activeTheme].icon} />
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
                      calendarBackground: Colors[activeTheme].surface,
                      textSectionTitleColor: Colors[activeTheme].text,
                      dayTextColor: Colors[activeTheme].text,
                      todayTextColor: Colors[activeTheme].primary,
                      selectedDayTextColor: '#fff',
                      monthTextColor: Colors[activeTheme].text,
                      selectedDayBackgroundColor: Colors[activeTheme].primary,
                      dotColor: Colors[activeTheme].primary,
                      arrowColor: Colors[activeTheme].primary,
                      textDisabledColor: Colors[activeTheme].icon,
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
      </Modal>
    </View>
  );
}

// ───────────────────────────────────────────────
// Athlete Workouts Screen (existing)
// ───────────────────────────────────────────────
function AthleteWorkoutsScreen() {
  const { activeTheme } = useAppTheme();
  const styles = getAthleteStyles(activeTheme);
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'my_plans' | 'explore'>('my_plans');
  const [myPlans, setMyPlans] = useState<any[]>([]);
  const [explorePlans, setExplorePlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolling, setEnrolling] = useState<string | null>(null);

  useEffect(() => {
    if (getUserId(user)) fetchData();
  }, [user]);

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
    Alert.alert('Inscribirse', `¿Quieres inscribirte en "${plan.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Inscribirme',
        onPress: async () => {
          setEnrolling(plan._id);
          try {
            await api.post(`/training/plans/${plan._id}/enroll`, { athleteId: getUserId(user) });
            Alert.alert('¡Éxito!', 'Te has inscrito correctamente en el plan.');
            fetchData();
          } catch (error: any) {
            console.error('Error inscribiendose:', error);
            Alert.alert('Error', error.response?.data?.message || 'No se pudo completar la inscripción.');
          } finally {
            setEnrolling(null);
          }
        }
      }
    ]);
  };

  const renderItem = ({ item }: { item: any }) => {
    const isExplore = activeTab === 'explore';
    return (
      <TouchableOpacity
        testID={isExplore ? undefined : `athlete-plan-${item._id}`}
        style={styles.planCard}
        onPress={() => {
          if (isExplore) handleEnroll(item);
          else router.push(`/athlete/plan/${item._id}` as any);
        }}
      >
        <View style={[styles.colorBar, { backgroundColor: isExplore ? (Colors[activeTheme] as any).secondary : (Colors[activeTheme] as any).primary }]} />
        <View style={styles.planContent}>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle}>{item.name}</Text>
          </View>
          {item.description ? <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text> : null}
          {item.coach?.name && (
            <Text style={styles.coachName}>Por: {item.coach.name}</Text>
          )}
        </View>
        <View style={styles.actionIcon}>
          {enrolling === item._id ? (
            <ActivityIndicator color={Colors[activeTheme].primary} />
          ) : isExplore ? (
            <Ionicons name="add-circle" size={28} color={Colors[activeTheme].secondary} />
          ) : (
            <Ionicons name="chevron-forward" size={24} color={Colors[activeTheme].icon} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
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
const getCoachStyles = (theme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[theme].surface },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: Colors[theme].background, marginBottom: 10 },
  title: { fontSize: 24, fontWeight: '800', color: Colors[theme].text },
  listContent: { padding: 16 },
  planCard: {
    backgroundColor: Colors[theme].background,
    borderRadius: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  planContent: { flex: 1, marginRight: 16 },
  planTitle: { fontSize: 18, fontWeight: '700', color: Colors[theme].text, marginBottom: 4 },
  planSubtitle: { fontSize: 14, color: Colors[theme].icon, marginBottom: 8 },
  planMeta: { gap: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { fontSize: 12, color: Colors[theme].primary, fontWeight: '600' },
  athleteCount: { fontSize: 12, color: Colors[theme].secondary, fontWeight: '600' },
  emptyText: { textAlign: 'center', marginTop: 40, color: Colors[theme].icon, fontSize: 16 },
  fab: {
    position: 'absolute', right: 20, bottom: 30,
    backgroundColor: Colors[theme].primary,
    width: 60, height: 60, borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors[theme].primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 5, elevation: 5,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors[theme].background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors[theme].text },
  modalScroll: { paddingBottom: 20 },
  row: { flexDirection: 'row' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: Colors[theme].secondary, marginBottom: 8, textTransform: 'uppercase' },
  input: { backgroundColor: Colors[theme].surface, borderWidth: 1, borderColor: Colors[theme].border, borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 16, color: Colors[theme].text },
  saveButton: { backgroundColor: Colors[theme].primary, borderRadius: 12, height: 56, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});

// ───────────────────────────────────────────────
// Styles — Athlete
// ───────────────────────────────────────────────
const getAthleteStyles = (activeTheme: "light" | "dark") => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[activeTheme].surface },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: Colors[activeTheme].background, borderBottomWidth: 1, borderColor: Colors[activeTheme].border },
  tabsContainer: { flexDirection: 'row', backgroundColor: Colors[activeTheme].surface, borderRadius: 8, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  activeTab: { backgroundColor: Colors[activeTheme].background, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors[activeTheme].icon },
  activeTabText: { color: Colors[activeTheme].primary },
  listContent: { padding: 16 },
  planCard: {
    backgroundColor: Colors[activeTheme].background,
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
  planTitle: { fontSize: 16, fontWeight: '700', color: Colors[activeTheme].text, marginRight: 8 },
  planSubtitle: { fontSize: 13, color: Colors[activeTheme].icon },
  coachName: { fontSize: 12, color: Colors[activeTheme].primary, marginTop: 4, fontStyle: 'italic' },
  actionIcon: { paddingLeft: 10 },
  emptyText: { textAlign: 'center', marginVertical: 30, color: Colors[activeTheme].icon, fontSize: 15, paddingHorizontal: 20 }
});
