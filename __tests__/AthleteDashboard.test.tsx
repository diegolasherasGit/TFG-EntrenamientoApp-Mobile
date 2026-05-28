import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../app/(tabs)/index';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';

jest.mock('expo-router', () => ({
    useRouter: jest.fn(() => ({ push: jest.fn() })),
    useSegments: jest.fn(() => []),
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

    it('Calcula el tiempo estimado correctamente basado en los entrenamientos completados', async () => {
        (api.get as jest.Mock).mockImplementation((url: string) => {
            if (url.includes('/training/stats/user')) {
                return Promise.resolve({ data: { totalWorkouts: 10 } });
            }
            if (url.includes('/training/workouts/calendar/my-calendar')) {
                return Promise.resolve({ data: [] });
            }
            if (url.includes('/training/logs/athlete')) {
                return Promise.resolve({
                    data: {
                        logs: [
                            { completed: true, workout: { estimatedDuration: 45 } },
                            { completed: true, workout: { estimatedDuration: 30 } },
                            { completed: false, workout: { estimatedDuration: 120 } } // No completado, no debe sumar
                        ]
                    }
                });
            }
            return Promise.resolve({ data: null });
        });

        const { getByText } = render(
            <AuthProvider>
                <DashboardScreen />
            </AuthProvider>
        );

        // Debería sumar 45 + 30 = 75 minutos.
        // 75 / 60 = 1.25 -> toFixed(1) = 1.3
        // Se concatena con 'h' -> "1.3h"
        await waitFor(() => {
            expect(getByText('1.3h')).toBeTruthy();
        });
    });
});
