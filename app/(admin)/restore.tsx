import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter } from 'expo-router';
import { useConfirm } from '../../src/context/ConfirmContext';
import { Ionicons } from '@expo/vector-icons';

export default function RestoreUser() {
    const router = useRouter();
    const { user } = useAuth();
    const confirm = useConfirm();
    const toast = useToast();

    const [deletedUsers, setDeletedUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [restoringId, setRestoringId] = useState<string | null>(null);

    const fetchDeletedUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/users/deleted');
            setDeletedUsers(response.data);
        } catch (error: any) {
            toast.error('Vaya...', 'No hemos podido cargar las cuentas eliminadas. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeletedUsers();
    }, []);

    const confirmRestore = async (userToRestore: any) => {
        const ok = await confirm({
            title: 'Restaurar cuenta',
            message: `¿Quieres restaurar la cuenta de ${userToRestore.email}?`,
            confirmText: 'Sí, restaurar',
            icon: 'refresh-outline',
        });
        if (ok) handleRestore(userToRestore._id || userToRestore.id);
    };

    const handleRestore = async (userId: string) => {
        setRestoringId(userId);
        try {
            const adminId = getUserId(user);
            const response = await api.patch(`/users/profile/${userId}/restore`, {
                adminId
            });

            toast.success('¡Restaurado!', response.data?.message || 'La cuenta ha sido restaurada con éxito.');
            setDeletedUsers(prev => prev.filter((u: any) => (u._id || u.id) !== userId));
        } catch (error: any) {
            const msg = error.response?.data?.message || 'No hemos podido restaurar la cuenta. Inténtalo de nuevo.';
            toast.error('No se pudo restaurar', msg);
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
                <Text style={styles.userName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{item.email}</Text>
                <Text style={styles.userRole}>Rol: {item.role}</Text>
            </View>
            <View style={styles.actionContainer}>
                {restoringId === (item._id || item.id) ? (
                    <ActivityIndicator color={Colors.primary} />
                ) : (
                    <Ionicons name="refresh-circle" size={32} color={Colors.primary} />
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
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : deletedUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="checkmark-circle-outline" size={60} color={Colors.icon} />
                    <Text style={styles.emptyText}>No hay usuarios eliminados.</Text>
                </View>
            ) : (
                <FlatList
                    data={deletedUsers}
                    keyExtractor={(item) => item._id || item.id}
                    renderItem={renderUser}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    refreshControl={
                        <RefreshControl refreshing={loading} onRefresh={fetchDeletedUsers} tintColor={Colors.primary} />
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors.text, marginBottom: 10 },
    description: { fontSize: 14, color: Colors.icon, marginBottom: 20, lineHeight: 22 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
    emptyText: { fontSize: 16, color: Colors.icon, marginTop: 10 },
    userCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, padding: 16, borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 4 },
    userEmail: { fontSize: 14, color: Colors.icon, marginBottom: 4 },
    userRole: { fontSize: 12, color: Colors.link, fontWeight: '600', textTransform: 'uppercase' },
    actionContainer: { paddingLeft: 10 }
});
