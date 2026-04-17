import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import 'react-native-reanimated';

function RootLayoutNav() {
  const { token, user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(tabs)' || segments[0] === 'settings' || segments[0] === '(admin)';

    if (!token && inAuthGroup) {
      // Si el usuario no tiene sesion y está en una zona privada, forzamos /login
      router.replace('/login');
    } else if (token) {
      if (user?.role === 'admin' && segments[0] !== '(admin)') {
        // Los admins solo pueden estar en (admin), estrictamente
        router.replace('/(admin)');
      } else if (user?.role !== 'admin' && (segments[0] === '(admin)' || segments[0] === 'login')) {
        // Los no admins no pueden entrar a (admin), si vienen de login los mandamos al panel normal
        router.replace('/(tabs)');
      }
    }
  }, [token, isLoading, segments, user]);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider value={DefaultTheme}>
        <RootLayoutNav />
        <StatusBar style="dark" />
      </ThemeProvider>
    </AuthProvider>
  );
}
