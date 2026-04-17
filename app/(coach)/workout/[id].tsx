import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput, Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams } from 'expo-router';

export default function CoachWorkoutScreen() {
    const { id } = useLocalSearchParams();
    const [workout, setWorkout] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form states
    const [name, setName] = useState('');
    const [sets, setSets] = useState('');
    const [reps, setReps] = useState('');
    const [load, setLoad] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (id) fetchWorkout();
    }, [id]);

    const fetchWorkout = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/${id}`);
            setWorkout(res.data);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo cargar la sesión.');
        } finally {
            setLoading(false);
        }
    };

    const handleAddExercise = async () => {
        if (!name.trim()) {
            Alert.alert('Error', 'El nombre del ejercicio es obligatorio.');
            return;
        }

        const newExercise = {
            name,
            sets: sets ? parseInt(sets, 10) : 0,
            reps: reps ? parseInt(reps, 10) : 0,
            load: load || '0',
            notes: notes || ''
        };

        const updatedExercises = [...(workout.exercises || []), newExercise];
        updateWorkoutExercises(updatedExercises);
    };

    const handleDeleteExercise = (index: number) => {
        Alert.alert('Confirmar', '¿Seguro que deseas eliminar este ejercicio?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive', onPress: () => {
                    const updatedExercises = [...workout.exercises];
                    updatedExercises.splice(index, 1);
                    updateWorkoutExercises(updatedExercises);
                }
            }
        ]);
    };

    const updateWorkoutExercises = async (exercises: any[]) => {
        setSaving(true);
        try {
            const payload = {
                ...workout,
                exercises
            };
            const res = await api.put(`/training/workouts/${id}`, payload);
            setWorkout(res.data.workout);
            setModalVisible(false);
            resetForm();
        } catch (error) {
            console.error('Error updating exercises:', error);
            Alert.alert('Error', 'No se pudieron guardar los ejercicios.');
        } finally {
            setSaving(false);
        }
    };

    const resetForm = () => {
        setName('');
        setSets('');
        setReps('');
        setLoad('');
        setNotes('');
    };

    const renderItem = ({ item, index }: { item: any; index: number }) => (
        <View style={styles.exerciseCard}>
            <View style={styles.exerciseContent}>
                <Text style={styles.exerciseName}>{item.name}</Text>
                <Text style={styles.exerciseDetails}>
                    {item.sets} series x {item.reps} reps | Carga: {item.load}
                </Text>
                {item.notes ? <Text style={styles.exerciseNotes}>{item.notes}</Text> : null}
            </View>
            <TouchableOpacity testID={`delete-exercise-${index}`} style={styles.deleteButton} onPress={() => handleDeleteExercise(index)}>
                <Ionicons name="trash-outline" size={20} color="#f44336" />
            </TouchableOpacity>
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
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{workout?.name || 'Sesión'}</Text>
                <Text style={styles.subtitle}>{workout?.exercises?.length || 0} ejercicios</Text>
            </View>

            <FlatList
                data={workout?.exercises || []}
                keyExtractor={(_, index) => `ex-${index}`}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={<Text style={styles.emptyText}>No hay ejercicios añadidos. ¡Añade el primero!</Text>}
            />

            <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Añadir Ejercicio</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.light.icon} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView contentContainerStyle={styles.modalScroll}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre del ejercicio *</Text>
                                <TextInput style={styles.input} placeholder="Ej. Dominadas" value={name} onChangeText={setName} />
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                    <Text style={styles.label}>Series</Text>
                                    <TextInput style={styles.input} placeholder="3" keyboardType="numeric" value={sets} onChangeText={setSets} />
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Repeticiones</Text>
                                    <TextInput style={styles.input} placeholder="10" keyboardType="numeric" value={reps} onChangeText={setReps} />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Carga / RPE</Text>
                                <TextInput style={styles.input} placeholder="Ej. 20kg o RPE 8" value={load} onChangeText={setLoad} />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Notas</Text>
                                <TextInput
                                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                                    placeholder="Ej. Descanso de 2 min"
                                    multiline
                                    value={notes}
                                    onChangeText={setNotes}
                                />
                            </View>

                            <TouchableOpacity style={styles.saveButton} onPress={handleAddExercise} disabled={saving}>
                                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Guardar Ejercicio</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors.light.background, borderBottomWidth: 1, borderColor: Colors.light.border },
    title: { fontSize: 24, fontWeight: '800', color: Colors.light.text },
    subtitle: { fontSize: 14, color: Colors.light.icon, marginTop: 4 },
    listContent: { padding: 16, paddingBottom: 100 },
    exerciseCard: {
        backgroundColor: Colors.light.background,
        borderRadius: 12,
        marginBottom: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    exerciseContent: { flex: 1 },
    exerciseName: { fontSize: 16, fontWeight: '700', color: Colors.light.text, marginBottom: 4 },
    exerciseDetails: { fontSize: 13, color: Colors.light.primary, fontWeight: '600', marginBottom: 2 },
    exerciseNotes: { fontSize: 12, color: Colors.light.icon, fontStyle: 'italic' },
    deleteButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 30,
        backgroundColor: Colors.light.primary,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.light.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    emptyText: { textAlign: 'center', marginTop: 40, color: Colors.light.icon, fontSize: 16 },

    // Modal styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: Colors.light.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.light.text },
    modalScroll: { paddingBottom: 20 },
    row: { flexDirection: 'row' },
    inputGroup: { marginBottom: 16 },
    label: { fontSize: 13, fontWeight: '600', color: Colors.light.secondary, marginBottom: 8, textTransform: 'uppercase' },
    input: { backgroundColor: '#f8f9fa', borderWidth: 1, borderColor: '#e9ecef', borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 16, color: Colors.light.text },
    saveButton: { backgroundColor: Colors.light.primary, borderRadius: 12, height: 56, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});
