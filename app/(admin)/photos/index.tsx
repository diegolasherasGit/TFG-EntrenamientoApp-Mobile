import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, RefreshControl } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { useRouter, useFocusEffect } from 'expo-router';
import type { Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { useConfirm } from '../../../src/context/ConfirmContext';
import api from '../../../src/api/axiosConfig';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ExercisePhoto {
    _id: string;
    title: string;
    imageUrl: string;
    description: string;
    exerciseType?: string | null;
}

const TYPE_LABELS: Record<string, string> = {
    strength: 'Fuerza',
    endurance: 'Resistencia',
    climbing: 'Escalada',
    other: 'Otro',
};

export default function ExercisePhotosList() {
    const router = useRouter();
    const confirm = useConfirm();
    const toast = useToast();
    const insets = useSafeAreaInsets();
    const [photos, setPhotos] = useState<ExercisePhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');

    const query = search.trim().toLowerCase();
    const visiblePhotos = photos.filter(p =>
        (typeFilter === 'all' || p.exerciseType === typeFilter) &&
        (!query || p.title.toLowerCase().includes(query))
    );

    useFocusEffect(
        useCallback(() => {
            fetchPhotos();
        }, [])
    );

    const fetchPhotos = async () => {
        try {
            const response = await api.get('/exercise-photos');
            setPhotos(response.data.data.photos);
        } catch (error) {
            console.error('Error fetching photos', error);
            toast.error('Vaya...', 'No hemos podido cargar las fotos de ejercicios. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const ok = await confirm({
            title: 'Eliminar foto',
            message: '¿Seguro que quieres eliminar esta foto?',
            confirmText: 'Eliminar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        try {
            await api.delete(`/exercise-photos/${id}`);
            setPhotos(photos.filter(p => p._id !== id));
        } catch (error) {
            console.error('Error deleting photo', error);
            toast.error('No se pudo eliminar', 'No hemos podido eliminar la foto. Inténtalo de nuevo.');
        }
    };

    const renderItem = ({ item }: { item: ExercisePhoto }) => (
        <View style={styles.card}>
            <View style={styles.cardRow}>
                <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} resizeMode="cover" />
                <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                        <View style={styles.actions}>
                            <TouchableOpacity testID={`edit-photo-${item._id}`} onPress={() => router.push(`/(admin)/photos/create?id=${item._id}` as Href)} style={styles.actionButton}>
                                <Ionicons name="pencil" size={20} color={Colors.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity testID={`delete-photo-${item._id}`} onPress={() => handleDelete(item._id)} style={styles.actionButton}>
                                <Ionicons name="trash" size={20} color="#f44336" />
                            </TouchableOpacity>
                        </View>
                    </View>
                    {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
                    {item.exerciseType ? (
                        <View style={styles.typeBadge}>
                            <Text style={styles.typeBadgeText}>{TYPE_LABELS[item.exerciseType] || item.exerciseType}</Text>
                        </View>
                    ) : null}
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Buscador y filtro por categoría */}
            <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color={Colors.icon} />
                <TextInput
                    testID="library-search-input"
                    style={styles.searchInput}
                    placeholder="Buscar por título..."
                    placeholderTextColor={Colors.icon}
                    value={search}
                    onChangeText={setSearch}
                    autoCapitalize="none"
                />
                {search ? (
                    <TouchableOpacity onPress={() => setSearch('')}>
                        <Ionicons name="close-circle" size={18} color={Colors.icon} />
                    </TouchableOpacity>
                ) : null}
            </View>
            <View style={styles.filterRow}>
                {([['all', 'Todos'], ['strength', 'Fuerza'], ['endurance', 'Resistencia'], ['climbing', 'Escalada'], ['other', 'Otro']] as [string, string][]).map(([value, label]) => (
                    <TouchableOpacity
                        key={value}
                        style={[styles.filterChip, typeFilter === value && styles.filterChipActive]}
                        onPress={() => setTypeFilter(value)}
                    >
                        <Text style={[styles.filterChipText, typeFilter === value && styles.filterChipTextActive]}>{label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={visiblePhotos}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPhotos} tintColor={Colors.primary} />}
                    ListEmptyComponent={<Text style={styles.emptyText}>No hay fotos que coincidan.</Text>}
                />
            )}

            <TouchableOpacity testID="admin-photos-fab" style={[styles.fab, { bottom: 30 + insets.bottom }]} onPress={() => router.push('/(admin)/photos/create' as Href)}>
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 14, marginBottom: 8, paddingHorizontal: 12, backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, height: 44 },
    searchInput: { flex: 1, fontSize: 15, color: Colors.text },
    filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 16, marginBottom: 4 },
    filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    filterChipText: { fontSize: 13, fontWeight: '600', color: Colors.icon },
    filterChipTextActive: { color: '#fff' },
    typeBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0, 132, 201, 0.12)', marginBottom: 8 },
    typeBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.link },
    listContainer: { padding: 20, paddingBottom: 100 },
    card: { backgroundColor: Colors.surface, padding: 12, borderRadius: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
    cardRow: { flexDirection: 'row', alignItems: 'center' },
    thumbnail: { width: 84, height: 84, borderRadius: 10, backgroundColor: Colors.border, marginRight: 12 },
    cardContent: { flex: 1 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
    cardTitle: { fontSize: 17, fontWeight: 'bold', color: Colors.text, flex: 1 },
    actions: { flexDirection: 'row', gap: 10 },
    actionButton: { padding: 4 },
    cardDesc: { fontSize: 13, color: Colors.icon },
    emptyText: { textAlign: 'center', color: Colors.icon, marginTop: 40, fontSize: 16 },
    fab: { position: 'absolute', bottom: 30, right: 30, backgroundColor: Colors.primary, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5 }
});
