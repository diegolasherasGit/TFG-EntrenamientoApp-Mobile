import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api from '../src/api/axiosConfig';
import ProfileView from '../src/components/ProfileView';

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush, replace: mockReplace }),
    Link: ({ children }: any) => children,
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

jest.mock('expo-image-picker', () => ({
    requestCameraPermissionsAsync: jest.fn(),
    requestMediaLibraryPermissionsAsync: jest.fn(),
    launchCameraAsync: jest.fn(),
    launchImageLibraryAsync: jest.fn(),
}));

jest.mock('../src/api/axiosConfig', () => ({ post: jest.fn(), delete: jest.fn() }));

const mockLogout = jest.fn();
let mockUser: any;
jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({ user: mockUser, logout: mockLogout, updateSession: jest.fn() }),
}));

describe('ProfileView', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUser = { id: 'u1', name: 'Ana Atleta', email: 'ana@test.com', role: 'athlete', photo: null };
    });

    it('muestra nombre, email y rol del usuario', () => {
        const { getByText } = render(<ProfileView />);
        expect(getByText('Ana Atleta')).toBeTruthy();
        expect(getByText('ana@test.com')).toBeTruthy();
        expect(getByText('Escalador/a')).toBeTruthy();
    });

    it('muestra la videoteca de técnica para atletas', () => {
        const { getByTestId } = render(<ProfileView />);
        expect(getByTestId('profile-technique')).toBeTruthy();
    });

    it('oculta la videoteca de técnica para administradores', () => {
        mockUser = { ...mockUser, role: 'admin' };
        const { queryByTestId, getByText } = render(<ProfileView />);
        expect(queryByTestId('profile-technique')).toBeNull();
        expect(getByText('Administrador')).toBeTruthy();
    });

    it('navega a notificaciones', () => {
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-notifications'));
        expect(mockPush).toHaveBeenCalledWith('/notifications');
    });

    it('cierra sesión y redirige a login', async () => {
        const { getByTestId } = render(<ProfileView />);
        await fireEvent.press(getByTestId('profile-logout'));
        expect(mockLogout).toHaveBeenCalled();
    });

    it('abre el selector de foto al pulsar el avatar', () => {
        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-avatar'));
        expect(spyAlert).toHaveBeenCalledWith(
            'Foto de perfil',
            expect.any(String),
            expect.any(Array)
        );
        spyAlert.mockRestore();
    });

    it('sube una foto elegida de la galería', async () => {
        (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
            canceled: false,
            assets: [{ base64: 'Zm90bw==', mimeType: 'image/png' }],
        });
        (api.post as jest.Mock).mockResolvedValue({ status: 200, data: { photo: 'http://nueva-foto' } });

        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-avatar'));

        // Ejecutar la opción "Elegir de Galería" del Alert
        const options = spyAlert.mock.calls[0][2] as any[];
        await options[1].onPress();

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith(
                '/users/profile/u1/photo',
                expect.objectContaining({ photoBase64: 'Zm90bw==', mimeType: 'image/png' }),
                expect.any(Object)
            );
        });
        spyAlert.mockRestore();
    });

    it('sube una foto hecha con la cámara', async () => {
        (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
        (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
            canceled: false,
            assets: [{ base64: 'Y2FtYXJh', mimeType: 'image/jpeg' }],
        });
        (api.post as jest.Mock).mockResolvedValue({ status: 200, data: { photo: 'http://foto-camara' } });

        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-avatar'));

        // Ejecutar la opción "Hacer Foto (Cámara)" del Alert
        const options = spyAlert.mock.calls[0][2] as any[];
        await options[0].onPress();

        await waitFor(() => {
            expect(ImagePicker.launchCameraAsync).toHaveBeenCalled();
            expect(api.post).toHaveBeenCalled();
        });
        spyAlert.mockRestore();
    });

    it('avisa si se deniega el permiso de galería', async () => {
        (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });

        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-avatar'));

        const options = spyAlert.mock.calls[0][2] as any[];
        await options[1].onPress();

        await waitFor(() => {
            expect(spyAlert).toHaveBeenCalledWith('Necesitamos tu permiso', expect.any(String));
        });
        expect(api.post).not.toHaveBeenCalled();
        spyAlert.mockRestore();
    });

    it('elimina la foto actual si el usuario tiene una', async () => {
        mockUser = { ...mockUser, photo: 'http://foto-actual' };
        (api.delete as jest.Mock).mockResolvedValue({ status: 200 });

        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<ProfileView />);
        fireEvent.press(getByTestId('profile-avatar'));

        // Con foto, la 3ª opción es "Eliminar Foto Actual"
        const options = spyAlert.mock.calls[0][2] as any[];
        await options[2].onPress();

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/users/profile/u1/photo');
        });
        spyAlert.mockRestore();
    });
});
