import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast, ToastHost } from '../../../src/context/ToastContext';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams } from 'expo-router';
import { useConfirm } from '../../../src/context/ConfirmContext';
import { EXERCISE_TYPE_OPTIONS, EXERCISE_TYPE_LABELS, EXERCISE_TYPE_FILTERS } from '../../../constants/exerciseTypes';
import { buildExercisePayload, getExerciseDisplayFields, normalizeExercisesForSave, formatDistance, parseDistance, ExerciseTrackingType, DistanceUnit } from '../../../src/utils/training';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CoachWorkoutScreen() {
    const { id } = useLocalSearchParams();
    const confirm = useConfirm();
    const toast = useToast();
    const insets = useSafeAreaInsets();
    const [workout, setWorkout] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    // Form states
    const [name, setName] = useState('');
    const [trackingType, setTrackingType] = useState<ExerciseTrackingType>('reps');
    const [exerciseType, setExerciseType] = useState<string | null>(null);
    const [sets, setSets] = useState('');
    const [reps, setReps] = useState('');
    const [duration, setDuration] = useState('');
    const [distance, setDistance] = useState('');
    const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('metros');
    const [intensityType, setIntensityType] = useState('');
    const [intensityValue, setIntensityValue] = useState('');
    const [restTime, setRestTime] = useState('');
    const [load, setLoad] = useState(''); // Legacy
    const [notes, setNotes] = useState('');
    const [techniqueVideoId, setTechniqueVideoId] = useState<string | null>(null);
    const [exercisePhotoId, setExercisePhotoId] = useState<string | null>(null);

    // Videoteca y biblioteca de fotos para asociar al ejercicio
    const [videos, setVideos] = useState<any[]>([]);
    const [photos, setPhotos] = useState<any[]>([]);
    const [videoPickerVisible, setVideoPickerVisible] = useState(false);
    const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
    // Filtro de los desplegables de material. Al abrirlos se preselecciona la
    // categoría del ejercicio que se está editando, que es la que casi siempre
    // busca el entrenador; "Todos" queda a un toque para el resto de casos.
    const [videoFilter, setVideoFilter] = useState('all');
    const [photoFilter, setPhotoFilter] = useState('all');

    const abrirSelector = (abrir: (v: boolean) => void, filtrar: (c: string) => void) => {
        filtrar(exerciseType ?? 'all');
        abrir(true);
    };

    const videosVisibles = videos.filter((v: any) => videoFilter === 'all' || v.exerciseType === videoFilter);
    const fotosVisibles = photos.filter((p: any) => photoFilter === 'all' || p.exerciseType === photoFilter);
    const selectedVideo = videos.find(v => v._id === techniqueVideoId);
    const selectedPhoto = photos.find(p => p._id === exercisePhotoId);

    useEffect(() => {
        if (id) {
            fetchWorkout();
            fetchLibraries();
        }
    }, [id]);

    const fetchLibraries = async () => {
        // Ambas bibliotecas son opcionales: si fallan, los selectores quedan vacíos
        try {
            const res = await api.get('/technique-videos');
            setVideos(res?.data?.data?.videos || []);
        } catch (error) {
            console.warn('No se pudo cargar la videoteca:', error);
        }
        try {
            const res = await api.get('/exercise-photos');
            setPhotos(res?.data?.data?.photos || []);
        } catch (error) {
            console.warn('No se pudo cargar la biblioteca de fotos:', error);
        }
    };

    const fetchWorkout = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/${id}`);
            setWorkout(res.data);
        } catch (error) {
            console.error(error);
            toast.error('Vaya...', 'No hemos podido cargar la sesión. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveExercise = async () => {
        if (!name.trim()) {
            toast.error('Te falta el nombre', 'Escribe el nombre del ejercicio para añadirlo.');
            return;
        }

        if (trackingType === 'reps') {
            if (!(parseInt(sets, 10) > 0) || !(parseInt(reps, 10) > 0)) {
                toast.error('Faltan series o repeticiones', 'Indica cuántas series y repeticiones tiene el ejercicio.');
                return;
            }
        } else if (trackingType === 'time') {
            if (!(parseInt(sets, 10) > 0) || !duration.trim()) {
                toast.error('Faltan series o duración', 'Indica cuántas series y la duración del ejercicio.');
                return;
            }
        } else if (trackingType === 'distance') {
            if (!distance.trim()) {
                toast.error('Falta la distancia', 'Indica la distancia del ejercicio.');
                return;
            }
        }

        const exerciseData = buildExercisePayload({
            name, trackingType, exerciseType, sets, reps, duration, distance: formatDistance(distance, distanceUnit), intensityType, intensityValue, restTime, load, notes, techniqueVideoId, exercisePhotoId
        });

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
        setTrackingType((ex.trackingType as ExerciseTrackingType) || 'reps');
        setExerciseType(ex.exerciseType || null);
        setSets(ex.sets ? ex.sets.toString() : '');
        setReps(ex.reps ? ex.reps.toString() : '');
        setDuration(ex.duration || '');
        const parsedDistance = parseDistance(ex.distance || '');
        setDistance(parsedDistance.value);
        setDistanceUnit(parsedDistance.unit);
        setIntensityType(ex.intensityType || '');
        setIntensityValue(ex.intensityValue || '');
        setRestTime(ex.restTime || '');
        setLoad(ex.load || '');
        setNotes(ex.notes || '');
        setTechniqueVideoId(ex.techniqueVideo?._id ?? ex.techniqueVideo ?? null);
        setExercisePhotoId(ex.exercisePhoto?._id ?? ex.exercisePhoto ?? null);
        setEditingIndex(index);
        setModalVisible(true);
    };

    const handleDeleteExercise = async (index: number) => {
        const ok = await confirm({
            title: 'Eliminar ejercicio',
            message: '¿Seguro que quieres eliminar este ejercicio?',
            confirmText: 'Eliminar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        const updatedExercises = [...workout.exercises];
        updatedExercises.splice(index, 1);
        updateWorkoutExercises(updatedExercises);
    };

    const updateWorkoutExercises = async (exercises: any[]) => {
        setSaving(true);
        try {
            const res = await api.put(`/training/workouts/${id}`, { exercises: normalizeExercisesForSave(exercises) });
            setWorkout(res.data.workout);
            setModalVisible(false);
            resetForm();
        } catch (error) {
            console.error('Error updating exercises:', error);
            toast.error('No se pudo guardar', 'No hemos podido guardar los ejercicios. Inténtalo de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    const resetForm = () => {
        setName('');
        setTrackingType('reps');
        setExerciseType(null);
        setSets('');
        setReps('');
        setDuration('');
        setDistance('');
        setDistanceUnit('metros');
        setIntensityType('');
        setIntensityValue('');
        setRestTime('');
        setLoad('');
        setNotes('');
        setTechniqueVideoId(null);
        setExercisePhotoId(null);
        setEditingIndex(null);
    };

    const renderItem = ({ item, index }: { item: any; index: number }) => {
        const ex = getExerciseDisplayFields(item);
        return (
        <View style={styles.exerciseCard}>
            <View style={styles.exerciseIconContainer}>
                <Ionicons name="fitness" size={24} color="#fff" />
            </View>
            <View style={styles.exerciseContent}>
                <Text style={styles.exerciseName} numberOfLines={2}>{ex.name}</Text>
                {ex.exerciseType ? (
                    <View style={styles.categoryBadge}>
                        <Text style={styles.categoryBadgeText}>{EXERCISE_TYPE_LABELS[ex.exerciseType] || ex.exerciseType}</Text>
                    </View>
                ) : null}
                <View style={styles.exerciseStats}>
                    {ex.trackingType === 'reps' && (
                        <>
                            <View style={styles.statBadge}>
                                <Ionicons name="repeat" size={14} color={Colors.primary} />
                                <Text style={styles.statText}>{ex.sets} x {ex.reps}</Text>
                            </View>
                            {(ex.intensityValue || ex.load) ? (
                                <View style={styles.statBadge}>
                                    <Ionicons name="barbell" size={14} color={Colors.secondary} />
                                    <Text style={styles.statText}>{ex.intensityType ? `${ex.intensityType} ` : ''}{ex.intensityValue || ex.load}</Text>
                                </View>
                            ) : null}
                        </>
                    )}
                    {ex.trackingType === 'time' && (
                        <>
                            <View style={styles.statBadge}>
                                <Ionicons name="time-outline" size={14} color={Colors.primary} />
                                <Text style={styles.statText}>{ex.sets} x {ex.duration}</Text>
                            </View>
                            {ex.intensityValue ? (
                                <View style={styles.statBadge}>
                                    <Ionicons name="barbell" size={14} color={Colors.secondary} />
                                    <Text style={styles.statText}>{ex.intensityType ? `${ex.intensityType} ` : ''}{ex.intensityValue}</Text>
                                </View>
                            ) : null}
                        </>
                    )}
                    {ex.trackingType === 'distance' && (
                        <>
                            <View style={styles.statBadge}>
                                <Ionicons name="walk-outline" size={14} color={Colors.primary} />
                                <Text style={styles.statText}>{ex.distance}</Text>
                            </View>
                            {ex.duration ? (
                                <View style={styles.statBadge}>
                                    <Ionicons name="time-outline" size={14} color={Colors.secondary} />
                                    <Text style={styles.statText}>{ex.duration}</Text>
                                </View>
                            ) : null}
                        </>
                    )}
                    {ex.restTime ? (
                        <View style={styles.statBadge}>
                            <Ionicons name="pause-circle-outline" size={14} color={Colors.secondary} />
                            <Text style={styles.statText}>{ex.restTime}</Text>
                        </View>
                    ) : null}
                    {ex.techniqueVideo ? (
                        <View style={styles.statBadge}>
                            <Ionicons name="videocam" size={14} color={Colors.primary} />
                            <Text style={styles.statText}>Técnica</Text>
                        </View>
                    ) : null}
                    {ex.exercisePhoto ? (
                        <View style={styles.statBadge}>
                            <Ionicons name="image" size={14} color={Colors.primary} />
                            <Text style={styles.statText}>Foto</Text>
                        </View>
                    ) : null}
                </View>
                {ex.notes ? <Text style={styles.exerciseNotes}>{ex.notes}</Text> : null}
            </View>
            <View style={styles.cardActions}>
                <TouchableOpacity testID={`edit-exercise-${index}`} style={styles.editButton} onPress={() => handleEditExercise(index)}>
                    <Ionicons name="pencil" size={20} color={Colors.primary} />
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
                <ActivityIndicator size="large" color={Colors.primary} />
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
            </View>

            <FlatList
                data={workout?.exercises || []}
                keyExtractor={(_, index) => `ex-${index}`}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                    <View style={styles.attendeesCard}>
                        <View style={styles.attendeesHeader}>
                            <Ionicons name="people" size={18} color={Colors.primary} />
                            <Text style={styles.attendeesTitle}>
                                Escaladores/as apuntados ({workout?.attendees?.length || 0})
                            </Text>
                        </View>
                        {(workout?.attendees?.length || 0) === 0 ? (
                            <Text style={styles.attendeesEmpty}>Aún no se ha apuntado ningún escalador/a.</Text>
                        ) : (
                            <View style={styles.attendeesList}>
                                {workout.attendees.map((a: any) => (
                                    <View key={a._id} style={styles.attendeeChip}>
                                        <Ionicons name="person-circle-outline" size={18} color={Colors.primary} />
                                        <Text style={styles.attendeeName} numberOfLines={1}>{a.name}</Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptySection}>
                        <Ionicons name="fitness-outline" size={64} color={Colors.icon} style={{ opacity: 0.5, marginBottom: 16 }} />
                        <Text style={styles.emptyTitle}>Sin ejercicios</Text>
                        <Text style={styles.emptyText}>Añade el primer ejercicio para empezar</Text>
                    </View>
                }
            />

            <TouchableOpacity testID="add-exercise-fab" style={[styles.fab, { bottom: 30 + insets.bottom }]} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={28} color="#fff" />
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
                                <Ionicons name="close" size={24} color={Colors.icon} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
                            <Text style={styles.requiredHint}>Los campos con * son obligatorios; el resto son opcionales.</Text>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre del ejercicio *</Text>
                                <View style={styles.inputWithIcon}>
                                    <Ionicons name="fitness" size={20} color={Colors.icon} style={styles.inputIcon} />
                                    <TextInput testID="exercise-name-input" style={styles.inputWithIconText} placeholder="Ej. Dominadas" placeholderTextColor={Colors.icon} value={name} onChangeText={setName} maxLength={100} />
                                </View>
                            </View>

                            <View style={styles.typeSelector}>
                                <TouchableOpacity 
                                    style={[styles.typeOption, trackingType === 'reps' && styles.typeOptionActive]} 
                                    onPress={() => setTrackingType('reps')}
                                >
                                    <Text style={[styles.typeOptionText, trackingType === 'reps' && styles.typeOptionTextActive]}>Repeticiones</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.typeOption, trackingType === 'time' && styles.typeOptionActive]} 
                                    onPress={() => setTrackingType('time')}
                                >
                                    <Text style={[styles.typeOptionText, trackingType === 'time' && styles.typeOptionTextActive]}>Tiempo</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.typeOption, trackingType === 'distance' && styles.typeOptionActive]} 
                                    onPress={() => setTrackingType('distance')}
                                >
                                    <Text style={[styles.typeOptionText, trackingType === 'distance' && styles.typeOptionTextActive]}>Distancia</Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.categoryLabel}>Categoría (opcional)</Text>
                            <View style={styles.categoryRow}>
                                {EXERCISE_TYPE_OPTIONS.map(([value, label]) => (
                                    <TouchableOpacity
                                        key={label}
                                        testID={`exercise-category-${value ?? 'none'}`}
                                        style={[styles.categoryChip, exerciseType === value && styles.categoryChipActive]}
                                        onPress={() => setExerciseType(value)}
                                    >
                                        <Text style={[styles.categoryChipText, exerciseType === value && styles.categoryChipTextActive]}>{label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {trackingType === 'reps' && (
                                <>
                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                                            <Text style={styles.label}>Series *</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="layers-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput testID="exercise-sets-input" style={styles.inputWithIconText} placeholder="3" placeholderTextColor={Colors.icon} keyboardType="numeric" value={sets} onChangeText={setSets} maxLength={4} />
                                            </View>
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                                            <Text style={styles.label}>Repeticiones *</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="repeat" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput testID="exercise-reps-input" style={styles.inputWithIconText} placeholder="10" placeholderTextColor={Colors.icon} keyboardType="numeric" value={reps} onChangeText={setReps} maxLength={4} />
                                            </View>
                                        </View>
                                    </View>
                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                                            <Text style={styles.label}>Intensidad (opcional)</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="barbell" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="Ej. 20kg" placeholderTextColor={Colors.icon} value={intensityValue} onChangeText={setIntensityValue} maxLength={50} />
                                            </View>
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                                            <Text style={styles.label}>Descanso (opcional)</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="timer-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="90s" placeholderTextColor={Colors.icon} value={restTime} onChangeText={setRestTime} maxLength={50} />
                                            </View>
                                        </View>
                                    </View>
                                </>
                            )}

                            {trackingType === 'time' && (
                                <>
                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                                            <Text style={styles.label}>Series *</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="layers-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="3" placeholderTextColor={Colors.icon} keyboardType="numeric" value={sets} onChangeText={setSets} maxLength={4} />
                                            </View>
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                                            <Text style={styles.label}>Duración *</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="time-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="60s" placeholderTextColor={Colors.icon} value={duration} onChangeText={setDuration} maxLength={50} />
                                            </View>
                                        </View>
                                    </View>
                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                                            <Text style={styles.label}>Lastre (opcional)</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="barbell" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="+10kg" placeholderTextColor={Colors.icon} value={intensityValue} onChangeText={setIntensityValue} maxLength={50} />
                                            </View>
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                                            <Text style={styles.label}>Descanso (opcional)</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="timer-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="45s" placeholderTextColor={Colors.icon} value={restTime} onChangeText={setRestTime} maxLength={50} />
                                            </View>
                                        </View>
                                    </View>
                                </>
                            )}

                            {trackingType === 'distance' && (
                                <>
                                    <View style={styles.typeSelector}>
                                        <TouchableOpacity
                                            style={[styles.typeOption, distanceUnit === 'metros' && styles.typeOptionActive]}
                                            onPress={() => setDistanceUnit('metros')}
                                        >
                                            <Text style={[styles.typeOptionText, distanceUnit === 'metros' && styles.typeOptionTextActive]}>Metros</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.typeOption, distanceUnit === 'movimientos' && styles.typeOptionActive]}
                                            onPress={() => setDistanceUnit('movimientos')}
                                        >
                                            <Text style={[styles.typeOptionText, distanceUnit === 'movimientos' && styles.typeOptionTextActive]}>Movimientos</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.row}>
                                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                                            <Text style={styles.label}>{distanceUnit === 'movimientos' ? 'Movimientos *' : 'Metros *'}</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="walk-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder={distanceUnit === 'movimientos' ? '12' : '50'} placeholderTextColor={Colors.icon} keyboardType="numeric" value={distance} onChangeText={setDistance} maxLength={6} />
                                            </View>
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                                            <Text style={styles.label}>Tiempo Objetivo (opcional)</Text>
                                            <View style={styles.inputWithIcon}>
                                                <Ionicons name="time-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                                <TextInput style={styles.inputWithIconText} placeholder="25m" placeholderTextColor={Colors.icon} value={duration} onChangeText={setDuration} maxLength={50} />
                                            </View>
                                        </View>
                                    </View>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Descanso (opcional)</Text>
                                        <View style={styles.inputWithIcon}>
                                            <Ionicons name="timer-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                            <TextInput style={styles.inputWithIconText} placeholder="120s" placeholderTextColor={Colors.icon} value={restTime} onChangeText={setRestTime} maxLength={50} />
                                        </View>
                                    </View>
                                </>
                            )}

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Notas (opcional)</Text>
                                <TextInput
                                    style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
                                    placeholder="Ej. Descanso de 2 min entre series"
                                    placeholderTextColor={Colors.icon}
                                    multiline
                                    maxLength={2000}
                                    value={notes}
                                    onChangeText={setNotes}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Vídeo de técnica (opcional)</Text>
                                <TouchableOpacity
                                    testID="exercise-video-picker-btn"
                                    style={styles.inputWithIcon}
                                    onPress={() => abrirSelector(setVideoPickerVisible, setVideoFilter)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons name="videocam-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                    <Text
                                        style={[styles.inputWithIconText, !selectedVideo && { color: Colors.icon }]}
                                        numberOfLines={1}
                                    >
                                        {selectedVideo ? selectedVideo.title : 'Sin vídeo'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={18} color={Colors.icon} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Foto del ejercicio (opcional)</Text>
                                <TouchableOpacity
                                    testID="exercise-photo-picker-btn"
                                    style={styles.inputWithIcon}
                                    onPress={() => abrirSelector(setPhotoPickerVisible, setPhotoFilter)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons name="image-outline" size={20} color={Colors.icon} style={styles.inputIcon} />
                                    <Text
                                        style={[styles.inputWithIconText, !selectedPhoto && { color: Colors.icon }]}
                                        numberOfLines={1}
                                    >
                                        {selectedPhoto ? selectedPhoto.title : 'Sin foto'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={18} color={Colors.icon} />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity testID="save-exercise-btn" style={styles.saveButton} onPress={handleSaveExercise} disabled={saving}>
                                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{editingIndex !== null ? 'Actualizar Ejercicio' : 'Guardar Ejercicio'}</Text>}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
                <ToastHost />

                {/* Selector de vídeo de técnica: segundo Modal apilado sobre el de ejercicio */}
                <Modal
                    animationType="fade"
                    transparent={true}
                    visible={videoPickerVisible}
                    onRequestClose={() => setVideoPickerVisible(false)}
                >
                    <TouchableOpacity
                        style={styles.pickerOverlay}
                        activeOpacity={1}
                        onPress={() => setVideoPickerVisible(false)}
                    >
                        <View style={styles.pickerCard} onStartShouldSetResponder={() => true}>
                            <Text style={styles.pickerTitle}>Vídeo de técnica</Text>
                            <View style={styles.pickerFilterRow}>
                                {EXERCISE_TYPE_FILTERS.map(([value, label]) => (
                                    <TouchableOpacity
                                        key={value}
                                        testID={`video-filter-${value}`}
                                        style={[styles.categoryChip, videoFilter === value && styles.categoryChipActive]}
                                        onPress={() => setVideoFilter(value)}
                                    >
                                        <Text style={[styles.categoryChipText, videoFilter === value && styles.categoryChipTextActive]}>{label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <ScrollView style={{ maxHeight: 300 }}>
                                <TouchableOpacity
                                    testID="video-option-none"
                                    style={styles.pickerOption}
                                    onPress={() => { setTechniqueVideoId(null); setVideoPickerVisible(false); }}
                                >
                                    <Ionicons name="close-circle-outline" size={22} color={Colors.icon} />
                                    <Text style={styles.pickerOptionText}>Sin vídeo</Text>
                                    {!techniqueVideoId && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                                </TouchableOpacity>
                                {videosVisibles.map((video: any) => (
                                    <TouchableOpacity
                                        key={video._id}
                                        testID={`video-option-${video._id}`}
                                        style={styles.pickerOption}
                                        onPress={() => { setTechniqueVideoId(video._id); setVideoPickerVisible(false); }}
                                    >
                                        <Ionicons name="play-circle-outline" size={22} color={Colors.primary} />
                                        <Text style={styles.pickerOptionText} numberOfLines={1}>{video.title}</Text>
                                        {video.exerciseType ? (
                                            <Text style={styles.pickerOptionType}>{EXERCISE_TYPE_LABELS[video.exerciseType]}</Text>
                                        ) : null}
                                        {techniqueVideoId === video._id && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                                    </TouchableOpacity>
                                ))}
                                {videosVisibles.length === 0 && (
                                    <Text testID="video-picker-empty" style={styles.pickerEmptyText}>
                                        {videoFilter === 'all'
                                            ? 'No hay vídeos en la videoteca.'
                                            : 'No hay vídeos en esta categoría.'}
                                    </Text>
                                )}
                            </ScrollView>
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* Selector de foto del ejercicio: mismo patrón que el de vídeos */}
                <Modal
                    animationType="fade"
                    transparent={true}
                    visible={photoPickerVisible}
                    onRequestClose={() => setPhotoPickerVisible(false)}
                >
                    <TouchableOpacity
                        style={styles.pickerOverlay}
                        activeOpacity={1}
                        onPress={() => setPhotoPickerVisible(false)}
                    >
                        <View style={styles.pickerCard} onStartShouldSetResponder={() => true}>
                            <Text style={styles.pickerTitle}>Foto del ejercicio</Text>
                            <View style={styles.pickerFilterRow}>
                                {EXERCISE_TYPE_FILTERS.map(([value, label]) => (
                                    <TouchableOpacity
                                        key={value}
                                        testID={`photo-filter-${value}`}
                                        style={[styles.categoryChip, photoFilter === value && styles.categoryChipActive]}
                                        onPress={() => setPhotoFilter(value)}
                                    >
                                        <Text style={[styles.categoryChipText, photoFilter === value && styles.categoryChipTextActive]}>{label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <ScrollView style={{ maxHeight: 300 }}>
                                <TouchableOpacity
                                    testID="photo-option-none"
                                    style={styles.pickerOption}
                                    onPress={() => { setExercisePhotoId(null); setPhotoPickerVisible(false); }}
                                >
                                    <Ionicons name="close-circle-outline" size={22} color={Colors.icon} />
                                    <Text style={styles.pickerOptionText}>Sin foto</Text>
                                    {!exercisePhotoId && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                                </TouchableOpacity>
                                {fotosVisibles.map((photo: any) => (
                                    <TouchableOpacity
                                        key={photo._id}
                                        testID={`photo-option-${photo._id}`}
                                        style={styles.pickerOption}
                                        onPress={() => { setExercisePhotoId(photo._id); setPhotoPickerVisible(false); }}
                                    >
                                        <Image source={{ uri: photo.imageUrl }} style={styles.pickerThumbnail} resizeMode="cover" />
                                        <Text style={styles.pickerOptionText} numberOfLines={1}>{photo.title}</Text>
                                        {photo.exerciseType ? (
                                            <Text style={styles.pickerOptionType}>{EXERCISE_TYPE_LABELS[photo.exerciseType]}</Text>
                                        ) : null}
                                        {exercisePhotoId === photo._id && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                                    </TouchableOpacity>
                                ))}
                                {fotosVisibles.length === 0 && (
                                    <Text testID="photo-picker-empty" style={styles.pickerEmptyText}>
                                        {photoFilter === 'all'
                                            ? 'No hay fotos en la biblioteca.'
                                            : 'No hay fotos en esta categoría.'}
                                    </Text>
                                )}
                            </ScrollView>
                        </View>
                    </TouchableOpacity>
                </Modal>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors.background, borderBottomWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center' },
    title: { fontSize: 28, fontWeight: '800', color: Colors.text, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: Colors.icon, marginTop: 4, fontWeight: '500' },
    listContent: { padding: 16, paddingBottom: 100 },
    attendeesCard: {
        backgroundColor: Colors.background,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: 16,
        marginBottom: 16,
    },
    attendeesHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    attendeesTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
    attendeesEmpty: { fontSize: 14, color: Colors.icon },
    attendeesList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    attendeeChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#e8f5fd',
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 20,
        maxWidth: '100%',
    },
    attendeeName: { fontSize: 13, fontWeight: '700', color: Colors.text, flexShrink: 1 },
    exerciseCard: {
        backgroundColor: Colors.background,
        borderRadius: 16,
        marginBottom: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    exerciseIconContainer: {
        width: 52,
        height: 52,
        borderRadius: 14,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    exerciseContent: { flex: 1 },
    exerciseName: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 },
    exerciseStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
    statBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.05)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    statText: { fontSize: 12, fontWeight: '600', color: Colors.text, marginLeft: 4 },
    exerciseDetails: { fontSize: 13, color: Colors.link, fontWeight: '600', marginBottom: 2 },
    exerciseNotes: { fontSize: 12, color: Colors.icon, fontStyle: 'italic' },
    cardActions: { flexDirection: 'column', alignItems: 'center', gap: 8, marginLeft: 8 },
    editButton: { padding: 10, borderRadius: 10, backgroundColor: 'rgba(33, 150, 243, 0.1)' },
    deleteButton: { padding: 10, borderRadius: 10, backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 30,
        backgroundColor: Colors.primary,
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    emptySection: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.text,
        marginTop: 8,
    },
    emptyText: { textAlign: 'center', color: Colors.icon, fontSize: 14, marginTop: 4 },

    // Modal styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '92%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 24, fontWeight: '800', color: Colors.text, letterSpacing: -0.3 },
    modalScroll: { paddingBottom: 20 },
    row: { flexDirection: 'row' },
    inputGroup: { marginBottom: 14 },
    requiredHint: { fontSize: 12, color: Colors.icon, marginBottom: 16, fontStyle: 'italic' },
    label: { fontSize: 13, fontWeight: '600', color: Colors.secondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
    input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 14, paddingHorizontal: 16, height: 54, fontSize: 16, color: Colors.text },
    inputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
    },
    inputIcon: { marginRight: 12 },
    inputWithIconText: { flex: 1, fontSize: 16, color: Colors.text },
    typeSelector: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 12, padding: 4, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
    typeOption: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
    typeOptionActive: { backgroundColor: Colors.primary },
    typeOptionText: { fontSize: 14, fontWeight: '600', color: Colors.icon },
    typeOptionTextActive: { color: '#fff' },
    saveButton: { backgroundColor: Colors.primary, borderRadius: 14, height: 56, justifyContent: 'center', alignItems: 'center', marginTop: 10, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },

    // Selector de vídeo de técnica
    pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
    pickerCard: { backgroundColor: Colors.background, borderRadius: 20, padding: 20 },
    pickerTitle: { fontSize: 18, fontWeight: '800', color: Colors.text, marginBottom: 12 },
    pickerOption: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, borderBottomWidth: 1, borderColor: Colors.border },
    pickerOptionText: { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '500' },
    pickerThumbnail: { width: 44, height: 44, borderRadius: 8, backgroundColor: Colors.border },
    categoryLabel: { fontSize: 13, fontWeight: '600', color: Colors.icon, marginBottom: 8 },
    categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    categoryChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    categoryChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    categoryChipText: { fontSize: 13, fontWeight: '600', color: Colors.icon },
    categoryChipTextActive: { color: '#fff' },
    categoryBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0, 132, 201, 0.12)', marginBottom: 4 },
    pickerFilterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
    pickerOptionType: { fontSize: 11, fontWeight: '700', color: Colors.link, marginRight: 8 },
    pickerEmptyText: { textAlign: 'center', color: Colors.icon, fontSize: 14, paddingVertical: 24 },
    categoryBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.link },
});
