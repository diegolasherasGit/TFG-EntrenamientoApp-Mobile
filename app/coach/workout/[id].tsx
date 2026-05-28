import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput, Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '../../../src/context/ThemeContext';
import { buildExercisePayload, getExerciseDisplayFields } from '../../../src/utils/training';

export default function CoachWorkoutScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);
    const [workout, setWorkout] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editWorkoutModalVisible, setEditWorkoutModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savingWorkout, setSavingWorkout] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    // Form states for workout
    const [editWorkoutName, setEditWorkoutName] = useState('');
    const [editWorkoutDuration, setEditWorkoutDuration] = useState('');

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
            setEditWorkoutName(res.data.name || '');
            setEditWorkoutDuration(res.data.estimatedDuration ? res.data.estimatedDuration.toString() : '60');
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo cargar la sesión.');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateWorkout = async () => {
        if (!editWorkoutName.trim()) {
            Alert.alert('Error', 'El nombre es obligatorio.');
            return;
        }
        setSavingWorkout(true);
        try {
            const payload = {
                name: editWorkoutName,
                estimatedDuration: editWorkoutDuration ? parseInt(editWorkoutDuration, 10) : 60
            };
            const res = await api.put(`/training/workouts/${id}`, payload);
            setWorkout(res.data.workout);
            setEditWorkoutModalVisible(false);
        } catch (error) {
            console.error('Error updating workout:', error);
            Alert.alert('Error', 'No se pudo actualizar la sesión.');
        } finally {
            setSavingWorkout(false);
        }
    };

    const handleDuplicateWorkout = async () => {
        Alert.alert('Duplicar Sesión', '¿Deseas crear una copia de esta sesión?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Duplicar', onPress: async () => {
                    try {
                        const res = await api.post(`/training/workouts/${id}/duplicate`, {});
                        Alert.alert('Éxito', 'Sesión duplicada correctamente.');
                        router.replace(`/coach/workout/${res.data.workout._id || res.data.workout.id}`);
                    } catch (error) {
                        console.error('Error duplicating workout:', error);
                        Alert.alert('Error', 'No se pudo duplicar la sesión.');
                    }
                }
            }
        ]);
    };

    const handleSaveExercise = async () => {
        if (!name.trim()) {
            Alert.alert('Error', 'El nombre del ejercicio es obligatorio.');
            return;
        }

        const exerciseData = buildExercisePayload({ name, sets, reps, load, notes });

        let updatedExercises = [...(workout.exercises || [])];
        if (editingIndex !== null) {
            updatedExercises[editingIndex] = exerciseData;
        } else {
            updatedExercises.push(exerciseData);
        }

        updateWorkoutExercises(updatedExercises);
    };

    const handleEditExercise = (index: number) => {
        const ex = getExerciseDisplayFields(workout.exercises[index]);
        setName(ex.name);
        setSets(ex.sets ? ex.sets.toString() : '');
        setReps(ex.reps ? ex.reps.toString() : '');
        setLoad(ex.load || '');
        setNotes(ex.notes || '');
        setEditingIndex(index);
        setModalVisible(true);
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
            const res = await api.put(`/training/workouts/${id}`, { exercises });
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
        setEditingIndex(null);
    };

    const renderItem = ({ item, index }: { item: any; index: number }) => {
        const ex = getExerciseDisplayFields(item);
        return (
        <View style={styles.exerciseCard}>
            <View style={styles.exerciseContent}>
                <Text style={styles.exerciseName}>{ex.name}</Text>
                <Text style={styles.exerciseDetails}>
                    {ex.sets} series x {ex.reps} reps | Carga: {ex.load}
                </Text>
                {ex.notes ? <Text style={styles.exerciseNotes}>{ex.notes}</Text> : null}
            </View>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <TouchableOpacity testID={`edit-exercise-${index}`} style={styles.editButton} onPress={() => handleEditExercise(index)}>
                    <Ionicons name="pencil" size={20} color={Colors[activeTheme].primary} />
                </TouchableOpacity>
                <TouchableOpacity testID={`delete-exercise-${index}`} style={styles.deleteButton} onPress={() => handleDeleteExercise(index)}>
                    <Ionicons name="trash-outline" size={20} color="#f44336" />
                </TouchableOpacity>
            </View>
        </View>
    );
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{workout?.name || 'Sesión'}</Text>
                    <Text style={styles.subtitle}>
                        {workout?.exercises?.length || 0} ejercicios • {workout?.estimatedDuration || 60} min
                    </Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <TouchableOpacity testID="duplicate-workout-btn" onPress={handleDuplicateWorkout} style={{ padding: 5, marginRight: 15 }}>
                        <Ionicons name="copy-outline" size={24} color="#4CAF50" />
                    </TouchableOpacity>
                    <TouchableOpacity testID="edit-workout-btn" onPress={() => setEditWorkoutModalVisible(true)} style={{ padding: 5 }}>
                        <Ionicons name="pencil" size={24} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                </View>
            </View>

            <FlatList
                data={workout?.exercises || []}
                keyExtractor={(_, index) => `ex-${index}`}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={<Text style={styles.emptyText}>No hay ejercicios añadidos. ¡Añade el primero!</Text>}
            />

            <TouchableOpacity testID="add-exercise-fab" style={styles.fab} onPress={() => setModalVisible(true)}>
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
                            <Text style={styles.modalTitle}>{editingIndex !== null ? 'Editar Ejercicio' : 'Añadir Ejercicio'}</Text>
                            <TouchableOpacity onPress={() => { setModalVisible(false); resetForm(); }}>
                                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre del ejercicio *</Text>
                                <TextInput testID="exercise-name-input" style={styles.input} placeholder="Ej. Dominadas" placeholderTextColor={Colors[activeTheme].icon} value={name} onChangeText={setName} />
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                    <Text style={styles.label}>Series</Text>
                                    <TextInput testID="exercise-sets-input" style={styles.input} placeholder="3" placeholderTextColor={Colors[activeTheme].icon} keyboardType="numeric" value={sets} onChangeText={setSets} />
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Repeticiones</Text>
                                    <TextInput testID="exercise-reps-input" style={styles.input} placeholder="10" placeholderTextColor={Colors[activeTheme].icon} keyboardType="numeric" value={reps} onChangeText={setReps} />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Carga / RPE</Text>
                                <TextInput style={styles.input} placeholder="Ej. 20kg o RPE 8" placeholderTextColor={Colors[activeTheme].icon} value={load} onChangeText={setLoad} />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Notas</Text>
                                <TextInput
                                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                                    placeholder="Ej. Descanso de 2 min"
                                    placeholderTextColor={Colors[activeTheme].icon}
                                    multiline
                                    value={notes}
                                    onChangeText={setNotes}
                                />
                            </View>

                            <TouchableOpacity testID="save-exercise-btn" style={styles.saveButton} onPress={handleSaveExercise} disabled={saving}>
                                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{editingIndex !== null ? 'Actualizar Ejercicio' : 'Guardar Ejercicio'}</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Modal para editar la sesión (metadata) */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={editWorkoutModalVisible}
                onRequestClose={() => setEditWorkoutModalVisible(false)}
            >
                <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Editar Sesión</Text>
                            <TouchableOpacity onPress={() => setEditWorkoutModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre de la Sesión *</Text>
                                <TextInput style={styles.input} placeholder="Ej. Día de Pierna" placeholderTextColor={Colors[activeTheme].icon} value={editWorkoutName} onChangeText={setEditWorkoutName} />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Duración Estimada (minutos)</Text>
                                <TextInput style={styles.input} placeholder="60" placeholderTextColor={Colors[activeTheme].icon} keyboardType="numeric" value={editWorkoutDuration} onChangeText={setEditWorkoutDuration} />
                            </View>
                            <TouchableOpacity testID="save-workout-metadata-btn" style={styles.saveButton} onPress={handleUpdateWorkout} disabled={savingWorkout}>
                                {savingWorkout ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Guardar Cambios</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors[theme].background, borderBottomWidth: 1, borderColor: Colors[theme].border, flexDirection: 'row', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: '800', color: Colors[theme].text },
    subtitle: { fontSize: 14, color: Colors[theme].icon, marginTop: 4 },
    listContent: { padding: 16, paddingBottom: 100 },
    exerciseCard: {
        backgroundColor: Colors[theme].background,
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
    exerciseName: { fontSize: 16, fontWeight: '700', color: Colors[theme].text, marginBottom: 4 },
    exerciseDetails: { fontSize: 13, color: Colors[theme].primary, fontWeight: '600', marginBottom: 2 },
    exerciseNotes: { fontSize: 12, color: Colors[theme].icon, fontStyle: 'italic' },
    editButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(33, 150, 243, 0.1)', marginRight: 8 },
    deleteButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 30,
        backgroundColor: Colors[theme].primary,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors[theme].primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    emptyText: { textAlign: 'center', marginTop: 40, color: Colors[theme].icon, fontSize: 16 },

    // Modal styles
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
