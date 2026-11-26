import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import { Platform, Text, Button } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { AuthProvider, useAuth } from '../src/context/AuthContext';

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

const Pantalla = () => {
    const { user, isLoading, login, logout, updateSession } = useAuth();
    if (isLoading) return <Text>Cargando...</Text>;
    return (
        <>
            <Text>{user ? `User: ${user.name}` : 'No user'}</Text>
            <Button title="Login" testID="login" onPress={() =>
                login('t', { id: 'u1', name: 'Diego', email: 'd@test.com', role: 'athlete' })} />
            <Button title="Logout" testID="logout" onPress={() => logout()} />
            <Button title="Actualizar" testID="update" onPress={() =>
                updateSession({ id: 'u1', name: 'Renombrado', email: 'd@test.com', role: 'coach' })} />
            <Button title="Actualizar sin id" testID="update-sin-id" onPress={() =>
                updateSession({ name: 'Sin identificador' } as any)} />
        </>
    );
};

describe('AuthContext: almacenamiento en web', () => {
    const osOriginal = Platform.OS;

    beforeEach(() => {
        jest.clearAllMocks();
        (Platform as any).OS = 'web';
    });

    afterEach(() => {
        (Platform as any).OS = osOriginal;
        delete (globalThis as any).localStorage;
    });

    it('usa localStorage en lugar de SecureStore', async () => {
        const almacen: Record<string, string> = { userToken: 'token-web' };
        (globalThis as any).localStorage = {
            getItem: jest.fn((k: string) => almacen[k] ?? null),
            setItem: jest.fn((k: string, v: string) => { almacen[k] = v; }),
            removeItem: jest.fn((k: string) => { delete almacen[k]; }),
        };

        const { getByText, getByTestId } = render(<AuthProvider><Pantalla /></AuthProvider>);
        await waitFor(() => expect(getByText('No user')).toBeTruthy());

        expect(localStorage.getItem).toHaveBeenCalledWith('userToken');
        // En web no se toca el almacén seguro del dispositivo.
        expect(SecureStore.getItemAsync).not.toHaveBeenCalled();

        fireEvent.press(getByTestId('login'));
        await waitFor(() => expect(localStorage.setItem).toHaveBeenCalledWith('userToken', 't'));

        fireEvent.press(getByTestId('logout'));
        await waitFor(() => expect(localStorage.removeItem).toHaveBeenCalledWith('userToken'));
    });

    it('no falla si el navegador no expone localStorage', async () => {
        delete (globalThis as any).localStorage;

        const { getByText, getByTestId } = render(<AuthProvider><Pantalla /></AuthProvider>);
        await waitFor(() => expect(getByText('No user')).toBeTruthy());

        fireEvent.press(getByTestId('login'));
        fireEvent.press(getByTestId('logout'));
        await waitFor(() => expect(getByText('No user')).toBeTruthy());
    });
});

describe('AuthContext: actualización de la sesión', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    });

    it('updateSession normaliza los datos recibidos', async () => {
        const { getByText, getByTestId } = render(<AuthProvider><Pantalla /></AuthProvider>);
        await waitFor(() => expect(getByText('No user')).toBeTruthy());

        fireEvent.press(getByTestId('update'));
        await waitFor(() => expect(getByText('User: Renombrado')).toBeTruthy());
        expect(SecureStore.setItemAsync).toHaveBeenCalledWith('userData', expect.any(String));
    });

    it('updateSession conserva los datos tal cual si no se pueden normalizar', async () => {
        // normalizeUser devuelve null sin identificador; el contexto recurre
        // entonces al objeto original en lugar de dejar la sesión vacía.
        const { getByText, getByTestId } = render(<AuthProvider><Pantalla /></AuthProvider>);
        await waitFor(() => expect(getByText('No user')).toBeTruthy());

        fireEvent.press(getByTestId('update-sin-id'));
        await waitFor(() => expect(getByText('User: Sin identificador')).toBeTruthy());
    });
});

describe('useAuth fuera del proveedor', () => {
    it('lanza un error explicativo', () => {
        const Suelto = () => {
            useAuth();
            return null;
        };
        const spy = jest.spyOn(console, 'error').mockImplementation(() => { });
        expect(() => render(<Suelto />)).toThrow('useAuth debe ser usado dentro de un AuthProvider');
        spy.mockRestore();
    });
});
