import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import StatsPanel from '../src/components/stats/StatsPanel';
import { useAuth } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';

jest.mock('../src/api/axiosConfig', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => 'Icon',
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: any) => children,
}));

describe('StatsPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('muestra estadísticas de atleta con gráficos', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: 'athlete-123', role: 'athlete' }
    });

    (api.get as jest.Mock).mockResolvedValue({
      data: {
        role: 'athlete',
        summary: {
          totalCompleted: 12,
          totalHours: 14.5,
          weeklyAdherence: 75,
          scheduledThisWeek: 4,
          completedThisWeek: 3,
        },
        charts: {
          weeklyActivity: [
            { label: '-3 sem.', completed: 2, scheduled: 3 },
            { label: 'Esta sem.', completed: 3, scheduled: 4 },
          ],
          topExercises: [
            { label: 'Dominadas', value: 8 },
            { label: 'Sentadillas', value: 5 },
          ],
        },
      },
    });

    const { getByText } = render(<StatsPanel />);

    await waitFor(() => {
      expect(getByText('Tu progreso')).toBeTruthy();
      expect(getByText('Sesiones hechas')).toBeTruthy();
      expect(getByText('12')).toBeTruthy();
      expect(getByText('Actividad semanal')).toBeTruthy();
      expect(getByText('Dominadas')).toBeTruthy();
    });
  });

  it('muestra estadísticas de coach orientadas al equipo', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: 'coach-123', role: 'coach' }
    });

    (api.get as jest.Mock).mockResolvedValue({
      data: {
        role: 'coach',
        summary: {
          activePlans: 2,
          athletesManaged: 4,
          activeAthletesThisWeek: 3,
          pendingSessionsThisWeek: 2,
          teamWeeklyAdherence: 80,
          athletesNeedingAttention: 1,
        },
        insights: ['1 atleta con sesiones pendientes esta semana.'],
        charts: {
          weeklyTeamActivity: [{ label: 'Esta sem.', completed: 8, scheduled: 10 }],
          topAthletes: [{ label: 'Ana', value: 3 }],
          athletesAtRisk: [{ label: 'Luis', value: 2, secondaryLabel: '0/2' }],
          planWeeklySnapshot: [{ label: 'Fuerza', value: 75 }],
        },
      },
    });

    const { getByText } = render(<StatsPanel />);

    await waitFor(() => {
      expect(getByText('Estadísticas del entrenador')).toBeTruthy();
      expect(getByText('Actividad del equipo')).toBeTruthy();
      expect(getByText('Escaladores/as que necesitan seguimiento')).toBeTruthy();
      expect(getByText('Resumen rápido')).toBeTruthy();
    });
  });
});
