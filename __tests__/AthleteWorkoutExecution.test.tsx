import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import AthleteWorkoutScreen from '../app/athlete/workout/[id]';
import api from '../src/api/axiosConfig';
import { AuthProvider } from '../src/context/AuthContext';
import { Alert } from 'react-native';

jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ id: 'w-123' }),
    useRouter: () => ({
        back: jest.fn(),
    })
}));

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

describe('Athlete Workout Execution', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Carga la plantilla e inicializa el registro del ejercicio interactivo', async () => {
        const mockTemplate = {
            data: {
                _id: 'w-123',
                name: 'Día 1: Pecho',
                exercises: [
                    { name: 'Press Banca', sets: 4, reps: 10, load: '60kg' },
                    { name: 'Aperturas', sets: 3, reps: 12, load: '15kg' }
                ]
            }
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockTemplate)
            .mockResolvedValueOnce({ data: { logs: [] } });

        const { findByText, getByDisplayValue } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        await act(async () => {
            // Wait for all promises to resolve
            await new Promise(resolve => setTimeout(resolve, 0));
        });

        expect(await findByText('Press Banca')).toBeTruthy();
        expect(await findByText('Aperturas')).toBeTruthy();

        // Verify values were initialized correctly in inputs
        expect(getByDisplayValue('4')).toBeTruthy(); // sets for press banca
        expect(getByDisplayValue('60kg')).toBeTruthy(); // load
    });

    it('Permite completar un entrenamiento y enviarlo al backend', async () => {
        const mockTemplate = {
            data: {
                _id: 'w-123',
                exercises: [
                    { name: 'Sentadillas', sets: 5, reps: 5, load: '100kg' }
                ]
            }
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockTemplate)
            .mockResolvedValueOnce({ data: { logs: [] } });
        (api.post as jest.Mock).mockResolvedValue({ data: { message: 'success' } });

        const { findByText, getByPlaceholderText, getByTestId, getByText } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        expect(await findByText('Sentadillas')).toBeTruthy();

        // Marcar ejercicio como completado (requerido para finalizar)
        fireEvent.press(getByTestId('toggle-exercise-0'));

        // Rellenar notas de entrenamiento (campo opcional: se despliega con su botón)
        fireEvent.press(getByTestId('add-general-notes'));
        fireEvent.changeText(getByPlaceholderText('¿Cómo te sentiste de energía hoy?'), 'Me sentí fuerte');

        // Finalizar el entreno: aparece el diálogo de confirmación (fallback con
        // Alert nativo al no haber ConfirmProvider); el mock pulsa "Finalizar"
        const spyAlert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons: any) => {
            buttons?.find((b: any) => b.text === 'Finalizar')?.onPress?.();
        });
        fireEvent.press(getByText('Finalizar Entrenamiento'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/training/logs', expect.objectContaining({
                athleteId: 'athlete123',
                workoutId: 'w-123',
                completed: true,
                notes: 'Me sentí fuerte',
                exercises: expect.arrayContaining([
                    expect.objectContaining({
                        name: 'Sentadillas',
                        sets: 5,
                        reps: 5,
                        load: '100kg'
                    })
                ])
            }));
        });
    });

    it('Abre y cierra el panel de temporizador desde el botón flotante', async () => {
        const mockTemplate = {
            data: {
                _id: 'w-123',
                exercises: [
                    { name: 'Dominadas', sets: 4, reps: 8, load: '10kg' }
                ]
            }
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockTemplate)
            .mockResolvedValueOnce({ data: { logs: [] } });

        const { findByText, getByTestId, queryByTestId } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        expect(await findByText('Dominadas')).toBeTruthy();

        expect(queryByTestId('timer-modal')).toBeNull();
        fireEvent.press(getByTestId('open-timer-btn'));
        expect(getByTestId('timer-modal')).toBeTruthy();

        fireEvent.press(getByTestId('close-timer-modal'));
        expect(queryByTestId('timer-modal')).toBeNull();
    });

    it('Permite modificar un entrenamiento ya finalizado y no muestra el cronómetro', async () => {
        const mockTemplate = {
            data: {
                _id: 'w-123',
                exercises: [
                    { name: 'Sentadillas', sets: 5, reps: 5, load: '100kg' }
                ]
            }
        };
        const existingLog = {
            _id: 'log-1',
            workout: 'w-123',
            completed: true,
            notes: 'Notas previas',
            exercises: [
                { name: 'Sentadillas', trackingType: 'reps', sets: 5, reps: 5, load: '100kg', completed: true, notes: '' }
            ]
        };

        (api.get as jest.Mock)
            .mockResolvedValueOnce(mockTemplate)
            .mockResolvedValueOnce({ data: { logs: [existingLog] } });
        (api.put as jest.Mock).mockResolvedValue({ data: { message: 'success' } });

        const { findByText, getByText, getByTestId, queryByTestId } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        expect(await findByText('Sentadillas')).toBeTruthy();

        // El cronómetro no debe verse en un entreno ya completado
        expect(queryByTestId('open-timer-btn')).toBeNull();

        // Los campos deben poder editarse (no están bloqueados)
        fireEvent.changeText(getByTestId('exercise-0-load'), '105kg');

        fireEvent.press(getByText('Guardar Cambios'));

        await waitFor(() => {
            expect(api.put).toHaveBeenCalledWith('/training/logs/log-1', expect.objectContaining({
                completed: true,
                exercises: expect.arrayContaining([
                    expect.objectContaining({ name: 'Sentadillas', load: '105kg' })
                ])
            }));
        });
    });
});
