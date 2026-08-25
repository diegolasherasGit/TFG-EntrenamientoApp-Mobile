import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';
import NotificationBell from '../../src/components/NotificationBell';

export default function AdminLayout() {
    return (
        <Stack screenOptions={{ 
            headerStyle: { backgroundColor: Colors.background }, 
            headerTintColor: Colors.text,
            headerRight: () => <NotificationBell color={Colors.text} />
        }}>
            <Stack.Screen name="index" options={{ headerTitle: '', headerShadowVisible: false }} />
            <Stack.Screen name="create" options={{ title: 'Crear Usuario', presentation: 'modal' }} />
            <Stack.Screen name="restore" options={{ title: 'Restaurar Cuenta', presentation: 'modal' }} />
            <Stack.Screen name="stats" options={{ title: 'Estadísticas' }} />
            <Stack.Screen name="technique/index" options={{ title: 'Técnica de Ejercicios' }} />
            <Stack.Screen name="technique/create" options={{ title: 'Nuevo Video', presentation: 'modal' }} />
            <Stack.Screen name="manage" options={{ title: 'Gestionar' }} />
            <Stack.Screen name="photos/index" options={{ title: 'Fotos de Ejercicios' }} />
            <Stack.Screen name="photos/create" options={{ title: 'Nueva Foto', presentation: 'modal' }} />
        </Stack>
    );
}
