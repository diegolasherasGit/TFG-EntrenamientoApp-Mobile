import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import NotificationsScreen from '../app/notifications';

jest.mock('expo-router', () => ({
    useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

const mockMarkAsRead = jest.fn();
const mockMarkAllAsRead = jest.fn();
const mockDelete = jest.fn();
let mockState: any;

jest.mock('../src/hooks/useNotifications', () => ({
    useNotifications: () => mockState,
}));

const baseNotifs = [
    { _id: 'n1', type: 'plan_assigned', title: 'Nuevo plan', message: 'Te asignaron un plan', read: false, createdAt: new Date().toISOString() },
    { _id: 'n2', type: 'system', title: 'Aviso', message: 'Mensaje del sistema', read: true, createdAt: new Date().toISOString() },
];

describe('NotificationsScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockState = {
            notifications: baseNotifs,
            loading: false,
            error: null,
            refresh: jest.fn(),
            markAsRead: mockMarkAsRead,
            markAllAsRead: mockMarkAllAsRead,
            deleteNotification: mockDelete,
        };
    });

    it('renderiza la lista de notificaciones', () => {
        const { getByText } = render(<NotificationsScreen />);
        expect(getByText('Nuevo plan')).toBeTruthy();
        expect(getByText('Te asignaron un plan')).toBeTruthy();
        expect(getByText('Aviso')).toBeTruthy();
    });

    it('marca todas como leídas al abrir si hay no leídas', () => {
        render(<NotificationsScreen />);
        expect(mockMarkAllAsRead).toHaveBeenCalled();
    });

    it('muestra estado vacío cuando no hay notificaciones', () => {
        mockState.notifications = [];
        const { getByText } = render(<NotificationsScreen />);
        expect(getByText('No tienes notificaciones')).toBeTruthy();
    });

    it('muestra el error y permite reintentar', () => {
        mockState.notifications = [];
        mockState.error = 'Error de red';
        const { getByText } = render(<NotificationsScreen />);
        expect(getByText('Error de red')).toBeTruthy();
        fireEvent.press(getByText('Reintentar'));
        expect(mockState.refresh).toHaveBeenCalled();
    });

    it('marca como leída al pulsar una notificación no leída', () => {
        const { getByTestId } = render(<NotificationsScreen />);
        fireEvent.press(getByTestId('notification-item-n1'));
        expect(mockMarkAsRead).toHaveBeenCalledWith('n1');
    });

    it('pide confirmación antes de eliminar una notificación', async () => {
        const spyAlert = jest.spyOn(Alert, 'alert');
        const { getByTestId } = render(<NotificationsScreen />);
        fireEvent.press(getByTestId('notification-delete-n1'));
        expect(spyAlert).toHaveBeenCalled();
        // Ejecutar el botón "Eliminar" del diálogo de confirmación
        const buttons = spyAlert.mock.calls[0][2] as any[];
        buttons[1].onPress();
        await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('n1'));
        spyAlert.mockRestore();
    });
});
