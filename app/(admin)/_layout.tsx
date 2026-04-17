import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function AdminLayout() {
    return (
        <Stack screenOptions={{ headerStyle: { backgroundColor: Colors.light.background }, headerTintColor: Colors.light.text }}>
            <Stack.Screen name="index" options={{ title: 'Panel de Administrador', headerShown: false }} />
            <Stack.Screen name="create" options={{ title: 'Crear Usuario', presentation: 'modal' }} />
            <Stack.Screen name="restore" options={{ title: 'Restaurar Cuenta', presentation: 'modal' }} />
        </Stack>
    );
}
