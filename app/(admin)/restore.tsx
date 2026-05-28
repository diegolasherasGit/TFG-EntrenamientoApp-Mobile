import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../src/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

export default function RestoreUser() {
    const router = useRouter();
    const { user } = useAuth();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);

    const [deletedUsers, setDeletedUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [restoringId, setRestoringId] = useState<string | null>(null);

    const fetchDeletedUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/users/deleted');
            setDeletedUsers(response.data);
        } catch (error: any) {
            Alert.alert('Error', 'No se pudieron cargar los usuarios eliminados.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeletedUsers();
    }, []);

    const confirmRestore = (userToRestore: any) => {
        Alert.alert(
            'Confirmar Restauración',
            `¿Estás seguro de que deseas restaurar la cuenta de ${userToRestore.email}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sí, Restaurar', onPress: () => handleRestore(userToRestore._id || userToRestore.id) }
            ]
        );
    };

    const handleRestore = async (userId: string) => {
        setRestoringId(userId);
        try {
            const adminId = getUserId(user);
            const response = await api.patch(`/users/profile/${userId}/restore`, {
                adminId
            });

            Alert.alert('¡Restaurado!', response.data?.message || 'La cuenta ha sido restaurada con éxito.', [{ text: 'OK' }]);
            setDeletedUsers(prev => prev.filter((u: any) => (u._id || u.id) !== userId));
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Ha ocurrido un error al intentar restaurar al usuario.';
            Alert.alert('Error', msg);
        } finally {
            setRestoringId(null);
        }
    };

    const renderUser = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.userCard} 
            onPress={() => confirmRestore(item)}
            disabled={restoringId === (item._id || item.id)}
            testID={`restore-user-${item.email}`}
        >
            <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.name}</Text>
                <Text style={styles.userEmail}>{item.email}</Text>
                <Text style={styles.userRole}>Rol: {item.role}</Text>
            </View>
            <View style={styles.actionContainer}>
                {restoringId === (item._id || item.id) ? (
                    <ActivityIndicator color={Colors[activeTheme].primary} />
                ) : (
                    <Ionicons name="refresh-circle" size={32} color={Colors[activeTheme].primary} />
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Restaurar Cuenta Eliminada</Text>
            <Text style={styles.description}>
                Selecciona el usuario que fue desactivado o eliminado lógicamente para restaurar su acceso al sistema.
            </Text>

            {loading && deletedUsers.length === 0 ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Colors[activeTheme].primary} />
                </View>
            ) : deletedUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="checkmark-circle-outline" size={60} color={Colors[activeTheme].icon} />
                    <Text style={styles.emptyText}>No hay usuarios eliminados.</Text>
                </View>
            ) : (
                <FlatList
                    data={deletedUsers}
                    keyExtractor={(item) => item._id || item.id}
                    renderItem={renderUser}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    refreshControl={
                        <RefreshControl refreshing={loading} onRefresh={fetchDeletedUsers} tintColor={Colors[activeTheme].primary} />
                    }
                />
            )}
        </View>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].background, padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors[theme].text, marginBottom: 10 },
    description: { fontSize: 14, color: Colors[theme].icon, marginBottom: 20, lineHeight: 22 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
    emptyText: { fontSize: 16, color: Colors[theme].icon, marginTop: 10 },
    userCard: { backgroundColor: Colors[theme].surface, borderWidth: 1, borderColor: Colors[theme].border, padding: 16, borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: 'bold', color: Colors[theme].text, marginBottom: 4 },
    userEmail: { fontSize: 14, color: Colors[theme].icon, marginBottom: 4 },
    userRole: { fontSize: 12, color: Colors[theme].primary, fontWeight: '600', textTransform: 'uppercase' },
    actionContainer: { paddingLeft: 10 }
});
