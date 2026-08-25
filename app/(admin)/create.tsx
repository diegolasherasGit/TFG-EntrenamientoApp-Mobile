import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useRouter } from 'expo-router';

export default function CreatePrivilegedUser() {
    const router = useRouter();
    const { user } = useAuth();
    const toast = useToast();
    const insets = useSafeAreaInsets();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState<'admin' | 'coach'>('coach');
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        if (!name || !email || !password) {
            toast.error('Faltan algunos datos', 'Rellena todos los campos para crear el usuario.');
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

            toast.success('¡Éxito!', `El usuario ${role} ha sido creado correctamente.`);
            router.back();
        } catch (error: any) {
            const msg = error.response?.data?.message || 'No hemos podido crear el usuario. Inténtalo de nuevo.';
            toast.error('No se pudo crear', msg);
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
                    placeholderTextColor={Colors.icon}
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
                    placeholderTextColor={Colors.icon}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
            </View>

            <View style={styles.inputContainer}>
                <Text style={styles.label}>Contraseña</Text>
                <View style={styles.passwordContainer}>
                    <TextInput
                        testID="admin-create-password"
                        style={[styles.input, styles.passwordInput]}
                        placeholder="Contraseña"
                        placeholderTextColor={Colors.icon}
                        value={password}
                        onChangeText={setPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity
                        testID="admin-create-password-toggle"
                        style={styles.eyeBtn}
                        onPress={() => setShowPassword(!showPassword)}
                    >
                        <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors.icon} />
                    </TouchableOpacity>
                </View>
                <Text style={styles.hint}>Mínimo 7 caracteres, con al menos una mayúscula y un número.</Text>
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

            <TouchableOpacity testID="admin-create-submit" style={[styles.submitBtn, { marginBottom: 20 + insets.bottom }]} onPress={handleCreate} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Crear Usuario</Text>}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: Colors.text, marginBottom: 20 },
    inputContainer: { marginBottom: 16 },
    label: { fontSize: 14, color: Colors.icon, marginBottom: 8, fontWeight: '600' },
    hint: { fontSize: 13, color: Colors.icon, marginTop: 6, lineHeight: 18 },
    input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, padding: 14, borderRadius: 8, fontSize: 16, color: Colors.text },
    passwordContainer: { flexDirection: 'row', alignItems: 'center' },
    passwordInput: { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 },
    eyeBtn: {
        height: 50,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderLeftWidth: 0,
        borderTopRightRadius: 8,
        borderBottomRightRadius: 8,
        paddingHorizontal: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    roleContainer: { marginBottom: 30 },
    roleButtons: { flexDirection: 'row', gap: 16 },
    roleBtn: { flex: 1, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
    roleBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    roleText: { color: Colors.icon, fontWeight: '600', fontSize: 16 },
    roleTextActive: { color: '#fff' },
    submitBtn: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 'auto', marginBottom: 20 },
    submitText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
