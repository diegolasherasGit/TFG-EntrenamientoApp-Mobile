import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { useToast } from '../../src/context/ToastContext';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { EXERCISE_TYPE_LABELS, EXERCISE_TYPE_FILTERS } from '../../constants/exerciseTypes';
import api from '../../src/api/axiosConfig';

interface TechniqueVideo {
    _id: string;
    title: string;
    videoUrl: string;
    description: string;
    exerciseType?: string | null;
}

export default function AthleteTechniqueVideos() {
    const toast = useToast();
    const [videos, setVideos] = useState<TechniqueVideo[]>([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState('all');

    // La videoteca es de consulta: el filtro se aplica en cliente sobre la
    // lista ya descargada, sin volver a pedirla al servidor.
    const visibles = videos.filter(
        (v) => typeFilter === 'all' || v.exerciseType === typeFilter,
    );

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
            {item.exerciseType ? (
                <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>{EXERCISE_TYPE_LABELS[item.exerciseType] || item.exerciseType}</Text>
                </View>
            ) : null}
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
                <>
                <View style={styles.filterRow}>
                    {EXERCISE_TYPE_FILTERS.map(([value, label]) => (
                        <TouchableOpacity
                            key={value}
                            testID={`technique-filter-${value}`}
                            style={[styles.filterChip, typeFilter === value && styles.filterChipActive]}
                            onPress={() => setTypeFilter(value)}
                        >
                            <Text style={[styles.filterChipText, typeFilter === value && styles.filterChipTextActive]}>{label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <FlatList
                    data={visibles}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                    ListEmptyComponent={<Text style={styles.emptyText}>
                        {typeFilter === 'all'
                            ? 'No hay videos registrados aún.'
                            : 'No hay vídeos en esta categoría.'}
                    </Text>}
                />
                </>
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
    emptyText: { textAlign: 'center', color: Colors.icon, marginTop: 40, fontSize: 16 },
    filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, paddingTop: 16 },
    filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    filterChipText: { fontSize: 13, fontWeight: '600', color: Colors.icon },
    filterChipTextActive: { color: '#fff' },
    typeBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0, 132, 201, 0.12)', marginBottom: 8 },
    typeBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.link }
});
