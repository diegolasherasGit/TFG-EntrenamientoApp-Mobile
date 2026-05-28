import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import WorkoutsScreen from '../app/(tabs)/workouts';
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
    post: jest.fn(),
}));

jest.mock('../src/context/ThemeContext', () => ({
    useAppTheme: () => ({ activeTheme: 'light' }),
}));

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(JSON.stringify({ id: 'coach123', name: 'Coach Test', role: 'coach' })),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('CoachWorkoutsScreen (tabs)', () => {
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
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: mockPlans } });

        const { getByText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Mis Planes')).toBeTruthy();
            expect(getByText('Plan Fuerza')).toBeTruthy();
        });
    });

    it('Navega a la pantalla del plan al pulsar en una tarjeta de plan', async () => {
        const mockPlans = [
            { _id: 'plan123', name: 'Plan Fuerza' }
        ];
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: mockPlans } });

        const { getByText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Plan Fuerza')).toBeTruthy();
        });

        fireEvent.press(getByText('Plan Fuerza'));

        expect(mockPush).toHaveBeenCalledWith('/coach/plan/plan123');
    });

    it('Muestra mensaje de que no hay planes si la lista está vacía', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [] } });

        const { getByText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('No has creado planes todavía.')).toBeTruthy();
        });
    });

    it('Permite abrir el modal y crear un nuevo plan', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [] } });
        (api.post as jest.Mock).mockResolvedValueOnce({ data: { message: 'Plan creado' } });
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [{ _id: 'newplan', name: 'Nuevo Plan' }] } });

        const { getByText, getByTestId, getByPlaceholderText, getAllByPlaceholderText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('fab-create-plan')).toBeTruthy();
        });

        fireEvent.press(getByTestId('fab-create-plan'));

        await waitFor(() => {
            expect(getByText('Crear Nuevo Plan')).toBeTruthy();
        });

        fireEvent.changeText(getByPlaceholderText('Ej. Hipertrofia 4 días'), 'Plan Fuerza Test');
        const dateInputs = getAllByPlaceholderText('YYYY-MM-DD');
        fireEvent.changeText(dateInputs[0], '2026-01-01');
        fireEvent.changeText(dateInputs[1], '2026-02-01');

        fireEvent.press(getByTestId('save-plan-btn'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/plans', expect.objectContaining({
                name: 'Plan Fuerza Test',
                startDate: '2026-01-01',
                endDate: '2026-02-01'
            }));
        });
    });
});
