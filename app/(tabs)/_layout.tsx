import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../src/context/AuthContext';
import NotificationBell from '../../src/components/NotificationBell';

export default function TabLayout() {
  const { user } = useAuth();
  const isCoach = user?.role === 'coach';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.icon,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 88 : 70, // Mayor altura para evitar botones de sistema
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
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
