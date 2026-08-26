import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import CoachAthleteLogsScreen from '../app/coach/athlete/[id]';
import { useLocalSearchParams } from 'expo-router';
import api from '../src/api/axiosConfig';

jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (cb: () => void | (() => void)) => {
        const React = require('react');
        React.useEffect(cb, [cb]);
    },
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => 'Icon' }));

jest.mock('../src/api/axiosConfig', () => ({ get: jest.fn() }));

describe('CoachAthleteLogsScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'ath1', name: 'Laura' });
    });

    it('muestra los registros del atleta que devuelve el backend', async () => {
        (api.get as jest.Mock).mockResolvedValue({
            data: {
                logs: [
                    {
                        _id: 'log1',
                        completed: true,
                        date: '2026-06-15T10:00:00.000Z',
                        workout: { name: 'Día 3 - Potencia' },
                        exercises: [{ name: 'Dominadas Lastradas', sets: 3, reps: 8, load: '+10kg', completed: true }],
                        notes: 'Buenas sensaciones',
                    },
                ],
            },
        });

        const { getByText, getByTestId } = render(<CoachAthleteLogsScreen />);

        await waitFor(() => {
            expect(api.get).toHaveBeenCalledWith('/training/logs/athlete/ath1?limit=200');
            expect(getByTestId('athlete-logs-title')).toBeTruthy();
            expect(getByText('Día 3 - Potencia')).toBeTruthy();
            expect(getByText('Dominadas Lastradas')).toBeTruthy();
            expect(getByText('3×8  ·  +10kg')).toBeTruthy();
        });
    });

    it('muestra estado vacío cuando el atleta no tiene registros', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { logs: [] } });
        const { getByText } = render(<CoachAthleteLogsScreen />);
        await waitFor(() => {
            expect(getByText(/aún no ha registrado/i)).toBeTruthy();
        });
    });
});
