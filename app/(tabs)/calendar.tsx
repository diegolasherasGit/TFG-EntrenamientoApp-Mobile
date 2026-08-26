import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatWorkoutTime, getWorkoutSortValue } from '../../src/utils/training';
import type { Href } from 'expo-router';

// Configurar calendario al español
LocaleConfig.locales['es'] = {
    monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthNamesShort: ['Ene.', 'Feb.', 'Mar', 'Abr', 'May', 'Jun', 'Jul.', 'Ago', 'Sept.', 'Oct.', 'Nov.', 'Dic.'],
    dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    dayNamesShort: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
    today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

// Clave de fecha en hora LOCAL (no UTC) para agrupar las sesiones y seleccionar "hoy".
// Con toISOString() (UTC), de madrugada en zonas con desfase positivo el día se
// desplazaba (p. ej. "hoy" salía como el día anterior y no se veían las sesiones).
const toLocalDateKey = (d: Date | string) => {
    const x = new Date(d);
    const mm = String(x.getMonth() + 1).padStart(2, '0');
    const dd = String(x.getDate()).padStart(2, '0');
    return `${x.getFullYear()}-${mm}-${dd}`;
};

export default function CalendarScreen() {
    const { user } = useAuth();
    const router = useRouter();
    const today = toLocalDateKey(new Date());

    const [workoutsByDate, setWorkoutsByDate] = useState<{ [date: string]: any[] }>({});
    const [markedDates, setMarkedDates] = useState<{ [date: string]: any }>({});
    const [selectedDate, setSelectedDate] = useState(today);
    const [loading, setLoading] = useState(true);

    const [workouts, setWorkouts] = useState<any[]>([]);

    useFocusEffect(
        useCallback(() => {
            const fetchCalendarData = async () => {
                if (!user) return;
                try {
                    setLoading(true);
                    const userId = getUserId(user);

                    const [calendarRes, logsRes] = await Promise.all([
                        api.get(`/training/workouts/calendar/my-calendar?userId=${userId}&role=${user.role}`),
                        user.role === 'athlete' ? api.get(`/training/logs/athlete/${userId}?limit=200`).catch(() => ({ data: { logs: [] } })) : Promise.resolve({ data: { logs: [] } })
                    ]);

                    setWorkouts(calendarRes.data);
                    const allLogs = logsRes.data?.logs || [];

                    const completedWorkoutIds = new Set(
                        allLogs.filter((l: any) => l.completed).map((l: any) => l.workout?._id || l.workout)
                    );

                    const byDate: { [date: string]: any[] } = {};
                    calendarRes.data.forEach((w: any) => {
                        const dateKey = toLocalDateKey(w.date);
                        if (!byDate[dateKey]) byDate[dateKey] = [];

                        byDate[dateKey].push({
                            name: w.name,
                            id: w._id,
                            planName: w.plan?.name || 'Plan de entrenamiento',
                            exercisesCount: w.exercises?.length || 0,
                            date: w.date,
                            time: w.time,
                            _id: w._id,
                        });
                    });

                    // Calcular estado de completado secuencial por día
                    Object.keys(byDate).forEach(dateKey => {
                        const dayWorkouts = byDate[dateKey];
                        // Ordenar por fecha
                        dayWorkouts.sort((a: any, b: any) => getWorkoutSortValue(a) - getWorkoutSortValue(b));
                        
                        // Contar cuántos están completados
                        const completedCount = dayWorkouts.filter((w: any) => 
                            completedWorkoutIds.has(w._id)
                        ).length;
                        
                        // Marcar el estado secuencial
                        dayWorkouts.forEach((w: any, index: number) => {
                            if (index < completedCount) {
                                // Ya completado
                                w.completed = true;
                                w.isNext = false;
                            } else if (index === completedCount) {
                                // Siguiente a completar
                                w.completed = false;
                                w.isNext = true;
                            } else {
                                // Futuro
                                w.completed = false;
                                w.isNext = false;
                            }
                        });
                    });

                    setWorkoutsByDate(byDate);
                } catch (error) {
                    console.error('Error fetching calendar data:', error);
                } finally {
                    setLoading(false);
                }
            };

            fetchCalendarData();
        }, [user])
    );

    // Recalcular marcas cuando cambia el tema o los datos
    useEffect(() => {
        const marks: { [date: string]: any } = {};

        Object.entries(workoutsByDate).forEach(([dateKey, wList]) => {
            const allCompleted = wList.every(w => w.completed);
            const hasNext = wList.some(w => w.isNext);
            marks[dateKey] = {
                marked: true,
                dotColor: allCompleted ? Colors.success : (hasNext ? Colors.primary : Colors.primary)
            };
        });

        // Highlight selected date
        marks[selectedDate] = {
            ...(marks[selectedDate] || {}),
            selected: true,
            selectedColor: Colors.primary,
        };

        setMarkedDates(marks);
    }, [workoutsByDate, selectedDate]);

    const handleDayPress = (day: any) => {
        setSelectedDate(day.dateString);
    };

    const handlePressWorkout = (workoutId: string) => {
        if (user?.role === 'coach') {
            router.push(`/coach/workout/${workoutId}` as Href);
        } else {
            router.push(`/athlete/workout/${workoutId}` as Href);
        }
    };

    const selectedWorkouts = workoutsByDate[selectedDate] || [];

    if (loading) {
        return (
            <View style={[styles.centerContainer, { backgroundColor: Colors.background }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Calendar
                current={today}
                markedDates={markedDates}
                onDayPress={handleDayPress}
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

            <View style={styles.listHeader}>
                <Text style={styles.listHeaderText}>
                    {selectedWorkouts.length > 0
                        ? `${selectedWorkouts.length} sesión(es) para este día`
                        : user?.role === 'coach' ? 'Sin sesiones programadas este día' : 'Día libre de entrenamiento'}
                </Text>
            </View>

            <FlatList
                data={selectedWorkouts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={[
                            styles.item, 
                            item.completed && { borderLeftColor: Colors.success },
                            item.isNext && !item.completed && { borderLeftColor: Colors.primary }
                        ]}
                        onPress={() => handlePressWorkout(item.id)}
                    >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={styles.itemTitle} numberOfLines={1}>{item.name}</Text>
                                <Text style={styles.itemDescription} numberOfLines={1}>
                                    {item.planName}{formatWorkoutTime(item) ? ` • ${formatWorkoutTime(item)}` : ''} • {item.exercisesCount} ejercicios
                                </Text>
                            </View>
                            {item.completed ? (
                                <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                            ) : item.isNext ? (
                                <Ionicons name="arrow-forward-circle" size={24} color={Colors.primary} />
                            ) : null}
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyDate}>
                        <Text style={styles.emptyText}>
                            {user?.role === 'coach' ? 'No hay sesiones en tus planes para este día' : 'Sin entrenamientos programados'}
                        </Text>
                    </View>
                }
                contentContainerStyle={{ padding: 12 }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listHeader: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: Colors.background,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    listHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.secondary,
    },
    item: {
        backgroundColor: Colors.background,
        borderRadius: 8,
        padding: 15,
        marginBottom: 10,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
        elevation: 2,
    },
    itemTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
    itemDescription: { fontSize: 13, color: Colors.icon, marginTop: 4 },
    emptyDate: { alignItems: 'center', paddingTop: 30 },
    emptyText: { color: Colors.icon, fontSize: 14, fontStyle: 'italic' },
});
