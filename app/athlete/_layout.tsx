import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function AthleteLayout() {
    return (
        <Stack screenOptions={{ headerStyle: { backgroundColor: Colors.background }, headerTintColor: Colors.text }}>
            <Stack.Screen name="plan/[id]" options={{ title: 'Plan de Entrenamiento', presentation: 'card' }} />
            <Stack.Screen name="plan/chat" options={{ title: 'Chat del Plan', presentation: 'card' }} />
            <Stack.Screen name="workout/[id]" options={{ title: 'Sesión de Entrenamiento', presentation: 'card' }} />
            <Stack.Screen name="technique" options={{ title: 'Técnica de Ejercicios', presentation: 'card' }} />
        </Stack>
    );
}
