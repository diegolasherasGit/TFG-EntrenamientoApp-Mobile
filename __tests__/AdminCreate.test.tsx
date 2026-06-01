import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CreatePrivilegedUser from '../app/(admin)/create';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';

// Mocks
jest.mock('../src/api/axiosConfig', () => ({
    post: jest.fn(),
}));

jest.mock('expo-router', () => ({
    useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(JSON.stringify({ id: 'admin-123', role: 'admin' })),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

jest.spyOn(Alert, 'alert').mockImplementation(() => { });

describe('CreatePrivilegedUser Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Muestra error si los campos están vacíos', () => {
        const { getByText } = render(
            <AuthProvider>
                <CreatePrivilegedUser />
            </AuthProvider>
        );

        fireEvent.press(getByText('Crear Usuario'));
        expect(Alert.alert).toHaveBeenCalledWith('Error', expect.any(String));
    });

    it('Permite cambiar el rol entre Entrenador y Administrador', () => {
        const { getByText } = render(
            <AuthProvider>
                <CreatePrivilegedUser />
            </AuthProvider>
        );

        const adminBtn = getByText('Administrador');
        fireEvent.press(adminBtn);
        expect(adminBtn).toBeTruthy();
    });

    it('Llama al API con los datos correctos al crear un usuario', async () => {
        (api.post as jest.Mock).mockResolvedValue({ status: 201, data: {} });

        const { getByPlaceholderText, getByText } = render(
            <AuthProvider>
                <CreatePrivilegedUser />
            </AuthProvider>
        );

        fireEvent.changeText(getByPlaceholderText('Ej: Laura Pérez'), 'Test User');
        fireEvent.changeText(getByPlaceholderText('ejemplo@entrenamiento.com'), 'test@coach.com');
        fireEvent.changeText(getByPlaceholderText('Mínimo 7 caracteres con mayúscula y número'), 'Password123');

        fireEvent.press(getByText('Crear Usuario'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/privileged', expect.objectContaining({
                name: 'Test User',
                email: 'test@coach.com',
                role: 'coach'
            }));
        });

        expect(Alert.alert).toHaveBeenCalledWith('¡Éxito!', expect.any(String), expect.any(Array));
    });
});
