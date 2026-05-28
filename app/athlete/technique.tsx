import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../src/context/ThemeContext';
import api from '../../src/api/axiosConfig';

interface TechniqueVideo {
    _id: string;
    title: string;
    videoUrl: string;
    description: string;
}

export default function AthleteTechniqueVideos() {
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

    const openVideo = (url: string) => {
        Linking.openURL(url).catch(() => {
            Alert.alert('Error', 'No se puede abrir este enlace.');
        });
    };

    const renderItem = ({ item }: { item: TechniqueVideo }) => (
        <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
            <TouchableOpacity style={styles.playButton} onPress={() => openVideo(item.videoUrl)}>
                <Ionicons name="play-circle" size={24} color="#fff" />
                <Text style={styles.playButtonText}>Ver Video</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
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
        </View>
    );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors[theme].background },
    listContainer: { padding: 20 },
    card: { backgroundColor: Colors[theme].surface, padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: Colors[theme].text, marginBottom: 8 },
    cardDesc: { fontSize: 14, color: Colors[theme].icon, marginBottom: 12 },
    playButton: { backgroundColor: Colors[theme].primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, marginTop: 5 },
    playButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
    emptyText: { textAlign: 'center', color: Colors[theme].icon, marginTop: 40, fontSize: 16 }
});
