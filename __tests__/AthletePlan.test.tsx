import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import AthletePlanScreen from '../app/athlete/plan/[id]';
import api from '../src/api/axiosConfig';

// Mock match-param for id
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ id: 'plan-123' }),
    useRouter: () => ({ push: jest.fn() })
}));

jest.mock('../src/api/axiosConfig', () => ({
    __esModule: true,
    default: {
        get: jest.fn()
    }
}));

jest.mock('../src/context/AuthContext', () => ({
    ...jest.requireActual('../src/context/AuthContext'),
    useAuth: () => ({ user: { id: 'me', role: 'athlete' }, isLoading: false }),
}));

describe('AthletePlanScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const mockPlan = {
        id: 'plan-123',
        name: 'Plan Triatlón',
        description: 'Preparación olímpica',
        coach: { name: 'Coach Pep' },
        athletes: [
            { _id: 'a1', name: 'Atleta A' },
            { _id: 'a2', name: 'Atleta B' }
        ]
    };

    const mockWorkouts = [
        { _id: 'w1', name: 'Natación 2000m', exercises: [{}, {}] }
    ];

    it('Debería renderizar la lista de compañeros inscritos', async () => {
        (api.get as jest.Mock).mockImplementation((url: string) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            }
            return Promise.reject(new Error('Not found'));
        });

        const { getByText } = render(<AthletePlanScreen />);

        await waitFor(() => {
            expect(getByText('Plan Triatlón')).toBeTruthy();
        });

        expect(getByText('Tus Compañeros (2)')).toBeTruthy();
        expect(getByText('Atleta A')).toBeTruthy();
        expect(getByText('Atleta B')).toBeTruthy();
    });

    it('No debería mostrarse a uno mismo en la lista de compañeros', async () => {
        const planWithSelf = {
            ...mockPlan,
            athletes: [
                { _id: 'me', name: 'Yo Mismo' },
                { _id: 'a1', name: 'Atleta A' },
            ],
        };
        (api.get as jest.Mock).mockImplementation((url: string) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: planWithSelf } });
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            }
            return Promise.reject(new Error('Not found'));
        });

        const { getByText, queryByText } = render(<AthletePlanScreen />);

        await waitFor(() => {
            expect(getByText('Plan Triatlón')).toBeTruthy();
        });

        expect(getByText('Tus Compañeros (1)')).toBeTruthy();
        expect(getByText('Atleta A')).toBeTruthy();
        expect(queryByText('Yo Mismo')).toBeNull();
    });

    it('Debería renderizar las sesiones del plan', async () => {
        (api.get as jest.Mock).mockImplementation((url: string) => {
            if (url.includes('/training/plans/')) return Promise.resolve({ data: { plan: mockPlan } });
            if (url.includes('/training/workouts/plan/')) {
                return Promise.resolve({ data: { workouts: mockWorkouts, total: 1, count: 1 } });
            }
            return Promise.reject(new Error('Not found'));
        });

        const { getByText } = render(<AthletePlanScreen />);

        await waitFor(() => {
            expect(getByText('Natación 2000m')).toBeTruthy();
        });
        expect(getByText('2 ejercicios programados')).toBeTruthy();
    });
});
