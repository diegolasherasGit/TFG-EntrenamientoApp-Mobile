import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function RestoreUser() {
    const router = useRouter();
    const { user } = useAuth();

    const [userId, setUserId] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRestore = async () => {
        if (!userId.trim()) {
            Alert.alert('Error', 'Por favor, introduce el ID del usuario a restaurar.');
            return;
        }

        setLoading(true);
        try {
            const adminId = user?.id || user?._id;
            // Endpoint espera: PATCH /users/profile/:id/restore y { adminId } en body
            const response = await api.patch(`/users/profile/${userId.trim()}/restore`, {
                adminId
            });

            Alert.alert('¡Restaurado!', response.data?.message || 'La cuenta ha sido restaurada con éxito.');
            router.back();
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Ha ocurrido un error al intentar restaurar al usuario.';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Restaurar Cuenta Eliminada</Text>
            <Text style={styles.description}>
                Introduce el identificador (ID) del usuario que fue desactivado o eliminado lógicamente para restaurar su acceso al sistema.
            </Text>

            <View style={styles.inputContainer}>
                <Text style={styles.label}>ID de Usuario (MongoDB Object ID)</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Ej: 60d0fe4f5311236168a109ca"
                    value={userId}
                    onChangeText={setUserId}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleRestore} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Restaurar Usuario</Text>}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors.light.text, marginBottom: 10 },
    description: { fontSize: 14, color: Colors.light.icon, marginBottom: 30, lineHeight: 22 },
    inputContainer: { marginBottom: 30 },
    label: { fontSize: 14, color: Colors.light.icon, marginBottom: 8, fontWeight: '600' },
    input: { backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, padding: 14, borderRadius: 8, fontSize: 16, color: Colors.light.text, fontFamily: 'monospace' },
    submitBtn: { backgroundColor: Colors.light.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
    submitText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
