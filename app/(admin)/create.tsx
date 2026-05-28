import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../src/context/ThemeContext';

export default function CreatePrivilegedUser() {
    const router = useRouter();
    const { user } = useAuth();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'admin' | 'coach'>('coach');
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        if (!name || !email || !password) {
            Alert.alert('Error', 'Por favor, rellena todos los campos.');
            return;
        }

        setLoading(true);
        try {
            const adminId = getUserId(user);
            await api.post('/users/privileged', {
                adminId,
                name,
                email: email.toLowerCase(),
                password,
                role,
            });

            Alert.alert('¡Éxito!', `El usuario ${role} ha sido creado correctamente.`, [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Ha ocurrido un error al crear el usuario.';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Crear Usuario Privilegiado</Text>

            <View style={styles.inputContainer}>
                <Text style={styles.label}>Nombre completo</Text>
                <TextInput
                    testID="admin-create-name"
                    style={styles.input}
                    placeholder="Ej: Laura Pérez"
                    placeholderTextColor={Colors[activeTheme].icon}
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                />
            </View>

            <View style={styles.inputContainer}>
                <Text style={styles.label}>Correo electrónico</Text>
                <TextInput
                    testID="admin-create-email"
                    style={styles.input}
                    placeholder="ejemplo@entrenamiento.com"
                    placeholderTextColor={Colors[activeTheme].icon}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
            </View>

            <View style={styles.inputContainer}>
                <Text style={styles.label}>Contraseña</Text>
                <TextInput
                    testID="admin-create-password"
                    style={styles.input}
                    placeholder="Mínimo 7 caracteres con mayúscula y número"
                    placeholderTextColor={Colors[activeTheme].icon}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
            </View>

            <View style={styles.roleContainer}>
                <Text style={styles.label}>Rol a asignar</Text>
                <View style={styles.roleButtons}>
                    <TouchableOpacity
                        style={[styles.roleBtn, role === 'coach' && styles.roleBtnActive]}
                        onPress={() => setRole('coach')}
                    >
                        <Text style={[styles.roleText, role === 'coach' && styles.roleTextActive]}>Entrenador</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.roleBtn, role === 'admin' && styles.roleBtnActive]}
                        onPress={() => setRole('admin')}
                    >
                        <Text style={[styles.roleText, role === 'admin' && styles.roleTextActive]}>Administrador</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity testID="admin-create-submit" style={styles.submitBtn} onPress={handleCreate} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Crear Usuario</Text>}
            </TouchableOpacity>
        </View>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].background, padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors[theme].text, marginBottom: 20 },
    inputContainer: { marginBottom: 16 },
    label: { fontSize: 14, color: Colors[theme].icon, marginBottom: 8, fontWeight: '600' },
    input: { backgroundColor: Colors[theme].surface, borderWidth: 1, borderColor: Colors[theme].border, padding: 14, borderRadius: 8, fontSize: 16, color: Colors[theme].text },
    roleContainer: { marginBottom: 30 },
    roleButtons: { flexDirection: 'row', gap: 10 },
    roleBtn: { flex: 1, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: Colors[theme].border, alignItems: 'center' },
    roleBtnActive: { backgroundColor: Colors[theme].primary, borderColor: Colors[theme].primary },
    roleText: { color: Colors[theme].icon, fontWeight: '600', fontSize: 16 },
    roleTextActive: { color: '#fff' },
    submitBtn: { backgroundColor: Colors[theme].primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 'auto', marginBottom: 20 },
    submitText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
