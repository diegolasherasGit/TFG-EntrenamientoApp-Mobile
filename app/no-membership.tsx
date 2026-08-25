import React, { useEffect, useState } from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, AppState } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../constants/theme';
import { useAuth } from '../src/context/AuthContext';
import { useToast } from '../src/context/ToastContext';
import api from '../src/api/axiosConfig';

// Valida un DNI/NIE español (8 dígitos + letra de control). Espejo de la
// validación del backend, para dar feedback inmediato antes de enviar.
const CONTROL_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const NIE_PREFIX: Record<string, string> = { X: '0', Y: '1', Z: '2' };
const normalizeDni = (v: string) => v.toUpperCase().replace(/[\s-]/g, '');
const isValidDni = (value: string) => {
  const dni = normalizeDni(value).replace(/^[XYZ]/, (m) => NIE_PREFIX[m]);
  const match = dni.match(/^(\d{8})([A-Z])$/);
  if (!match) return false;
  return CONTROL_LETTERS[parseInt(match[1], 10) % 23] === match[2];
};

/**
 * Pantalla mostrada cuando un escalador/a intenta acceder al contenido sin un abono
 * activo (la API responde 403 NO_ACTIVE_MEMBERSHIP). Permite solicitar la
 * activación aportando una referencia (código de recepción, DNI, recibo...) para
 * que el admin confirme que es quien pagó. No cierra sesión.
 */
export default function NoMembershipScreen() {
  const c = Colors;
  const router = useRouter();
  const { logout } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string>('none');
  const [dni, setDni] = useState('');

  const fetchStatus = async () => {
    try {
      const res = await api.get('/users/membership');
      // `active` es el acceso EFECTIVO (contempla caducidad); el status crudo solo
      // decide qué pantalla mostrar. En cuanto haya acceso entramos solos, sin que
      // el escalador/a pulse nada (ni esperando la activación ni al volver a la app).
      if (res?.data?.active) {
        router.replace('/(tabs)');
        return;
      }
      setStatus(res?.data?.membership?.status ?? 'none');
    } catch {
      // Error transitorio (red, 429...): NO cambiamos el estado mostrado, solo
      // dejamos de cargar; el siguiente sondeo o el push corregirán la pantalla.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Sondea cada 20 s para detectar la activación sin que el usuario toque nada.
    // Se corta a los 10 min para no sondear indefinidamente: a partir de ahí el
    // push "Abono activado" y el volver a primer plano siguen reactivando la entrada.
    const interval = setInterval(fetchStatus, 20000);
    const stop = setTimeout(() => clearInterval(interval), 10 * 60 * 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchStatus();
    });
    return () => {
      clearInterval(interval);
      clearTimeout(stop);
      sub.remove();
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleRequest = async () => {
    if (!isValidDni(dni)) {
      toast.error('DNI no válido', 'Revisa los 8 dígitos y la letra de tu DNI/NIE.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/users/membership/request', { dni: normalizeDni(dni) });
      setStatus('pending');
      toast.success('Solicitud enviada', 'Un administrador revisará tu abono en breve.');
    } catch (error: any) {
      toast.error('No se pudo enviar', error.response?.data?.message || 'Inténtalo de nuevo en un momento.');
    } finally {
      setSubmitting(false);
    }
  };

  const isPending = status === 'pending';

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Ionicons
        name={isPending ? 'hourglass-outline' : 'lock-closed-outline'}
        size={72}
        color={c.accent}
        style={styles.icon}
      />

      {loading ? (
        <ActivityIndicator size="large" color={c.primary} />
      ) : isPending ? (
        <>
          <Text style={[styles.title, { color: c.text }]}>Solicitud en revisión</Text>
          <Text style={[styles.body, { color: c.icon }]}>
            Ya hemos recibido tu solicitud de abono. Un administrador de Bulderland la revisará
            y activará tu acceso. Entrarás automáticamente en cuanto esté activo.
          </Text>
          <ActivityIndicator size="small" color={c.primary} />
        </>
      ) : (
        <>
          <Text style={[styles.title, { color: c.text }]}>Sin abono activo</Text>
          <Text style={[styles.body, { color: c.icon }]}>
            Para acceder a tus entrenamientos necesitas un abono activo en Bulderland.
            Si ya lo has contratado en recepción, introduce tu DNI y un administrador
            verificará tu abono.
          </Text>

          <TextInput
            testID="no-membership-dni"
            style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.surface }]}
            placeholder="DNI / NIE (con letra)"
            placeholderTextColor={c.icon}
            value={dni}
            onChangeText={setDni}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={9}
            editable={!submitting}
          />

          <TouchableOpacity
            testID="no-membership-request"
            style={[styles.primaryButton, { backgroundColor: c.primary }, submitting && { opacity: 0.6 }]}
            onPress={handleRequest}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="paper-plane-outline" size={18} color="#fff" />
                <Text style={styles.primaryButtonText}>Solicitar activación</Text>
              </>
            )}
          </TouchableOpacity>
        </>
      )}

      <TouchableOpacity testID="no-membership-logout" style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={24} color="#f44336" />
        <Text style={styles.logoutText}>Cerrar sesión</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignSelf: 'stretch',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.2)',
    marginTop: 28,
  },
  logoutText: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#f44336',
  },
});
