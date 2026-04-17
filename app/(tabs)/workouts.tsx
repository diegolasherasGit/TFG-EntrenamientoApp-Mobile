import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function WorkoutsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'my_plans' | 'explore'>('my_plans');
  const [myPlans, setMyPlans] = useState<any[]>([]);
  const [explorePlans, setExplorePlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolling, setEnrolling] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [myRes, exploreRes] = await Promise.all([
        api.get(`/training/plans/athlete/${user?.id}`),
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
            await api.post(`/training/plans/${plan._id}/enroll`, { athleteId: user?.id });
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
        style={styles.planCard}
        onPress={() => {
          if (isExplore) handleEnroll(item);
          else router.push(`/athlete/plan/${item._id}` as any);
        }}
      >
        <View style={[styles.colorBar, { backgroundColor: isExplore ? Colors.light.secondary : Colors.light.primary }]} />
        <View style={styles.planContent}>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle}>{item.name}</Text>
          </View>
          {item.description ? <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text> : null}
          {isExplore && item.coach?.name && (
            <Text style={styles.coachName}>Por: {item.coach.name}</Text>
          )}
        </View>
        <View style={styles.actionIcon}>
          {enrolling === item._id ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : isExplore ? (
            <Ionicons name="add-circle" size={28} color={Colors.light.secondary} />
          ) : (
            <Ionicons name="chevron-forward" size={24} color={Colors.light.icon} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  const currentData = activeTab === 'my_plans' ? myPlans : explorePlans;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Entrenamientos</Text>
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'my_plans' && styles.activeTab]}
            onPress={() => setActiveTab('my_plans')}
          >
            <Text style={[styles.tabText, activeTab === 'my_plans' && styles.activeTabText]}>Mis Planes</Text>
          </TouchableOpacity>
          <TouchableOpacity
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.surface },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 24, backgroundColor: Colors.light.background, borderBottomWidth: 1, borderColor: '#eee' },
  title: { fontSize: 28, fontWeight: '800', color: Colors.light.text, marginBottom: 16 },
  tabsContainer: { flexDirection: 'row', backgroundColor: '#f0f0f0', borderRadius: 8, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  activeTab: { backgroundColor: Colors.light.surface, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors.light.icon },
  activeTabText: { color: Colors.light.primary },
  listContent: { padding: 16 },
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
  colorBar: { width: 6, height: '100%' },
  planContent: { flex: 1, padding: 16 },
  planHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  planTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text, marginRight: 8 },
  planSubtitle: { fontSize: 13, color: Colors.light.icon },
  coachName: { fontSize: 12, color: Colors.light.primary, marginTop: 4, fontStyle: 'italic' },
  actionIcon: { paddingLeft: 10 },
  emptyText: { textAlign: 'center', marginVertical: 30, color: Colors.light.icon, fontSize: 15, paddingHorizontal: 20 }
});
