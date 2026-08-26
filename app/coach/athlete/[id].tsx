import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors } from '../../../constants/theme';
import api from '../../../src/api/axiosConfig';

/**
 * Vista del coach: registros (WorkoutLogs) que un escalador/a inscrito en sus planes
 * ha guardado tras entrenar. Solo lectura. El backend (getAthleteLogs) ya valida
 * que el coach esté inscrito con este escalador/a antes de devolver nada.
 */
export default function CoachAthleteLogsScreen() {
    const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
    const c = Colors;

    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useFocusEffect(
        useCallback(() => {
            let active = true;
            (async () => {
                try {
                    setLoading(true);
                    setError('');
                    // El backend pagina de 10 en 10 por defecto; esta pantalla no tiene
                    // "cargar más", así que pedimos de golpe todo lo razonable para el
                    // volumen real de un rocódromo pequeño.
                    const res = await api.get(`/training/logs/athlete/${id}?limit=200`);
                    if (active) setLogs(res.data?.logs ?? []);
                } catch {
                    if (active) setError('No hemos podido cargar los registros de este escalador/a.');
                } finally {
                    if (active) setLoading(false);
                }
            })();
            return () => { active = false; };
        }, [id])
    );

    const renderExercise = (ex: any, i: number) => {
        const parts: string[] = [];
        if (ex.sets != null && ex.reps != null) parts.push(`${ex.sets}×${ex.reps}`);
        else if (ex.reps != null) parts.push(`${ex.reps} reps`);
        if (ex.load) parts.push(ex.load);
        if (ex.duration) parts.push(ex.duration);
        if (ex.distance) parts.push(ex.distance);
        return (
            <View key={i} style={styles.exerciseRow} testID={`log-exercise-${i}`}>
                <Ionicons
                    name={ex.completed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={ex.completed ? c.success : c.icon}
                    style={{ marginTop: 1 }}
                />
                <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseName}>{ex.name}</Text>
                    {parts.length > 0 && <Text style={styles.exerciseMeta}>{parts.join('  ·  ')}</Text>}
                    {ex.notes ? <Text style={styles.exerciseNotes}>“{ex.notes}”</Text> : null}
                </View>
            </View>
        );
    };

    const renderItem = ({ item }: { item: any }) => {
        const d = item.date ? new Date(item.date) : null;
        const dateLabel = d ? d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
        return (
            <View style={styles.card} testID={`log-card-${item._id}`}>
                <View style={styles.cardHeader}>
                    <Text style={styles.workoutName} numberOfLines={1}>{item.workout?.name || 'Sesión'}</Text>
                    <View style={[styles.badge, { backgroundColor: item.completed ? c.success : c.border }]}>
                        <Text style={styles.badgeText}>{item.completed ? 'Completado' : 'En curso'}</Text>
                    </View>
                </View>
                <Text style={styles.dateLabel}>{dateLabel}{item.time ? ` · ${item.time}` : ''}</Text>
                <View style={styles.exerciseList}>
                    {(item.exercises ?? []).map(renderExercise)}
                </View>
                {item.notes ? <Text style={styles.generalNotes}>Notas: {item.notes}</Text> : null}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={[styles.center, { backgroundColor: c.background }]}>
                <ActivityIndicator size="large" color={c.primary} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: c.background }]}>
            <Text style={styles.title} testID="athlete-logs-title">Registros de {name || 'escalador/a'}</Text>
            {error ? (
                <View style={styles.center}><Text style={styles.emptyText}>{error}</Text></View>
            ) : logs.length === 0 ? (
                <View style={styles.center}>
                    <Ionicons name="clipboard-outline" size={56} color={c.icon} />
                    <Text style={styles.emptyText}>Este escalador/a aún no ha registrado entrenamientos.</Text>
                </View>
            ) : (
                <FlatList
                    data={logs}
                    keyExtractor={(it) => it._id}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    title: { fontSize: 20, fontWeight: '800', color: Colors.text, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
    emptyText: { fontSize: 15, color: Colors.icon, textAlign: 'center', marginTop: 16, lineHeight: 22 },
    card: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
        marginBottom: 14,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    workoutName: { flex: 1, fontSize: 16, fontWeight: '700', color: Colors.link },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
    dateLabel: { fontSize: 12, color: Colors.icon, marginTop: 4, marginBottom: 10 },
    exerciseList: { gap: 10 },
    exerciseRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    exerciseName: { fontSize: 14, fontWeight: '600', color: Colors.text },
    exerciseMeta: { fontSize: 13, color: Colors.icon, marginTop: 2 },
    exerciseNotes: { fontSize: 13, color: Colors.text, fontStyle: 'italic', marginTop: 2 },
    generalNotes: { fontSize: 13, color: Colors.text, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border },
});
