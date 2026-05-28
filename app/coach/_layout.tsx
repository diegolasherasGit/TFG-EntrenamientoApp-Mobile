import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../src/context/ThemeContext';

export default function CoachLayout() {
    const { activeTheme } = useAppTheme();
    return (
        <Stack screenOptions={{ headerStyle: { backgroundColor: Colors[activeTheme].background }, headerTintColor: Colors[activeTheme].text }}>
            <Stack.Screen name="plan/[id]" options={{ title: 'Gestionar Plan', presentation: 'card' }} />
            <Stack.Screen name="plan/chat" options={{ title: 'Chat del Plan', presentation: 'card' }} />
            <Stack.Screen name="workout/[id]" options={{ title: 'Gestionar Sesión', presentation: 'card' }} />
        </Stack>
    );
}
