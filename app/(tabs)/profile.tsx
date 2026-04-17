import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ActivityIndicator, Platform } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { File as ExpoFile } from 'expo-file-system';
import api from '../../src/api/axiosConfig';

// Función auxiliar para convertir un ArrayBuffer a base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, updateSession } = useAuth();
  const [uploading, setUploading] = useState(false);

  const pickImage = async (useCamera: boolean = false) => {
    try {
      let result;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara para hacer la foto.');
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
          Alert.alert('Permiso denegado', 'Necesitamos acceso a tu galería para elegir la foto.');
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

        // Fallback: si no viene base64 (típico en cámara Android), leemos el archivo
        if (!base64 && asset.uri) {
          console.log('UPLOAD: base64 no disponible, leyendo desde URI...');
          const file = new ExpoFile(asset.uri);
          const buffer = await file.arrayBuffer();
          base64 = arrayBufferToBase64(buffer);
        }

        if (base64) {
          const mimeType = asset.mimeType || 'image/jpeg';
          handleUpload(base64, mimeType);
        } else {
          Alert.alert('Error', 'No se ha podido obtener la imagen.');
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Ha ocurrido un error al seleccionar la imagen.');
    }
  };

  const handleUpload = async (base64Data: string, mimeType: string) => {
    setUploading(true);
    try {
      console.log('UPLOAD_DEBUG: Enviando imagen base64, tamaño:', Math.round(base64Data.length / 1024), 'KB');

      // Enviamos como JSON (base64) via axios. Reintentamos 1 vez si hay timeout.
      let response;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          response = await api.post(`/users/profile/${user?.id || user?._id}/photo`, {
            photoBase64: base64Data,
            mimeType: mimeType,
          }, { timeout: 60000 });
          break;
        } catch (retryErr: any) {
          if (attempt === 2 || !retryErr.code?.includes('TIMEOUT')) throw retryErr;
          console.log('UPLOAD: Timeout en intento 1, reintentando...');
        }
      }

      if (response?.status === 200) {
        await updateSession({ ...user, photo: response.data.photo });
        Alert.alert('¡Éxito!', 'Tu foto de perfil ha sido actualizada.');
      }
    } catch (error: any) {
      console.error('ERROR_UPLOAD:', error?.response?.data?.message || error.message || error);
      Alert.alert('Error en la subida', error?.response?.data?.message || 'No hemos podido guardar tu foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploading(true);
    try {
      const response = await api.delete(`/users/profile/${user?.id || user?._id}/photo`);

      if (response.status === 200) {
        await updateSession({ ...user, photo: null });
        Alert.alert('¡Éxito!', 'Tu foto de perfil ha sido eliminada.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', 'No hemos podido eliminar tu foto de perfil.');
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
      'Foto de Perfil',
      '¿De dónde quieres sacar la foto?',
      options
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileHeader}>
        <TouchableOpacity style={styles.avatarContainer} onPress={showImageOptions} disabled={uploading}>
          {uploading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : user?.photo ? (
            <Image source={{ uri: user.photo }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person" size={50} color={Colors.light.primary} />
          )}
          <View style={styles.editBadge}>
            <Ionicons name="camera" size={14} color="#fff" />
          </View>
        </TouchableOpacity>
        <Text style={styles.userName}>{user?.name || 'Usuario Demo'}</Text>
        <Text style={styles.userEmail}>{user?.email || 'atleta@bulderland.com'}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role || 'athlete'}</Text>
        </View>
      </View>

      <View style={styles.menuContainer}>
        <Link href="/settings" asChild>
          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="settings-outline" size={24} color={Colors.light.text} />
            <Text style={styles.menuText}>Ajustes de Cuenta</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.light.icon} />
          </TouchableOpacity>
        </Link>

        {user?.role === 'coach' && (
          <Link href="/(coach)" asChild>
            <TouchableOpacity style={styles.menuItem}>
              <Ionicons name="barbell-outline" size={24} color={Colors.light.primary} />
              <Text style={styles.menuText}>Panel de Entrenador</Text>
              <Ionicons name="chevron-forward" size={20} color={Colors.light.icon} />
            </TouchableOpacity>
          </Link>
        )}

        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="notifications-outline" size={24} color={Colors.light.text} />
          <Text style={styles.menuText}>Notificaciones</Text>
          <Ionicons name="chevron-forward" size={20} color={Colors.light.icon} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="help-circle-outline" size={24} color={Colors.light.text} />
          <Text style={styles.menuText}>Ayuda y Soporte</Text>
          <Ionicons name="chevron-forward" size={20} color={Colors.light.icon} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={async () => {
          await logout();
          router.replace('/login');
        }}>
          <Ionicons name="log-out-outline" size={24} color="#f44336" />
          <Text style={[styles.menuText, { color: '#f44336' }]}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.surface,
  },
  profileHeader: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: Colors.light.background,
    borderBottomWidth: 1,
    borderColor: Colors.light.border,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: Colors.light.primary,
    overflow: 'hidden', // Asegura que la imagen sea redonda
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.light.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.light.text,
  },
  userEmail: {
    fontSize: 14,
    color: Colors.light.icon,
    marginTop: 4,
  },
  roleBadge: {
    backgroundColor: Colors.light.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 12,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.light.secondary,
    textTransform: 'uppercase',
  },
  menuContainer: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  menuText: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  logoutItem: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.2)',
  },
});
