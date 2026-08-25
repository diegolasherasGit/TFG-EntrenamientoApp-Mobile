import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import NotificationBell from '../src/components/NotificationBell';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush }),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => 'Icon',
}));

let mockUnread = 0;
jest.mock('../src/hooks/useNotifications', () => ({
    useNotifications: () => ({ unreadCount: mockUnread }),
}));

describe('NotificationBell', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUnread = 0;
    });

    it('no muestra badge si no hay no leídas', () => {
        const { queryByText } = render(<NotificationBell color="#000" />);
        expect(queryByText(/\d/)).toBeNull();
    });

    it('muestra el contador de no leídas', () => {
        mockUnread = 3;
        const { getByText } = render(<NotificationBell color="#000" />);
        expect(getByText('3')).toBeTruthy();
    });

    it('muestra 99+ cuando hay más de 99', () => {
        mockUnread = 150;
        const { getByText } = render(<NotificationBell color="#000" />);
        expect(getByText('99+')).toBeTruthy();
    });

    it('navega a notificaciones al pulsar', () => {
        const { getByTestId } = render(<NotificationBell color="#000" />);
        fireEvent.press(getByTestId('notification-bell'));
        expect(mockPush).toHaveBeenCalledWith('/notifications');
    });
});
