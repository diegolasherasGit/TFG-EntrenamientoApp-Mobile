import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';

export default function AdminDashboard() {
    const router = useRouter();
    const { logout, user } = useAuth();
    const insets = useSafeAreaInsets();

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}>
            <View style={styles.header}>
                <Ionicons name="shield-checkmark" size={60} color={Colors.primary} />
                <Text style={styles.title}>Panel de Administrador</Text>
                <Text testID="admin-welcome" style={styles.subtitle}>Hola, {user?.name || 'Admin'}</Text>
            </View>

            <View style={styles.menu}>
                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/create')}>
                    <Ionicons name="person-add" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Crear Roles</Text>
                    <Text style={styles.cardDesc}>Registra a nuevos Entrenadores o Administradores</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/technique')}>
                    <Ionicons name="videocam" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Técnica de Ejercicios</Text>
                    <Text style={styles.cardDesc}>Gestiona la biblioteca de videos explicativos</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/manage' as Href)}>
                    <Ionicons name="people-circle" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Gestionar Usuarios</Text>
                    <Text style={styles.cardDesc}>Busca escaladores/as y entrenadores, gestiona sus abonos y entrenamientos</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/photos' as Href)}>
                    <Ionicons name="images" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Fotos de Ejercicios</Text>
                    <Text style={styles.cardDesc}>Gestiona la biblioteca de fotos para los ejercicios</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/stats')}>
                    <Ionicons name="stats-chart" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Estadísticas</Text>
                    <Text style={styles.cardDesc}>Usuarios, actividad y salud de la plataforma</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/restore')}>
                    <Ionicons name="refresh-circle" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Restaurar Usuario</Text>
                    <Text style={styles.cardDesc}>Reactiva una cuenta que había sido eliminada</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.card} onPress={() => router.push('/(admin)/profile')}>
                    <Ionicons name="person-circle" size={40} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Mi Perfil</Text>
                    <Text style={styles.cardDesc}>Edita tu foto, nombre y ajustes</Text>
                </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={async () => {
                await logout();
                router.replace('/login');
            }}>
                <Ionicons name="log-out-outline" size={24} color="#fff" />
                <Text style={styles.logoutText}>Cerrar Sesión</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, padding: 20 },
    header: { alignItems: 'center', marginVertical: 40 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors.text, marginTop: 10 },
    subtitle: { fontSize: 16, color: Colors.icon, marginTop: 5 },
    menu: { flex: 1, gap: 20 },
    card: { backgroundColor: Colors.surface, padding: 20, borderRadius: 16, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    cardTitle: { fontSize: 20, fontWeight: '600', color: Colors.text, marginTop: 10 },
    cardDesc: { fontSize: 14, color: Colors.icon, textAlign: 'center', marginTop: 5 },
    logoutButton: { backgroundColor: '#f44336', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, marginTop: 20, marginBottom: 20 },
    logoutText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginLeft: 10 }
});
