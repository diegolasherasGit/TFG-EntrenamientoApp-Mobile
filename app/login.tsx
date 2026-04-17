import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../constants/theme';
import api from '../src/api/axiosConfig';
import { useAuth } from '../src/context/AuthContext';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Ionicons } from '@expo/vector-icons';

// Configuramos el cliente web de Google (necesario incluso en apps nativas de Android/iOS para obtener el idToken)
try {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });
} catch (e) {
  console.warn("Google Sign-in no está disponible en este entorno (probablemente falta el módulo nativo).");
}

export default function LoginScreen() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { login } = useAuth();

  const signInWithGoogleNative = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      // Dependiendo de la versión de la librería, el token puede venir en la raíz o en .data
      const token = (userInfo as any).data?.idToken || (userInfo as any).idToken;

      if (token) {
        handleGoogleLogin(token);
      } else {
        setLoading(false);
        setErrorMsg('No se ha podido obtener el token de Google.');
      }
    } catch (error: any) {
      setLoading(false);
      console.error("Google Auth Error:", error);
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // Operación cancelada por el usuario, no mostramos error
      } else if (error.code === statusCodes.IN_PROGRESS) {
        setErrorMsg('El inicio de sesión ya está en proceso...');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setErrorMsg('Google Play Services no está disponible en este dispositivo.');
      } else {
        setErrorMsg('No se pudo verificar la cuenta de Google con la aplicación nativa.');
      }
    }
  };

  const handleGoogleLogin = async (idToken: string | undefined) => {
    if (!idToken) return;

    setLoading(true);
    try {
      // Enviar el idToken a nuestro Backend para verificación segura
      const backendResponse = await api.post('/users/google-login', {
        idToken: idToken,
      });

      if (backendResponse.data && backendResponse.data.user) {
        const token = backendResponse.data.token || 'dummy-google-token';
        await login(token, backendResponse.data.user);
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', 'No se pudo iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    if (!email || !password || (isRegistering && !name)) {
      setErrorMsg('Por favor completa todos los campos para continuar.');
      return;
    }

    if (isRegistering) {
      const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{7,}$/;
      if (!passwordRegex.test(password)) {
        setErrorMsg('La contraseña requiere: mín. 7 caracteres, una mayúscula y un número.');
        return;
      }
    }

    setLoading(true);
    setErrorMsg('');
    try {
      if (isRegistering) {
        // First register
        const regResponse = await api.post('/users/register', { name, email, password, role: 'athlete' });
        if (regResponse.status === 201) {
          // Then directly login
          const logResponse = await api.post('/users/login', { email, password });
          if (logResponse.data && logResponse.data.user) {
            const token = logResponse.data.token || 'dummy-token';
            await login(token, logResponse.data.user);
          }
        }
      } else {
        const response = await api.post('/users/login', { email, password });
        if (response.data && response.data.user) {
          const token = response.data.token || 'dummy-token';
          await login(token, response.data.user);
        }
      }
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error?.response?.data?.message || 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.headerContainer}>
          <Text style={styles.brandTitle}>BULDER<Text style={{ color: Colors.light.accent }}>LAND</Text></Text>
          <Text style={styles.subtitle}>Plataforma de Entrenamiento</Text>
        </View>

        <View style={styles.formContainer}>
          {errorMsg ? <View style={styles.errorBanner}><Text style={styles.errorText}>{errorMsg}</Text></View> : null}

          {isRegistering && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre completo</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Juan Pérez"
                placeholderTextColor="#999"
                autoCapitalize="words"
                value={name}
                onChangeText={setName}
              />
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Correo Electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="atleta@bulderland.com"
              placeholderTextColor="#999"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contraseña</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                placeholder="••••••••"
                placeholderTextColor="#999"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#999" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.loginButton} onPress={handleAuth} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>{isRegistering ? 'CREAR CUENTA' : 'ENTRAR'}</Text>}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>{isRegistering ? '¿YA TIENES CUENTA?' : '¿SIN ACCESO?'}</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity
            style={styles.demoButton}
            onPress={() => {
              setIsRegistering(!isRegistering);
              setErrorMsg('');
            }}
            disabled={loading}
          >
            <Text style={styles.demoButtonText}>{isRegistering ? 'INICIAR SESIÓN' : 'REGISTRARSE'}</Text>
          </TouchableOpacity>

          {!isRegistering && (
            <>
              <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>O TAMBIÉN</Text>
                <View style={styles.line} />
              </View>

              <TouchableOpacity
                style={styles.googleButton}
                onPress={signInWithGoogleNative}
                disabled={loading}
              >
                <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
                <Text style={styles.googleButtonText}>CONTINUAR CON GOOGLE</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.surface,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  brandTitle: {
    fontSize: 42,
    fontWeight: '800',
    color: Colors.light.primary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.text,
    marginTop: 8,
    fontWeight: '500',
  },
  formContainer: {
    backgroundColor: Colors.light.background,
    padding: 24,
    borderRadius: 20,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  errorBanner: {
    backgroundColor: '#ffebee',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f44336',
  },
  errorText: {
    color: '#c62828',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.secondary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    height: 54,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.light.text,
  },
  loginButton: {
    height: 56,
    backgroundColor: Colors.light.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#eee',
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 12,
    fontWeight: '700',
    color: '#bbb',
  },
  demoButton: {
    height: 50,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: Colors.light.accent,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  demoButtonText: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  googleButton: {
    height: 54,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  googleButtonText: {
    color: '#444',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeBtn: {
    height: 54, // Match input height
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderLeftWidth: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
