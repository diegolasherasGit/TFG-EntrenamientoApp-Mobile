import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ManageScreen from '../app/(admin)/manage';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    delete: jest.fn(),
    patch: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({ user: { id: 'admin1', _id: 'admin1', role: 'admin', name: 'Demo Admin' } }),
}));

// El confirm() usa el fallback de Alert nativo en tests: el mock pulsa el botón
// de confirmación (el que no es 'cancel'), sea "Borrar", "Activar" o "Quitar".
jest.spyOn(Alert, 'alert').mockImplementation((title, msg, buttons) => {
    if (buttons && buttons.length > 1) {
        const confirmBtn = buttons.find(b => b.style !== 'cancel') ?? buttons[buttons.length - 1];
        if (confirmBtn && confirmBtn.onPress) confirmBtn.onPress();
    }
});

const mockUsers = [
    { _id: 'u1', name: 'Ana Atleta', email: 'ana@test.com', role: 'athlete', dni: '00000000T' },
    { _id: 'u2', name: 'Carlos Coach', email: 'carlos@test.com', role: 'coach' },
    { _id: 'u3', name: 'Pepe Pendiente', email: 'pepe@test.com', role: 'athlete', dni: '12345678Z', membership: { status: 'pending' } },
    { _id: 'u4', name: 'Sin Dni', email: 'sindni@test.com', role: 'athlete' },
    { _id: 'admin1', name: 'Demo Admin', email: 'admin@test.com', role: 'admin' },
];
const mockPlans = [
    { _id: 'p1', name: 'Plan Fuerza', coach: { name: 'Carlos Coach' }, athletes: ['u1'], startDate: '2026-06-01', endDate: '2026-06-30' },
];

function mockApi() {
    (api.get as jest.Mock).mockImplementation((url: string) => {
        if (url === '/users') return Promise.resolve({ data: { count: 3, users: mockUsers } });
        if (url === '/training/plans') return Promise.resolve({ data: { count: 1, plans: mockPlans } });
        return Promise.resolve({ data: null });
    });
}

describe('Admin ManageScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockApi();
    });

    it('Lista usuarios sin incluir admins y filtra por rol', async () => {
        const { getByText, queryByText } = render(
                <ManageScreen />
        );

        await waitFor(() => {
            expect(getByText('Ana Atleta')).toBeTruthy();
            expect(getByText('Carlos Coach')).toBeTruthy();
            // Los admins no se gestionan desde aquí
            expect(queryByText('Demo Admin')).toBeNull();
        });

        // Filtro por entrenadores
        fireEvent.press(getByText('Entrenadores'));
        expect(queryByText('Ana Atleta')).toBeNull();
        expect(getByText('Carlos Coach')).toBeTruthy();
    });

    it('Busca por nombre o email', async () => {
        const { getByText, getByTestId, queryByText } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Ana Atleta')).toBeTruthy());

        fireEvent.changeText(getByTestId('manage-search-input'), 'carlos@');
        expect(queryByText('Ana Atleta')).toBeNull();
        expect(getByText('Carlos Coach')).toBeTruthy();
    });

    it('Borra un usuario al confirmar', async () => {
        (api.delete as jest.Mock).mockResolvedValue({ status: 200 });

        const { getByText, getByTestId, queryByText } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Ana Atleta')).toBeTruthy());

        fireEvent.press(getByTestId('delete-user-ana@test.com'));

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/users/profile/u1');
            expect(queryByText('Ana Atleta')).toBeNull();
        });
    });

    it('Activa el abono eligiendo un plan en el modal', async () => {
        (api.patch as jest.Mock).mockResolvedValue({ data: { user: { membership: { status: 'active', plan: 'mensual' } } } });

        const { getByText, getAllByText, getByTestId } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Ana Atleta')).toBeTruthy());
        expect(getAllByText('Sin abono').length).toBeGreaterThan(0);

        // Abre el modal de tipo de abono
        fireEvent.press(getByTestId('toggle-membership-ana@test.com'));
        await waitFor(() => expect(getByTestId('plan-option-mensual')).toBeTruthy());

        // Elige el plan mensual: se envía status + plan al API
        fireEvent.press(getByTestId('plan-option-mensual'));
        await waitFor(() => {
            expect(api.patch).toHaveBeenCalledWith('/users/profile/u1/membership', { status: 'active', plan: 'mensual' });
            expect(getByText('Abono activo')).toBeTruthy();
        });
    });

    it('No deja activar el abono de un atleta sin DNI (no llama a la API)', async () => {
        const { getByText, getByTestId } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Sin Dni')).toBeTruthy());
        fireEvent.press(getByTestId('toggle-membership-sindni@test.com'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Falta el DNI', expect.stringContaining('DNI'));
        });
        expect(api.patch).not.toHaveBeenCalled();
    });

    it('Filtra solicitudes pendientes y muestra la referencia aportada', async () => {
        const { getByText, queryByText } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Ana Atleta')).toBeTruthy());

        fireEvent.press(getByText('Pendientes'));

        expect(getByText('Pepe Pendiente')).toBeTruthy();
        expect(getByText('DNI: 12345678Z')).toBeTruthy();
        // Los que no están pendientes quedan fuera
        expect(queryByText('Ana Atleta')).toBeNull();
        expect(queryByText('Carlos Coach')).toBeNull();
    });

    it('Muestra y borra entrenamientos en la pestaña Planes', async () => {
        (api.delete as jest.Mock).mockResolvedValue({ status: 200 });

        const { getByText, getByTestId, queryByText } = render(
                <ManageScreen />
        );

        await waitFor(() => expect(getByText('Ana Atleta')).toBeTruthy());

        fireEvent.press(getByTestId('manage-tab-plans'));
        expect(getByText('Plan Fuerza')).toBeTruthy();

        fireEvent.press(getByTestId('delete-plan-Plan Fuerza'));

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/training/plans/p1');
            expect(queryByText('Plan Fuerza')).toBeNull();
        });
    });
});
