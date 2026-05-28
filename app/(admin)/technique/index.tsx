import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { useAppTheme } from '../../../src/context/ThemeContext';
import api from '../../../src/api/axiosConfig';

interface TechniqueVideo {
    _id: string;
    title: string;
    videoUrl: string;
    description: string;
}

export default function TechniqueVideosList() {
    const router = useRouter();
    const { activeTheme } = useAppTheme();
    const styles = getStyles(activeTheme);
    const [videos, setVideos] = useState<TechniqueVideo[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchVideos();
    }, []);

    const fetchVideos = async () => {
        try {
            const response = await api.get('/technique-videos');
            setVideos(response.data.data.videos);
        } catch (error) {
            console.error('Error fetching videos', error);
            Alert.alert('Error', 'No se pudieron cargar los videos de técnica.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Eliminar Video',
            '¿Estás seguro de que quieres eliminar este video?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.delete(`/technique-videos/${id}`);
                            setVideos(videos.filter(v => v._id !== id));
                        } catch (error) {
                            console.error('Error deleting video', error);
                            Alert.alert('Error', 'No se pudo eliminar el video.');
                        }
                    }
                }
            ]
        );
    };

    const openVideo = (url: string) => {
        Linking.openURL(url).catch(() => {
            Alert.alert('Error', 'No se puede abrir este enlace.');
        });
    };

    const renderItem = ({ item }: { item: TechniqueVideo }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <View style={styles.actions}>
                    <TouchableOpacity onPress={() => router.push(`/(admin)/technique/create?id=${item._id}`)} style={styles.actionButton}>
                        <Ionicons name="pencil" size={20} color={Colors[activeTheme].primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.actionButton}>
                        <Ionicons name="trash" size={20} color="#f44336" />
                    </TouchableOpacity>
                </View>
            </View>
            {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
            <TouchableOpacity style={styles.playButton} onPress={() => openVideo(item.videoUrl)}>
                <Ionicons name="play-circle" size={24} color="#fff" />
                <Text style={styles.playButtonText}>Ver Video</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors[activeTheme].text} />
                </TouchableOpacity>
                <Text style={styles.title}>Técnica de Ejercicios</Text>
                <TouchableOpacity onPress={() => fetchVideos()} style={styles.refreshButton}>
                    <Ionicons name="refresh" size={24} color={Colors[activeTheme].primary} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={Colors[activeTheme].primary} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={videos}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                    ListEmptyComponent={<Text style={styles.emptyText}>No hay videos registrados aún.</Text>}
                />
            )}

            <TouchableOpacity testID="admin-technique-fab" style={styles.fab} onPress={() => router.push('/(admin)/technique/create')}>
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>
        </View>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].background },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 60, backgroundColor: Colors[theme].surface, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    backButton: { marginRight: 15 },
    refreshButton: { marginLeft: 'auto' },
    title: { fontSize: 22, fontWeight: 'bold', color: Colors[theme].text },
    listContainer: { padding: 20, paddingBottom: 100 },
    card: { backgroundColor: Colors[theme].surface, padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: Colors[theme].text, flex: 1 },
    actions: { flexDirection: 'row', gap: 10 },
    actionButton: { padding: 4 },
    cardDesc: { fontSize: 14, color: Colors[theme].icon, marginBottom: 12 },
    playButton: { backgroundColor: Colors[theme].primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, marginTop: 5 },
    playButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
    emptyText: { textAlign: 'center', color: Colors[theme].icon, marginTop: 40, fontSize: 16 },
    fab: { position: 'absolute', bottom: 30, right: 30, backgroundColor: Colors[theme].primary, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5 }
});
