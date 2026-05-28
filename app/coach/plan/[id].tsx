import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '../../../src/context/ThemeContext';
import { parseWorkoutsList } from '../../../src/utils/training';
import { Calendar } from 'react-native-calendars';

export default function CoachPlanWorkoutsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);
    const [plan, setPlan] = useState<any>(null);
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editName, setEditName] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editStartDate, setEditStartDate] = useState('');
    const [editEndDate, setEditEndDate] = useState('');
    const [saving, setSaving] = useState(false);
    const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
    const [duplicateName, setDuplicateName] = useState('');
    const [duplicateStartDate, setDuplicateStartDate] = useState('');
    const [duplicateEndDate, setDuplicateEndDate] = useState('');
    const [duplicating, setDuplicating] = useState(false);
    const [createWorkoutModalVisible, setCreateWorkoutModalVisible] = useState(false);
    const [newWorkoutName, setNewWorkoutName] = useState('');
    const [newWorkoutDate, setNewWorkoutDate] = useState('');
    const [newWorkoutDuration, setNewWorkoutDuration] = useState('60');
    const [activeDatePicker, setActiveDatePicker] = useState<'start' | 'end' | 'workoutDate' | null>(null);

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
            const p = planRes.data.plan;
            setPlan(p);
            setEditName(p.name);
            setEditDesc(p.description || '');
            if(p.startDate) setEditStartDate(p.startDate.substring(0, 10));
            if(p.endDate) setEditEndDate(p.endDate.substring(0, 10));
            setWorkouts(parseWorkoutsList(workoutsRes.data));
        } catch (error) {
            console.error('Error fetching plan data:', error);
            Alert.alert('Error', 'No se pudieron cargar los datos del plan y sesiones.');
        } finally {
            setLoading(false);
        }
    };

    const openCreateWorkoutModal = () => {
        setNewWorkoutName('');
        setNewWorkoutDuration('60');
        setNewWorkoutDate(new Date().toISOString().split('T')[0]);
        setCreateWorkoutModalVisible(true);
    };

    const handleCreateWorkout = async () => {
        const trimmedName = newWorkoutName.trim();
        if (!trimmedName || !newWorkoutDate) {
            Alert.alert('Error', 'El nombre y la fecha de la sesión son obligatorios.');
            return;
        }
        setIsCreating(true);
        try {
            const newWorkout = {
                planId: id,
                date: new Date(newWorkoutDate).toISOString(),
                name: trimmedName,
                estimatedDuration: newWorkoutDuration ? parseInt(newWorkoutDuration, 10) : 60
            };
            await api.post('/training/workouts', newWorkout);
            setCreateWorkoutModalVisible(false);
            setNewWorkoutName('');
            fetchData();
        } catch (error) {
            console.error('Error creating workout:', error);
            Alert.alert('Error', 'No se pudo crear la sesión.');
        } finally {
            setIsCreating(false);
        }
    };

    const handleEditPlan = async () => {
        setSaving(true);
        try {
            await api.put(`/training/plans/${id}`, {
                name: editName,
                description: editDesc,
                startDate: editStartDate,
                endDate: editEndDate
            });
            setEditModalVisible(false);
            fetchData();
        } catch (error) {
            console.error('Error updating plan:', error);
            Alert.alert('Error', 'No se pudo actualizar el plan.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeletePlan = () => {
        Alert.alert('Eliminar Plan', '¿Estás seguro de que quieres archivar/eliminar este plan?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: async () => {
                try {
                    await api.delete(`/training/plans/${id}`);
                    router.replace('/(tabs)/workouts');
                } catch (error) {
                    console.error('Error deleting plan:', error);
                    Alert.alert('Error', 'No se pudo eliminar el plan.');
                }
            }}
        ]);
    };

    const handleDuplicatePlan = async () => {
        setDuplicating(true);
        try {
            const res = await api.post(`/training/plans/${id}/duplicate`, {
                name: duplicateName,
                startDate: duplicateStartDate,
                endDate: duplicateEndDate
            });
            setDuplicateModalVisible(false);
            Alert.alert('Éxito', 'Plan duplicado correctamente.');
            router.replace(`/coach/plan/${res.data.plan._id || res.data.plan.id}`);
        } catch (error) {
            console.error('Error duplicating plan:', error);
            Alert.alert('Error', 'No se pudo duplicar el plan.');
        } finally {
            setDuplicating(false);
        }
    };

    const openDuplicateModal = () => {
        setDuplicateName(`Copia de ${plan?.name || 'Plan'}`);
        setDuplicateStartDate(plan?.startDate ? plan.startDate.substring(0, 10) : '');
        setDuplicateEndDate(plan?.endDate ? plan.endDate.substring(0, 10) : '');
        setDuplicateModalVisible(true);
    };

    const handleDuplicateWorkout = async (workoutId: string) => {
        try {
            await api.post(`/training/workouts/${workoutId}/duplicate`, {});
            fetchData();
        } catch (error) {
            console.error('Error duplicating workout:', error);
            Alert.alert('Error', 'No se pudo duplicar la sesión.');
        }
    };

    const handleDeleteWorkout = (workoutId: string) => {
        Alert.alert('Eliminar Sesión', '¿Estás seguro de eliminar esta sesión?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: async () => {
                try {
                    await api.delete(`/training/workouts/${workoutId}`);
                    fetchData();
                } catch (error) {
                    console.error('Error deleting workout:', error);
                    Alert.alert('Error', 'No se pudo eliminar la sesión.');
                }
            }}
        ]);
    };

    const renderWorkoutItem = ({ item }: { item: any }) => (
        <View style={styles.workoutCard}>
            <TouchableOpacity style={{flex: 1, flexDirection: 'row', alignItems: 'center'}} onPress={() => router.push(`/coach/workout/${item.id || item._id}`)}>
                <View style={styles.workoutIconContainer}>
                    <Ionicons name="barbell" size={24} color="#fff" />
                </View>
                <View style={styles.workoutContent}>
                    <Text style={styles.workoutTitle}>{item.name}</Text>
                    <Text style={styles.workoutSubtitle}>{item.exercises?.length || 0} ejercicios programados</Text>
                    {item.date && (
                        <Text style={[styles.workoutSubtitle, { color: Colors[activeTheme].primary, marginTop: 4, fontWeight: '600' }]}>
                            {new Date(item.date).toLocaleDateString()}
                        </Text>
                    )}
                </View>
                <Ionicons name="chevron-forward" size={24} color={Colors[activeTheme].icon} style={{marginRight: 10}} />
            </TouchableOpacity>
            <TouchableOpacity testID={`duplicate-workout-${item.id || item._id}`} onPress={() => handleDuplicateWorkout(item.id || item._id)} style={[styles.deleteButtonSmall, {backgroundColor: 'rgba(76, 175, 80, 0.1)', marginRight: 8}]}>
                <Ionicons name="copy-outline" size={20} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity testID={`delete-workout-${item.id || item._id}`} onPress={() => handleDeleteWorkout(item.id || item._id)} style={styles.deleteButtonSmall}>
                <Ionicons name="trash-outline" size={20} color="#f44336" />
            </TouchableOpacity>
        </View>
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
        <View style={styles.container}>
            <ScrollView>
                <View style={styles.header}>
                <View style={{flex: 1}}>
                    <Text style={styles.title}>{plan?.name || 'Plan de Entrenamiento'}</Text>
                    <Text style={styles.subtitle}>{plan?.description || 'Gestionando el plan'}</Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <TouchableOpacity testID="plan-chat-btn" onPress={() => router.push({ pathname: '/coach/plan/chat', params: { planId: id, planName: plan?.name } } as any)} style={{marginRight: 15, padding: 5}}>
                        <Ionicons name="chatbubbles-outline" size={24} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                    <TouchableOpacity testID="duplicate-plan-btn" onPress={openDuplicateModal} style={{marginRight: 15, padding: 5}}>
                        <Ionicons name="copy-outline" size={24} color="#4CAF50" />
                    </TouchableOpacity>
                    <TouchableOpacity testID="edit-plan-btn" onPress={() => setEditModalVisible(true)} style={{marginRight: 15, padding: 5}}>
                        <Ionicons name="pencil" size={24} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                    <TouchableOpacity testID="delete-plan-btn" onPress={handleDeletePlan} style={{padding: 5}}>
                        <Ionicons name="trash" size={24} color="#f44336" />
                    </TouchableOpacity>
                </View>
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
                <TouchableOpacity testID="create-workout-btn" style={styles.createButtonSmall} onPress={openCreateWorkoutModal} disabled={isCreating}>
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

            <Modal
                animationType="slide"
                transparent={true}
                visible={createWorkoutModalVisible}
                onRequestClose={() => setCreateWorkoutModalVisible(false)}
            >
                <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Nueva Sesión</Text>
                            <TouchableOpacity onPress={() => setCreateWorkoutModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre de la Sesión *</Text>
                                <TextInput
                                    testID="create-workout-name-input"
                                    style={styles.input}
                                    placeholder="Ej. Día de Fuerza - Empuje"
                                    placeholderTextColor={Colors[activeTheme].icon}
                                    value={newWorkoutName}
                                    onChangeText={setNewWorkoutName}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Duración Estimada (min) *</Text>
                                <TextInput
                                    testID="create-workout-duration-input"
                                    style={styles.input}
                                    placeholder="60"
                                    placeholderTextColor={Colors[activeTheme].icon}
                                    keyboardType="numeric"
                                    value={newWorkoutDuration}
                                    onChangeText={setNewWorkoutDuration}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Fecha *</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <TextInput
                                        testID="create-workout-date-input"
                                        style={[styles.input, { flex: 1 }]}
                                        placeholder="YYYY-MM-DD"
                                        placeholderTextColor={Colors[activeTheme].icon}
                                        value={newWorkoutDate}
                                        onChangeText={setNewWorkoutDate}
                                    />
                                    <TouchableOpacity
                                        style={{ padding: 10 }}
                                        onPress={() => setActiveDatePicker(activeDatePicker === 'workoutDate' ? null : 'workoutDate')}
                                    >
                                        <Ionicons name="calendar-outline" size={22} color={Colors[activeTheme].primary} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {activeDatePicker === 'workoutDate' && (
                                <View style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors[activeTheme].border }}>
                                    <View style={{ padding: 12, backgroundColor: Colors[activeTheme].background, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text style={{ fontWeight: '700', color: Colors[activeTheme].text }}>
                                            Seleccionar Fecha
                                        </Text>
                                        <TouchableOpacity onPress={() => setActiveDatePicker(null)}>
                                            <Ionicons name="close" size={20} color={Colors[activeTheme].icon} />
                                        </TouchableOpacity>
                                    </View>
                                    <Calendar
                                        current={newWorkoutDate || new Date().toISOString().split('T')[0]}
                                        onDayPress={(day: any) => {
                                            setNewWorkoutDate(day.dateString);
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
                            <TouchableOpacity testID="confirm-create-workout-btn" style={styles.saveButton} onPress={handleCreateWorkout} disabled={isCreating}>
                                {isCreating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Crear Sesión</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                animationType="slide"
                transparent={true}
                visible={editModalVisible}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Editar Plan</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre del Plan *</Text>
                                <TextInput style={styles.input} placeholderTextColor={Colors[activeTheme].icon} value={editName} onChangeText={setEditName} />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Descripción</Text>
                                <TextInput 
                                    testID="edit-plan-desc-input"
                                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                                    placeholderTextColor={Colors[activeTheme].icon} 
                                    multiline 
                                    value={editDesc} 
                                    onChangeText={setEditDesc} 
                                />
                            </View>
                            <View style={styles.row}>
                                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                    <Text style={styles.label}>Fecha Inicio</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            testID="edit-plan-start-input"
                                            style={[styles.input, { flex: 1 }]} 
                                            placeholder="YYYY-MM-DD" 
                                            placeholderTextColor={Colors[activeTheme].icon} 
                                            value={editStartDate} 
                                            onChangeText={setEditStartDate} 
                                        />
                                        <TouchableOpacity 
                                            style={{ padding: 10 }} 
                                            onPress={() => setActiveDatePicker(activeDatePicker === 'start' ? null : 'start')}
                                        >
                                            <Ionicons name="calendar-outline" size={22} color={Colors[activeTheme].primary} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Fecha Fin</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            testID="edit-plan-end-input"
                                            style={[styles.input, { flex: 1 }]} 
                                            placeholder="YYYY-MM-DD" 
                                            placeholderTextColor={Colors[activeTheme].icon} 
                                            value={editEndDate} 
                                            onChangeText={setEditEndDate} 
                                        />
                                        <TouchableOpacity 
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
                                                setEditStartDate(day.dateString);
                                            } else {
                                                setEditEndDate(day.dateString);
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

                            <TouchableOpacity testID="save-edit-plan-btn" style={styles.saveButton} onPress={handleEditPlan} disabled={saving}>
                                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Guardar Cambios</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                animationType="slide"
                transparent={true}
                visible={duplicateModalVisible}
                onRequestClose={() => setDuplicateModalVisible(false)}
            >
                <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Duplicar Plan</Text>
                            <TouchableOpacity onPress={() => setDuplicateModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors[activeTheme].icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nuevo Nombre del Plan *</Text>
                                <TextInput style={styles.input} placeholderTextColor={Colors[activeTheme].icon} value={duplicateName} onChangeText={setDuplicateName} />
                            </View>
                            <View style={styles.row}>
                                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                    <Text style={styles.label}>Nueva Fecha Inicio</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            style={[styles.input, { flex: 1 }]} 
                                            placeholder="YYYY-MM-DD" 
                                            placeholderTextColor={Colors[activeTheme].icon} 
                                            value={duplicateStartDate} 
                                            onChangeText={setDuplicateStartDate} 
                                        />
                                    </View>
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Nueva Fecha Fin</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            style={[styles.input, { flex: 1 }]} 
                                            placeholder="YYYY-MM-DD" 
                                            placeholderTextColor={Colors[activeTheme].icon} 
                                            value={duplicateEndDate} 
                                            onChangeText={setDuplicateEndDate} 
                                        />
                                    </View>
                                </View>
                            </View>

                            <TouchableOpacity style={[styles.saveButton, {backgroundColor: '#4CAF50'}]} onPress={handleDuplicatePlan} disabled={duplicating}>
                                {duplicating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Duplicar</Text>}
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
    section: { padding: 20, backgroundColor: Colors[theme].background, marginBottom: 10 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: Colors[theme].background },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors[theme].text },
    createButtonSmall: {
        backgroundColor: Colors[theme].primary,
        width: 36, height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors[theme].primary,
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
        backgroundColor: Colors[theme].accent,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    athleteAvatarText: { color: Colors[theme].secondary, fontSize: 20, fontWeight: '800' },
    athleteName: { fontSize: 12, color: Colors[theme].text, textAlign: 'center', fontWeight: '500' },
    listContent: { padding: 16, backgroundColor: Colors[theme].background },
    workoutCard: {
        backgroundColor: Colors[theme].surface,
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: Colors[theme].border,
    },
    workoutIconContainer: {
        width: 48, height: 48,
        borderRadius: 12,
        backgroundColor: Colors[theme].primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    workoutContent: { flex: 1 },
    workoutTitle: { fontSize: 16, fontWeight: '700', color: Colors[theme].text, marginBottom: 4 },
    workoutSubtitle: { fontSize: 13, color: Colors[theme].icon },
    deleteButtonSmall: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    emptyText: { textAlign: 'center', marginVertical: 20, color: Colors[theme].icon, fontSize: 14 },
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
