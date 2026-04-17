import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import RestoreUser from '../app/(admin)/restore';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';

jest.mock('../src/api/axiosConfig', () => ({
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
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Valida que el ID no esté vacío', () => {
        const { getByText } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        fireEvent.press(getByText('Restaurar Usuario'));
        expect(Alert.alert).toHaveBeenCalledWith('Error', expect.stringContaining('ID'));
    });

    it('Llama al API de restauración correctamente', async () => {
        (api.patch as jest.Mock).mockResolvedValue({ data: { message: 'OK' } });

        const { getByPlaceholderText, getByText } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        fireEvent.changeText(getByPlaceholderText('Ej: 60d0fe4f5311236168a109ca'), '60d0fe4f5311236168a109ca');
        fireEvent.press(getByText('Restaurar Usuario'));

        await waitFor(() => {
            expect(api.patch).toHaveBeenCalledWith(
                expect.stringContaining('60d0fe4f5311236168a109ca'),
                expect.any(Object)
            );
        });

        expect(Alert.alert).toHaveBeenCalledWith('¡Restaurado!', 'OK');
    });

    it('Muestra error si la API de restauración falla', async () => {
        (api.patch as jest.Mock).mockRejectedValue({
            response: { data: { message: 'Usuario no encontrado' } }
        });

        const { getByPlaceholderText, getByText } = render(
            <AuthProvider>
                <RestoreUser />
            </AuthProvider>
        );

        fireEvent.changeText(getByPlaceholderText('Ej: 60d0fe4f5311236168a109ca'), '60d0fe4f5311236168a109ca');
        fireEvent.press(getByText('Restaurar Usuario'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Error', 'Usuario no encontrado');
        });
    });
});
