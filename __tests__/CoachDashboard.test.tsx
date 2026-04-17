import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import CoachDashboardScreen from '../app/(coach)/index';
import { AuthProvider } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';
import api from '../src/api/axiosConfig';

jest.mock('expo-router', () => ({
    useRouter: jest.fn(),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
}));

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(JSON.stringify({ id: 'coach123', name: 'Coach Test', role: 'coach' })),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('CoachDashboardScreen', () => {
    const mockPush = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        (useRouter as jest.Mock).mockReturnValue({
            push: mockPush,
        });
    });

    it('Muestra el indicador de carga inicialmente y luego los planes', async () => {
        const mockPlans = [
            { _id: 'plan123', name: 'Plan Fuerza', description: 'Para mejorar fuerza', startDate: '2026-06-01', endDate: '2026-06-30' }
        ];
        (api.get as jest.Mock).mockResolvedValueOnce({ data: mockPlans });

        const { getByText, queryByTestId } = render(
            <AuthProvider>
                <CoachDashboardScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Panel de Entrenador')).toBeTruthy();
            expect(getByText('Plan Fuerza')).toBeTruthy();
        });
    });

    it('Navega a la pantalla del plan al pulsar en una tarjeta de plan', async () => {
        const mockPlans = [
            { _id: 'plan123', name: 'Plan Fuerza' }
        ];
        (api.get as jest.Mock).mockResolvedValueOnce({ data: mockPlans });

        const { getByText } = render(
            <AuthProvider>
                <CoachDashboardScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Plan Fuerza')).toBeTruthy();
        });

        fireEvent.press(getByText('Plan Fuerza'));

        expect(mockPush).toHaveBeenCalledWith('/(coach)/plan/plan123');
    });

    it('Muestra mensaje de que no hay planes si la lista está vacía', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: [] });

        const { getByText } = render(
            <AuthProvider>
                <CoachDashboardScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('No has creado planes todavía.')).toBeTruthy();
        });
    });
});
