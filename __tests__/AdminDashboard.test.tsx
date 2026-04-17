import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AdminDashboard from '../app/(admin)/index';
import { AuthProvider } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';

// Mock de expo-router
jest.mock('expo-router', () => ({
    useRouter: jest.fn(),
}));

// Mock de Ionicons
jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

// Mock de SecureStore
jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(null),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('AdminDashboard', () => {
    const mockPush = jest.fn();
    const mockReplace = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        (useRouter as jest.Mock).mockReturnValue({
            push: mockPush,
            replace: mockReplace,
        });
    });

    it('Renderiza correctamente el título y el nombre del admin', () => {
        const { getByText } = render(
            <AuthProvider>
                <AdminDashboard />
            </AuthProvider>
        );

        expect(getByText('Panel de Administrador')).toBeTruthy();
        expect(getByText(/Hola,/)).toBeTruthy();
    });

    it('Navega a la pantalla de creación al pulsar "Crear Roles"', () => {
        const { getByText } = render(
            <AuthProvider>
                <AdminDashboard />
            </AuthProvider>
        );

        fireEvent.press(getByText('Crear Roles'));
        expect(mockPush).toHaveBeenCalledWith('/(admin)/create');
    });

    it('Navega a la pantalla de restauración al pulsar "Restaurar Usuario"', () => {
        const { getByText } = render(
            <AuthProvider>
                <AdminDashboard />
            </AuthProvider>
        );

        fireEvent.press(getByText('Restaurar Usuario'));
        expect(mockPush).toHaveBeenCalledWith('/(admin)/restore');
    });

    it('Llama a logout y redirige a login al pulsar "Cerrar Sesión"', async () => {
        const { getByText } = render(
            <AuthProvider>
                <AdminDashboard />
            </AuthProvider>
        );

        fireEvent.press(getByText('Cerrar Sesión'));

        await waitFor(() => {
            expect(mockReplace).toHaveBeenCalledWith('/login');
        });
    });
});
