import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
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

        (api.get as jest.Mock).mockResolvedValue(mockTemplate);

        const { getByText, getByDisplayValue } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Press Banca')).toBeTruthy();
            expect(getByText('Aperturas')).toBeTruthy();
        });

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

        (api.get as jest.Mock).mockResolvedValue(mockTemplate);
        (api.post as jest.Mock).mockResolvedValue({ data: { message: 'success' } });

        const spyAlert = jest.spyOn(Alert, 'alert');

        const { getByText, getByPlaceholderText } = render(
            <AuthProvider>
                <AthleteWorkoutScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Sentadillas')).toBeTruthy();
        });

        // Rellenar notas de entrenamiento
        fireEvent.changeText(getByPlaceholderText('¿Cómo te sentiste de energía hoy?'), 'Me sentí fuerte');

        // Finalizar el entreno
        fireEvent.press(getByText('Finalizar Entrenamiento'));

        // Confirmar alert
        const buttons = spyAlert.mock.calls[0][2] as any;
        if (buttons && buttons[1]) buttons[1].onPress();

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

        spyAlert.mockRestore();
    });
});
