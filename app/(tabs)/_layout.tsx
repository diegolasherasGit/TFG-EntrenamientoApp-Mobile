import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View } from 'react-native';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import NotificationBell from '../../src/components/NotificationBell';

export default function TabLayout() {
  const { activeTheme } = useAppTheme();
  const { user } = useAuth();
  const isCoach = user?.role === 'coach';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[activeTheme].primary,
        tabBarInactiveTintColor: Colors[activeTheme].icon,
        tabBarStyle: {
          backgroundColor: Colors[activeTheme].background,
          borderTopColor: Colors[activeTheme].border,
          height: Platform.OS === 'ios' ? 88 : 70, // Mayor altura para evitar botones de sistema
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: Colors[activeTheme].primary,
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
          tabBarTestID: 'tab-panel',
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: isCoach ? 'Mis Planes' : 'Entrenar',
          tabBarTestID: 'tab-workouts',
          tabBarIcon: ({ color }) => (
            <Ionicons name={isCoach ? 'clipboard' : 'fitness'} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarTestID: 'tab-profile',
          tabBarIcon: ({ color }) => <Ionicons name="person" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendario',
          tabBarTestID: 'tab-calendar',
          tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Estadísticas',
          tabBarTestID: 'tab-stats',
          tabBarIcon: ({ color }) => <Ionicons name="stats-chart" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
