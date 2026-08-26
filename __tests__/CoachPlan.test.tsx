import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import CoachPlanWorkoutsScreen from '../app/coach/plan/[id]';
import { AuthProvider } from '../src/context/AuthContext';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../src/api/axiosConfig';

jest.mock('expo-router', () => ({
    useRouter: jest.fn(),
    useLocalSearchParams: jest.fn(),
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
    put: jest.fn(),
    delete: jest.fn()
}));

describe('CoachPlanWorkoutsScreen', () => {
    const mockPush = jest.fn();

    const mockReplace = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        (useRouter as jest.Mock).mockReturnValue({
            push: mockPush,
            replace: mockReplace,
        });
        (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'plan123' });
    });

    it('Renderiza correctamente la información del plan, atletas y sesiones', async () => {
        const mockPlan = {
            _id: 'plan123',
            name: 'Plan Elite',
            description: 'Altísimo rendimiento',
            athletes: [
                { _id: 'ath1', name: 'Atleta Uno' },
                { _id: 'ath2', name: 'Atleta Dos' }
            ]
        };
        const mockWorkouts = [
            { _id: 'wk1', name: 'Sesión Fuerza', exercises: [1, 2] }
        ];

        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/training/plans/')) {
                return Promise.resolve({ data: { plan: mockPlan } });
            }
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            }
        });

        const { getByText } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Plan Elite')).toBeTruthy();
            expect(getByText('Altísimo rendimiento')).toBeTruthy();
            expect(getByText('Atleta Uno')).toBeTruthy();
            expect(getByText('Atleta Dos')).toBeTruthy();
            expect(getByText('Sesión Fuerza')).toBeTruthy();
        });
    });

    it('Marca con una insignia al escalador que ya tiene un entreno completado en el plan', async () => {
        const mockPlan = {
            _id: 'plan123',
            name: 'Plan Elite',
            description: 'Altísimo rendimiento',
            athletes: [
                { _id: 'ath1', name: 'Atleta Uno' },
                { _id: 'ath2', name: 'Atleta Dos' }
            ]
        };

        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/athletes-progress')) {
                return Promise.resolve({ data: { completedAthleteIds: ['ath1'] } });
            }
            if (url.includes('/training/plans/')) {
                return Promise.resolve({ data: { plan: mockPlan } });
            }
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: [], total: 0, count: 0 } });
            }
        });

        const { getByText, getByTestId, queryByTestId } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Atleta Uno')).toBeTruthy();
        });

        expect(getByTestId('athlete-completed-badge-ath1')).toBeTruthy();
        expect(queryByTestId('athlete-completed-badge-ath2')).toBeNull();
    });

    it('Crea una nueva sesión con nombre personalizado', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };

        (api.post as jest.Mock).mockResolvedValue({ data: {} });
        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            return Promise.resolve({ data: { workouts: [], total: 0, count: 0 } });
        });

        const { getByText, getByTestId, getByDisplayValue } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Plan Elite')).toBeTruthy();
        });

        fireEvent.press(getByTestId('create-workout-btn'));

        await waitFor(() => {
            expect(getByText('Nueva Sesión')).toBeTruthy();
            expect(getByTestId('create-workout-name-input')).toBeTruthy();
        });

        fireEvent.changeText(getByTestId('create-workout-name-input'), 'Día de Pierna');
        fireEvent.press(getByTestId('confirm-create-workout-btn'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/workouts', expect.objectContaining({
                planId: 'plan123',
                name: 'Día de Pierna',
            }));
        });
    });

    it('Permite editar un plan', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', description: 'desc', athletes: [] };
        (api.get as jest.Mock).mockResolvedValue({ data: { plan: mockPlan } });
        (api.put as jest.Mock).mockResolvedValue({ data: { message: 'ok' } });

        const { getByTestId, getByText, getAllByDisplayValue } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('edit-plan-btn')).toBeTruthy();
        });

        fireEvent.press(getByTestId('edit-plan-btn'));

        await waitFor(() => {
            expect(getByText('Editar Plan')).toBeTruthy();
        });

        // Simular cambio en nombre
        const nameInput = getAllByDisplayValue('Plan Elite')[0];
        fireEvent.changeText(nameInput, 'Plan Elite Editado');

        const spyAlert = jest.spyOn(require('react-native').Alert, 'alert');

        fireEvent.press(getByTestId('save-edit-plan-btn'));

        expect(spyAlert).toHaveBeenCalled();

        // Simular que el usuario presiona "Guardar" en el diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        if (buttons && buttons[1] && buttons[1].onPress) {
            buttons[1].onPress();
        }

        await waitFor(() => {
            expect(api.put).toHaveBeenCalledWith('/training/plans/plan123', expect.objectContaining({
                name: 'Plan Elite Editado'
            }));
        });

        spyAlert.mockRestore();
    });

    it('Permite eliminar un plan', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };
        (api.get as jest.Mock).mockResolvedValue({ data: { plan: mockPlan } });
        (api.delete as jest.Mock).mockResolvedValue({ data: { message: 'ok' } });

        const spyAlert = jest.spyOn(require('react-native').Alert, 'alert');

        const { getByTestId, getByText } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('delete-plan-btn')).toBeTruthy();
        });

        fireEvent.press(getByTestId('delete-plan-btn'));

        expect(spyAlert).toHaveBeenCalled();

        // Simular que el usuario presiona "Eliminar" en el diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        if (buttons && buttons[1] && buttons[1].onPress) {
            buttons[1].onPress();
        }

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/training/plans/plan123');
        });

        spyAlert.mockRestore();
    });

    it('Duplica el plan desde el modal de duplicar', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', startDate: '2026-01-01', endDate: '2026-02-01', athletes: [] };
        (api.get as jest.Mock).mockResolvedValue({ data: { plan: mockPlan } });
        (api.post as jest.Mock).mockResolvedValue({ data: { plan: { _id: 'nuevo' } } });

        const { getByTestId } = render(<AuthProvider><CoachPlanWorkoutsScreen /></AuthProvider>);
        await waitFor(() => expect(getByTestId('duplicate-plan-btn')).toBeTruthy());

        fireEvent.press(getByTestId('duplicate-plan-btn'));
        await waitFor(() => expect(getByTestId('confirm-duplicate-plan-btn')).toBeTruthy());
        fireEvent.press(getByTestId('confirm-duplicate-plan-btn'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/plans/plan123/duplicate', expect.objectContaining({
                name: expect.stringContaining('Copia de'),
            }));
        });
    });

    it('Duplica una sesión de entrenamiento', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };
        const mockWorkouts = [{ _id: 'wk1', name: 'Sesión 1' }];
        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            if (url.includes('/training/workouts/plan/')) return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            return Promise.resolve({ data: [] });
        });
        (api.post as jest.Mock).mockResolvedValue({ data: {} });

        const spyAlert = jest.spyOn(require('react-native').Alert, 'alert');

        const { getByTestId } = render(<AuthProvider><CoachPlanWorkoutsScreen /></AuthProvider>);
        await waitFor(() => expect(getByTestId('duplicate-workout-wk1')).toBeTruthy());

        fireEvent.press(getByTestId('duplicate-workout-wk1'));

        expect(spyAlert).toHaveBeenCalled();

        // Simular que el usuario presiona "Duplicar" en el diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        if (buttons && buttons[1] && buttons[1].onPress) {
            buttons[1].onPress();
        }

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/workouts/wk1/duplicate', {});
        });

        spyAlert.mockRestore();
    });

    it('Permite editar una sesión (nombre, fecha y hora) desde gestionar plan', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };
        const mockWorkouts = [{ _id: 'wk1', name: 'Sesión 1', date: '2026-01-10T00:00:00.000Z', time: '10:00', estimatedDuration: 60 }];
        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            if (url.includes('/training/workouts/plan/')) return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            return Promise.resolve({ data: [] });
        });
        (api.put as jest.Mock).mockResolvedValue({ data: { workout: {} } });

        const { getByTestId, getByText } = render(<AuthProvider><CoachPlanWorkoutsScreen /></AuthProvider>);
        await waitFor(() => expect(getByTestId('edit-workout-wk1')).toBeTruthy());

        fireEvent.press(getByTestId('edit-workout-wk1'));

        await waitFor(() => {
            expect(getByText('Editar Sesión')).toBeTruthy();
        });

        fireEvent.changeText(getByTestId('create-workout-name-input'), 'Sesión 1 Editada');
        fireEvent.changeText(getByTestId('create-workout-time-input'), '14:30');

        const spyAlert = jest.spyOn(require('react-native').Alert, 'alert');

        fireEvent.press(getByTestId('confirm-create-workout-btn'));

        expect(spyAlert).toHaveBeenCalled();

        // Simular que el usuario presiona "Guardar" en el diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        if (buttons && buttons[1] && buttons[1].onPress) {
            buttons[1].onPress();
        }

        await waitFor(() => {
            expect(api.put).toHaveBeenCalledWith('/training/workouts/wk1', expect.objectContaining({
                name: 'Sesión 1 Editada',
                time: '14:30',
                date: expect.stringContaining('2026-01-10'),
            }));
        });

        spyAlert.mockRestore();
    });

    it('Navega al chat del plan', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };
        (api.get as jest.Mock).mockResolvedValue({ data: { plan: mockPlan } });

        const { getByTestId } = render(<AuthProvider><CoachPlanWorkoutsScreen /></AuthProvider>);
        await waitFor(() => expect(getByTestId('plan-chat-btn')).toBeTruthy());

        fireEvent.press(getByTestId('plan-chat-btn'));
        expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({
            pathname: '/coach/plan/chat',
            params: expect.objectContaining({ planId: 'plan123' }),
        }));
    });

    it('Permite eliminar una sesión de entrenamiento', async () => {
        const mockPlan = { _id: 'plan123', name: 'Plan Elite', athletes: [] };
        const mockWorkouts = [{ _id: 'wk1', name: 'Sesión 1' }];
        
        (api.get as jest.Mock).mockImplementation((url) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            }
            return Promise.resolve({ data: [] });
        });
        (api.delete as jest.Mock).mockResolvedValue({ data: { message: 'ok' } });

        const spyAlert = jest.spyOn(require('react-native').Alert, 'alert');

        const { getByTestId, getByText } = render(
            <AuthProvider>
                <CoachPlanWorkoutsScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('delete-workout-wk1')).toBeTruthy();
        });

        fireEvent.press(getByTestId('delete-workout-wk1'));

        expect(spyAlert).toHaveBeenCalled();

        // Simular que el usuario presiona "Eliminar" en el diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        if (buttons && buttons[1] && buttons[1].onPress) {
            buttons[1].onPress();
        }

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/training/workouts/wk1');
        });

        spyAlert.mockRestore();
    });
});
