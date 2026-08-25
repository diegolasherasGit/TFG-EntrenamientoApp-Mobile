import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationApi, Notification } from '../api/notificationApi';
import { useAuth } from './AuthContext';
import { getUserId } from '../types/user';

// Prefijo de la caché local. La clave incluye el id de usuario para que las
// notificaciones de un usuario nunca se mezclen con las de otro al cambiar de sesión.
const CACHE_PREFIX = 'notifications_cache_';

export interface NotificationsApi {
    notifications: Notification[];
    unreadCount: number;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteNotification: (id: string) => Promise<void>;
}

// Fallback sin NotificationsProvider montado (p. ej. en tests unitarios que no
// lo necesitan): no hace nada, evita que el consumidor explote.
const noopFallback: NotificationsApi = {
    notifications: [],
    unreadCount: 0,
    loading: false,
    error: null,
    refresh: async () => {},
    markAsRead: async () => {},
    markAllAsRead: async () => {},
    deleteNotification: async () => {},
};

const NotificationsContext = createContext<NotificationsApi>(noopFallback);

/**
 * Estado compartido de notificaciones. Antes cada consumidor (la campana del
 * header y la pantalla de notificaciones) llamaba a su propio hook con estado
 * independiente: marcar como leída en la pantalla no se reflejaba en la
 * campana (que sigue montada detrás, al ser un modal) hasta su siguiente
 * sondeo, hasta 60s después. Con un único Provider en la raíz, todos los
 * consumidores comparten el mismo estado y se actualizan al instante.
 */
export const NotificationsProvider = ({ children }: { children: React.ReactNode }) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { token, user } = useAuth();
    const userId = getUserId(user);
    const cacheKey = userId ? `${CACHE_PREFIX}${userId}` : null;
    // Marca si ya llegaron datos del backend, para que la hidratación de caché
    // (asíncrona) no pise unos datos más frescos si resuelve más tarde.
    const hasServerData = useRef(false);

    // Guarda la lista en la caché local (best-effort: el backend es la fuente de verdad).
    const persist = useCallback((items: Notification[]) => {
        if (!cacheKey) return;
        AsyncStorage.setItem(cacheKey, JSON.stringify(items)).catch(() => {
            /* la caché es opcional; si falla, seguimos con los datos del backend */
        });
    }, [cacheKey]);

    // Hidrata desde la caché al montar o al cambiar de usuario, para mostrar las
    // últimas notificaciones al instante sin esperar a la red.
    useEffect(() => {
        let cancelled = false;
        if (!cacheKey) {
            setNotifications([]);
            setUnreadCount(0);
            return;
        }
        AsyncStorage.getItem(cacheKey)
            .then((raw: string | null) => {
                // Si el backend ya respondió, no pisamos sus datos con la caché
                if (cancelled || !raw || hasServerData.current) return;
                const cached: Notification[] = JSON.parse(raw);
                setNotifications(cached);
                setUnreadCount(cached.filter(n => !n.read).length);
            })
            .catch(() => {
                /* caché corrupta o ausente: el fetch posterior repuebla el estado */
            });
        return () => { cancelled = true; };
    }, [cacheKey]);

    const fetchNotifications = useCallback(async () => {
        if (!token) return;

        try {
            setLoading(true);
            const response = await notificationApi.getNotifications();
            if (response.success) {
                hasServerData.current = true;
                setNotifications(response.data);
                setUnreadCount(response.unreadCount);
                persist(response.data);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'No hemos podido cargar tus notificaciones. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    }, [token, persist]);

    useEffect(() => {
        fetchNotifications();
        // Polling de respaldo por si el tiempo real (WebSockets) no está disponible
        const intervalId = setInterval(() => {
            fetchNotifications();
        }, 60000); // Cada minuto

        return () => clearInterval(intervalId);
    }, [fetchNotifications]);

    const markAsRead = useCallback(async (id: string) => {
        try {
            await notificationApi.markAsRead(id);
            setNotifications(prev => {
                const next = prev.map(n => n._id === id ? { ...n, read: true } : n);
                persist(next);
                return next;
            });
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error('Error marking as read:', err);
        }
    }, [persist]);

    const markAllAsRead = useCallback(async () => {
        try {
            await notificationApi.markAllAsRead();
            setNotifications(prev => {
                const next = prev.map(n => ({ ...n, read: true }));
                persist(next);
                return next;
            });
            setUnreadCount(0);
        } catch (err) {
            console.error('Error marking all as read:', err);
        }
    }, [persist]);

    const deleteNotification = useCallback(async (id: string) => {
        try {
            await notificationApi.deleteNotification(id);
            setNotifications(prev => {
                const item = prev.find(n => n._id === id);
                if (item && !item.read) {
                    setUnreadCount(count => Math.max(0, count - 1));
                }
                const next = prev.filter(n => n._id !== id);
                persist(next);
                return next;
            });
        } catch (err) {
            console.error('Error deleting notification:', err);
        }
    }, [persist]);

    const value: NotificationsApi = {
        notifications,
        unreadCount,
        loading,
        error,
        refresh: fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
    };

    return (
        <NotificationsContext.Provider value={value}>
            {children}
        </NotificationsContext.Provider>
    );
};

export const useNotifications = (): NotificationsApi => useContext(NotificationsContext);
