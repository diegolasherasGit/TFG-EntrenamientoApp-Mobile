import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Platform, Linking, Image } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { getUserId } from '../../../src/types/user';
import { useConfirm } from '../../../src/context/ConfirmContext';
import { formatWorkoutTime, getExerciseDisplayFields, formatDistance, parseDistance } from '../../../src/utils/training';
import { formatClock } from '../../../src/utils/timer';
import { useWorkoutTimer } from '../../../src/hooks/useWorkoutTimer';
import WorkoutTimerModal from '../../../src/components/WorkoutTimerModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const draftCache: { [workoutId: string]: { exercises: any[], notes: string, signature: string } } = {};

export default function AthleteWorkoutScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const toast = useToast();
    const confirm = useConfirm();
    const insets = useSafeAreaInsets();

    const [workout, setWorkout] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [existingLog, setExistingLog] = useState<any>(null);
    const [attending, setAttending] = useState(false);
    const [attendLoading, setAttendLoading] = useState(false);
    const [attendeesCount, setAttendeesCount] = useState(0);
    const [timerModalVisible, setTimerModalVisible] = useState(false);
    const timer = useWorkoutTimer();

    // Workout log state
    const [exercisesLog, setExercisesLog] = useState<any[]>([]);
    const [generalNotes, setGeneralNotes] = useState('');
    // Las notas son opcionales: se muestran solo si el escalador/a pulsa "Añadir nota"
    // (o si ya tienen contenido, p. ej. al volver de un borrador o un log existente)
    const [openNotes, setOpenNotes] = useState<Record<number, boolean>>({});
    const [showGeneralNotes, setShowGeneralNotes] = useState(false);
    const completedCount = exercisesLog.filter(ex => ex.completed).length;
    const progressPercent = exercisesLog.length > 0 ? Math.round((completedCount / exercisesLog.length) * 100) : 0;
    const workoutTime = formatWorkoutTime(workout);
    const workoutDate = workout?.date
        ? new Date(workout.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })
        : '';

    useEffect(() => {
        if (id) fetchWorkout();
    }, [id]);

    const fetchWorkout = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/${id}`);
            const wdata = res.data;
            setWorkout(wdata);

            // Estado de "apuntado": attendees viene poblado ({ _id, name, photo })
            const attendees = wdata.attendees || [];
            const myId = getUserId(user);
            setAttendeesCount(attendees.length);
            setAttending(attendees.some((a: any) => (a?._id || a) === myId));

            // Check if a log already exists for this workout
            const userId = getUserId(user);
            if (userId) {
                try {
                    const logsRes = await api.get(`/training/logs/athlete/${userId}`);
                    const match = logsRes.data.logs?.find((l: any) => {
                        const logWorkoutId = typeof l.workout === 'object' ? l.workout._id : l.workout;
                        return logWorkoutId === id && l.completed;
                    });
                    if (match) {
                        setExistingLog(match);
                        // Populate with saved data
                        if (match.exercises) {
                            setExercisesLog(match.exercises.map((ex: any) => ({
                                name: ex.name,
                                trackingType: ex.trackingType || 'reps',
                                sets: ex.sets?.toString() || '0',
                                reps: ex.reps?.toString() || '0',
                                duration: ex.duration || '',
                                distance: ex.distance || '',
                                load: ex.load || '',
                                completed: ex.completed ?? true,
                                notes: ex.notes || '',
                            })));
                        }
                        setGeneralNotes(match.notes || '');
                        setLoading(false);
                        return;
                    }
                } catch { /* no logs yet, continue */ }
            }

            // Initialize logging state based on the template
            const templateSignature = (wdata.exercises || []).map((ex: any) => getExerciseDisplayFields(ex).name).join('|');

            if (draftCache[id as string]?.signature === templateSignature) {
                const draft = draftCache[id as string];
                setExercisesLog(draft.exercises);
                setGeneralNotes(draft.notes);
            } else if (wdata.exercises) {
                const initLog = wdata.exercises.map((ex: any) => {
                    const fields = getExerciseDisplayFields(ex);
                    return {
                        name: fields.name,
                        trackingType: fields.trackingType || 'reps',
                        sets: fields.sets?.toString() || '0',
                        reps: fields.reps?.toString() || '0',
                        duration: fields.duration || '',
                        distance: fields.trackingType === 'distance' ? parseDistance(fields.distance).value : (fields.distance || ''),
                        load: fields.intensityValue || fields.load || '',
                        completed: false,
                        notes: '',
                    };
                });
                setExercisesLog(initLog);
            }
        } catch (error) {
            console.error('fetchWorkout error:', error);
            toast.error('Vaya...', 'No hemos podido cargar la sesión. Inténtalo de nuevo en un momento.');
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
        if (existingLog) return;
        const updated = [...exercisesLog];
        updated[index].completed = !updated[index].completed;
        setExercisesLog(updated);
    };

    useEffect(() => {
        if (!loading && !existingLog && id && exercisesLog.length > 0) {
            draftCache[id as string] = {
                exercises: exercisesLog,
                notes: generalNotes,
                signature: exercisesLog.map(ex => ex.name).join('|')
            };
        }
    }, [exercisesLog, generalNotes, id, loading, existingLog]);

    const handleSubmitLog = async () => {
        const hasPending = exercisesLog.some(ex => !ex.completed);
        if (hasPending) {
            toast.error(
                'Aún te quedan ejercicios',
                'Marca todos los ejercicios como completados para poder finalizar el entrenamiento.'
            );
            return;
        }

        const ok = await confirm({
            title: 'Finalizar entrenamiento',
            message: '¿Quieres guardar tus resultados y finalizar el entrenamiento? Después no podrás editarlos.',
            confirmText: 'Finalizar',
            icon: 'checkmark-done-outline',
        });
        if (!ok) return;

        submitLogToApi();
    };

    const submitLogToApi = async () => {
        setSubmitting(true);
        try {
            // Parser los datos al formato correcto (Number)
            const parsedExercises = exercisesLog.map((ex, i) => {
                const prescribed = getExerciseDisplayFields(workout?.exercises?.[i]);
                const distanceUnit = parseDistance(prescribed.distance).unit;
                return {
                    name: ex.name,
                    trackingType: ex.trackingType || 'reps',
                    sets: parseInt(ex.sets, 10) || 0,
                    reps: parseInt(ex.reps, 10) || 0,
                    duration: ex.duration || '',
                    distance: ex.trackingType === 'distance' ? formatDistance(ex.distance, distanceUnit) : (ex.distance || ''),
                    load: ex.load || '',
                    completed: ex.completed,
                    notes: ex.notes
                };
            });

            const payload = {
                athleteId: getUserId(user),
                workoutId: id,
                completed: true,
                notes: generalNotes,
                exercises: parsedExercises
            };

            await api.post('/training/logs', payload);
            delete draftCache[id as string];
            router.back(); // Return to plan
        } catch (error: any) {
            console.error('Error submitting log:', error);
            toast.error('No se pudo guardar', error.response?.data?.message || 'No hemos podido guardar tu entrenamiento. Inténtalo de nuevo.');
        } finally {
            setSubmitting(false);
        }
    };

    const openTechniqueVideo = (url: string) => {
        Linking.openURL(url).catch(() => {
            toast.error('No se pudo abrir', 'No hemos podido abrir el vídeo de técnica. Inténtalo de nuevo.');
        });
    };

    const renderItem = ({ item, index }: { item: any, index: number }) => {
        const prescribed = getExerciseDisplayFields(workout?.exercises?.[index]);
        const distanceUnit = parseDistance(prescribed.distance).unit;
        return (
        <View style={[styles.exerciseCard, item.completed && styles.exerciseCardCompleted]}>
            <View style={styles.cardHeader}>
                <View style={styles.exerciseTitleGroup}>
                    <View style={[styles.exerciseNumber, item.completed && styles.exerciseNumberCompleted]}>
                        <Text style={[styles.exerciseNumberText, item.completed && styles.exerciseNumberTextCompleted]}>
                            {index + 1}
                        </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.exerciseName} numberOfLines={2}>{item.name}</Text>
                        <Text style={styles.exerciseHint}>
                            {item.completed ? 'Completado' : 'Pendiente'}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity testID={`toggle-exercise-${index}`} onPress={() => toggleCompleted(index)} disabled={!!existingLog}>
                    <Ionicons
                        name={item.completed ? "checkmark-circle" : "ellipse-outline"}
                        size={32}
                        color={item.completed ? Colors.success : Colors.icon}
                    />
                </TouchableOpacity>
            </View>

            <View style={styles.prescriptionRow}>
                {prescribed.trackingType === 'reps' && (
                    <>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Series</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.sets || '-'}</Text>
                        </View>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Reps</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.reps || '-'}</Text>
                        </View>
                    </>
                )}
                {prescribed.trackingType === 'time' && (
                    <>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Series</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.sets || '-'}</Text>
                        </View>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Tiempo</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.duration || '-'}</Text>
                        </View>
                    </>
                )}
                {prescribed.trackingType === 'distance' && (
                    <>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Distancia</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.distance || '-'}</Text>
                        </View>
                        <View style={styles.prescriptionPill}>
                            <Text style={styles.prescriptionLabel}>Tiempo</Text>
                            <Text style={styles.prescriptionValue}>{prescribed.duration || '-'}</Text>
                        </View>
                    </>
                )}
                {prescribed.trackingType !== 'distance' && (
                    <View style={styles.prescriptionPillWide}>
                        <Text style={styles.prescriptionLabel}>Carga objetivo</Text>
                        <Text style={styles.prescriptionValue} numberOfLines={1}>{prescribed.intensityType ? `${prescribed.intensityType} ` : ''}{prescribed.intensityValue || prescribed.load || '-'}</Text>
                    </View>
                )}
                {prescribed.restTime ? (
                    <View style={styles.prescriptionPill}>
                        <Text style={styles.prescriptionLabel}>Descanso</Text>
                        <Text style={styles.prescriptionValue}>{prescribed.restTime}</Text>
                    </View>
                ) : null}
            </View>

            {prescribed.exercisePhoto?.imageUrl ? (
                <View style={styles.photoContainer}>
                    <Image
                        testID={`exercise-${index}-photo`}
                        source={{ uri: prescribed.exercisePhoto.imageUrl }}
                        style={styles.exercisePhoto}
                        resizeMode="cover"
                    />
                    {prescribed.exercisePhoto.title ? (
                        <Text style={styles.exercisePhotoCaption} numberOfLines={1}>
                            {prescribed.exercisePhoto.title}
                        </Text>
                    ) : null}
                </View>
            ) : null}

            {prescribed.techniqueVideo?.videoUrl ? (
                <TouchableOpacity
                    testID={`exercise-${index}-technique`}
                    style={styles.techniqueButton}
                    onPress={() => openTechniqueVideo(prescribed.techniqueVideo.videoUrl)}
                    activeOpacity={0.8}
                >
                    <Ionicons name="play-circle" size={20} color="#fff" />
                    <Text style={styles.techniqueButtonText} numberOfLines={1}>
                        Ver técnica: {prescribed.techniqueVideo.title || 'vídeo'}
                    </Text>
                </TouchableOpacity>
            ) : null}

            <Text style={styles.resultSectionTitle}>Resultado real</Text>
            <View style={styles.row}>
                {item.trackingType === 'distance' ? (
                    <>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{distanceUnit === 'movimientos' ? 'Movimientos' : 'Metros'}</Text>
                            <TextInput
                                style={[styles.inputSmall, existingLog && styles.inputDisabled]}
                                value={item.distance}
                                onChangeText={(val) => updateExerciseLog(index, 'distance', val)}
                                editable={!existingLog}
                                keyboardType="numeric"
                                placeholder={distanceUnit === 'movimientos' ? 'Ej. 12' : 'Ej. 50'}
                                placeholderTextColor={Colors.icon}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Tiempo</Text>
                            <TextInput
                                style={[styles.inputSmall, existingLog && styles.inputDisabled]}
                                value={item.duration}
                                onChangeText={(val) => updateExerciseLog(index, 'duration', val)}
                                editable={!existingLog}
                                placeholder="Ej. 25m"
                                placeholderTextColor={Colors.icon}
                            />
                        </View>
                    </>
                ) : (
                    <>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Series</Text>
                            <TextInput
                                testID={`exercise-${index}-sets`}
                                style={[styles.inputSmall, existingLog && styles.inputDisabled]}
                                keyboardType="numeric"
                                value={item.sets}
                                onChangeText={(val) => updateExerciseLog(index, 'sets', val)}
                                editable={!existingLog}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{item.trackingType === 'time' ? 'Tiempo' : 'Reps'}</Text>
                            <TextInput
                                testID={`exercise-${index}-reps`}
                                style={[styles.inputSmall, existingLog && styles.inputDisabled]}
                                keyboardType={item.trackingType === 'reps' ? 'numeric' : 'default'}
                                value={item.trackingType === 'time' ? item.duration : item.reps}
                                onChangeText={(val) => updateExerciseLog(index, item.trackingType === 'time' ? 'duration' : 'reps', val)}
                                editable={!existingLog}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 2 }]}>
                            <Text style={styles.label}>Carga</Text>
                            <TextInput
                                testID={`exercise-${index}-load`}
                                style={[styles.inputSmall, existingLog && styles.inputDisabled]}
                                value={item.load}
                                onChangeText={(val) => updateExerciseLog(index, 'load', val)}
                                maxLength={50}
                                placeholder="Ej. 80kg"
                                placeholderTextColor={Colors.icon}
                                editable={!existingLog}
                            />
                        </View>
                    </>
                )}
            </View>

            {(item.notes?.length > 0 || openNotes[index]) ? (
                <View style={styles.inputGroupMerged}>
                    <Text style={styles.label}>Notas del ejercicio</Text>
                    <TextInput
                        testID={`exercise-${index}-notes`}
                        style={[styles.inputNote, existingLog && styles.inputDisabled]}
                        value={item.notes}
                        onChangeText={(val) => updateExerciseLog(index, 'notes', val)}
                        maxLength={2000}
                        placeholder="Escribe aquí notas adicionales..."
                        placeholderTextColor={Colors.icon}
                        editable={!existingLog}
                    />
                </View>
            ) : !existingLog ? (
                <TouchableOpacity
                    testID={`exercise-${index}-add-note`}
                    style={styles.addNoteButton}
                    onPress={() => setOpenNotes(prev => ({ ...prev, [index]: true }))}
                >
                    <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
                    <Text style={styles.addNoteText}>Añadir nota</Text>
                </TouchableOpacity>
            ) : null}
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

    const toggleAttend = async () => {
        if (attendLoading) return;
        try {
            setAttendLoading(true);
            if (attending) {
                await api.delete(`/training/workouts/${id}/attend`);
                setAttending(false);
                setAttendeesCount(c => Math.max(0, c - 1));
            } else {
                await api.post(`/training/workouts/${id}/attend`);
                setAttending(true);
                setAttendeesCount(c => c + 1);
            }
        } catch (error: any) {
            toast.error('No se pudo actualizar', error?.response?.data?.message || 'Inténtalo de nuevo.');
        } finally {
            setAttendLoading(false);
        }
    };

    return (
        <View style={styles.container}>
        <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
        >
            <View style={styles.header}>
                <Text style={styles.title}>{workout?.name || 'Entrenamiento'}</Text>
                <View style={styles.metaRow}>
                    {workoutDate ? (
                        <View style={styles.metaPill}>
                            <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
                            <Text style={styles.metaPillText}>{workoutDate}</Text>
                        </View>
                    ) : null}
                    {workoutTime ? (
                        <View style={styles.metaPill}>
                            <Ionicons name="time-outline" size={14} color={Colors.primary} />
                            <Text style={styles.metaPillText}>{workoutTime}</Text>
                        </View>
                    ) : null}
                    {workout?.estimatedDuration ? (
                        <View style={styles.metaPill}>
                            <Ionicons name="timer-outline" size={14} color={Colors.primary} />
                            <Text style={styles.metaPillText}>{workout.estimatedDuration} min</Text>
                        </View>
                    ) : null}
                </View>
                <TouchableOpacity
                    style={[styles.attendBtn, attending && styles.attendBtnActive]}
                    onPress={toggleAttend}
                    disabled={attendLoading}
                    testID="attend-toggle"
                >
                    {attendLoading ? (
                        <ActivityIndicator size="small" color={attending ? '#fff' : Colors.primary} />
                    ) : (
                        <>
                            <Ionicons
                                name={attending ? 'checkmark-circle' : 'add-circle-outline'}
                                size={18}
                                color={attending ? '#fff' : Colors.primary}
                            />
                            <Text style={[styles.attendBtnText, attending && styles.attendBtnTextActive]}>
                                {attending ? 'Estás apuntado' : 'Apuntarme a la sesión'}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
                {attendeesCount > 0 ? (
                    <Text style={styles.attendCount}>
                        {attendeesCount} {attendeesCount === 1 ? 'escalador/a apuntado' : 'escaladores/as apuntados'}
                    </Text>
                ) : null}

                {existingLog ? (
                    <View style={styles.completedBanner}>
                        <Ionicons name="checkmark-circle" size={22} color="#4CAF50" />
                        <Text style={styles.completedBannerText}>Entrenamiento completado</Text>
                    </View>
                ) : (
                    <Text style={styles.subtitle}>Completa los ejercicios y ajusta los valores reales logrados.</Text>
                )}
            </View>

            <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                    <Text style={styles.progressTitle}>Progreso del entrenamiento</Text>
                    <Text style={styles.progressCount}>{completedCount}/{exercisesLog.length}</Text>
                </View>
                <View style={styles.progressBarTrack}>
                    <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
                </View>
            </View>

            {exercisesLog.map((item, index) => (
                <React.Fragment key={`ex-${index}`}>
                    {renderItem({ item, index })}
                </React.Fragment>
            ))}

            <View style={styles.footer}>
                {existingLog ? (
                    generalNotes ? (
                        <View>
                            <Text style={styles.label}>Notas del entrenamiento</Text>
                            <View style={styles.readOnlyNotes}>
                                <Text style={{ color: Colors.text }}>{generalNotes}</Text>
                            </View>
                        </View>
                    ) : null
                ) : (
                    <>
                        {(showGeneralNotes || generalNotes.length > 0) ? (
                            <>
                                <Text style={styles.label}>Notas Generales del Entrenamiento</Text>
                                <TextInput
                                    testID="general-notes-input"
                                    style={styles.generalNotes}
                                    multiline
                                    maxLength={2000}
                                    placeholder="¿Cómo te sentiste de energía hoy?"
                                    placeholderTextColor={Colors.icon}
                                    value={generalNotes}
                                    onChangeText={setGeneralNotes}
                                />
                            </>
                        ) : (
                            <TouchableOpacity
                                testID="add-general-notes"
                                style={styles.addNoteButton}
                                onPress={() => setShowGeneralNotes(true)}
                            >
                                <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
                                <Text style={styles.addNoteText}>Añadir notas del entrenamiento</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity testID="submit-workout-btn" style={styles.submitButton} onPress={handleSubmitLog} disabled={submitting}>
                            {submitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitButtonText}>Finalizar Entrenamiento</Text>
                            )}
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </ScrollView>

        <TouchableOpacity
            testID="open-timer-btn"
            style={[styles.timerFab, { bottom: 24 + insets.bottom }]}
            onPress={() => setTimerModalVisible(true)}
            activeOpacity={0.85}
        >
            <Ionicons name={timer.running ? 'timer' : 'timer-outline'} size={22} color="#fff" />
            {timer.running ? (
                <Text style={styles.timerFabText}>
                    {formatClock(timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.countdownRemainingSeconds)}
                </Text>
            ) : null}
        </TouchableOpacity>

        <WorkoutTimerModal
            visible={timerModalVisible}
            onClose={() => setTimerModalVisible(false)}
            timer={timer}
        />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    scroll: { flex: 1 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { paddingBottom: 16 },
    title: { fontSize: 26, fontWeight: '800', color: Colors.text },
    subtitle: { fontSize: 14, color: Colors.icon, marginTop: 4 },
    attendBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 14,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: Colors.primary,
        backgroundColor: '#f0f9ff',
    },
    attendBtnActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    attendBtnText: {
        fontSize: 15,
        fontWeight: '800',
        color: Colors.link,
    },
    attendBtnTextActive: { color: '#fff' },
    attendCount: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.icon,
        marginTop: 8,
        textAlign: 'center',
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 12,
    },
    metaPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e8f5fd',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 6,
    },
    metaPillText: {
        color: Colors.text,
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'capitalize',
    },
    completedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e8f5e9',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        marginTop: 10,
        gap: 8,
    },
    completedBannerText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#4CAF50',
    },
    readOnlyNotes: {
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 12,
        marginBottom: 20,
    },
    listContent: { padding: 20 },
    progressCard: {
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    progressTitle: {
        color: Colors.text,
        fontSize: 14,
        fontWeight: '800',
    },
    progressCount: {
        color: Colors.link,
        fontSize: 14,
        fontWeight: '800',
    },
    progressBarTrack: {
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(0,0,0,0.06)',
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
        backgroundColor: Colors.primary,
    },

    exerciseCard: {
        backgroundColor: Colors.background,
        borderRadius: 12,
        marginBottom: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1
    },
    exerciseCardCompleted: {
        borderColor: Colors.success,
        backgroundColor: '#f1f8ee'
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    exerciseTitleGroup: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 12,
    },
    exerciseNumber: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        marginRight: 10,
    },
    exerciseNumberCompleted: {
        backgroundColor: Colors.success,
        borderColor: Colors.success,
    },
    exerciseNumberText: {
        color: Colors.icon,
        fontWeight: '800',
        fontSize: 13,
    },
    exerciseNumberTextCompleted: {
        color: '#fff',
    },
    exerciseName: { fontSize: 18, fontWeight: '700', color: Colors.text },
    exerciseHint: { fontSize: 12, color: Colors.icon, marginTop: 2, fontWeight: '600' },

    prescriptionRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 14,
    },
    prescriptionPill: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    prescriptionPillWide: {
        flex: 1.6,
        backgroundColor: Colors.surface,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    prescriptionLabel: {
        color: Colors.icon,
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    prescriptionValue: {
        color: Colors.text,
        fontSize: 14,
        fontWeight: '800',
    },
    resultSectionTitle: {
        color: Colors.text,
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 8,
    },
    photoContainer: {
        marginBottom: 14,
    },
    exercisePhoto: {
        width: '100%',
        height: 150,
        borderRadius: 12,
        backgroundColor: Colors.border,
    },
    exercisePhotoCaption: {
        color: Colors.icon,
        fontSize: 12,
        marginTop: 4,
        fontStyle: 'italic',
    },
    addNoteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        paddingVertical: 8,
        paddingHorizontal: 4,
        marginTop: 6,
    },
    addNoteText: {
        color: Colors.link,
        fontSize: 14,
        fontWeight: '600',
    },
    techniqueButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: Colors.primary,
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 14,
        alignSelf: 'flex-start',
        marginBottom: 14,
    },
    techniqueButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700',
        flexShrink: 1,
    },

    row: { flexDirection: 'row', justifyContent: 'space-between' },
    inputGroup: { flex: 1, marginRight: 12 },
    inputGroupMerged: { marginTop: 12 },
    label: { fontSize: 12, fontWeight: '600', color: Colors.icon, marginBottom: 4, textTransform: 'uppercase' },
    inputSmall: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, height: 40, paddingHorizontal: 10, color: Colors.text },
    inputNote: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, height: 40, paddingHorizontal: 10, color: Colors.text },

    inputDisabled: {
        backgroundColor: Colors.background,
        opacity: 0.7,
    },
    footer: { marginTop: 24, paddingBottom: 40 },
    generalNotes: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, minHeight: 80, padding: 12, color: Colors.text, textAlignVertical: 'top', marginBottom: 20 },

    submitButton: { backgroundColor: Colors.primary, height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 4 },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },

    timerFab: {
        position: 'absolute',
        right: 20,
        bottom: 24,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.secondary,
        borderRadius: 28,
        height: 56,
        paddingHorizontal: 18,
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 5,
    },
    timerFabText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
});
