import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import * as Sentry from '@sentry/react-native';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import 'react-native-reanimated';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { ToastProvider } from '../src/context/ToastContext';
import { NotificationsProvider } from '../src/context/NotificationsContext';
import { usePushNotifications } from '../src/hooks/usePushNotifications';
import UnauthorizedHandler from '../src/components/UnauthorizedHandler';
import MembershipHandler from '../src/components/MembershipHandler';

// Monitorización de errores. Solo se activa si hay DSN configurado (EXPO_PUBLIC_SENTRY_DSN),
// de modo que en desarrollo y en los tests Sentry permanece inactivo.
const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: __DEV__ ? 'development' : 'production',
  });
}

// Desactivar DevLoadingView en desarrollo
if (__DEV__) {
  try {
    const { NativeModules } = require('react-native');
    const NativeDevSettings = NativeModules?.DevSettings;
    if (NativeDevSettings?.setDevLoadingViewEnabled) {
      NativeDevSettings.setDevLoadingViewEnabled(false);
    }
  } catch (e) {
    console.warn('No se pudo desactivar DevLoadingView:', e);
  }
}

function RootLayoutNav() {
  const { token, user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(tabs)' || segments[0] === 'settings' || segments[0] === '(admin)' || segments[0] === 'coach' || segments[0] === 'notifications' || segments[0] === 'athlete' || segments[0] === 'no-membership';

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
      <Stack.Screen name="no-membership" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notificaciones', presentation: 'modal' }} />
    </Stack>
  );
}

function RootLayoutContent() {
  usePushNotifications(); // Inicializar y registrar push notifications

  return (
    <ThemeProvider value={DefaultTheme}>
      <ConfirmProvider>
        <ToastProvider>
          <NotificationsProvider>
            <UnauthorizedHandler />
            <MembershipHandler />
            <RootLayoutNav />
            <StatusBar style="dark" />
          </NotificationsProvider>
        </ToastProvider>
      </ConfirmProvider>
    </ThemeProvider>
  );
}

function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <AuthProvider>
          <RootLayoutContent />
        </AuthProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

// Sentry.wrap envuelve la app para capturar errores de render y trazas de navegación.
// Es un no-op si Sentry no se inicializó (sin DSN).
export default Sentry.wrap(RootLayout);
