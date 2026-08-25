import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { useToast } from '../../src/context/ToastContext';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import api from '../../src/api/axiosConfig';

interface TechniqueVideo {
    _id: string;
    title: string;
    videoUrl: string;
    description: string;
}

export default function AthleteTechniqueVideos() {
    const toast = useToast();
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
            toast.error('Vaya...', 'No hemos podido cargar los vídeos de técnica. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    const openVideo = (url: string) => {
        Linking.openURL(url).catch(() => {
            toast.error('No se pudo abrir', 'No hemos podido abrir este enlace. Comprueba que la URL es correcta.');
        });
    };

    const renderItem = ({ item }: { item: TechniqueVideo }) => (
        <View style={styles.card}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
            {item.description ? <Text style={styles.cardDesc} numberOfLines={3}>{item.description}</Text> : null}
            <TouchableOpacity style={styles.playButton} onPress={() => openVideo(item.videoUrl)}>
                <Ionicons name="play-circle" size={24} color="#fff" />
                <Text style={styles.playButtonText}>Ver Video</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {loading ? (
                <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={videos}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                    ListEmptyComponent={<Text style={styles.emptyText}>No hay videos registrados aún.</Text>}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    listContainer: { padding: 20 },
    card: { backgroundColor: Colors.surface, padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
    cardDesc: { fontSize: 14, color: Colors.icon, marginBottom: 12 },
    playButton: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, marginTop: 5 },
    playButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
    emptyText: { textAlign: 'center', color: Colors.icon, marginTop: 40, fontSize: 16 }
});
