import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../src/context/AuthContext';
import NotificationBell from '../../src/components/NotificationBell';

export default function TabLayout() {
  const { user } = useAuth();
  const isCoach = user?.role === 'coach';
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.icon,
        // La etiqueta de cada pestaña no pasa por ScaledText (la pinta
        // internamente @react-navigation/bottom-tabs), así que sin esto
        // escala con el fontScale bruto del sistema y con 5 pestañas no le
        // cabe el texto: se trunca con "...". El icono deja claro de qué
        // pestaña se trata aunque la etiqueta no crezca.
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          // Alto base + el espacio real que ocupe la barra de sistema en este
          // dispositivo (no un número fijo adivinado, que se queda corto en
          // móviles con una barra de navegación más alta de lo habitual).
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom + 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: Colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: '800',
        },
        headerRight: () => <NotificationBell color="#fff" />,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Panel',
          // @ts-expect-error tabBarTestID works at runtime but not in expo-router types
          tabBarTestID: 'tab-panel',
          tabBarAccessibilityLabel: 'tab-panel',
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: isCoach ? 'Mis Planes' : 'Entrenar',
          // @ts-expect-error tabBarTestID works at runtime but not in expo-router types
          tabBarTestID: 'tab-workouts',
          tabBarAccessibilityLabel: 'tab-workouts',
          tabBarIcon: ({ color }) => (
            <Ionicons name={isCoach ? 'clipboard' : 'fitness'} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          // @ts-expect-error tabBarTestID works at runtime but not in expo-router types
          tabBarTestID: 'tab-profile',
          tabBarAccessibilityLabel: 'tab-profile',
          tabBarIcon: ({ color }) => <Ionicons name="person" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendario',
          // @ts-expect-error tabBarTestID works at runtime but not in expo-router types
          tabBarTestID: 'tab-calendar',
          tabBarAccessibilityLabel: 'tab-calendar',
          tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Estadísticas',
          // @ts-expect-error tabBarTestID works at runtime but not in expo-router types
          tabBarTestID: 'tab-stats',
          tabBarAccessibilityLabel: 'tab-stats',
          tabBarIcon: ({ color }) => <Ionicons name="stats-chart" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
