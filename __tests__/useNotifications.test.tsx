import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNotifications } from '../src/hooks/useNotifications';
import { NotificationsProvider } from '../src/context/NotificationsContext';
import { notificationApi, Notification } from '../src/api/notificationApi';

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <NotificationsProvider>{children}</NotificationsProvider>
);

jest.mock('../src/api/notificationApi', () => ({
    notificationApi: {
        getNotifications: jest.fn(),
        markAsRead: jest.fn(),
        markAllAsRead: jest.fn(),
        deleteNotification: jest.fn(),
    },
}));

jest.mock('../src/context/AuthContext', () => ({
    useAuth: () => ({ token: 'tok-123', user: { id: 'user-1' } }),
}));

const api = notificationApi as jest.Mocked<typeof notificationApi>;

const sampleNotifs: Notification[] = [
    { _id: 'n1', user: 'user-1', type: 'plan_assigned', title: 'Plan', message: 'Nuevo plan', read: false, createdAt: '', updatedAt: '' },
    { _id: 'n2', user: 'user-1', type: 'system', title: 'Sistema', message: 'Aviso', read: true, createdAt: '', updatedAt: '' },
];

describe('useNotifications', () => {
    beforeEach(async () => {
        jest.clearAllMocks();
        await AsyncStorage.clear();
        api.getNotifications.mockResolvedValue({ success: true, count: 2, unreadCount: 1, data: sampleNotifs });
        api.markAsRead.mockResolvedValue({});
        api.markAllAsRead.mockResolvedValue({});
        api.deleteNotification.mockResolvedValue({});
    });

    it('carga las notificaciones del backend y calcula no leídas', async () => {
        const { result } = renderHook(() => useNotifications(), { wrapper });
        await waitFor(() => {
            expect(result.current.notifications).toHaveLength(2);
            expect(result.current.unreadCount).toBe(1);
        });
    });

    it('persiste las notificaciones en la caché por usuario', async () => {
        renderHook(() => useNotifications(), { wrapper });
        await waitFor(async () => {
            const cached = await AsyncStorage.getItem('notifications_cache_user-1');
            expect(cached).not.toBeNull();
            expect(JSON.parse(cached!)).toHaveLength(2);
        });
    });

    it('hidrata desde la caché al montar antes del fetch', async () => {
        await AsyncStorage.setItem('notifications_cache_user-1', JSON.stringify([sampleNotifs[0]]));
        const { result } = renderHook(() => useNotifications(), { wrapper });
        // Tras el fetch acaba con los 2 del backend
        await waitFor(() => {
            expect(result.current.notifications).toHaveLength(2);
        });
    });

    it('markAsRead marca como leída y baja el contador', async () => {
        const { result } = renderHook(() => useNotifications(), { wrapper });
        await waitFor(() => expect(result.current.notifications).toHaveLength(2));

        await act(async () => {
            await result.current.markAsRead('n1');
        });

        expect(api.markAsRead).toHaveBeenCalledWith('n1');
        expect(result.current.notifications.find(n => n._id === 'n1')?.read).toBe(true);
        expect(result.current.unreadCount).toBe(0);
    });

    it('markAllAsRead marca todas como leídas', async () => {
        const { result } = renderHook(() => useNotifications(), { wrapper });
        await waitFor(() => expect(result.current.notifications).toHaveLength(2));

        await act(async () => {
            await result.current.markAllAsRead();
        });

        expect(api.markAllAsRead).toHaveBeenCalled();
        expect(result.current.notifications.every(n => n.read)).toBe(true);
        expect(result.current.unreadCount).toBe(0);
    });

    it('deleteNotification elimina la notificación', async () => {
        const { result } = renderHook(() => useNotifications(), { wrapper });
        await waitFor(() => expect(result.current.notifications).toHaveLength(2));

        await act(async () => {
            await result.current.deleteNotification('n1');
        });

        expect(api.deleteNotification).toHaveBeenCalledWith('n1');
        expect(result.current.notifications.find(n => n._id === 'n1')).toBeUndefined();
    });
});
