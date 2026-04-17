import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';

export default function AthleteWorkoutScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();

    const [workout, setWorkout] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Workout log state
    const [exercisesLog, setExercisesLog] = useState<any[]>([]);
    const [generalNotes, setGeneralNotes] = useState('');

    useEffect(() => {
        if (id) fetchWorkout();
    }, [id]);

    const fetchWorkout = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/${id}`);
            const wdata = res.data;
            setWorkout(wdata);

            // Initialize logging state based on the template
            if (wdata.exercises) {
                const initLog = wdata.exercises.map((ex: any) => ({
                    name: ex.name,
                    sets: ex.sets?.toString() || '0',
                    reps: ex.reps?.toString() || '0',
                    load: ex.load || '',
                    completed: false,
                    notes: ''
                }));
                setExercisesLog(initLog);
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo cargar la sesión.');
        } finally {
            setLoading(false);
        }
    };

    const updateExerciseLog = (index: number, field: string, value: any) => {
        const updated = [...exercisesLog];
        updated[index] = { ...updated[index], [field]: value };
        setExercisesLog(updated);
    };

    const toggleCompleted = (index: number) => {
        const updated = [...exercisesLog];
        updated[index].completed = !updated[index].completed;
        setExercisesLog(updated);
    };

    const handleSubmitLog = async () => {
        Alert.alert(
            'Finalizar',
            '¿Seguro que deseas finalizar y guardar este entrenamiento?',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Finalizar', onPress: submitLogToApi }
            ]
        );
    };

    const submitLogToApi = async () => {
        setSubmitting(true);
        try {
            // Parser los datos al formato correcto (Number)
            const parsedExercises = exercisesLog.map(ex => ({
                name: ex.name,
                sets: parseInt(ex.sets, 10) || 0,
                reps: parseInt(ex.reps, 10) || 0,
                load: ex.load,
                completed: ex.completed,
                notes: ex.notes
            }));

            const payload = {
                athleteId: user?.id,
                workoutId: id,
                completed: true,
                notes: generalNotes,
                exercises: parsedExercises
            };

            await api.post('/training/logs', payload);
            Alert.alert('¡Excelente!', 'Buen trabajo. Has finalizado tu entrenamiento con éxito.', [
                { text: 'Ok', onPress: () => router.back() } // Return to plan
            ]);
        } catch (error: any) {
            console.error('Error submitting log:', error);
            Alert.alert('Error', error.response?.data?.message || 'No se pudo guardar el entrenamiento.');
        } finally {
            setSubmitting(false);
        }
    };

    const renderItem = ({ item, index }: { item: any, index: number }) => (
        <View style={[styles.exerciseCard, item.completed && styles.exerciseCardCompleted]}>
            <View style={styles.cardHeader}>
                <Text style={styles.exerciseName}>{item.name}</Text>
                <TouchableOpacity onPress={() => toggleCompleted(index)}>
                    <Ionicons
                        name={item.completed ? "checkmark-circle" : "ellipse-outline"}
                        size={28}
                        color={item.completed ? Colors.light.primary : Colors.light.icon}
                    />
                </TouchableOpacity>
            </View>

            <View style={styles.row}>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Series</Text>
                    <TextInput
                        style={styles.inputSmall}
                        keyboardType="numeric"
                        value={item.sets}
                        onChangeText={(val) => updateExerciseLog(index, 'sets', val)}
                    />
                </View>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Reps</Text>
                    <TextInput
                        style={styles.inputSmall}
                        keyboardType="numeric"
                        value={item.reps}
                        onChangeText={(val) => updateExerciseLog(index, 'reps', val)}
                    />
                </View>
                <View style={[styles.inputGroup, { flex: 2 }]}>
                    <Text style={styles.label}>Carga</Text>
                    <TextInput
                        style={styles.inputSmall}
                        value={item.load}
                        onChangeText={(val) => updateExerciseLog(index, 'load', val)}
                        placeholder="Ej. BW, 80kg"
                    />
                </View>
            </View>

            <View style={styles.inputGroupMerged}>
                <Text style={styles.label}>Sensaciones / Notas</Text>
                <TextInput
                    style={styles.inputNote}
                    value={item.notes}
                    onChangeText={(val) => updateExerciseLog(index, 'notes', val)}
                    placeholder="Escribe aquí notas adicionales..."
                />
            </View>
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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
            <FlatList
                data={exercisesLog}
                keyExtractor={(_, index) => `ex-${index}`}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListHeaderComponent={
                    <View style={styles.header}>
                        <Text style={styles.title}>{workout?.name || 'Entrenamiento'}</Text>
                        <Text style={styles.subtitle}>Completa los ejercicios y ajusta los valores reales logrados.</Text>
                    </View>
                }
                ListFooterComponent={
                    <View style={styles.footer}>
                        <Text style={styles.label}>Notas Generales del Entrenamiento</Text>
                        <TextInput
                            style={styles.generalNotes}
                            multiline
                            placeholder="¿Cómo te sentiste de energía hoy?"
                            value={generalNotes}
                            onChangeText={setGeneralNotes}
                        />
                        <TouchableOpacity style={styles.submitButton} onPress={handleSubmitLog} disabled={submitting}>
                            {submitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitButtonText}>Finalizar Entrenamiento</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                }
            />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { paddingBottom: 20 },
    title: { fontSize: 26, fontWeight: '800', color: Colors.light.text },
    subtitle: { fontSize: 14, color: Colors.light.icon, marginTop: 4 },
    listContent: { padding: 20 },

    exerciseCard: {
        backgroundColor: Colors.light.background,
        borderRadius: 12,
        marginBottom: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.light.border,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1
    },
    exerciseCardCompleted: {
        borderColor: Colors.light.primary,
        backgroundColor: '#f1f8ee' // light green tint
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    exerciseName: { fontSize: 18, fontWeight: '700', color: Colors.light.text },

    row: { flexDirection: 'row', justifyContent: 'space-between' },
    inputGroup: { flex: 1, marginRight: 8 },
    inputGroupMerged: { marginTop: 12 },
    label: { fontSize: 12, fontWeight: '600', color: Colors.light.icon, marginBottom: 4, textTransform: 'uppercase' },
    inputSmall: { backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: '#e9ecef', borderRadius: 8, height: 40, paddingHorizontal: 10, color: Colors.light.text },
    inputNote: { backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: '#e9ecef', borderRadius: 8, height: 40, paddingHorizontal: 10, color: Colors.light.text },

    footer: { marginTop: 24, paddingBottom: 40 },
    generalNotes: { backgroundColor: Colors.light.background, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, minHeight: 80, padding: 12, color: Colors.light.text, textAlignVertical: 'top', marginBottom: 20 },

    submitButton: { backgroundColor: Colors.light.primary, height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center', shadowColor: Colors.light.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 4 },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' }
});
