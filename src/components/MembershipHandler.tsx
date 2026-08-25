import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { setMembershipRequiredHandler } from '../api/axiosConfig';

/**
 * Cuando la API responde 403 con code 'NO_ACTIVE_MEMBERSHIP' (el usuario no tiene
 * abono activo en Bulderland), redirige a la pantalla informativa. No cierra
 * sesión: el usuario sigue autenticado, solo no tiene acceso al contenido.
 */
export default function MembershipHandler() {
  const { token } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    setMembershipRequiredHandler(async () => {
      if (!token) return;
      // Evita redirecciones repetidas si ya estamos en la pantalla.
      if (segments[0] === 'no-membership') return;
      router.replace('/no-membership');
    });
    return () => setMembershipRequiredHandler(null);
  }, [router, token, segments]);

  return null;
}
