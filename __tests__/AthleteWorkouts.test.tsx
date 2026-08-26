import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import WorkoutsScreen from '../app/(tabs)/workouts';
import api from '../src/api/axiosConfig';
import { AuthProvider } from '../src/context/AuthContext';
import { Alert } from 'react-native';

const mockUser = { id: 'athlete123', role: 'athlete' };

jest.mock('../src/context/AuthContext', () => ({
    ...jest.requireActual('../src/context/AuthContext'),
    useAuth: () => ({
        user: mockUser,
        isLoading: false
    }),
    AuthProvider: ({ children }: any) => <>{children}</>
}));

jest.mock('../src/api/axiosConfig', () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn()
    }
}));

jest.mock('expo-router', () => ({
    useRouter: () => ({
        push: jest.fn(),
    }),
    // La pantalla usa useFocusEffect para (re)cargar datos al enfocar. Replicamos
    // el comportamiento real ejecutando el callback vía useEffect.
    useFocusEffect: (cb: () => void | (() => void)) => {
        const React = require('react');
        React.useEffect(cb, [cb]);
    }
}));

describe('Athlete Workouts Exploration Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Muestra "Mis Planes" tras cargarlos y permite cambiar a "Explorar"', async () => {
        const mockMyPlans = {
            data: {
                plans: [{ _id: 'plan1', name: 'Plan de Fuerza Base' }]
            }
        };
        const mockPublicPlans = {
            data: {
                plans: [
                    { _id: 'plan1', name: 'Plan de Fuerza Base' },
                    { _id: 'plan2', name: 'Yoga Recuperativo' }
                ]
            }
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockMyPlans)
            .mockResolvedValueOnce(mockPublicPlans);

        const { getByText, queryByText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Plan de Fuerza Base')).toBeTruthy();
        });

        // Toggle to Explore
        fireEvent.press(getByText('Explorar'));

        await waitFor(() => {
            // Se debe ocultar plan1 porque ya estoy inscrito
            expect(queryByText('Plan de Fuerza Base')).toBeNull();
            // Debe mostrar plan2
            expect(getByText('Yoga Recuperativo')).toBeTruthy();
        });
    });

    it('Permite inscribirse en un plan disponible', async () => {
        const mockMyPlans = { data: { plans: [] } };
        const mockPublicPlans = {
            data: {
                plans: [
                    { _id: 'planX', name: 'Plan a Matricular' }
                ]
            }
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockMyPlans)
            .mockResolvedValue(mockPublicPlans);

        const spyAlert = jest.spyOn(Alert, 'alert');
        (api.post as jest.Mock).mockResolvedValueOnce({ data: { message: 'ok' } });

        const { getByText } = render(
            <AuthProvider>
                <WorkoutsScreen />
            </AuthProvider>
        );

        // Cambiamos a explorar y esperamos cargar
        await waitFor(() => true);
        fireEvent.press(getByText('Explorar'));

        await waitFor(() => {
            expect(getByText('Plan a Matricular')).toBeTruthy();
        });

        // Click en el plan (enroll)
        fireEvent.press(getByText('Plan a Matricular'));

        expect(spyAlert).toHaveBeenCalled();

        // Simula click en Inscribirme
        const buttons = spyAlert.mock.calls[0][2] as any;
        if (buttons && buttons[1]) buttons[1].onPress();

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/plans/planX/enroll', { athleteId: 'athlete123' });
        });

        spyAlert.mockRestore();
    });
});
