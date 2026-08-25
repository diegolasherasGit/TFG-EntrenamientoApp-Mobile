import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Modal, ScrollView } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { Colors } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/api/axiosConfig';
import { useAuth } from '../../src/context/AuthContext';
import { getUserId } from '../../src/types/user';
import { useConfirm } from '../../src/context/ConfirmContext';
import { useToast } from '../../src/context/ToastContext';

const ROLE_LABELS: Record<string, string> = {
    athlete: 'Escalador/a',
    coach: 'Entrenador',
    admin: 'Admin',
};

type Tab = 'users' | 'plans';
type RoleFilter = 'all' | 'athlete' | 'coach' | 'pending';

// Tipos de abono que ofrece Bulderland; la duración la aplica el backend al
// calcular validUntil. La clave (key) es lo que se envía al API.
const MEMBERSHIP_PLAN_OPTIONS: { key: string; label: string; hint: string }[] = [
    { key: 'mensual', label: 'Mensual', hint: '30 días' },
    { key: 'trimestral', label: 'Trimestral', hint: '90 días' },
    { key: 'anual', label: 'Anual', hint: '365 días' },
];

export default function ManageScreen() {
    const { user } = useAuth();
    const confirm = useConfirm();
    const toast = useToast();
    const theme = Colors;

    const [tab, setTab] = useState<Tab>('users');
    const [users, setUsers] = useState<any[]>([]);
    const [plans, setPlans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
    // Escalador/a para el que se está eligiendo el tipo de abono (abre el modal de planes)
    const [planTarget, setPlanTarget] = useState<any>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [usersRes, plansRes] = await Promise.all([
                api.get('/users'),
                api.get('/training/plans'),
            ]);
            setUsers(usersRes?.data?.users || []);
            setPlans(plansRes?.data?.plans || []);
        } catch (error) {
            console.error('Error fetching manage data', error);
            toast.error('Vaya...', 'No hemos podido cargar los datos de gestión. Inténtalo de nuevo en un momento.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDeleteUser = async (target: any) => {
        const ok = await confirm({
            title: `Borrar ${ROLE_LABELS[target.role]?.toLowerCase() || 'usuario'}`,
            message: `¿Seguro que quieres desactivar la cuenta de ${target.email}? Podrás restaurarla desde "Restaurar Usuario".`,
            confirmText: 'Borrar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        try {
            await api.delete(`/users/profile/${target._id || target.id}`);
            setUsers(prev => prev.filter(u => (u._id || u.id) !== (target._id || target.id)));
            toast.success('Cuenta desactivada', `${target.name} ya no tiene acceso. Puedes restaurarla cuando quieras.`);
        } catch (error: any) {
            toast.error('No se pudo borrar', error.response?.data?.message || 'No hemos podido desactivar la cuenta. Inténtalo de nuevo.');
        }
    };

    // Un escalador/a tiene abono activo si su estado es 'active' y, de haber fecha de
    // caducidad, no ha pasado (misma lógica que el backend hasActiveMembership).
    const isMembershipActive = (u: any) => {
        if (u?.membership?.status !== 'active') return false;
        const until = u?.membership?.validUntil;
        if (until && new Date(until).getTime() < Date.now()) return false;
        return true;
    };

    // Envía el cambio de abono al API y refleja el resultado en la lista.
    const applyMembership = async (target: any, body: any, successTitle: string, successMsg: string) => {
        try {
            const res = await api.patch(`/users/profile/${target._id || target.id}/membership`, body);
            const updated = res?.data?.user?.membership ?? { status: body.status };
            setUsers(prev => prev.map(u =>
                (u._id || u.id) === (target._id || target.id) ? { ...u, membership: updated } : u
            ));
            toast.success(successTitle, successMsg);
        } catch (error: any) {
            toast.error('No se pudo actualizar', error.response?.data?.message || 'No hemos podido cambiar el abono. Inténtalo de nuevo.');
        }
    };

    const handleToggleMembership = async (target: any) => {
        const active = isMembershipActive(target);
        // Quitar abono: confirmación simple.
        if (active) {
            const ok = await confirm({
                title: 'Quitar abono',
                message: `¿Marcar a ${target.name} como SIN abono? Dejará de acceder al contenido de entrenamiento.`,
                confirmText: 'Quitar',
                destructive: true,
                icon: 'lock-closed-outline',
            });
            if (!ok) return;
            await applyMembership(target, { status: 'none' }, 'Abono retirado', `${target.name} ya no tiene acceso.`);
            return;
        }
        // Activar: requiere DNI (clave de verificación frente a quien pagó); el
        // backend lo rechaza igualmente, pero así lo evitamos antes.
        if (!target.dni) {
            toast.error(
                'Falta el DNI',
                `${target.name} todavía no ha aportado su DNI desde la app. Pídele que lo introduzca para poder verificar y activar su abono.`
            );
            return;
        }
        // Hay que elegir el tipo de abono (de él se deriva la caducidad): abre el modal.
        setPlanTarget(target);
    };

    // Activa el abono del escalador/a seleccionado con el plan elegido en el modal.
    const handleSelectPlan = async (planKey: string) => {
        const target = planTarget;
        setPlanTarget(null);
        if (!target) return;
        const label = MEMBERSHIP_PLAN_OPTIONS.find(p => p.key === planKey)?.label ?? planKey;
        await applyMembership(target, { status: 'active', plan: planKey }, 'Abono activado', `${target.name}: abono ${label} activado.`);
    };

    const handleDeletePlan = async (plan: any) => {
        const ok = await confirm({
            title: 'Borrar entrenamiento',
            message: `¿Seguro que quieres archivar el plan "${plan.name}" y sus sesiones?`,
            confirmText: 'Borrar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;
        try {
            await api.delete(`/training/plans/${plan._id || plan.id}`);
            setPlans(prev => prev.filter(p => (p._id || p.id) !== (plan._id || plan.id)));
            toast.success('Plan archivado', `"${plan.name}" se ha archivado correctamente.`);
        } catch (error: any) {
            toast.error('No se pudo borrar', error.response?.data?.message || 'No hemos podido archivar el plan. Inténtalo de nuevo.');
        }
    };

    const query = search.trim().toLowerCase();
    // El propio admin (y el resto de admins) no se gestionan desde aquí
    const matchesRoleFilter = (u: any) => {
        if (roleFilter === 'all') return true;
        if (roleFilter === 'pending') return u.membership?.status === 'pending';
        return u.role === roleFilter;
    };
    const visibleUsers = users.filter(u =>
        u.role !== 'admin' &&
        (u._id || u.id) !== getUserId(user) &&
        matchesRoleFilter(u) &&
        (!query || u.name?.toLowerCase().includes(query) || u.email?.toLowerCase().includes(query))
    );
    const visiblePlans = plans.filter(p =>
        !query || p.name?.toLowerCase().includes(query) || p.coach?.name?.toLowerCase().includes(query)
    );

    const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : '';

    const renderUser = ({ item }: { item: any }) => {
        const isAthlete = item.role === 'athlete';
        const memberActive = isMembershipActive(item);
        const isPending = item.membership?.status === 'pending';
        const memberLabel = memberActive ? 'Abono activo' : isPending ? 'Pendiente' : 'Sin abono';
        const memberChipStyle = memberActive ? styles.memberChipActive : isPending ? styles.memberChipPending : styles.memberChipInactive;
        return (
            <View style={styles.card}>
                <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
                    <Text style={[styles.avatarText, { color: theme.primary }]}>{item.name?.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.cardContent}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.cardSubtitle} numberOfLines={1}>{item.email}</Text>
                    <View style={styles.chipRow}>
                        <View style={[styles.roleChip, item.role === 'coach' ? styles.roleChipCoach : styles.roleChipAthlete]}>
                            <Text style={styles.roleChipText}>{ROLE_LABELS[item.role] || item.role}</Text>
                        </View>
                        {isAthlete && (
                            <View style={[styles.roleChip, memberChipStyle]}>
                                <Text style={styles.roleChipText}>{memberLabel}</Text>
                            </View>
                        )}
                    </View>
                    {isAthlete && item.dni ? (
                        <Text style={styles.cardDates}>DNI: {item.dni}</Text>
                    ) : null}
                    {isAthlete && memberActive && item.membership?.validUntil ? (
                        <Text style={styles.cardDates}>
                            {item.membership?.plan ? `${item.membership.plan} · ` : ''}
                            Vence: {new Date(item.membership.validUntil).toLocaleDateString('es-ES')}
                        </Text>
                    ) : null}
                </View>
                {isAthlete && (
                    <TouchableOpacity
                        testID={`toggle-membership-${item.email}`}
                        style={[styles.actionButton, memberActive ? styles.membershipOff : styles.membershipOn]}
                        onPress={() => handleToggleMembership(item)}
                    >
                        <Ionicons
                            name={memberActive ? 'lock-closed-outline' : 'checkmark-circle-outline'}
                            size={20}
                            color={memberActive ? '#f44336' : '#4CAF50'}
                        />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    testID={`delete-user-${item.email}`}
                    style={styles.deleteButton}
                    onPress={() => handleDeleteUser(item)}
                >
                    <Ionicons name="trash-outline" size={20} color="#f44336" />
                </TouchableOpacity>
            </View>
        );
    };

    const renderPlan = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <View style={[styles.avatar, { backgroundColor: theme.secondary + '20' }]}>
                <Ionicons name="clipboard" size={22} color={theme.secondary} />
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {item.coach?.name ? `Coach: ${item.coach.name}` : 'Sin coach'} • {item.athletes?.length || 0} escalador/a(s)
                </Text>
                <Text style={styles.cardDates}>{formatDate(item.startDate)} – {formatDate(item.endDate)}</Text>
            </View>
            <TouchableOpacity
                testID={`delete-plan-${item.name}`}
                style={styles.deleteButton}
                onPress={() => handleDeletePlan(item)}
            >
                <Ionicons name="trash-outline" size={20} color="#f44336" />
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Pestañas Usuarios / Planes */}
            <View style={styles.tabs}>
                <TouchableOpacity
                    testID="manage-tab-users"
                    style={[styles.tabButton, tab === 'users' && styles.tabButtonActive]}
                    onPress={() => setTab('users')}
                >
                    <Text style={[styles.tabText, tab === 'users' && styles.tabTextActive]}>Usuarios</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    testID="manage-tab-plans"
                    style={[styles.tabButton, tab === 'plans' && styles.tabButtonActive]}
                    onPress={() => setTab('plans')}
                >
                    <Text style={[styles.tabText, tab === 'plans' && styles.tabTextActive]}>Entrenamientos</Text>
                </TouchableOpacity>
            </View>

            {/* Buscador */}
            <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color={theme.icon} />
                <TextInput
                    testID="manage-search-input"
                    style={styles.searchInput}
                    placeholder={tab === 'users' ? 'Buscar por nombre o email...' : 'Buscar por plan o coach...'}
                    placeholderTextColor={theme.icon}
                    value={search}
                    onChangeText={setSearch}
                    autoCapitalize="none"
                />
                {search ? (
                    <TouchableOpacity onPress={() => setSearch('')}>
                        <Ionicons name="close-circle" size={18} color={theme.icon} />
                    </TouchableOpacity>
                ) : null}
            </View>

            {/* Filtro por rol (solo usuarios) */}
            {tab === 'users' && (
                <ScrollView
                    horizontal
                    style={styles.filterScroll}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterRow}
                >
                    {([['all', 'Todos'], ['athlete', 'Escaladores/as'], ['coach', 'Entrenadores'], ['pending', 'Pendientes']] as [RoleFilter, string][]).map(([value, label]) => (
                        <TouchableOpacity
                            key={value}
                            style={[styles.filterChip, roleFilter === value && styles.filterChipActive]}
                            onPress={() => setRoleFilter(value)}
                        >
                            <Text style={[styles.filterChipText, roleFilter === value && styles.filterChipTextActive]} numberOfLines={1}>{label}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

            {loading ? (
                <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={tab === 'users' ? visibleUsers : visiblePlans}
                    keyExtractor={(item) => item._id || item.id}
                    renderItem={tab === 'users' ? renderUser : renderPlan}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchData} tintColor={theme.primary} />}
                    ListHeaderComponent={
                        <Text style={styles.counter}>
                            {tab === 'users' ? `${visibleUsers.length} usuario(s)` : `${visiblePlans.length} entrenamiento(s)`}
                        </Text>
                    }
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>
                            {tab === 'users' ? 'No hay usuarios que coincidan.' : 'No hay entrenamientos que coincidan.'}
                        </Text>
                    }
                />
            )}

            {/* Selector del tipo de abono al activar (la caducidad la calcula el backend) */}
            <Modal
                visible={!!planTarget}
                transparent
                animationType="fade"
                onRequestClose={() => setPlanTarget(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Tipo de abono</Text>
                        {planTarget ? (
                            <Text style={styles.modalSubtitle}>Elige la duración del abono de {planTarget.name}.</Text>
                        ) : null}
                        {MEMBERSHIP_PLAN_OPTIONS.map(opt => (
                            <TouchableOpacity
                                key={opt.key}
                                testID={`plan-option-${opt.key}`}
                                style={styles.planOption}
                                onPress={() => handleSelectPlan(opt.key)}
                            >
                                <Text style={styles.planOptionLabel}>{opt.label}</Text>
                                <Text style={styles.planOptionHint}>{opt.hint}</Text>
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity
                            testID="plan-cancel"
                            style={styles.planCancel}
                            onPress={() => setPlanTarget(null)}
                        >
                            <Text style={styles.planCancelText}>Cancelar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    tabs: { flexDirection: 'row', margin: 16, marginBottom: 8, backgroundColor: Colors.surface, borderRadius: 12, padding: 4 },
    tabButton: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
    tabButtonActive: { backgroundColor: Colors.primary },
    tabText: { fontSize: 14, fontWeight: '600', color: Colors.icon },
    tabTextActive: { color: '#fff' },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12, backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, height: 44 },
    searchInput: { flex: 1, fontSize: 15, color: Colors.text },
    filterScroll: { flexGrow: 0, flexShrink: 0 },
    filterRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
    filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    filterChipText: { fontSize: 13, fontWeight: '600', color: Colors.icon },
    filterChipTextActive: { color: '#fff' },
    listContainer: { padding: 16, paddingTop: 8 },
    counter: { fontSize: 13, color: Colors.icon, marginBottom: 10, fontWeight: '600' },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, padding: 14, borderRadius: 12, marginBottom: 10 },
    avatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    avatarText: { fontSize: 18, fontWeight: '700' },
    cardContent: { flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
    cardSubtitle: { fontSize: 13, color: Colors.icon, marginTop: 1 },
    cardDates: { fontSize: 12, color: Colors.icon, marginTop: 2 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
    roleChip: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    roleChipAthlete: { backgroundColor: 'rgba(0, 132, 201, 0.12)' },
    roleChipCoach: { backgroundColor: 'rgba(76, 175, 80, 0.15)' },
    memberChipActive: { backgroundColor: 'rgba(76, 175, 80, 0.18)' },
    memberChipInactive: { backgroundColor: 'rgba(244, 67, 54, 0.12)' },
    memberChipPending: { backgroundColor: 'rgba(255, 193, 7, 0.22)' },
    roleChipText: { fontSize: 11, fontWeight: '700', color: Colors.text },
    actionButton: { padding: 10, borderRadius: 10, marginLeft: 8 },
    membershipOn: { backgroundColor: 'rgba(76, 175, 80, 0.1)' },
    membershipOff: { backgroundColor: 'rgba(244, 67, 54, 0.1)' },
    deleteButton: { padding: 10, borderRadius: 10, backgroundColor: 'rgba(244, 67, 54, 0.1)', marginLeft: 8 },
    emptyText: { textAlign: 'center', color: Colors.icon, marginTop: 40, fontSize: 15 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', paddingHorizontal: 28 },
    modalCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 20 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 4 },
    modalSubtitle: { fontSize: 14, color: Colors.icon, marginBottom: 14 },
    planOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 10 },
    planOptionLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
    planOptionHint: { fontSize: 13, color: Colors.icon },
    planCancel: { paddingVertical: 12, alignItems: 'center', marginTop: 2 },
    planCancelText: { fontSize: 15, fontWeight: '600', color: Colors.error },
});
