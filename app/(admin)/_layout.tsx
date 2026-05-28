import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../src/context/ThemeContext';
import NotificationBell from '../../src/components/NotificationBell';

export default function AdminLayout() {
    const { activeTheme } = useAppTheme();
    return (
        <Stack screenOptions={{ 
            headerStyle: { backgroundColor: Colors[activeTheme].background }, 
            headerTintColor: Colors[activeTheme].text,
            headerRight: () => <NotificationBell color={Colors[activeTheme].text} />
        }}>
            <Stack.Screen name="index" options={{ title: 'Panel de Administrador', headerShown: false }} />
            <Stack.Screen name="create" options={{ title: 'Crear Usuario', presentation: 'modal' }} />
            <Stack.Screen name="restore" options={{ title: 'Restaurar Cuenta', presentation: 'modal' }} />
            <Stack.Screen name="stats" options={{ title: 'Estadísticas' }} />
            <Stack.Screen name="technique/index" options={{ title: 'Técnica de Ejercicios' }} />
            <Stack.Screen name="technique/create" options={{ title: 'Nuevo Video', presentation: 'modal' }} />
        </Stack>
    );
}
