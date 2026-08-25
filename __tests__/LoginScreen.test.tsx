import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import LoginScreen from '../app/login';
import { AuthProvider } from '../src/context/AuthContext';
import api from '../src/api/axiosConfig';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Alert } from 'react-native';

// Lleva el formulario al paso "confirmar" del restablecimiento de contraseña
async function goToResetConfirm() {
    (api.post as jest.Mock).mockResolvedValueOnce({ data: { message: 'Código enviado' } });
    fireEvent.press(screen.getByTestId('forgot-password-link'));
    await waitFor(() => expect(screen.getByText('Recuperar contraseña')).toBeTruthy());
    fireEvent.changeText(screen.getByTestId('forgot-email-input'), 'user@test.com');
    fireEvent.press(screen.getByTestId('forgot-password-send'));
    await waitFor(() => expect(screen.getByTestId('reset-code-input')).toBeTruthy());
}

// Mock de la API
jest.mock('../src/api/axiosConfig', () => ({
    post: jest.fn(),
}));

// Mock de SecureStore
jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(null),
    setItemAsync: jest.fn().mockResolvedValue(null),
    deleteItemAsync: jest.fn().mockResolvedValue(null),
}));

// Mock de Ionicons
jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

// Mock de Google Sign-In
jest.mock('@react-native-google-signin/google-signin', () => ({
    GoogleSignin: {
        configure: jest.fn(),
        hasPlayServices: jest.fn(),
        signIn: jest.fn(),
    },
    statusCodes: {
        SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
        IN_PROGRESS: 'IN_PROGRESS',
        PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    },
}));

// Mock de Alert para evitar bloqueos
jest.spyOn(Alert, 'alert').mockImplementation(() => { });

describe('LoginScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Renderiza correctamente los elementos básicos', () => {
        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        expect(screen.getByText('ENTRAR')).toBeTruthy();
        expect(screen.getByPlaceholderText('escalador@bulderland.com')).toBeTruthy();
    });

    it('Muestra error si se intenta entrar con campos vacíos', async () => {
        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        const loginButton = screen.getByText('ENTRAR');
        fireEvent.press(loginButton);

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Faltan datos', 'Completa todos los campos para continuar.');
        });
    });

    it('Muestra flujo de recuperar contraseña', async () => {
        (api.post as jest.Mock).mockResolvedValueOnce({
            data: { message: 'Si el correo está registrado, recibirás un código.' },
        });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(screen.getByTestId('forgot-password-link'));

        await waitFor(() => {
            expect(screen.getByText('Recuperar contraseña')).toBeTruthy();
        });

        fireEvent.changeText(screen.getByTestId('forgot-email-input'), 'user@test.com');
        fireEvent.press(screen.getByTestId('forgot-password-send'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/forgot-password', { email: 'user@test.com' });
            expect(screen.getByTestId('reset-password-title')).toBeTruthy();
            expect(screen.getByTestId('reset-code-input')).toBeTruthy();
        });
    });

    it('Cambia entre Login y Registro al pulsar el botón correspondiente', () => {
        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        const switchButton = screen.getByText('REGISTRARSE');
        fireEvent.press(switchButton);

        expect(screen.getByText('CREAR CUENTA')).toBeTruthy();
        expect(screen.queryByPlaceholderText('Ej. Juan Pérez')).toBeTruthy();

        const switchBack = screen.getByText('INICIAR SESIÓN');
        fireEvent.press(switchBack);
        expect(screen.getByText('ENTRAR')).toBeTruthy();
    });

    it('Llama a la API de login con las credenciales correctas', async () => {
        (api.post as jest.Mock).mockResolvedValue({
            data: { user: { name: 'Juan' }, token: 'fake-token' }
        });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');

        const loginButton = screen.getByText('ENTRAR');
        fireEvent.press(loginButton);

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/login', expect.objectContaining({
                email: 'test@test.com',
                password: 'Password123',
            }));
        }, { timeout: 3000 });
    });

    it('Muestra error de validación de contraseña en registro', async () => {
        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(screen.getByText('REGISTRARSE'));

        fireEvent.changeText(screen.getByPlaceholderText('Ej. Juan Pérez'), 'Juan');
        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), '123'); // Contraseña insegura

        fireEvent.press(screen.getByText('CREAR CUENTA'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Contraseña débil', 'La contraseña necesita al menos 7 caracteres, una mayúscula y un número.');
        });
    });

    it('Muestra error si la API de login falla', async () => {
        (api.post as jest.Mock).mockRejectedValue({
            response: { data: { message: 'Credenciales inválidas' } }
        });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'WrongPass');
        fireEvent.press(screen.getByText('ENTRAR'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('No se pudo iniciar sesión', 'Credenciales inválidas');
        });
    });

    it('Avisa de falta de conexión cuando la petición no obtiene respuesta del servidor', async () => {
        (api.post as jest.Mock).mockRejectedValue({ request: {} });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');
        fireEvent.press(screen.getByText('ENTRAR'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith(
                'No se pudo iniciar sesión',
                'No hay conexión con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.'
            );
        });
    });

    it('Muestra error si la API de registro falla', async () => {
        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(screen.getByText('REGISTRARSE'));
        (api.post as jest.Mock).mockRejectedValue({
            response: { data: { message: 'El usuario ya existe' } }
        });

        fireEvent.changeText(screen.getByPlaceholderText('Ej. Juan Pérez'), 'Juan');
        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'dup@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');
        fireEvent.press(screen.getByText('CREAR CUENTA'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('No se pudo crear la cuenta', 'El usuario ya existe');
        });
    });

    it('Muestra el campo de verificación OTP al registrarse exitosamente', async () => {
        (api.post as jest.Mock).mockResolvedValueOnce({
            status: 201,
            data: { requireVerification: true }
        });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(screen.getByText('REGISTRARSE'));
        fireEvent.changeText(screen.getByPlaceholderText('Ej. Juan Pérez'), 'Juan');
        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');

        fireEvent.press(screen.getByText('CREAR CUENTA'));

        await waitFor(() => {
            expect(screen.getByText('Código de Verificación')).toBeTruthy();
        });
    });

    it('Llama a verify-email tras meter código OTP', async () => {
        // mock register
        (api.post as jest.Mock).mockResolvedValueOnce({
            status: 201,
            data: { requireVerification: true }
        });

        render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(screen.getByText('REGISTRARSE'));
        fireEvent.changeText(screen.getByPlaceholderText('Ej. Juan Pérez'), 'Juan');
        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');
        fireEvent.press(screen.getByText('CREAR CUENTA'));

        await waitFor(() => {
            expect(screen.getByText('Código de Verificación')).toBeTruthy();
        });

        // mock verify
        (api.post as jest.Mock).mockResolvedValueOnce({
            data: { token: 'fake-token', user: { name: 'Juan' } }
        });

        fireEvent.changeText(screen.getByPlaceholderText('123456'), '123456');
        fireEvent.press(screen.getByText('VERIFICAR'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/verify-email', expect.objectContaining({
                email: 'test@test.com',
                code: '123456',
            }));
        }, { timeout: 3000 });
    });

    it('Pide el correo si se intenta recuperar contraseña sin email', async () => {
        render(<AuthProvider><LoginScreen /></AuthProvider>);
        fireEvent.press(screen.getByTestId('forgot-password-link'));
        await waitFor(() => expect(screen.getByText('Recuperar contraseña')).toBeTruthy());
        fireEvent.press(screen.getByTestId('forgot-password-send'));
        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Falta el correo', 'Introduce el correo de tu cuenta.');
        });
    });

    it('Restablece la contraseña con código válido e inicia sesión', async () => {
        render(<AuthProvider><LoginScreen /></AuthProvider>);
        await goToResetConfirm();

        (api.post as jest.Mock).mockResolvedValueOnce({ data: { token: 'tok', user: { name: 'Ana' } } });
        fireEvent.changeText(screen.getByTestId('reset-code-input'), '123456');
        fireEvent.changeText(screen.getByTestId('reset-new-password'), 'NewPass1');
        fireEvent.changeText(screen.getByTestId('reset-confirm-password'), 'NewPass1');
        fireEvent.press(screen.getByTestId('reset-password-submit'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/reset-password', expect.objectContaining({
                email: 'user@test.com',
                code: '123456',
                password: 'NewPass1',
            }));
        });
    });

    it('Valida que el código de restablecimiento tenga 6 dígitos', async () => {
        render(<AuthProvider><LoginScreen /></AuthProvider>);
        await goToResetConfirm();
        fireEvent.changeText(screen.getByTestId('reset-code-input'), '12');
        fireEvent.press(screen.getByTestId('reset-password-submit'));
        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Código incompleto', 'Introduce el código de 6 dígitos del correo.');
        });
    });

    it('Valida que las contraseñas de restablecimiento coincidan', async () => {
        render(<AuthProvider><LoginScreen /></AuthProvider>);
        await goToResetConfirm();
        fireEvent.changeText(screen.getByTestId('reset-code-input'), '123456');
        fireEvent.changeText(screen.getByTestId('reset-new-password'), 'NewPass1');
        fireEvent.changeText(screen.getByTestId('reset-confirm-password'), 'Otra1234');
        fireEvent.press(screen.getByTestId('reset-password-submit'));
        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('No coinciden', 'Las contraseñas no coinciden.');
        });
    });

    it('Verifica que el código OTP no sea demasiado corto', async () => {
        (api.post as jest.Mock).mockResolvedValueOnce({ status: 201, data: { requireVerification: true } });
        render(<AuthProvider><LoginScreen /></AuthProvider>);
        fireEvent.press(screen.getByText('REGISTRARSE'));
        fireEvent.changeText(screen.getByPlaceholderText('Ej. Juan Pérez'), 'Juan');
        fireEvent.changeText(screen.getByPlaceholderText('escalador@bulderland.com'), 'test@test.com');
        fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Password123');
        fireEvent.press(screen.getByText('CREAR CUENTA'));
        await waitFor(() => expect(screen.getByTestId('verification-input')).toBeTruthy());

        fireEvent.changeText(screen.getByTestId('verification-input'), '12');
        fireEvent.press(screen.getByTestId('verify-button'));
        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Falta el código', 'Introduce el código de verificación.');
        });
    });

    it('Inicia sesión con Google correctamente', async () => {
        (GoogleSignin.hasPlayServices as jest.Mock).mockResolvedValue(true);
        (GoogleSignin.signIn as jest.Mock).mockResolvedValue({ data: { idToken: 'google-token' } });
        (api.post as jest.Mock).mockResolvedValue({ data: { token: 'tok', user: { name: 'G User' } } });

        render(<AuthProvider><LoginScreen /></AuthProvider>);
        fireEvent.press(screen.getByTestId('google-signin-button'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/google-login', { idToken: 'google-token' });
        });
    });

    it('Maneja el error de Google cuando Play Services no está disponible', async () => {
        (GoogleSignin.hasPlayServices as jest.Mock).mockRejectedValue({ code: 'PLAY_SERVICES_NOT_AVAILABLE' });

        render(<AuthProvider><LoginScreen /></AuthProvider>);
        fireEvent.press(screen.getByTestId('google-signin-button'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('No disponible', 'Tu dispositivo no tiene Google Play Services, así que no podemos usar el acceso con Google.');
        });
    });
});
