import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';

export default function SettingsScreen() {
    const router = useRouter();
    const { user, logout, updateSession } = useAuth();

    // Settings state
    const [notifications, setNotifications] = useState(true);
    const [darkMode, setDarkMode] = useState(false);

    // Edit modal state
    const [modalVisible, setModalVisible] = useState(false);
    const [editField, setEditField] = useState<'name' | 'email' | 'password'>('name');
    const [editValue, setEditValue] = useState('');
    const [oldPasswordValue, setOldPasswordValue] = useState('');
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleOpenEdit = (field: 'name' | 'email' | 'password') => {
        setEditField(field);
        if (field === 'name') setEditValue(user?.name || '');
        else if (field === 'email') setEditValue(user?.email || '');
        else {
            setEditValue('');
            setOldPasswordValue('');
            setShowOldPassword(false);
            setShowNewPassword(false);
        }
        setModalVisible(true);
    };

    const handleUpdate = async () => {
        if (!editValue.trim()) {
            Alert.alert('¡Oye!', 'No puedes dejar el campo vacío si quieres guardar los cambios.');
            return;
        }

        if (editField === 'password') {
            if (!oldPasswordValue.trim()) {
                Alert.alert('¡Ups!', 'Necesitamos que introduzcas tu contraseña actual para confirmar el cambio.');
                return;
            }
            const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{7,}$/;
            if (!passwordRegex.test(editValue)) {
                Alert.alert(
                    'Contraseña poco segura',
                    'Para proteger mejor tu cuenta, la contraseña debe tener:\n• Al menos 7 caracteres\n• Una letra mayúscula\n• Un número'
                );
                return;
            }
        }

        setIsSubmitting(true);
        try {
            const body: any = {};
            body[editField] = editValue;
            if (editField === 'password') {
                body.oldPassword = oldPasswordValue;
            }

            const response = await api.put(`/users/profile/${user?.id || user?._id}`, body);

            if (response.status === 200) {
                const updatedUser = { ...user, ...body };
                const dataFromApi = response.data.user || updatedUser;
                await updateSession(dataFromApi);
                Alert.alert('¡Todo listo!', 'Tu perfil se ha actualizado correctamente.');
                setModalVisible(false);
            }
        } catch (error: any) {
            console.error(error);
            const errorMessage = error.response?.data?.message || 'No hemos podido actualizar tu perfil. Por favor, inténtalo de nuevo.';
            Alert.alert('Algo ha ido mal', errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteAccount = async () => {
        Alert.alert(
            'Borrar cuenta',
            '¿Estás seguro de que quieres borrar tu perfil? Esta acción desactivará tu cuenta de Bulderland.',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Borrar permanentemente',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await api.delete(`/users/profile/${user?.id || user?._id}`);
                            if (response.status === 200) {
                                await logout();
                                router.replace('/login');
                            }
                        } catch (error) {
                            Alert.alert('Error', 'No se pudo borrar la cuenta');
                        }
                    }
                }
            ]
        );
    };

    const getFieldTitle = () => {
        switch (editField) {
            case 'name': return 'Cambiar Nombre';
            case 'email': return 'Cambiar Correo Electrónico';
            case 'password': return 'Cambiar Contraseña';
            default: return 'Editar';
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.light.background} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Ajustes de la cuenta</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>CONFIGURACIÓN PERSONAL</Text>

                <View style={styles.card}>
                    <TouchableOpacity style={styles.row} onPress={() => handleOpenEdit('name')}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="person-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Nombre</Text>
                            <Text style={styles.rowSubtitle}>{user?.name || 'Deportista'}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ccc" />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.row} onPress={() => handleOpenEdit('email')}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="mail-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Correo Electrónico</Text>
                            <Text style={styles.rowSubtitle}>{user?.email || 'email@ejemplo.com'}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ccc" />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.row} onPress={() => handleOpenEdit('password')}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Cambiar contraseña</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ccc" />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>PREFERENCIAS APP</Text>

                <View style={styles.card}>
                    <View style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="notifications-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Notificaciones Push</Text>
                        </View>
                        <Switch
                            value={notifications}
                            onValueChange={setNotifications}
                            trackColor={{ false: '#e0e0e0', true: Colors.light.accent }}
                            thumbColor={notifications ? Colors.light.primary : '#f4f3f4'}
                        />
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="moon-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Modo Oscuro</Text>
                        </View>
                        <Switch
                            value={darkMode}
                            onValueChange={setDarkMode}
                            trackColor={{ false: '#e0e0e0', true: Colors.light.accent }}
                            thumbColor={darkMode ? Colors.light.primary : '#f4f3f4'}
                        />
                    </View>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>BULDERLAND INFO</Text>

                <View style={styles.card}>
                    <TouchableOpacity style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="card-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Mi Tarifa y Bonos</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ccc" />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="document-text-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Términos y Privacidad</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ccc" />
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={async () => {
                await logout();
                router.replace('/login');
            }}>
                <Ionicons name="log-out-outline" size={20} color="#fff" />
                <Text style={styles.logoutText}>CERRAR SESIÓN</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteAccount}>
                <Text style={styles.deleteButtonText}>BORRAR MI PERFIL</Text>
            </TouchableOpacity>

            <Text style={styles.versionText}>Versión 1.0.0 Bulderland</Text>
            <Modal visible={modalVisible} transparent={true} animationType="fade" onRequestClose={() => setModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{getFieldTitle()}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#2D3748" />
                            </TouchableOpacity>
                        </View>

                        {editField === 'password' && (
                            <View style={styles.passwordInputContainer}>
                                <TextInput
                                    style={[styles.modalInput, { marginBottom: 0, flex: 1, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 }]}
                                    value={oldPasswordValue}
                                    onChangeText={setOldPasswordValue}
                                    placeholder="Contraseña actual"
                                    secureTextEntry={!showOldPassword}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                                <TouchableOpacity
                                    style={styles.eyeBtn}
                                    onPress={() => setShowOldPassword(!showOldPassword)}
                                >
                                    <Ionicons name={showOldPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#718096" />
                                </TouchableOpacity>
                            </View>
                        )}

                        <View style={editField === 'password' ? styles.passwordInputContainer : null}>
                            <TextInput
                                style={[
                                    styles.modalInput,
                                    editField === 'password' ? { marginBottom: 0, flex: 1, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 } : null
                                ]}
                                value={editValue}
                                onChangeText={setEditValue}
                                placeholder={editField === 'password' ? 'Nueva contraseña' : `Ingresa tu ${editField}`}
                                secureTextEntry={editField === 'password' ? !showNewPassword : false}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            {editField === 'password' && (
                                <TouchableOpacity
                                    style={styles.eyeBtn}
                                    onPress={() => setShowNewPassword(!showNewPassword)}
                                >
                                    <Ionicons name={showNewPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#718096" />
                                </TouchableOpacity>
                            )}
                        </View>

                        <TouchableOpacity style={styles.modalButton} onPress={handleUpdate} disabled={isSubmitting}>
                            {isSubmitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.modalButtonText}>Guardar</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7FA',
    },
    content: {
        paddingBottom: 40,
    },
    header: {
        backgroundColor: Colors.light.primary,
        paddingTop: 60,
        paddingBottom: 30,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: Colors.light.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    backButton: {
        padding: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 12,
        marginRight: 15,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: 0.5,
    },
    section: {
        marginTop: 25,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#8A94A6',
        marginBottom: 8,
        marginLeft: 4,
        letterSpacing: 1.2,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        elevation: 2,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    rowIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(0, 132, 201, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    rowTextContainer: {
        flex: 1,
    },
    rowTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2D3748',
    },
    rowSubtitle: {
        fontSize: 13,
        color: '#718096',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: '#F0F2F5',
        marginLeft: 70,
        marginRight: 16,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#E53E3E',
        marginTop: 40,
        marginHorizontal: 20,
        paddingVertical: 16,
        borderRadius: 16,
        shadowColor: '#E53E3E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    logoutText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        marginLeft: 8,
        letterSpacing: 1,
    },
    versionText: {
        textAlign: 'center',
        color: '#A0AEC0',
        fontSize: 12,
        marginTop: 24,
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '85%',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#2D3748',
    },
    modalInput: {
        backgroundColor: '#F5F7FA',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#2D3748',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    modalButton: {
        backgroundColor: Colors.light.primary,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    passwordInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    eyeBtn: {
        height: 54, // Match modalInput height
        backgroundColor: '#F5F7FA',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderLeftWidth: 0,
        borderTopRightRadius: 12,
        borderBottomRightRadius: 12,
        paddingRight: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteButton: {
        marginTop: 15,
        alignItems: 'center',
        paddingVertical: 10,
    },
    deleteButtonText: {
        color: '#E53E3E',
        fontSize: 14,
        fontWeight: '600',
        textDecorationLine: 'underline',
    }
});
