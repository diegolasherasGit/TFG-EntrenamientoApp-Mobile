import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import { Text, Button } from 'react-native';

// Mock de SecureStore
jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

const TestComponent = () => {
    const { token, user, login, logout, isLoading } = useAuth();
    if (isLoading) return <Text>Cargando...</Text>;
    return (
        <>
            <Text>{token ? `Token: ${token}` : 'No token'}</Text>
            <Text>{user ? `User: ${user.name}` : 'No user'}</Text>
            <Button title="Login" testID="login-button" onPress={() => login('test-token', { id: 'user-1', name: 'Diego', email: 'diego@test.com', role: 'athlete' })} />
            <Button title="Logout" testID="logout-button" onPress={() => logout()} />
        </>
    );
};

describe('AuthContext', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Carga datos desde SecureStore al inicializarse', async () => {
        (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
            if (key === 'userToken') return Promise.resolve('stored-token');
            if (key === 'userData') return Promise.resolve(JSON.stringify({ id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'admin' }));
            return Promise.resolve(null);
        });

        const { getByText } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await waitFor(() => expect(getByText('Token: stored-token')).toBeTruthy());
        expect(getByText('User: Admin')).toBeTruthy();
    });

    it('Ejecuta el login correctamente y guarda en storage', async () => {
        (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

        const { getByText, getByTestId } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        // Esperar a que termine de cargar
        await waitFor(() => expect(getByText('No token')).toBeTruthy());

        const loginButton = getByTestId('login-button');
        fireEvent.press(loginButton);

        await waitFor(() => expect(getByText('Token: test-token')).toBeTruthy());
        expect(getByText('User: Diego')).toBeTruthy();
        expect(SecureStore.setItemAsync).toHaveBeenCalledWith('userToken', 'test-token');
    });

    it('Ejecuta el logout correctamente y limpia storage', async () => {
        (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
            if (key === 'userToken') return Promise.resolve('stored-token');
            return Promise.resolve(null);
        });

        const { getByText, getByTestId } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await waitFor(() => expect(getByText('Token: stored-token')).toBeTruthy());

        const logoutButton = getByTestId('logout-button');
        fireEvent.press(logoutButton);

        await waitFor(() => expect(getByText('No token')).toBeTruthy());
        expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('userToken');
    });

    it('Maneja errores en la carga de storage', async () => {
        (SecureStore.getItemAsync as jest.Mock).mockRejectedValue(new Error('Storage error'));
        const spyConsole = jest.spyOn(console, 'error').mockImplementation(() => { });

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await waitFor(() => expect(spyConsole).toHaveBeenCalled());
        spyConsole.mockRestore();
    });
});
