import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../app/(tabs)/index';
import api from '../src/api/axiosConfig';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

jest.mock('../src/api/axiosConfig', () => ({ get: jest.fn() }));

let mockUser: any;
jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({ user: mockUser }),
}));

const api_ = api as jest.Mocked<typeof api>;

// Fecha futura para garantizar que el workout aparece como "próximo"
const future = new Date();
future.setDate(future.getDate() + 1);
const futureISO = future.toISOString();

describe('DashboardScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Coach', () => {
        beforeEach(() => {
            mockUser = { id: 'coach-1', name: 'Carlos Coach', role: 'coach' };
        });

        it('muestra el saludo y el número de planes y atletas', async () => {
            api_.get.mockImplementation((url: string) => {
                if (url.includes('/training/plans/coach/')) {
                    return Promise.resolve({ data: { plans: [
                        { _id: 'p1', athletes: ['a1', 'a2'] },
                        { _id: 'p2', athletes: [{ _id: 'a2' }, { _id: 'a3' }] },
                    ] } });
                }
                return Promise.resolve({ data: [] });
            });

            const { getByTestId, getByText } = render(<DashboardScreen />);

            await waitFor(() => {
                expect(getByTestId('coach-welcome')).toBeTruthy();
                expect(getByText('Hola, Carlos')).toBeTruthy();
                // 2 planes
                expect(getByText('2')).toBeTruthy();
                // 3 atletas únicos (a1, a2, a3)
                expect(getByText('3')).toBeTruthy();
            });
        });

        it('muestra la próxima sesión y navega a ella', async () => {
            api_.get.mockImplementation((url: string) => {
                if (url.includes('/training/plans/coach/')) {
                    return Promise.resolve({ data: { plans: [] } });
                }
                return Promise.resolve({ data: [
                    { _id: 'wk-coach', name: 'Sesión Fuerza', date: futureISO, plan: { name: 'Plan A' } },
                ] });
            });

            const { getByText } = render(<DashboardScreen />);
            await waitFor(() => expect(getByText('Sesión Fuerza')).toBeTruthy());

            fireEvent.press(getByText('Sesión Fuerza'));
            expect(mockPush).toHaveBeenCalledWith('/coach/workout/wk-coach');
        });

        it('muestra el estado vacío sin sesiones próximas', async () => {
            api_.get.mockResolvedValue({ data: [] } as any);
            api_.get.mockImplementation((url: string) =>
                url.includes('/plans/coach/')
                    ? Promise.resolve({ data: { plans: [] } })
                    : Promise.resolve({ data: [] })
            );

            const { getByText } = render(<DashboardScreen />);
            await waitFor(() => expect(getByText('Sin sesiones')).toBeTruthy());
        });

        it('navega a workouts al pulsar la tarjeta de planes', async () => {
            api_.get.mockImplementation((url: string) =>
                url.includes('/plans/coach/')
                    ? Promise.resolve({ data: { plans: [] } })
                    : Promise.resolve({ data: [] })
            );
            const { getByText } = render(<DashboardScreen />);
            await waitFor(() => expect(getByText('Planes')).toBeTruthy());
            fireEvent.press(getByText('Planes'));
            expect(mockPush).toHaveBeenCalledWith('/(tabs)/workouts');
        });
    });

    describe('Athlete', () => {
        beforeEach(() => {
            mockUser = { id: 'ath-1', name: 'Ana Atleta', role: 'athlete' };
        });

        it('muestra el saludo del atleta', async () => {
            api_.get.mockResolvedValue({ data: null } as any);
            const { getByTestId, getByText } = render(<DashboardScreen />);
            await waitFor(() => {
                expect(getByTestId('athlete-welcome')).toBeTruthy();
                expect(getByText('Hola, Ana')).toBeTruthy();
            });
        });

        it('muestra la próxima sesión pendiente y navega a ella', async () => {
            api_.get.mockImplementation((url: string) => {
                if (url.includes('/training/stats/user/')) return Promise.resolve({ data: { totalWorkouts: 5 } });
                if (url.includes('/calendar/my-calendar')) {
                    return Promise.resolve({ data: [{ _id: 'wk-ath', name: 'Día de Pierna', date: futureISO, plan: { name: 'Hipertrofia' } }] });
                }
                return Promise.resolve({ data: { logs: [] } });
            });

            const { getByTestId, getByText } = render(<DashboardScreen />);
            await waitFor(() => expect(getByText('Día de Pierna')).toBeTruthy());

            fireEvent.press(getByTestId('athlete-next-workout'));
            expect(mockPush).toHaveBeenCalledWith('/athlete/workout/wk-ath');
        });

        it('muestra "¡Todo al día!" cuando no hay sesiones pendientes', async () => {
            api_.get.mockImplementation((url: string) => {
                if (url.includes('/training/stats/user/')) return Promise.resolve({ data: { totalWorkouts: 0 } });
                return Promise.resolve({ data: url.includes('logs') ? { logs: [] } : [] });
            });

            const { getByText } = render(<DashboardScreen />);
            await waitFor(() => expect(getByText('¡Todo al día!')).toBeTruthy());
        });

        it('navega a estadísticas desde el progreso semanal', async () => {
            api_.get.mockImplementation((url: string) => {
                if (url.includes('/training/stats/user/')) return Promise.resolve({ data: { totalWorkouts: 0 } });
                return Promise.resolve({ data: url.includes('logs') ? { logs: [] } : [] });
            });
            const { getByTestId } = render(<DashboardScreen />);
            await waitFor(() => expect(getByTestId('athlete-weekly-progress')).toBeTruthy());
            fireEvent.press(getByTestId('athlete-weekly-progress'));
            expect(mockPush).toHaveBeenCalledWith('/(tabs)/stats');
        });
    });
});
