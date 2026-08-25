import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Image } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';

export default function CreateExercisePhoto() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const toast = useToast();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [exerciseType, setExerciseType] = useState<string | null>(null);
    // Imagen elegida de la galería (base64 + mime) pendiente de subir
    const [photoBase64, setPhotoBase64] = useState<string | null>(null);
    const [mimeType, setMimeType] = useState('image/jpeg');
    const [previewUri, setPreviewUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);

    const isEditing = !!id;

    useEffect(() => {
        if (isEditing) {
            fetchPhotoDetails();
        }
    }, [id]);

    const fetchPhotoDetails = async () => {
        setFetching(true);
        try {
            const response = await api.get(`/exercise-photos/${id}`);
            const { photo } = response.data.data;
            setTitle(photo.title);
            setDescription(photo.description || '');
            setExerciseType(photo.exerciseType || null);
            setPreviewUri(photo.imageUrl);
        } catch (error) {
            console.error('Error fetching photo details', error);
            toast.error('Vaya...', 'No hemos podido cargar la información de la foto. Inténtalo de nuevo en un momento.');
            router.back();
        } finally {
            setFetching(false);
        }
    };

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                toast.error('Necesitamos tu permiso', 'Para elegir una foto necesitamos acceso a tu galería. Puedes activarlo en los ajustes de tu dispositivo.');
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                allowsEditing: false,
                quality: 0.5,
                base64: true,
            });
            if (!result.canceled && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                if (asset.base64) {
                    setPhotoBase64(asset.base64);
                    setMimeType(asset.mimeType || 'image/jpeg');
                    setPreviewUri(asset.uri);
                } else {
                    toast.error('No se pudo usar la imagen', 'No hemos podido obtener la imagen. Prueba con otra foto.');
                }
            }
        } catch (error) {
            console.error(error);
            toast.error('Algo ha ido mal', 'No hemos podido seleccionar la imagen. Inténtalo de nuevo.');
        }
    };

    const handleSave = async () => {
        if (!title.trim() || (!isEditing && !photoBase64)) {
            toast.error('Faltan algunos datos', 'Indica el título y elige una imagen para continuar.');
            return;
        }

        setLoading(true);
        try {
            if (isEditing) {
                // La imagen de una foto existente no se reemplaza; solo título/descripción
                await api.put(`/exercise-photos/${id}`, { title, description, ...(exerciseType ? { exerciseType } : {}) });
                toast.success('¡Hecho!', 'Hemos guardado los cambios de la foto.');
            } else {
                await api.post('/exercise-photos', { title, description, photoBase64, mimeType, ...(exerciseType ? { exerciseType } : {}) });
                toast.success('¡Hecho!', 'Hemos añadido la foto correctamente.');
            }
            router.back();
        } catch (error: any) {
            console.error('Error saving photo', error);
            toast.error('No se pudo guardar', error.response?.data?.message || 'No hemos podido guardar la foto. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: isEditing ? 'Editar Foto' : 'Nueva Foto' }} />

            {fetching ? (
                <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
            ) : (
                <ScrollView contentContainerStyle={styles.form}>
                    <Text style={styles.label}>Título *</Text>
                    <TextInput
                        testID="photo-title-input"
                        style={styles.input}
                        placeholder="Ej. Postura de sentadilla"
                        placeholderTextColor={Colors.icon}
                        value={title}
                        onChangeText={setTitle}
                    />

                    <Text style={styles.label}>Imagen {isEditing ? '' : '*'}</Text>
                    <TouchableOpacity
                        testID="photo-pick-btn"
                        style={styles.imagePicker}
                        onPress={pickImage}
                        disabled={isEditing}
                        activeOpacity={isEditing ? 1 : 0.7}
                    >
                        {previewUri ? (
                            <Image source={{ uri: previewUri }} style={styles.preview} resizeMode="cover" />
                        ) : (
                            <View style={styles.imagePlaceholder}>
                                <Ionicons name="image-outline" size={40} color={Colors.icon} />
                                <Text style={styles.imagePlaceholderText}>Elegir de la galería</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    {isEditing ? <Text style={styles.hint}>La imagen no se puede cambiar; crea una foto nueva si lo necesitas.</Text> : null}

                    <Text style={styles.label}>Descripción (opcional)</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Indicaciones sobre la postura, el agarre..."
                        placeholderTextColor={Colors.icon}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                    />

                    <Text style={styles.label}>Tipo de ejercicio (opcional)</Text>
                    <View style={styles.typeRow}>
                        {([[null, 'Sin categoría'], ['strength', 'Fuerza'], ['endurance', 'Resistencia'], ['climbing', 'Escalada'], ['other', 'Otro']] as [string | null, string][]).map(([value, label]) => (
                            <TouchableOpacity
                                key={label}
                                style={[styles.typeChip, exerciseType === value && styles.typeChipActive]}
                                onPress={() => setExerciseType(value)}
                            >
                                <Text style={[styles.typeChipText, exerciseType === value && styles.typeChipTextActive]}>{label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity
                        testID="photo-save-btn"
                        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                        onPress={handleSave}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.submitButtonText}>{isEditing ? 'Guardar Cambios' : 'Crear Foto'}</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    typeChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    typeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    typeChipText: { fontSize: 13, fontWeight: '600', color: Colors.icon },
    typeChipTextActive: { color: '#fff' },
    form: { padding: 20 },
    label: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 16 },
    input: { backgroundColor: Colors.surface, borderRadius: 8, padding: 14, fontSize: 16, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
    textArea: { height: 100, textAlignVertical: 'top' },
    imagePicker: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
    preview: { width: '100%', height: 200 },
    imagePlaceholder: { height: 160, justifyContent: 'center', alignItems: 'center', gap: 8 },
    imagePlaceholderText: { color: Colors.icon, fontSize: 15 },
    hint: { fontSize: 13, color: Colors.icon, marginTop: 6 },
    submitButton: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 30 },
    submitButtonDisabled: { opacity: 0.7 },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
