import { useState, useEffect, useCallback } from 'react';
import { notificationApi, Notification } from '../api/notificationApi';
import { useAuth } from '../context/AuthContext';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { authState } = useAuth();

  const fetchNotifications = useCallback(async () => {
    if (!authState?.authenticated) return;
    
    try {
      setLoading(true);
      const response = await notificationApi.getNotifications();
      if (response.success) {
        setNotifications(response.data);
        setUnreadCount(response.unreadCount);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al cargar notificaciones');
    } finally {
      setLoading(false);
    }
  }, [authState?.authenticated]);

  useEffect(() => {
    fetchNotifications();
    // Optional: Add polling here if real-time isn't implemented via WebSockets
    const intervalId = setInterval(() => {
      fetchNotifications();
    }, 60000); // Check every minute

    return () => clearInterval(intervalId);
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await notificationApi.deleteNotification(id);
      setNotifications(prev => {
        const item = prev.find(n => n._id === id);
        if (item && !item.read) {
          setUnreadCount(count => Math.max(0, count - 1));
        }
        return prev.filter(n => n._id !== id);
      });
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
  };
}
