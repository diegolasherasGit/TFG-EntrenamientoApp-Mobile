import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '../../../src/context/ThemeContext';
import { parseWorkoutsList } from '../../../src/utils/training';

export default function AthletePlanScreen() {
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);
    const { id } = useLocalSearchParams();
    const router = useRouter();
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
            Alert.alert('Error', 'No se pudieron cargar los datos del plan y sesiones.');
        } finally {
            setLoading(false);
        }
    };

    const renderWorkoutItem = ({ item }: { item: any }) => (
        <TouchableOpacity testID={`athlete-workout-${item.id || item._id}`} style={styles.workoutCard} onPress={() => router.push(`/athlete/workout/${item.id || item._id}` as any)}>
            <View style={styles.workoutIconContainer}>
                <Ionicons name="barbell" size={24} color="#fff" />
            </View>
            <View style={styles.workoutContent}>
                <Text style={styles.workoutTitle}>{item.name}</Text>
                <Text style={styles.workoutSubtitle}>{item.exercises?.length || 0} ejercicios programados</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors[activeTheme].primary} />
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
                <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <View style={{flex: 1}}>
                    <Text style={styles.title}>{plan?.name || 'Plan de Entrenamiento'}</Text>
                    <Text style={styles.subtitle}>{plan?.description || 'Prepárate para darlo todo'}</Text>
                    {plan?.coach && (
                        <Text style={styles.coach}>Entrenador: {plan.coach.name}</Text>
                    )}
                </View>
                <TouchableOpacity testID="plan-chat-btn" onPress={() => router.push({ pathname: '/athlete/plan/chat', params: { planId: id, planName: plan?.name } } as any)} style={{padding: 5}}>
                    <Ionicons name="chatbubbles-outline" size={24} color={Colors[activeTheme].primary} />
                </TouchableOpacity>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tus Compañeros ({plan?.athletes?.length || 0})</Text>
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
                    <Text style={styles.emptyText}>No hay compañeros inscritos en este plan.</Text>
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

const getStyles = (activeTheme: "light" | "dark") => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[activeTheme].surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors[activeTheme].background, borderBottomWidth: 1, borderColor: Colors[activeTheme].border, flexDirection: 'row', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: '800', color: Colors[activeTheme].text },
    subtitle: { fontSize: 14, color: Colors[activeTheme].icon, marginTop: 4 },
    coach: { fontSize: 12, color: Colors[activeTheme].primary, marginTop: 8, fontStyle: 'italic', fontWeight: 'bold' },
    section: { padding: 20, backgroundColor: Colors[activeTheme].background, marginBottom: 10 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: Colors[activeTheme].surface },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors[activeTheme].text },
    athletesList: { paddingTop: 12 },
    athleteBubble: { alignItems: 'center', marginRight: 16, width: 70 },
    athleteAvatar: {
        width: 50, height: 50,
        borderRadius: 25,
        backgroundColor: Colors[activeTheme].secondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    athleteAvatarText: { color: '#fff', fontSize: 18, fontWeight: '800' },
    athleteName: { fontSize: 11, color: Colors[activeTheme].text, textAlign: 'center', fontWeight: '500' },
    listContent: { padding: 16, backgroundColor: Colors[activeTheme].surface },
    workoutCard: {
        backgroundColor: Colors[activeTheme].background,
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
        backgroundColor: Colors[activeTheme].secondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    workoutContent: { flex: 1 },
    workoutTitle: { fontSize: 16, fontWeight: '700', color: Colors[activeTheme].text, marginBottom: 4 },
    workoutSubtitle: { fontSize: 13, color: Colors[activeTheme].icon },
    emptyText: { textAlign: 'center', marginVertical: 30, color: Colors[activeTheme].icon, fontSize: 15 }
});
