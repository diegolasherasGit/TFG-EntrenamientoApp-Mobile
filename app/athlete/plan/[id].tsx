import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { formatWorkoutTime, parseWorkoutsList } from '../../../src/utils/training';
import type { Href } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { getUserId } from '../../../src/types/user';

export default function AthletePlanScreen() {
    const toast = useToast();
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const myId = getUserId(user);
    const [plan, setPlan] = useState<any>(null);
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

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
            setWorkouts(parseWorkoutsList(workoutsRes.data));
        } catch (error) {
            console.error('Error fetching plan data:', error);
            toast.error('Vaya...', 'No hemos podido cargar el plan y sus sesiones. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    const renderWorkoutItem = ({ item }: { item: any }) => (
        <TouchableOpacity testID={`athlete-workout-${item.id || item._id}`} style={styles.workoutCard} onPress={() => router.push(`/athlete/workout/${item.id || item._id}` as Href)}>
            <View style={styles.workoutIconContainer}>
                <Ionicons name="barbell" size={24} color="#fff" />
            </View>
            <View style={styles.workoutContent}>
                <Text style={styles.workoutTitle} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.workoutSubtitle}>
                    {item.date ? `${new Date(item.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}${formatWorkoutTime(item) ? ` • ${formatWorkoutTime(item)}` : ''} • ` : ''}
                    {item.exercises?.length || 0} ejercicios programados
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors.primary} />
        </TouchableOpacity>
    );

    // "Compañeros" = el resto de inscritos en el plan, sin incluirse a uno mismo.
    const teammates = (plan?.athletes || []).filter((a: any) => (a._id || a.id) !== myId);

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
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTextContainer}>
                    <Text style={styles.title}>{plan?.name || 'Plan de Entrenamiento'}</Text>
                    <Text style={styles.subtitle}>{plan?.description || 'Prepárate para darlo todo'}</Text>
                    {plan?.coach && (
                        <Text style={styles.coach}>Entrenador: {plan.coach.name}</Text>
                    )}
                </View>
                <View style={styles.actionButtons}>
                    <TouchableOpacity testID="plan-chat-btn" onPress={() => router.push({ pathname: '/athlete/plan/chat', params: { planId: id, planName: plan?.name } } as Href)} style={[styles.actionButton, styles.actionButtonPrimary]}>
                        <Ionicons name="chatbubbles-outline" size={20} color={Colors.primary} />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tus Compañeros ({teammates.length})</Text>
                {teammates.length > 0 ? (
                    <FlatList
                        data={teammates}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={(item) => item._id || item.id}
                        renderItem={renderAthleteItem}
                        contentContainerStyle={styles.athletesList}
                    />
                ) : (
                    <Text style={styles.emptyText}>No hay más compañeros inscritos en este plan.</Text>
                )}
            </View>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Tus Sesiones</Text>
            </View>

            <View style={styles.listContent}>
                {workouts.length > 0 ? (
                    workouts.map((item) => <React.Fragment key={item.id || item._id}>{renderWorkoutItem({ item })}</React.Fragment>)
                ) : (
                    <Text style={styles.emptyText}>Tu entrenador aún no ha añadido sesiones a este plan.</Text>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { 
        padding: 24, 
        backgroundColor: Colors.background, 
        borderBottomWidth: 0,
        shadowColor: Colors.border,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    headerTextContainer: {
        marginBottom: 16,
    },
    title: { fontSize: 26, fontWeight: '700', color: Colors.text, letterSpacing: -0.2, lineHeight: 32 },
    subtitle: { fontSize: 15, color: Colors.icon, marginTop: 6, fontWeight: '400', lineHeight: 20 },
    coach: { fontSize: 12, color: Colors.link, marginTop: 8, fontStyle: 'italic', fontWeight: 'bold' },
    actionButtons: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
    actionButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    actionButtonPrimary: {
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderColor: Colors.primary,
    },
    section: { padding: 20, backgroundColor: Colors.background, marginBottom: 10 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: Colors.surface },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
    athletesList: { paddingTop: 12 },
    athleteBubble: { alignItems: 'center', marginRight: 16, width: 70 },
    athleteAvatar: {
        width: 50, height: 50,
        borderRadius: 25,
        backgroundColor: Colors.secondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    athleteAvatarText: { color: '#fff', fontSize: 18, fontWeight: '800' },
    athleteName: { fontSize: 11, color: Colors.text, textAlign: 'center', fontWeight: '500' },
    listContent: { padding: 16, backgroundColor: Colors.surface },
    workoutCard: {
        backgroundColor: Colors.background,
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    workoutIconContainer: {
        width: 48, height: 48,
        borderRadius: 12,
        backgroundColor: Colors.secondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    workoutContent: { flex: 1 },
    workoutTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 4 },
    workoutSubtitle: { fontSize: 13, color: Colors.icon },
    emptyText: { textAlign: 'center', marginVertical: 30, color: Colors.icon, fontSize: 15 }
});
