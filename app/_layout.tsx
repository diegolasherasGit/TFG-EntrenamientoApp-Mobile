import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import 'react-native-reanimated';
import { AppThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { usePushNotifications } from '../src/hooks/usePushNotifications';
import UnauthorizedHandler from '../src/components/UnauthorizedHandler';

function RootLayoutNav() {
  const { token, user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(tabs)' || segments[0] === 'settings' || segments[0] === '(admin)' || segments[0] === 'coach' || segments[0] === 'notifications' || segments[0] === 'athlete';

    if (!token && inAuthGroup) {
      // Si el usuario no tiene sesion y está en una zona privada, forzamos /login
      router.replace('/login');
    } else if (token) {
      if (user?.role === 'admin' && segments[0] !== '(admin)' && segments[0] !== 'settings' && segments[0] !== 'notifications') {
        // Los admins pueden estar en (admin), settings o notifications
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
      <Stack.Screen name="coach" options={{ headerShown: false }} />
      <Stack.Screen name="athlete" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notificaciones', presentation: 'modal' }} />
    </Stack>
  );
}

function RootLayoutContent() {
  const { activeTheme } = useAppTheme();
  usePushNotifications(); // Inicializar y registrar push notifications

  return (
    <ThemeProvider value={activeTheme === 'dark' ? DarkTheme : DefaultTheme}>
      <UnauthorizedHandler />
      <RootLayoutNav />
      <StatusBar style={activeTheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppThemeProvider>
        <RootLayoutContent />
      </AppThemeProvider>
    </AuthProvider>
  );
}
