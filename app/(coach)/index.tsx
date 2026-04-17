import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function CoachDashboardScreen() {
    const { user } = useAuth();
    const router = useRouter();
    const [plans, setPlans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCoachPlans();
    }, []);

    const fetchCoachPlans = async () => {
        try {
            const res = await api.get(`/training/plans/coach/${user?.id || user?._id}`);
            setPlans(res.data);
        } catch (error) {
            console.error('Error fetching plans:', error);
            Alert.alert('Error', 'No se pudieron cargar los planes.');
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.planCard} onPress={() => router.push(`/(coach)/plan/${item.id || item._id}`)}>
            <View style={styles.planContent}>
                <Text style={styles.planTitle}>{item.name}</Text>
                {item.description && <Text style={styles.planSubtitle} numberOfLines={2}>{item.description}</Text>}
                <Text style={styles.dateText}>
                    {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors.light.icon} />
        </TouchableOpacity>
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
                <Text style={styles.title}>Panel de Entrenador</Text>
                <Text style={styles.subtitle}>Selecciona un plan para gestionar sus sesiones y ejercicios.</Text>
            </View>
            <FlatList
                data={plans}
                keyExtractor={(item) => item.id || item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={<Text style={styles.emptyText}>No has creado planes todavía.</Text>}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 24, backgroundColor: Colors.light.background, marginBottom: 10 },
    title: { fontSize: 24, fontWeight: '800', color: Colors.light.text },
    subtitle: { fontSize: 14, color: Colors.light.icon, marginTop: 4 },
    listContent: { padding: 16 },
    planCard: {
        backgroundColor: Colors.light.background,
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    planContent: { flex: 1, marginRight: 16 },
    planTitle: { fontSize: 18, fontWeight: '700', color: Colors.light.text, marginBottom: 4 },
    planSubtitle: { fontSize: 14, color: Colors.light.icon, marginBottom: 8 },
    dateText: { fontSize: 12, color: Colors.light.primary, fontWeight: '600' },
    emptyText: { textAlign: 'center', marginTop: 40, color: Colors.light.icon, fontSize: 16 }
});
