import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function CoachLayout() {
    return (
        <Stack screenOptions={{ headerStyle: { backgroundColor: Colors.light.background }, headerTintColor: Colors.light.text }}>
            <Stack.Screen name="index" options={{ title: 'Mis Planes (Coach)', headerShown: true }} />
            <Stack.Screen name="plan/[id]" options={{ title: 'Sesiones del Plan', presentation: 'card' }} />
            <Stack.Screen name="workout/[id]" options={{ title: 'Gestionar Ejercicios', presentation: 'card' }} />
        </Stack>
    );
}
