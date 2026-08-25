import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function CoachLayout() {
    return (
        <Stack screenOptions={{ headerStyle: { backgroundColor: Colors.background }, headerTintColor: Colors.text }}>
            <Stack.Screen name="plan/[id]" options={{ title: 'Gestionar Plan', presentation: 'card' }} />
            <Stack.Screen name="plan/chat" options={{ title: 'Chat del Plan', presentation: 'card' }} />
            <Stack.Screen name="workout/[id]" options={{ title: 'Gestionar Sesión', presentation: 'card' }} />
            <Stack.Screen name="athlete/[id]" options={{ title: 'Registros del Escalador/a', presentation: 'card' }} />
        </Stack>
    );
}
