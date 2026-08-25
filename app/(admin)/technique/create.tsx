import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';

export default function CreateTechniqueVideo() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const toast = useToast();

    const [title, setTitle] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [description, setDescription] = useState('');
    const [exerciseType, setExerciseType] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);

    const isEditing = !!id;

    useEffect(() => {
        if (isEditing) {
            fetchVideoDetails();
        }
    }, [id]);

    const fetchVideoDetails = async () => {
        setFetching(true);
        try {
            const response = await api.get(`/technique-videos/${id}`);
            const { video } = response.data.data;
            setTitle(video.title);
            setVideoUrl(video.videoUrl);
            setDescription(video.description || '');
            setExerciseType(video.exerciseType || null);
        } catch (error) {
            console.error('Error fetching video details', error);
            toast.error('Vaya...', 'No hemos podido cargar la información del vídeo. Inténtalo de nuevo en un momento.');
            router.back();
        } finally {
            setFetching(false);
        }
    };

    const handleSave = async () => {
        if (!title.trim() || !videoUrl.trim()) {
            toast.error('Faltan algunos datos', 'Indica el título y la URL del vídeo para continuar.');
            return;
        }

        setLoading(true);
        try {
            const payload = { title, videoUrl, description, ...(exerciseType ? { exerciseType } : {}) };
            if (isEditing) {
                await api.put(`/technique-videos/${id}`, payload);
                toast.success('¡Hecho!', 'Hemos guardado los cambios del vídeo.');
            } else {
                await api.post('/technique-videos', payload);
                toast.success('¡Hecho!', 'Hemos añadido el vídeo correctamente.');
            }
            router.back();
        } catch (error: any) {
            console.error('Error saving video', error);
            toast.error('No se pudo guardar', error.response?.data?.message || 'No hemos podido guardar el vídeo. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: isEditing ? 'Editar Video' : 'Nuevo Video' }} />

            {fetching ? (
                <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
            ) : (
                <ScrollView contentContainerStyle={styles.form}>
                    <Text style={styles.label}>Título *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ej. Sentadilla búlgara"
                        placeholderTextColor={Colors.icon}
                        value={title}
                        onChangeText={setTitle}
                    />

                    <Text style={styles.label}>URL del Video *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="https://youtube.com/watch?v=..."
                        placeholderTextColor={Colors.icon}
                        value={videoUrl}
                        onChangeText={setVideoUrl}
                        keyboardType="url"
                        autoCapitalize="none"
                    />

                    <Text style={styles.label}>Descripción (opcional)</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Instrucciones sobre cómo realizar el ejercicio..."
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
                        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                        onPress={handleSave}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.submitButtonText}>{isEditing ? 'Guardar Cambios' : 'Crear Video'}</Text>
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
    submitButton: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 30 },
    submitButtonDisabled: { opacity: 0.7 },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
