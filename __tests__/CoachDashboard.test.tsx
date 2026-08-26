import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import WorkoutsScreen from '../app/(tabs)/workouts';
import { AuthProvider } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';
import api from '../src/api/axiosConfig';
import { downloadAndShareExcel } from '../src/utils/exportExcel';
import { Alert } from 'react-native';

jest.mock('expo-router', () => ({
    useRouter: jest.fn(),
    // La pantalla usa useFocusEffect para (re)cargar datos al enfocar. Replicamos
    // el comportamiento real ejecutando el callback vía useEffect.
    useFocusEffect: (cb: () => void | (() => void)) => {
        const React = require('react');
        React.useEffect(cb, [cb]);
    }
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    post: jest.fn(),
}));

jest.mock('../src/utils/exportExcel', () => ({
    downloadAndShareExcel: jest.fn(),
}));


jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(JSON.stringify({ id: 'coach123', name: 'Coach Test', role: 'coach' })),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

// Mock del calendario: dos días seleccionables para simular elegir fecha inicio y fin
jest.mock('react-native-calendars', () => {
    const { View, TouchableOpacity, Text } = require('react-native');
    return {
        Calendar: ({ onDayPress }: any) => (
            <View>
                <TouchableOpacity testID="mock-day-start" onPress={() => onDayPress({ dateString: '2026-01-01' })}>
                    <Text>start-day</Text>
                </TouchableOpacity>
                <TouchableOpacity testID="mock-day-end" onPress={() => onDayPress({ dateString: '2026-02-01' })}>
                    <Text>end-day</Text>
                </TouchableOpacity>
            </View>
        ),
    };
});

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
            expect(getByText('Crea tu primer plan para empezar')).toBeTruthy();
        });
    });

    it('Permite abrir el modal y crear un nuevo plan', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [] } });
        (api.post as jest.Mock).mockResolvedValueOnce({ data: { message: 'Plan creado' } });
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [{ _id: 'newplan', name: 'Nuevo Plan' }] } });

        const { getByText, getByTestId, getByPlaceholderText } = render(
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
        // Las fechas se eligen mediante el selector de calendario (inputs no editables)
        fireEvent.press(getByTestId('coach-plan-start-calendar-btn'));
        fireEvent.press(getByTestId('mock-day-start'));
        fireEvent.press(getByTestId('coach-plan-end-calendar-btn'));
        fireEvent.press(getByTestId('mock-day-end'));

        fireEvent.press(getByTestId('save-plan-btn'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/plans', expect.objectContaining({
                name: 'Plan Fuerza Test',
                startDate: '2026-01-01',
                endDate: '2026-02-01'
            }));
        });
    });

    it('Exportar: descarga y comparte el Excel de los atletas del coach', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [] } });
        (downloadAndShareExcel as jest.Mock).mockResolvedValueOnce(undefined);

        const { getByTestId } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => expect(getByTestId('export-athletes-btn')).toBeTruthy());
        fireEvent.press(getByTestId('export-athletes-btn'));

        await waitFor(() => {
            expect(downloadAndShareExcel).toHaveBeenCalledWith(
                '/training/logs/export/coach',
                'entrenamientos_atletas.xlsx'
            );
        });
    });

    it('Exportar: sin atletas inscritos avisa con un mensaje claro (404)', async () => {
        (api.get as jest.Mock).mockResolvedValueOnce({ data: { plans: [] } });
        (downloadAndShareExcel as jest.Mock).mockRejectedValueOnce({ response: { status: 404 } });
        const spyAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

        const { getByTestId } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => expect(getByTestId('export-athletes-btn')).toBeTruthy());
        fireEvent.press(getByTestId('export-athletes-btn'));

        await waitFor(() => {
            expect(spyAlert).toHaveBeenCalledWith('Nada que exportar', expect.any(String));
        });
        spyAlert.mockRestore();
    });
});
