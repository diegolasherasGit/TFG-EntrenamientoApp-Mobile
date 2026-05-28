import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useAppTheme } from '../../src/context/ThemeContext';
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
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);
    const today = new Date().toISOString().split('T')[0];

    const [workoutsByDate, setWorkoutsByDate] = useState<{ [date: string]: any[] }>({});
    const [markedDates, setMarkedDates] = useState<{ [date: string]: any }>({});
    const [selectedDate, setSelectedDate] = useState(today);
    const [loading, setLoading] = useState(true);

    const [workouts, setWorkouts] = useState<any[]>([]);

    useEffect(() => {
        fetchCalendarData();
    }, []);

    const fetchCalendarData = async () => {
        if (!user) return;
        try {
            setLoading(true);
            const res = await api.get(`/training/workouts/calendar/my-calendar?userId=${getUserId(user)}&role=${user.role}`);
            setWorkouts(res.data);

            const byDate: { [date: string]: any[] } = {};
            res.data.forEach((w: any) => {
                const dateKey = new Date(w.date).toISOString().split('T')[0];
                if (!byDate[dateKey]) byDate[dateKey] = [];
                byDate[dateKey].push({
                    name: w.name,
                    id: w._id,
                    planName: w.plan?.name || 'Plan de entrenamiento',
                    exercisesCount: w.exercises?.length || 0,
                });
            });
            setWorkoutsByDate(byDate);
        } catch (error) {
            console.error('Error fetching calendar data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Recalcular marcas cuando cambia el tema o los datos
    useEffect(() => {
        const marks: { [date: string]: any } = {};

        workouts.forEach((w: any) => {
            const dateKey = new Date(w.date).toISOString().split('T')[0];
            marks[dateKey] = {
                marked: true,
                dotColor: Colors[activeTheme].primary
            };
        });

        // Highlight selected date
        marks[selectedDate] = {
            ...(marks[selectedDate] || {}),
            selected: true,
            selectedColor: Colors[activeTheme].primary,
        };

        setMarkedDates(marks);
    }, [workouts, activeTheme, selectedDate]);

    const handleDayPress = (day: any) => {
        setSelectedDate(day.dateString);
    };

    const handlePressWorkout = (workoutId: string) => {
        if (user?.role === 'coach') {
            router.push(`/coach/workout/${workoutId}` as any);
        } else {
            router.push(`/athlete/workout/${workoutId}` as any);
        }
    };

    const selectedWorkouts = workoutsByDate[selectedDate] || [];

    if (loading) {
        return (
            <View style={[styles.centerContainer, { backgroundColor: Colors[activeTheme].background }]}>
                <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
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
                    <TouchableOpacity style={styles.item} onPress={() => handlePressWorkout(item.id)}>
                        <Text style={styles.itemTitle}>{item.name}</Text>
                        <Text style={styles.itemDescription}>
                            {item.planName} • {item.exercisesCount} ejercicios
                        </Text>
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

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listHeader: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: Colors[theme].background,
        borderTopWidth: 1,
        borderTopColor: Colors[theme].border,
    },
    listHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors[theme].secondary,
    },
    item: {
        backgroundColor: Colors[theme].background,
        borderRadius: 8,
        padding: 15,
        marginBottom: 10,
        borderLeftWidth: 4,
        borderLeftColor: Colors[theme].primary,
        elevation: 2,
    },
    itemTitle: { fontSize: 16, fontWeight: 'bold', color: Colors[theme].text },
    itemDescription: { fontSize: 13, color: Colors[theme].icon, marginTop: 4 },
    emptyDate: { alignItems: 'center', paddingTop: 30 },
    emptyText: { color: Colors[theme].icon, fontSize: 14, fontStyle: 'italic' },
});
