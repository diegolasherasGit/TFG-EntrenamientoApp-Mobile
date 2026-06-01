import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import RestoreUser from '../app/(admin)/restore';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    patch: jest.fn(),
}));

jest.mock('expo-router', () => ({
    useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(null),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

jest.spyOn(Alert, 'alert').mockImplementation(() => { });

describe('RestoreUser Screen', () => {
    const mockDeletedUsers = [
        { _id: 'user1', name: 'Juan Perez', email: 'juan@test.com', role: 'athlete' },
        { _id: 'user2', name: 'Maria Gomez', email: 'maria@test.com', role: 'coach' }
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        (api.get as jest.Mock).mockResolvedValue({ data: mockDeletedUsers });
    });

    it('Muestra la lista de usuarios eliminados y permite iniciar la restauración', async () => {
        const { getByText, getByTestId } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByText('Juan Perez')).toBeTruthy();
            expect(getByText('juan@test.com')).toBeTruthy();
            expect(getByText('Maria Gomez')).toBeTruthy();
        });

        fireEvent.press(getByTestId('restore-user-juan@test.com'));
        expect(Alert.alert).toHaveBeenCalledWith(
            'Confirmar Restauración',
            expect.stringContaining('juan@test.com'),
            expect.any(Array)
        );
    });

    it('Restaura al usuario correctamente tras confirmar', async () => {
        (api.patch as jest.Mock).mockResolvedValue({ data: { message: 'Cuenta restaurada con éxito.' } });

        const { getByTestId } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('restore-user-juan@test.com')).toBeTruthy();
        });

        fireEvent.press(getByTestId('restore-user-juan@test.com'));

        // Simular confirmación en el Alert
        const alertCalls = (Alert.alert as jest.Mock).mock.calls;
        const confirmCall = alertCalls.find(call => call[0] === 'Confirmar Restauración');
        expect(confirmCall).toBeDefined();

        const buttons = confirmCall[2];
        const confirmButton = buttons.find((btn: any) => btn.text === 'Sí, Restaurar');
        expect(confirmButton).toBeDefined();

        confirmButton.onPress();

        await waitFor(() => {
            expect(api.patch).toHaveBeenCalledWith(
                '/users/profile/user1/restore',
                expect.any(Object)
            );
        });

        expect(Alert.alert).toHaveBeenCalledWith(
            '¡Restaurado!',
            'Cuenta restaurada con éxito.',
            expect.any(Array)
        );
    });

    it('Muestra error si la API de restauración falla', async () => {
        (api.patch as jest.Mock).mockRejectedValue({
            response: { data: { message: 'Error de servidor' } }
        });

        const { getByTestId } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByTestId('restore-user-juan@test.com')).toBeTruthy();
        });

        fireEvent.press(getByTestId('restore-user-juan@test.com'));

        // Simular confirmación en el Alert
        const alertCalls = (Alert.alert as jest.Mock).mock.calls;
        const confirmCall = alertCalls.find(call => call[0] === 'Confirmar Restauración');
        const buttons = confirmCall[2];
        const confirmButton = buttons.find((btn: any) => btn.text === 'Sí, Restaurar');
        confirmButton.onPress();

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Error', 'Error de servidor');
        });
    });
});
