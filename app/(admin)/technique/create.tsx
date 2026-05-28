import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors } from '../../../constants/theme';
import { useAppTheme } from '../../../src/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';

export default function CreateTechniqueVideo() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);

    const [title, setTitle] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [description, setDescription] = useState('');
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
        } catch (error) {
            console.error('Error fetching video details', error);
            Alert.alert('Error', 'No se pudo cargar la información del video.');
            router.back();
        } finally {
            setFetching(false);
        }
    };

    const handleSave = async () => {
        if (!title.trim() || !videoUrl.trim()) {
            Alert.alert('Campos obligatorios', 'El título y la URL del video son obligatorios.');
            return;
        }

        setLoading(true);
        try {
            const payload = { title, videoUrl, description };
            if (isEditing) {
                await api.put(`/technique-videos/${id}`, payload);
                Alert.alert('Éxito', 'Video actualizado correctamente.');
            } else {
                await api.post('/technique-videos', payload);
                Alert.alert('Éxito', 'Video creado correctamente.');
            }
            router.back();
        } catch (error: any) {
            console.error('Error saving video', error);
            Alert.alert('Error', error.response?.data?.message || 'No se pudo guardar el video.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors[activeTheme].text} />
                </TouchableOpacity>
                <Text style={styles.title}>{isEditing ? 'Editar Video' : 'Nuevo Video'}</Text>
            </View>

            {fetching ? (
                <ActivityIndicator size="large" color={Colors[activeTheme].primary} style={{ marginTop: 50 }} />
            ) : (
                <ScrollView contentContainerStyle={styles.form}>
                    <Text style={styles.label}>Título *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ej. Sentadilla búlgara"
                        placeholderTextColor={Colors[activeTheme].icon}
                        value={title}
                        onChangeText={setTitle}
                    />

                    <Text style={styles.label}>URL del Video *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="https://youtube.com/watch?v=..."
                        placeholderTextColor={Colors[activeTheme].icon}
                        value={videoUrl}
                        onChangeText={setVideoUrl}
                        keyboardType="url"
                        autoCapitalize="none"
                    />

                    <Text style={styles.label}>Descripción</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Instrucciones sobre cómo realizar el ejercicio..."
                        placeholderTextColor={Colors[activeTheme].icon}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                    />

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

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].background },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 60, backgroundColor: Colors[theme].surface, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    backButton: { marginRight: 15 },
    title: { fontSize: 22, fontWeight: 'bold', color: Colors[theme].text },
    form: { padding: 20 },
    label: { fontSize: 16, fontWeight: '600', color: Colors[theme].text, marginBottom: 8, marginTop: 16 },
    input: { backgroundColor: Colors[theme].surface, borderRadius: 8, padding: 14, fontSize: 16, color: Colors[theme].text, borderWidth: 1, borderColor: Colors[theme].border },
    textArea: { height: 100, textAlignVertical: 'top' },
    submitButton: { backgroundColor: Colors[theme].primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 30 },
    submitButtonDisabled: { opacity: 0.7 },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
