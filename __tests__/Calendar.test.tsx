import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CalendarScreen from '../app/(tabs)/calendar';
import api from '../src/api/axiosConfig';

let mockRole = 'athlete';

jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 'testUser123', role: mockRole },
        isLoading: false
    }),
    AuthProvider: ({ children }: any) => <>{children}</>
}));

jest.mock('expo-router', () => {
    const pushMock = jest.fn();
    return {
        useRouter: () => ({ push: pushMock }),
        pushMock
    };
});

// Extraemos pushMock para asegurarnos de que lo leemos en las aserciones
const { pushMock } = require('expo-router');

jest.mock('react-native-calendars', () => {
    const { View, TouchableOpacity, Text } = require('react-native');
    return {
        Calendar: ({ onDayPress, markedDates }: any) => (
            <View testID="mock-calendar">
                {Object.keys(markedDates || {}).map(date => (
                    <TouchableOpacity key={date} testID={`day-${date}`} onPress={() => onDayPress({ dateString: date })}>
                        <Text>{date}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        ),
        LocaleConfig: { locales: {}, defaultLocale: '' }
    };
});

jest.mock('../src/api/axiosConfig', () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn()
    }
}));

describe('Calendar Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockRole = 'athlete';
    });

    it('Muestra los entrenamientos agendados del usuario tras recibirlos de la API', async () => {
        mockRole = 'athlete';
        // Obtenemos la fecha de hoy para asegurarnos de que renderiza en el calendario
        const today = new Date().toISOString().split('T')[0];

        const mockCalendarResponse = {
            data: [
                {
                    _id: 'work-1',
                    name: 'Día 1: Pecho',
                    date: `${today}T10:00:00Z`,
                    plan: { name: 'Plan Fuerza' },
                    exercises: [1, 2, 3]
                }
            ]
        };

        (api.get as jest.Mock).mockResolvedValueOnce(mockCalendarResponse);

        const { getByText, queryByText } = render(<CalendarScreen />);

        // Esperamos a que se rendericen los datos del item
        await waitFor(() => {
            expect(getByText('Día 1: Pecho')).toBeTruthy();
            expect(getByText('Plan Fuerza • 3 ejercicios')).toBeTruthy();
        });
    });

    it('Navega a la ruta de "coach" al pulsar en la sesión siendo entrenador', async () => {
        const today = new Date().toISOString().split('T')[0];
        const mockCalendarResponse = {
            data: [
                {
                    _id: 'work-coach',
                    name: 'Testing Press',
                    date: `${today}T10:00:00Z`,
                }
            ]
        };
        (api.get as jest.Mock).mockResolvedValueOnce(mockCalendarResponse);
        mockRole = 'coach';

        const { getByText } = render(<CalendarScreen />);

        await waitFor(() => {
            expect(getByText('Testing Press')).toBeTruthy();
        });

        fireEvent.press(getByText('Testing Press'));

        expect(pushMock).toHaveBeenCalledWith('/(coach)/workout/work-coach');
    });

    it('Navega a la ruta de "athlete" al pulsar en la sesión siendo atleta', async () => {
        const today = new Date().toISOString().split('T')[0];
        const mockCalendarResponse = {
            data: [
                {
                    _id: 'work-athlete',
                    name: 'Día Recuperación',
                    date: `${today}T10:00:00Z`,
                }
            ]
        };
        (api.get as jest.Mock).mockResolvedValue(mockCalendarResponse);
        mockRole = 'athlete';

        const { getByText } = render(<CalendarScreen />);

        await waitFor(() => {
            expect(getByText('Día Recuperación')).toBeTruthy();
        });

        fireEvent.press(getByText('Día Recuperación'));

        expect(pushMock).toHaveBeenCalledWith('/athlete/workout/work-athlete');
    });
});
