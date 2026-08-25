import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../app/(tabs)/index';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';

jest.mock('expo-router', () => ({
    useRouter: jest.fn(() => ({ push: jest.fn() })),
    useSegments: jest.fn(() => []),
    // Replica useFocusEffect: re-ejecuta cuando cambia el callback memoizado (p.ej. al cargarse el user)
    useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
    MaterialCommunityIcons: () => 'Icon'
}));

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn()
}));

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(JSON.stringify({ id: 'athlete123', name: 'Athlete Test', role: 'athlete' })),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('DashboardScreen (Athlete)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Calcula la racha de sesiones completadas consecutivas', async () => {
        // Las dos últimas sesiones programadas están completadas; la anterior
        // a esas se saltó, así que la racha debe ser 2.
        const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
        (api.get as jest.Mock).mockImplementation((url: string) => {
            if (url.includes('/training/stats/user')) {
                return Promise.resolve({ data: { totalWorkouts: 10 } });
            }
            if (url.includes('/training/workouts/calendar/my-calendar')) {
                return Promise.resolve({
                    data: [
                        { _id: 'w1', name: 'Sesión saltada', date: daysAgo(6) },
                        { _id: 'w2', name: 'Sesión hecha 1', date: daysAgo(4) },
                        { _id: 'w3', name: 'Sesión hecha 2', date: daysAgo(2) },
                    ]
                });
            }
            if (url.includes('/training/logs/athlete')) {
                return Promise.resolve({
                    data: {
                        logs: [
                            { completed: true, date: daysAgo(2), workout: { _id: 'w3', estimatedDuration: 45 } },
                            { completed: true, date: daysAgo(4), workout: { _id: 'w2', estimatedDuration: 30 } },
                        ]
                    }
                });
            }
            return Promise.resolve({ data: null });
        });

        const { getByText, getByTestId } = render(
            <AuthProvider>
                <DashboardScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Racha')).toBeTruthy();
            expect(getByTestId('athlete-streak-value')).toHaveTextContent('2');
        });
    });
});
