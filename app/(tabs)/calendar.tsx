import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

// Configurar calendario al español
LocaleConfig.locales['es'] = {
    monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthNamesShort: ['Ene.', 'Feb.', 'Mar', 'Abr', 'May', 'Jun', 'Jul.', 'Ago', 'Sept.', 'Oct.', 'Nov.', 'Dic.'],
    dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    dayNamesShort: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
    today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

export default function CalendarScreen() {
    const { user } = useAuth();
    const router = useRouter();
    const today = new Date().toISOString().split('T')[0];

    const [workoutsByDate, setWorkoutsByDate] = useState<{ [date: string]: any[] }>({});
    const [markedDates, setMarkedDates] = useState<{ [date: string]: any }>({});
    const [selectedDate, setSelectedDate] = useState(today);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCalendarData();
    }, []);

    const fetchCalendarData = async () => {
        if (!user) return;
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/calendar/my-calendar?userId=${user.id}&role=${user.role}`);
            const workouts = res.data;

            const byDate: { [date: string]: any[] } = {};
            const marks: { [date: string]: any } = {};

            workouts.forEach((w: any) => {
                const dateKey = new Date(w.date).toISOString().split('T')[0];
                if (!byDate[dateKey]) byDate[dateKey] = [];
                byDate[dateKey].push({
                    name: w.name,
                    id: w._id,
                    planName: w.plan?.name || 'Plan de entrenamiento',
                    exercisesCount: w.exercises?.length || 0,
                });
                marks[dateKey] = { marked: true, dotColor: Colors.light.primary };
            });

            setWorkoutsByDate(byDate);
            // Highlight start date
            const updatedMarks = { ...marks };
            updatedMarks[today] = {
                ...(updatedMarks[today] || {}),
                selected: true,
                selectedColor: Colors.light.primary,
            };
            setMarkedDates(updatedMarks);
        } catch (error) {
            console.error('Error fetching calendar data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDayPress = (day: any) => {
        const date = day.dateString;
        setSelectedDate(date);

        // Update marks to show selected day
        setMarkedDates(prev => {
            const updated = { ...prev };
            // Remove 'selected' from previous day
            Object.keys(updated).forEach(k => {
                if (updated[k].selected) {
                    updated[k] = { ...updated[k], selected: false };
                }
            });
            updated[date] = {
                ...(updated[date] || {}),
                selected: true,
                selectedColor: Colors.light.primary,
            };
            return updated;
        });
    };

    const handlePressWorkout = (workoutId: string) => {
        if (user?.role === 'coach') {
            router.push(`/(coach)/workout/${workoutId}` as any);
        } else {
            router.push(`/athlete/workout/${workoutId}` as any);
        }
    };

    const selectedWorkouts = workoutsByDate[selectedDate] || [];

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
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
                    todayTextColor: Colors.light.primary,
                    selectedDayBackgroundColor: Colors.light.primary,
                    dotColor: Colors.light.primary,
                    arrowColor: Colors.light.primary,
                }}
            />

            <View style={styles.listHeader}>
                <Text style={styles.listHeaderText}>
                    {selectedWorkouts.length > 0
                        ? `${selectedWorkouts.length} sesión(es) para este día`
                        : 'Día libre de entrenamiento'}
                </Text>
            </View>

            <FlatList
                data={selectedWorkouts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.item} onPress={() => handlePressWorkout(item.id)}>
                        <Text style={styles.itemTitle}>{item.name}</Text>
                        <Text style={styles.itemDescription}>
                            {item.planName} • {item.exercisesCount} ejercicios
                        </Text>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyDate}>
                        <Text style={styles.emptyText}>Sin entrenamientos programados</Text>
                    </View>
                }
                contentContainerStyle={{ padding: 12 }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listHeader: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: Colors.light.background,
        borderTopWidth: 1,
        borderTopColor: Colors.light.border,
    },
    listHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.light.secondary,
    },
    item: {
        backgroundColor: 'white',
        borderRadius: 8,
        padding: 15,
        marginBottom: 10,
        borderLeftWidth: 4,
        borderLeftColor: Colors.light.primary,
        elevation: 2,
    },
    itemTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.light.text },
    itemDescription: { fontSize: 13, color: Colors.light.icon, marginTop: 4 },
    emptyDate: { alignItems: 'center', paddingTop: 30 },
    emptyText: { color: Colors.light.icon, fontSize: 14, fontStyle: 'italic' },
});
