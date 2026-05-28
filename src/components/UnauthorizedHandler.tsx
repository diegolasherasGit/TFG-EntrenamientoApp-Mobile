import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { setUnauthorizedHandler } from '../api/axiosConfig';

/**
 * Registra el logout automático cuando la API responde 401 (token expirado o inválido).
 */
export default function UnauthorizedHandler() {
  const { logout, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      if (!token) return;
      await logout();
      router.replace('/login');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout, router, token]);

  return null;
}
