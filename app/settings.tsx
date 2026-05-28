import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { getUserId } from '../src/types/user';
import { useAppTheme } from '../src/context/ThemeContext';
import api from '../src/api/axiosConfig';
import ChangePasswordModal from '../src/components/ChangePasswordModal';
import { useLocalSearchParams } from 'expo-router';

export default function SettingsScreen() {
    const router = useRouter();
    const { openPassword } = useLocalSearchParams<{ openPassword?: string }>();
    const { user, logout, updateSession } = useAuth();
    const { themeMode, setThemeMode, activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);

    // Settings state
    const [notifications, setNotifications] = useState(user?.notificationsEnabled ?? true);

    const handleToggleNotifications = async (value: boolean) => {
        // Optimistic update
        setNotifications(value);
        try {
            const response = await api.put(`/users/profile/${getUserId(user)}`, { notificationsEnabled: value });
            if (response.status === 200) {
                const updatedUser = { ...user, notificationsEnabled: value };
                await updateSession(updatedUser);
            }
        } catch (error) {
            console.error('Error al actualizar preferencias de notificaciones:', error);
            setNotifications(!value); // Revert on error
            Alert.alert('Error', 'No se pudo actualizar la preferencia de notificaciones.');
        }
    };

    // Edit modal state
    const [modalVisible, setModalVisible] = useState(false);
    const [editField, setEditField] = useState<'name' | 'email'>('name');
    const [editValue, setEditValue] = useState('');
    const [passwordModalVisible, setPasswordModalVisible] = useState(openPassword === '1');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleOpenEdit = (field: 'name' | 'email') => {
        setEditField(field);
        if (field === 'name') setEditValue(user?.name || '');
        else setEditValue(user?.email || '');
        setModalVisible(true);
    };

    const handleUpdate = async () => {
        if (!editValue.trim()) {
            Alert.alert('¡Oye!', 'No puedes dejar el campo vacío si quieres guardar los cambios.');
            return;
        }

        setIsSubmitting(true);
        try {
            const body: Record<string, string> = { [editField]: editValue };

            const response = await api.put(`/users/profile/${getUserId(user)}`, body);

            if (response.status === 200) {
                const dataFromApi = response.data.user || { ...user, [editField]: editValue };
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
                            const response = await api.delete(`/users/profile/${getUserId(user)}`);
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
        return editField === 'name' ? 'Cambiar Nombre' : 'Cambiar Correo Electrónico';
    };

    return (
        <ScrollView testID="settings-screen" style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Ajustes de la cuenta</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>CONFIGURACIÓN PERSONAL</Text>

                <View style={styles.card}>
                    <TouchableOpacity style={styles.row} onPress={() => handleOpenEdit('name')}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="person-outline" size={20} color={Colors[activeTheme].primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Nombre</Text>
                            <Text style={styles.rowSubtitle}>{user?.name || 'Deportista'}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors[activeTheme].icon} />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.row} onPress={() => handleOpenEdit('email')}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="mail-outline" size={20} color={Colors[activeTheme].primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Correo Electrónico</Text>
                            <Text style={styles.rowSubtitle}>{user?.email || 'email@ejemplo.com'}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors[activeTheme].icon} />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.row} onPress={() => setPasswordModalVisible(true)} testID="settings-change-password">
                        <View style={styles.rowIcon}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors[activeTheme].primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Cambiar contraseña</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors[activeTheme].icon} />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>PREFERENCIAS APP</Text>

                <View style={styles.card}>
                    <View style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="notifications-outline" size={20} color={Colors[activeTheme].primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Notificaciones Push</Text>
                        </View>
                        <Switch
                            value={notifications}
                            onValueChange={handleToggleNotifications}
                            trackColor={{ false: Colors[activeTheme].border, true: Colors[activeTheme].accent }}
                            thumbColor={notifications ? Colors[activeTheme].primary : Colors[activeTheme].icon}
                        />
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.row}>
                        <View style={styles.rowIcon}>
                            <Ionicons name="moon-outline" size={20} color={Colors[activeTheme].primary} />
                        </View>
                        <View style={styles.rowTextContainer}>
                            <Text style={styles.rowTitle}>Modo Oscuro</Text>
                        </View>
                        <Switch
                            value={activeTheme === 'dark'}
                            onValueChange={(val) => setThemeMode(val ? 'dark' : 'light')}
                            trackColor={{ false: Colors[activeTheme].border, true: Colors[activeTheme].accent }}
                            thumbColor={activeTheme === 'dark' ? Colors[activeTheme].primary : Colors[activeTheme].icon}
                        />
                    </View>
                </View>
            </View>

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
                                <Ionicons name="close" size={24} color={Colors[activeTheme].text} />
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={styles.modalInput}
                            value={editValue}
                            onChangeText={setEditValue}
                            placeholder={`Ingresa tu ${editField}`}
                            placeholderTextColor={Colors[activeTheme].icon}
                            autoCapitalize={editField === 'email' ? 'none' : 'words'}
                            autoCorrect={false}
                        />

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

            <ChangePasswordModal
                visible={passwordModalVisible}
                onClose={() => setPasswordModalVisible(false)}
                userId={getUserId(user) || ''}
                theme={activeTheme}
            />
        </ScrollView>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors[theme].surface,
    },
    content: {
        paddingBottom: 40,
    },
    header: {
        backgroundColor: Colors[theme].primary,
        paddingTop: 60,
        paddingBottom: 30,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: Colors[theme].primary,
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
        color: Colors[theme].icon,
        marginBottom: 8,
        marginLeft: 4,
        letterSpacing: 1.2,
    },
    card: {
        backgroundColor: Colors[theme].background,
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
        backgroundColor: theme === 'dark' ? 'rgba(0, 132, 201, 0.2)' : 'rgba(0, 132, 201, 0.1)',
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
        color: Colors[theme].text,
    },
    rowSubtitle: {
        fontSize: 13,
        color: Colors[theme].icon,
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: Colors[theme].border,
        marginLeft: 70,
        marginRight: 16,
    },
    versionText: {
        textAlign: 'center',
        color: Colors[theme].icon,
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
        backgroundColor: Colors[theme].background,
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
        color: Colors[theme].text,
    },
    modalInput: {
        backgroundColor: Colors[theme].surface,
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: Colors[theme].text,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors[theme].border,
    },
    modalButton: {
        backgroundColor: Colors[theme].primary,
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
        height: 54,
        backgroundColor: Colors[theme].surface,
        borderWidth: 1,
        borderColor: Colors[theme].border,
        borderLeftWidth: 0,
        borderTopRightRadius: 12,
        borderBottomRightRadius: 12,
        paddingRight: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteButton: {
        marginTop: 40,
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
