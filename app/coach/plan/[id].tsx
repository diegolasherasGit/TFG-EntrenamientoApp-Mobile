import React, { useState, useCallback, useRef } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, ScrollView, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast, ToastHost } from '../../../src/context/ToastContext';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useConfirm } from '../../../src/context/ConfirmContext';
import { parseWorkoutsList } from '../../../src/utils/training';
import { Calendar } from 'react-native-calendars';
import type { Href } from 'expo-router';

export default function CoachPlanWorkoutsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const confirm = useConfirm();
    const toast = useToast();
    const [plan, setPlan] = useState<any>(null);
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [completedAthleteIds, setCompletedAthleteIds] = useState<string[]>([]);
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
    const [newWorkoutTime, setNewWorkoutTime] = useState('10:00');
    const [newWorkoutDuration, setNewWorkoutDuration] = useState('60');
    const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
    const [activeDatePicker, setActiveDatePicker] = useState<'start' | 'end' | 'workoutDate' | null>(null);
    const [timePickerVisible, setTimePickerVisible] = useState(false);
    const [calendarModalVisible, setCalendarModalVisible] = useState(false);

    const hasLoadedRef = useRef(false);
    // Recarga al enfocar la pantalla, no solo al montar: así, al volver de añadir
    // ejercicios a una sesión, el contador "N ejercicios" se actualiza (antes marcaba 0).
    // La primera carga muestra spinner; las recargas al volver son silenciosas.
    useFocusEffect(
        useCallback(() => {
            if (id) {
                fetchData(!hasLoadedRef.current);
                hasLoadedRef.current = true;
            }
        }, [id])
    );

    const fetchData = async (showSpinner = true) => {
        try {
            if (showSpinner) setLoading(true);
            const [planRes, workoutsRes, progressRes] = await Promise.all([
                api.get(`/training/plans/${id}`),
                api.get(`/training/workouts/plan/${id}`),
                api.get(`/training/plans/${id}/athletes-progress`).catch(() => ({ data: { completedAthleteIds: [] } }))
            ]);
            const p = planRes.data.plan;
            setPlan(p);
            setEditName(p.name);
            setEditDesc(p.description || '');
            if(p.startDate) setEditStartDate(p.startDate.substring(0, 10));
            if(p.endDate) setEditEndDate(p.endDate.substring(0, 10));
            setWorkouts(parseWorkoutsList(workoutsRes.data));
            setCompletedAthleteIds(progressRes.data?.completedAthleteIds || []);
        } catch (error) {
            console.error('Error fetching plan data:', error);
            toast.error('Vaya...', 'No hemos podido cargar el plan y sus sesiones. Inténtalo de nuevo en un momento.');
        } finally {
            if (showSpinner) setLoading(false);
        }
    };

    const openCreateWorkoutModal = () => {
        setEditingWorkoutId(null);
        setNewWorkoutName('');
        setNewWorkoutDuration('60');
        // Por defecto hoy, pero acotado al rango del plan (si hoy queda fuera)
        const today = new Date().toISOString().split('T')[0];
        const planStart = plan?.startDate?.substring(0, 10);
        const planEnd = plan?.endDate?.substring(0, 10);
        let defaultDate = today;
        if (planStart && today < planStart) defaultDate = planStart;
        else if (planEnd && today > planEnd) defaultDate = planEnd;
        setNewWorkoutDate(defaultDate);
        setNewWorkoutTime('10:00');
        setCreateWorkoutModalVisible(true);
    };

    const openEditWorkoutModal = (item: any) => {
        setEditingWorkoutId(item.id || item._id);
        setNewWorkoutName(item.name || '');
        setNewWorkoutDuration(item.estimatedDuration ? item.estimatedDuration.toString() : '60');
        setNewWorkoutDate(item.date ? item.date.substring(0, 10) : '');
        setNewWorkoutTime(item.time || '10:00');
        setCreateWorkoutModalVisible(true);
    };

    const handleSaveWorkout = async () => {
        const trimmedName = newWorkoutName.trim();
        if (!trimmedName || !newWorkoutDate) {
            toast.error('Faltan algunos datos', 'Indica el nombre y la fecha de la sesión para continuar.');
            return;
        }
        // La fecha de la sesión debe caer dentro del rango del plan
        const planStart = plan?.startDate?.substring(0, 10);
        const planEnd = plan?.endDate?.substring(0, 10);
        if (planStart && planEnd && (newWorkoutDate < planStart || newWorkoutDate > planEnd)) {
            toast.error('Fecha fuera del plan', `La sesión debe estar entre el ${planStart} y el ${planEnd}.`);
            return;
        }
        // Al modificar una sesión existente, pedir confirmación
        if (editingWorkoutId) {
            const ok = await confirm({
                title: 'Guardar cambios',
                message: '¿Quieres guardar los cambios de esta sesión?',
                confirmText: 'Guardar',
                icon: 'create-outline',
            });
            if (!ok) return;
        }
        setIsCreating(true);
        try {
            const workoutData = {
                date: new Date(newWorkoutDate).toISOString(),
                time: newWorkoutTime,
                name: trimmedName,
                estimatedDuration: newWorkoutDuration ? parseInt(newWorkoutDuration, 10) : 60
            };
            if (editingWorkoutId) {
                await api.put(`/training/workouts/${editingWorkoutId}`, workoutData);
            } else {
                await api.post('/training/workouts', { planId: id, ...workoutData });
            }
            setCreateWorkoutModalVisible(false);
            setEditingWorkoutId(null);
            setNewWorkoutName('');
            fetchData();
        } catch (error) {
            console.error('Error saving workout:', error);
            toast.error('No se pudo guardar', 'No hemos podido guardar la sesión. Inténtalo de nuevo.');
        } finally {
            setIsCreating(false);
        }
    };

    const handleEditPlan = async () => {
        // Un plan no puede empezar y terminar el mismo día (ni al revés)
        if (editStartDate && editEndDate && editStartDate >= editEndDate) {
            toast.error('Fechas no válidas', 'La fecha de fin debe ser posterior a la de inicio (no pueden ser el mismo día).');
            return;
        }
        const ok = await confirm({
            title: 'Guardar cambios',
            message: '¿Quieres guardar los cambios de este plan?',
            confirmText: 'Guardar',
            icon: 'create-outline',
        });
        if (!ok) return;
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
            toast.error('No se pudo guardar', 'No hemos podido actualizar el plan. Inténtalo de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeletePlan = async () => {
        const ok = await confirm({
            title: 'Eliminar plan',
            message: '¿Seguro que quieres archivar o eliminar este plan?',
            confirmText: 'Eliminar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        try {
            await api.delete(`/training/plans/${id}`);
            router.replace('/(tabs)/workouts');
        } catch (error) {
            console.error('Error deleting plan:', error);
            toast.error('No se pudo eliminar', 'No hemos podido eliminar el plan. Inténtalo de nuevo.');
        }
    };

    const handleDuplicatePlan = async () => {
        // La copia tampoco puede empezar y terminar el mismo día
        if (duplicateStartDate && duplicateEndDate && duplicateStartDate >= duplicateEndDate) {
            toast.error('Fechas no válidas', 'La fecha de fin debe ser posterior a la de inicio (no pueden ser el mismo día).');
            return;
        }
        setDuplicating(true);
        try {
            const res = await api.post(`/training/plans/${id}/duplicate`, {
                name: duplicateName,
                startDate: duplicateStartDate,
                endDate: duplicateEndDate
            });
            setDuplicateModalVisible(false);
            router.replace(`/coach/plan/${res.data.plan._id || res.data.plan.id}`);
        } catch (error) {
            console.error('Error duplicating plan:', error);
            toast.error('No se pudo duplicar', 'No hemos podido duplicar el plan. Inténtalo de nuevo.');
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
        const ok = await confirm({
            title: 'Duplicar sesión',
            message: '¿Quieres crear una copia de esta sesión?',
            confirmText: 'Duplicar',
            icon: 'copy-outline',
        });
        if (!ok) return;
        try {
            await api.post(`/training/workouts/${workoutId}/duplicate`, {});
            fetchData();
        } catch (error) {
            console.error('Error duplicating workout:', error);
            toast.error('No se pudo duplicar', 'No hemos podido duplicar la sesión. Inténtalo de nuevo.');
        }
    };

    const handleDeleteWorkout = async (workoutId: string) => {
        const ok = await confirm({
            title: 'Eliminar sesión',
            message: '¿Seguro que quieres eliminar esta sesión?',
            confirmText: 'Eliminar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        try {
            await api.delete(`/training/workouts/${workoutId}`);
            fetchData();
        } catch (error) {
            console.error('Error deleting workout:', error);
            toast.error('No se pudo eliminar', 'No hemos podido eliminar la sesión. Inténtalo de nuevo.');
        }
    };

    const renderWorkoutItem = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.workoutCard} 
            onPress={() => router.push(`/coach/workout/${item.id || item._id}`)}
            activeOpacity={0.7}
        >
            <View style={styles.workoutCardHeader}>
                <View style={styles.workoutIconContainer}>
                    <Ionicons name="barbell" size={22} color="#fff" />
                </View>
                <View style={styles.workoutContent}>
                    <Text style={styles.workoutTitle} numberOfLines={1}>{item.name}</Text>
                    {item.date && (
                        <Text style={styles.workoutDate}>
                            {new Date(item.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                            {item.time && ` • ${item.time}`}
                        </Text>
                    )}
                </View>
            </View>
            
            <View style={styles.workoutCardFooter}>
                <View style={styles.workoutStats}>
                    <View style={styles.workoutStatBadge}>
                        <Ionicons name="fitness" size={12} color={Colors.primary} />
                        <Text style={styles.workoutStatText}>{item.exercises?.length || 0} ejercicios</Text>
                    </View>
                    {item.estimatedDuration && (
                        <View style={styles.workoutStatBadge}>
                            <Ionicons name="time" size={12} color={Colors.secondary} />
                            <Text style={styles.workoutStatText}>{item.estimatedDuration} min</Text>
                        </View>
                    )}
                </View>
                <View style={styles.workoutActions}>
                    <TouchableOpacity
                        testID={`edit-workout-${item.id || item._id}`}
                        onPress={(e) => {
                            e?.stopPropagation();
                            openEditWorkoutModal(item);
                        }}
                        style={styles.workoutActionButton}
                    >
                        <Ionicons name="pencil" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        testID={`duplicate-workout-${item.id || item._id}`}
                        onPress={(e) => {
                            e?.stopPropagation();
                            handleDuplicateWorkout(item.id || item._id);
                        }} 
                        style={styles.workoutActionButton}
                    >
                        <Ionicons name="copy-outline" size={16} color="#4CAF50" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                        testID={`delete-workout-${item.id || item._id}`} 
                        onPress={(e) => {
                            e?.stopPropagation();
                            handleDeleteWorkout(item.id || item._id);
                        }} 
                        style={styles.workoutActionButton}
                    >
                        <Ionicons name="trash-outline" size={16} color="#f44336" />
                    </TouchableOpacity>
                </View>
            </View>
        </TouchableOpacity>
    );

    const renderAthleteItem = ({ item }: { item: any }) => {
        const hasCompleted = completedAthleteIds.includes(item._id || item.id);
        return (
            <TouchableOpacity
                style={styles.athleteBubble}
                testID={`view-athlete-logs-${item._id || item.id}`}
                onPress={() => router.push({ pathname: '/coach/athlete/[id]', params: { id: item._id || item.id, name: item.name } } as Href)}
            >
                <View style={styles.athleteAvatar}>
                    <Text style={styles.athleteAvatarText}>{item.name ? item.name.charAt(0).toUpperCase() : 'A'}</Text>
                    {hasCompleted && (
                        <View testID={`athlete-completed-badge-${item._id || item.id}`} style={styles.athleteCompletedBadge}>
                            <Ionicons name="checkmark" size={10} color="#fff" />
                        </View>
                    )}
                </View>
                <Text style={styles.athleteName} numberOfLines={1}>{item.name}</Text>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.headerTextContainer}>
                        <Text style={styles.title}>{plan?.name || 'Plan de Entrenamiento'}</Text>
                        <Text style={styles.subtitle}>{plan?.description || 'Gestionando el plan'}</Text>
                    </View>
                    <View style={styles.actionButtons}>
                        <TouchableOpacity testID="plan-chat-btn" onPress={() => router.push({ pathname: '/coach/plan/chat', params: { planId: id, planName: plan?.name } } as Href)} style={[styles.actionButton, styles.actionButtonPrimary]}>
                            <Ionicons name="chatbubbles-outline" size={20} color={Colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity testID="duplicate-plan-btn" onPress={openDuplicateModal} style={[styles.actionButton, styles.actionButtonSuccess]}>
                            <Ionicons name="copy-outline" size={20} color="#4CAF50" />
                        </TouchableOpacity>
                        <TouchableOpacity testID="edit-plan-btn" onPress={() => setEditModalVisible(true)} style={[styles.actionButton, styles.actionButtonPrimary]}>
                            <Ionicons name="pencil" size={20} color={Colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity testID="delete-plan-btn" onPress={handleDeletePlan} style={[styles.actionButton, styles.actionButtonDanger]}>
                            <Ionicons name="trash" size={20} color="#f44336" />
                        </TouchableOpacity>
                    </View>
                </View>

            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Escaladores/as Inscritos</Text>
                    <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>{plan?.athletes?.length || 0}</Text>
                    </View>
                </View>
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
                    <View style={styles.emptySection}>
                        <Ionicons name="people-outline" size={48} color={Colors.icon} style={{ opacity: 0.4, marginBottom: 12 }} />
                        <Text style={styles.emptyText}>No hay escaladores/as inscritos en este plan.</Text>
                    </View>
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
                    <View style={styles.emptySection}>
                        <Ionicons name="barbell-outline" size={48} color={Colors.icon} style={{ opacity: 0.4, marginBottom: 12 }} />
                        <Text style={styles.emptyText}>No hay sesiones en este plan.</Text>
                    </View>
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
                            <Text style={styles.modalTitle}>{editingWorkoutId ? 'Editar Sesión' : 'Nueva Sesión'}</Text>
                            <TouchableOpacity onPress={() => setCreateWorkoutModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre de la Sesión *</Text>
                                <TextInput
                                    testID="create-workout-name-input"
                                    style={styles.input}
                                    placeholder="Ej. Día de Fuerza - Empuje"
                                    placeholderTextColor={Colors.icon}
                                    value={newWorkoutName}
                                    onChangeText={setNewWorkoutName}
                                    maxLength={100}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Duración Estimada (min) *</Text>
                                <TextInput
                                    testID="create-workout-duration-input"
                                    style={styles.input}
                                    placeholder="60"
                                    placeholderTextColor={Colors.icon}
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
                                        placeholder="Selecciona fecha"
                                        placeholderTextColor={Colors.icon}
                                        value={newWorkoutDate}
                                        onChangeText={setNewWorkoutDate}
                                        editable={false}
                                    />
                                    <TouchableOpacity
                                        style={{ padding: 10 }}
                                        onPress={() => {
                                            setActiveDatePicker('workoutDate');
                                            setCalendarModalVisible(true);
                                        }}
                                    >
                                        <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Hora (opcional)</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <TextInput
                                        testID="create-workout-time-input"
                                        style={[styles.input, { flex: 1 }]}
                                        placeholder="HH:MM"
                                        placeholderTextColor={Colors.icon}
                                        value={newWorkoutTime}
                                        onChangeText={setNewWorkoutTime}
                                    />
                                    <TouchableOpacity
                                        style={{ padding: 10 }}
                                        onPress={() => setTimePickerVisible(true)}
                                    >
                                        <Ionicons name="time-outline" size={22} color={Colors.primary} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <TouchableOpacity testID="confirm-create-workout-btn" style={styles.saveButton} onPress={handleSaveWorkout} disabled={isCreating}>
                                {isCreating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{editingWorkoutId ? 'Guardar Cambios' : 'Crear Sesión'}</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
                <ToastHost />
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
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre del Plan *</Text>
                                <TextInput style={styles.input} placeholderTextColor={Colors.icon} value={editName} onChangeText={setEditName} maxLength={100} />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Descripción (opcional)</Text>
                                <TextInput 
                                    testID="edit-plan-desc-input"
                                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                                    placeholderTextColor={Colors.icon} 
                                    multiline
                                    maxLength={1000}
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
                                            style={[styles.input, styles.dateInput]}
                                            placeholder="Fecha"
                                            placeholderTextColor={Colors.icon}
                                            value={editStartDate}
                                            onChangeText={setEditStartDate}
                                            editable={false}
                                        />
                                        <TouchableOpacity
                                            style={styles.dateIconButton}
                                            onPress={() => {
                                                setActiveDatePicker('start');
                                                setCalendarModalVisible(true);
                                            }}
                                        >
                                            <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Fecha Fin</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            testID="edit-plan-end-input"
                                            style={[styles.input, styles.dateInput]}
                                            placeholder="Fecha"
                                            placeholderTextColor={Colors.icon}
                                            value={editEndDate}
                                            onChangeText={setEditEndDate}
                                            editable={false}
                                        />
                                        <TouchableOpacity
                                            style={styles.dateIconButton}
                                            onPress={() => {
                                                setActiveDatePicker('end');
                                                setCalendarModalVisible(true);
                                            }}
                                        >
                                            <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            <TouchableOpacity testID="save-edit-plan-btn" style={styles.saveButton} onPress={handleEditPlan} disabled={saving}>
                                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Guardar Cambios</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
                <ToastHost />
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
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nuevo Nombre del Plan *</Text>
                                <TextInput style={styles.input} placeholderTextColor={Colors.icon} value={duplicateName} onChangeText={setDuplicateName} />
                            </View>
                            <View style={styles.row}>
                                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                    <Text style={styles.label}>Nueva Fecha Inicio</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            style={[styles.input, styles.dateInput]}
                                            placeholder="Fecha"
                                            placeholderTextColor={Colors.icon}
                                            value={duplicateStartDate}
                                            onChangeText={setDuplicateStartDate}
                                            editable={false}
                                        />
                                        <TouchableOpacity
                                            style={styles.dateIconButton}
                                            onPress={() => {
                                                setActiveDatePicker('start');
                                                setCalendarModalVisible(true);
                                            }}
                                        >
                                            <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                                    <Text style={styles.label}>Nueva Fecha Fin</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <TextInput 
                                            style={[styles.input, styles.dateInput]}
                                            placeholder="Fecha"
                                            placeholderTextColor={Colors.icon}
                                            value={duplicateEndDate}
                                            onChangeText={setDuplicateEndDate}
                                            editable={false}
                                        />
                                        <TouchableOpacity
                                            style={styles.dateIconButton}
                                            onPress={() => {
                                                setActiveDatePicker('end');
                                                setCalendarModalVisible(true);
                                            }}
                                        >
                                            <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            <TouchableOpacity testID="confirm-duplicate-plan-btn" style={[styles.saveButton, {backgroundColor: '#4CAF50'}]} onPress={handleDuplicatePlan} disabled={duplicating}>
                                {duplicating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Duplicar</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
                <ToastHost />
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={calendarModalVisible}
                onRequestClose={() => setCalendarModalVisible(false)}
            >
                <View style={styles.calendarModalOverlay}>
                    <View style={styles.calendarModalContent}>
                        <View style={styles.calendarModalHeader}>
                            <Text style={styles.calendarModalTitle}>
                                {activeDatePicker === 'workoutDate' ? 'Seleccionar Fecha' :
                                 activeDatePicker === 'start' ? 'Seleccionar Fecha Inicio' :
                                 'Seleccionar Fecha Fin'}
                            </Text>
                            <TouchableOpacity onPress={() => setCalendarModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>
                        <Calendar
                            minDate={activeDatePicker === 'workoutDate' && plan?.startDate ? plan.startDate.substring(0, 10) : undefined}
                            maxDate={activeDatePicker === 'workoutDate' && plan?.endDate ? plan.endDate.substring(0, 10) : undefined}
                            current={
                                activeDatePicker === 'workoutDate' ? (newWorkoutDate || new Date().toISOString().split('T')[0]) :
                                activeDatePicker === 'start' ? (editStartDate || new Date().toISOString().split('T')[0]) :
                                activeDatePicker === 'end' ? (editEndDate || new Date().toISOString().split('T')[0]) :
                                new Date().toISOString().split('T')[0]
                            }
                            onDayPress={(day: any) => {
                                if (activeDatePicker === 'workoutDate') {
                                    setNewWorkoutDate(day.dateString);
                                } else if (activeDatePicker === 'start') {
                                    if (createWorkoutModalVisible) {
                                        // This is for duplicate modal
                                        setDuplicateStartDate(day.dateString);
                                    } else {
                                        setEditStartDate(day.dateString);
                                    }
                                } else if (activeDatePicker === 'end') {
                                    if (createWorkoutModalVisible) {
                                        // This is for duplicate modal
                                        setDuplicateEndDate(day.dateString);
                                    } else {
                                        setEditEndDate(day.dateString);
                                    }
                                }
                                setCalendarModalVisible(false);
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
                </View>
            </Modal>

            <Modal
                animationType="slide"
                transparent={true}
                visible={timePickerVisible}
                onRequestClose={() => setTimePickerVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Seleccionar Hora</Text>
                            <TouchableOpacity onPress={() => setTimePickerVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.timePickerContainer}>
                            <View style={styles.manualTimeInput}>
                                <TextInput
                                    style={[styles.input, { textAlign: 'center', fontSize: 24 }]}
                                    value={newWorkoutTime}
                                    onChangeText={(text) => {
                                        // Format as HH:MM
                                        let formatted = text.replace(/[^0-9]/g, '');
                                        if (formatted.length >= 2) {
                                            formatted = formatted.slice(0, 2) + ':' + formatted.slice(2, 4);
                                        }
                                        if (formatted.length > 5) formatted = formatted.slice(0, 5);
                                        setNewWorkoutTime(formatted);
                                    }}
                                    placeholder="HH:MM"
                                    keyboardType="numbers-and-punctuation"
                                    maxLength={5}
                                />
                            </View>
                        </View>
                        <TouchableOpacity style={styles.saveButton} onPress={() => setTimePickerVisible(false)}>
                            <Text style={styles.saveButtonText}>Confirmar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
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
    actionButtonSuccess: {
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        borderColor: 'rgba(76, 175, 80, 0.3)',
    },
    actionButtonDanger: {
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderColor: 'rgba(244, 67, 54, 0.3)',
    },
    section: { padding: 20, backgroundColor: Colors.background, marginBottom: 8, borderRadius: 16, marginHorizontal: 16, marginTop: 16 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: Colors.background },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, letterSpacing: -0.2 },
    countBadge: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        minWidth: 28,
        alignItems: 'center',
    },
    countBadgeText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
    createButtonSmall: {
        backgroundColor: Colors.primary,
        width: 40, height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
    },
    athletesList: { paddingTop: 12 },
    athleteBubble: { alignItems: 'center', marginRight: 16, width: 70 },
    athleteAvatar: {
        width: 56, height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 4,
        position: 'relative',
    },
    athleteAvatarText: { color: Colors.secondary, fontSize: 20, fontWeight: '800' },
    // Insignia de "ya tiene al menos un entreno completado en este plan"
    athleteCompletedBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: Colors.success,
        borderWidth: 2,
        borderColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    athleteName: { fontSize: 12, color: Colors.text, textAlign: 'center', fontWeight: '500' },
    listContent: { padding: 16, backgroundColor: Colors.background },
    workoutCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: Colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
        overflow: 'hidden',
    },
    workoutCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    workoutCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12,
        backgroundColor: 'rgba(0,0,0,0.02)',
    },
    workoutIconContainer: {
        width: 48, height: 48,
        borderRadius: 12,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 3,
    },
    workoutContent: { flex: 1 },
    workoutTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 4 },
    workoutDate: { fontSize: 13, color: Colors.icon, fontWeight: '500' },
    workoutStats: { flexDirection: 'row', gap: 8 },
    workoutStatBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.04)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    workoutStatText: { fontSize: 11, fontWeight: '600', color: Colors.text, marginLeft: 4 },
    workoutActions: {
        flexDirection: 'row',
        gap: 6,
    },
    workoutActionButton: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: 'rgba(0,0,0,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    deleteButtonSmall: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    emptySection: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 32,
        paddingHorizontal: 20,
        backgroundColor: 'rgba(0,0,0,0.02)',
        borderRadius: 12,
    },
    emptyText: { 
        textAlign: 'center', 
        color: Colors.icon, 
        fontSize: 14,
        marginTop: 8,
    },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { 
        backgroundColor: Colors.background, 
        borderTopLeftRadius: 28, 
        borderTopRightRadius: 28, 
        padding: 24, 
        maxHeight: '85%' 
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 24, fontWeight: '800', color: Colors.text, letterSpacing: -0.3 },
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
    input: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
        fontSize: 16,
        color: Colors.text
    },
    dateInput: {
        flex: 1,
        fontSize: 14,
        paddingHorizontal: 12,
    },
    dateIconButton: {
        padding: 6,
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
    },
    calendarModalOverlay: { 
        flex: 1, 
        backgroundColor: 'rgba(0,0,0,0.5)', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 20
    },
    calendarModalContent: { 
        backgroundColor: Colors.background, 
        borderRadius: 20, 
        padding: 20, 
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 5
    },
    calendarModalHeader: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: 16 
    },
    calendarModalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.text
    },
    timePickerContainer: {
        paddingVertical: 20,
        alignItems: 'center',
    },
    manualTimeInput: {
        width: '100%',
        paddingHorizontal: 20,
    }
});
