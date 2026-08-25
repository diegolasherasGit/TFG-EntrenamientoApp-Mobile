import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Link, useRouter } from 'expo-router';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { getUserId } from '../types/user';
import * as ImagePicker from 'expo-image-picker';
import { File as ExpoFile } from 'expo-file-system';
import api from '../api/axiosConfig';
import { useToast } from '../context/ToastContext';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

const ROLE_LABELS: Record<string, string> = {
    athlete: 'Escalador/a',
    coach: 'Entrenador',
    admin: 'Administrador',
};

export default function ProfileView() {
    const toast = useToast();
    const router = useRouter();
    const { user, logout, updateSession } = useAuth();
    const [uploading, setUploading] = useState(false);

    const pickImage = async (useCamera: boolean = false) => {
        try {
            let result;
            if (useCamera) {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                    toast.error('Necesitamos tu permiso', 'Para hacer la foto necesitamos acceso a la cámara. Puedes activarlo en los ajustes de tu dispositivo.');
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    allowsEditing: false,
                    quality: 0.5,
                    base64: true,
                });
            } else {
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    toast.error('Necesitamos tu permiso', 'Para elegir una foto necesitamos acceso a tu galería. Puedes activarlo en los ajustes de tu dispositivo.');
                    return;
                }
                result = await ImagePicker.launchImageLibraryAsync({
                    allowsEditing: false,
                    quality: 0.5,
                    base64: true,
                });
            }

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                let base64 = asset.base64;

                if (!base64 && asset.uri) {
                    const file = new ExpoFile(asset.uri);
                    const buffer = await file.arrayBuffer();
                    base64 = arrayBufferToBase64(buffer);
                }

                if (base64) {
                    const mimeType = asset.mimeType || 'image/jpeg';
                    handleUpload(base64, mimeType);
                } else {
                    toast.error('No se pudo usar la imagen', 'No hemos podido obtener la imagen. Prueba con otra foto.');
                }
            }
        } catch (error) {
            console.error(error);
            toast.error('Algo ha ido mal', 'No hemos podido seleccionar la imagen. Inténtalo de nuevo.');
        }
    };

    const handleUpload = async (base64Data: string, mimeType: string) => {
        setUploading(true);
        try {
            let response;
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    response = await api.post(`/users/profile/${getUserId(user)}/photo`, {
                        photoBase64: base64Data,
                        mimeType: mimeType,
                    }, { timeout: 60000 });
                    break;
                } catch (retryErr: any) {
                    if (attempt === 2 || !retryErr.code?.includes('TIMEOUT')) throw retryErr;
                }
            }

            if (response?.status === 200) {
                await updateSession({ ...user, photo: response.data.photo });
                toast.success('¡Listo!', 'Tu foto de perfil se ha actualizado.');
            }
        } catch (error: any) {
            toast.error('No se pudo subir', error?.response?.data?.message || 'No hemos podido guardar tu foto. Inténtalo de nuevo.');
        } finally {
            setUploading(false);
        }
    };

    const handleRemovePhoto = async () => {
        setUploading(true);
        try {
            const response = await api.delete(`/users/profile/${getUserId(user)}/photo`);

            if (response.status === 200) {
                await updateSession({ ...user, photo: null });
                toast.success('¡Listo!', 'Tu foto de perfil se ha eliminado.');
            }
        } catch (error: any) {
            toast.error('No se pudo eliminar', 'No hemos podido eliminar tu foto de perfil. Inténtalo de nuevo.');
        } finally {
            setUploading(false);
        }
    };

    const showImageOptions = () => {
        const options: any[] = [
            { text: 'Hacer Foto (Cámara)', onPress: () => pickImage(true) },
            { text: 'Elegir de Galería', onPress: () => pickImage(false) },
        ];

        if (user?.photo) {
            options.push({
                text: 'Eliminar Foto Actual',
                onPress: handleRemovePhoto,
                style: 'destructive'
            });
        }

        options.push({ text: 'Cancelar', style: 'cancel' });

        Alert.alert(
            'Foto de perfil',
            '¿De dónde quieres sacar la foto?',
            options
        );
    };

    const showTechnique = user?.role === 'athlete' || user?.role === 'coach';

    return (
        <View style={styles.container}>
            <View style={styles.profileHeader}>
                <TouchableOpacity testID="profile-avatar" style={styles.avatarContainer} onPress={showImageOptions} disabled={uploading}>
                    {uploading ? (
                        <ActivityIndicator color={Colors.primary} />
                    ) : user?.photo ? (
                        <Image source={{ uri: user.photo }} style={styles.avatarImage} />
                    ) : (
                        <Ionicons name="person" size={50} color={Colors.primary} />
                    )}
                    <View style={styles.editBadge}>
                        <Ionicons name="camera" size={14} color="#fff" />
                    </View>
                </TouchableOpacity>
                <Text style={styles.userName}>{user?.name || 'Usuario'}</Text>
                <Text style={styles.userEmail}>{user?.email || 'email@test.com'}</Text>
                <View style={styles.roleBadge}>
                    <Text style={styles.roleText}>{ROLE_LABELS[user?.role || 'athlete'] || user?.role}</Text>
                </View>
            </View>

            <View style={styles.menuContainer}>
                <Link href="/settings" asChild>
                    <TouchableOpacity testID="profile-settings" style={styles.menuItem}>
                        <Ionicons name="settings-outline" size={24} color={Colors.text} />
                        <Text style={styles.menuText}>Ajustes de cuenta</Text>
                        <Ionicons name="chevron-forward" size={20} color={Colors.icon} />
                    </TouchableOpacity>
                </Link>

                {showTechnique && (
                    <Link href="/athlete/technique" asChild>
                        <TouchableOpacity testID="profile-technique" style={styles.menuItem}>
                            <Ionicons name="videocam-outline" size={24} color={Colors.primary} />
                            <Text style={styles.menuText}>Videoteca de técnica</Text>
                            <Ionicons name="chevron-forward" size={20} color={Colors.icon} />
                        </TouchableOpacity>
                    </Link>
                )}

                <TouchableOpacity testID="profile-notifications" style={styles.menuItem} onPress={() => router.push('/notifications')}>
                    <Ionicons name="notifications-outline" size={24} color={Colors.text} />
                    <Text style={styles.menuText}>Notificaciones</Text>
                    <Ionicons name="chevron-forward" size={20} color={Colors.icon} />
                </TouchableOpacity>

                <TouchableOpacity testID="profile-logout" style={[styles.menuItem, styles.logoutItem]} onPress={async () => {
                    await logout();
                    router.replace('/login');
                }}>
                    <Ionicons name="log-out-outline" size={24} color="#f44336" />
                    <Text style={[styles.menuText, { color: '#f44336' }]}>Cerrar sesión</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface,
    },
    profileHeader: {
        alignItems: 'center',
        padding: 40,
        backgroundColor: Colors.background,
        borderBottomWidth: 1,
        borderColor: Colors.border,
    },
    avatarContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 4,
        borderColor: Colors.primary,
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: Colors.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.background,
    },
    userName: {
        fontSize: 22,
        fontWeight: '800',
        color: Colors.text,
    },
    userEmail: {
        fontSize: 14,
        color: Colors.icon,
        marginTop: 4,
    },
    roleBadge: {
        backgroundColor: Colors.accent,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
        marginTop: 12,
    },
    roleText: {
        fontSize: 12,
        fontWeight: '800',
        color: Colors.secondary,
        textTransform: 'uppercase',
    },
    menuContainer: {
        marginTop: 20,
        paddingHorizontal: 20,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    menuText: {
        flex: 1,
        marginLeft: 16,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
    },
    logoutItem: {
        marginTop: 20,
        borderWidth: 1,
        borderColor: 'rgba(244, 67, 54, 0.2)',
    },
});
