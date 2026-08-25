import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import NoMembershipScreen from '../app/no-membership';
import api from '../src/api/axiosConfig';

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    post: jest.fn(),
}));

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({ logout: jest.fn() }),
}));

describe('NoMembershipScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Solicita la activación enviando el DNI y pasa a estado pendiente', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { membership: { status: 'none' } } });
        (api.post as jest.Mock).mockResolvedValue({ data: { membership: { status: 'pending' } } });

        const { getByTestId, getByText } = render(<NoMembershipScreen />);

        await waitFor(() => expect(getByText('Sin abono activo')).toBeTruthy());

        fireEvent.changeText(getByTestId('no-membership-dni'), '12345678Z');
        fireEvent.press(getByTestId('no-membership-request'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/users/membership/request', { dni: '12345678Z' });
            // Tras solicitar, la pantalla muestra el estado en revisión
            expect(getByText('Solicitud en revisión')).toBeTruthy();
        });
    });

    it('No envía la solicitud si el DNI tiene una letra de control inválida', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { membership: { status: 'none' } } });

        const { getByTestId, getByText } = render(<NoMembershipScreen />);
        await waitFor(() => expect(getByText('Sin abono activo')).toBeTruthy());

        fireEvent.changeText(getByTestId('no-membership-dni'), '12345678A');
        fireEvent.press(getByTestId('no-membership-request'));

        expect(api.post).not.toHaveBeenCalled();
    });

    it('Si ya hay solicitud pendiente, muestra el estado en revisión directamente', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { membership: { status: 'pending' } } });

        const { getByText, queryByTestId } = render(<NoMembershipScreen />);

        await waitFor(() => expect(getByText('Solicitud en revisión')).toBeTruthy());
        expect(queryByTestId('no-membership-request')).toBeNull();
    });

    it('Si el abono está activo, entra solo a la app sin pulsar nada', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { membership: { status: 'active' }, active: true } });

        render(<NoMembershipScreen />);

        await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    });
});
