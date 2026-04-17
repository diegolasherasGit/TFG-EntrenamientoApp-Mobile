import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function CoachPlanWorkoutsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [plan, setPlan] = useState<any>(null);
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (id) fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [planRes, workoutsRes] = await Promise.all([
                api.get(`/training/plans/${id}`),
                api.get(`/training/workouts/plan/${id}`)
            ]);
            setPlan(planRes.data.plan);
            setWorkouts(workoutsRes.data);
        } catch (error) {
            console.error('Error fetching plan data:', error);
            Alert.alert('Error', 'No se pudieron cargar los datos del plan y sesiones.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateWorkout = async () => {
        setIsCreating(true);
        try {
            const newWorkout = {
                planId: id,
                date: new Date().toISOString(),
                name: `Sesión ${workouts.length + 1}`
            };
            await api.post('/training/workouts', newWorkout);
            fetchData(); // Refresh to get the new workout
        } catch (error) {
            console.error('Error creating workout:', error);
            Alert.alert('Error', 'No se pudo crear la sesión.');
        } finally {
            setIsCreating(false);
        }
    };

    const renderWorkoutItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.workoutCard} onPress={() => router.push(`/(coach)/workout/${item.id || item._id}`)}>
            <View style={styles.workoutIconContainer}>
                <Ionicons name="barbell" size={24} color="#fff" />
            </View>
            <View style={styles.workoutContent}>
                <Text style={styles.workoutTitle}>{item.name}</Text>
                <Text style={styles.workoutSubtitle}>{item.exercises?.length || 0} ejercicios programados</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors.light.icon} />
        </TouchableOpacity>
    );

    const renderAthleteItem = ({ item }: { item: any }) => (
        <View style={styles.athleteBubble}>
            <View style={styles.athleteAvatar}>
                <Text style={styles.athleteAvatarText}>{item.name ? item.name.charAt(0).toUpperCase() : 'A'}</Text>
            </View>
            <Text style={styles.athleteName} numberOfLines={1}>{item.name}</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{plan?.name || 'Plan de Entrenamiento'}</Text>
                <Text style={styles.subtitle}>{plan?.description || 'Gestionando el plan'}</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Atletas Inscritos ({plan?.athletes?.length || 0})</Text>
                {plan?.athletes && plan.athletes.length > 0 ? (
                    <FlatList
                        data={plan.athletes}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={(item) => item._id || item.id}
                        renderItem={renderAthleteItem}
                        contentContainerStyle={styles.athletesList}
                    />
                ) : (
                    <Text style={styles.emptyText}>No hay atletas inscritos en este plan.</Text>
                )}
            </View>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Sesiones de Entrenamiento</Text>
                <TouchableOpacity style={styles.createButtonSmall} onPress={handleCreateWorkout} disabled={isCreating}>
                    {isCreating ? <ActivityIndicator color="#fff" size="small" /> : (
                        <Ionicons name="add" size={20} color="#fff" />
                    )}
                </TouchableOpacity>
            </View>

            <View style={styles.listContent}>
                {workouts.length > 0 ? (
                    workouts.map((item) => <React.Fragment key={item.id || item._id}>{renderWorkoutItem({ item })}</React.Fragment>)
                ) : (
                    <Text style={styles.emptyText}>No hay sesiones en este plan.</Text>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors.light.background, borderBottomWidth: 1, borderColor: Colors.light.border },
    title: { fontSize: 24, fontWeight: '800', color: Colors.light.text },
    subtitle: { fontSize: 14, color: Colors.light.icon, marginTop: 4 },
    section: { padding: 20, backgroundColor: Colors.light.background, marginBottom: 10 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: Colors.light.background },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.light.text },
    createButtonSmall: {
        backgroundColor: Colors.light.primary,
        width: 36, height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.light.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 2,
    },
    athletesList: { paddingTop: 12 },
    athleteBubble: { alignItems: 'center', marginRight: 16, width: 70 },
    athleteAvatar: {
        width: 56, height: 56,
        borderRadius: 28,
        backgroundColor: Colors.light.accent,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    athleteAvatarText: { color: Colors.light.secondary, fontSize: 20, fontWeight: '800' },
    athleteName: { fontSize: 12, color: Colors.light.text, textAlign: 'center', fontWeight: '500' },
    listContent: { padding: 16, backgroundColor: Colors.light.background },
    workoutCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.light.border,
    },
    workoutIconContainer: {
        width: 48, height: 48,
        borderRadius: 12,
        backgroundColor: Colors.light.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    workoutContent: { flex: 1 },
    workoutTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text, marginBottom: 4 },
    workoutSubtitle: { fontSize: 13, color: Colors.light.icon },
    emptyText: { textAlign: 'center', marginVertical: 20, color: Colors.light.icon, fontSize: 14 }
});
