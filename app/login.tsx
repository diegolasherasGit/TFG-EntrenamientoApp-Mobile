import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../constants/theme';
import api from '../src/api/axiosConfig';
import { useAuth } from '../src/context/AuthContext';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/context/ThemeContext';

// Configuramos el cliente web de Google
try {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });
} catch (e) {
  if (__DEV__) console.warn("Google Sign-in no está disponible en este entorno.");
}

export default function LoginScreen() {
  const { activeTheme } = useAppTheme();
  const styles = getStyles(activeTheme);

  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resetStep, setResetStep] = useState<'idle' | 'request' | 'confirm'>('idle');
  const [verificationCode, setVerificationCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login } = useAuth();

  const signInWithGoogleNative = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const token = (userInfo as any).data?.idToken || (userInfo as any).idToken;

      if (token) {
        handleGoogleLogin(token);
      } else {
        setLoading(false);
        // Falla silenciosamente si el usuario cierra el modal sin seleccionar cuenta
        if (__DEV__) console.warn('Google Sign-In: no se recibió idToken (posible cancelación del usuario).');
      }
    } catch (error: any) {
      setLoading(false);
      if (__DEV__) console.error("Google Auth Error:", error);
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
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
      const backendResponse = await api.post('/users/google-login', {
        idToken: idToken,
      });

      if (backendResponse.data && backendResponse.data.user) {
        if (!backendResponse.data.token) {
          setErrorMsg('Error de autenticación: no se recibió token del servidor.');
          return;
        }
        await login(backendResponse.data.token, backendResponse.data.user);
      }
    } catch (error: any) {
      if (__DEV__) console.error(error);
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
        const regResponse = await api.post('/users/register', { name, email, password, role: 'athlete' });
        if (regResponse.status === 201) {
          if (regResponse.data.requireVerification) {
            setRegisteredEmail(email);
            setIsVerifying(true);
            setErrorMsg('Se ha enviado un código a tu correo. Revisa tu bandeja de entrada.');
          } else {
            // Fallback
            const logResponse = await api.post('/users/login', { email, password });
            await login(logResponse.data.token, logResponse.data.user);
          }
        }
      } else {
        const response = await api.post('/users/login', { email, password });
        if (response.data && response.data.user) {
          if (!response.data.token) {
            setErrorMsg('Error de autenticación: no se recibió token del servidor.');
            return;
          }
          await login(response.data.token, response.data.user);
        }
      }
    } catch (error: any) {
      if (__DEV__) console.error(error);
      setErrorMsg(error?.response?.data?.message || 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordRequest = async () => {
    if (!resetEmail.trim()) {
      setErrorMsg('Introduce el correo de tu cuenta.');
      setSuccessMsg('');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/users/forgot-password', { email: resetEmail.trim() });
      setSuccessMsg(res.data?.message || 'Revisa tu correo. Te hemos enviado un código de recuperación.');
      setResetStep('confirm');
      setEmail(resetEmail.trim());
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'No se pudo enviar el correo. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{7,}$/;
    if (!resetCode.trim() || resetCode.length < 6) {
      setErrorMsg('Introduce el código de 6 dígitos del correo.');
      setSuccessMsg('');
      return;
    }
    if (!passwordRegex.test(newPassword)) {
      setErrorMsg('La contraseña requiere: mín. 7 caracteres, una mayúscula y un número.');
      setSuccessMsg('');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      setSuccessMsg('');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/users/reset-password', {
        email: resetEmail.trim() || email.trim(),
        code: resetCode.trim(),
        password: newPassword,
      });
      if (res.data?.token && res.data?.user) {
        await login(res.data.token, res.data.user);
        return;
      }
      setSuccessMsg(res.data?.message || 'Contraseña actualizada. Ya puedes iniciar sesión.');
      setResetStep('idle');
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Código incorrecto o expirado.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async () => {
    if (!verificationCode || verificationCode.length < 5) {
      setErrorMsg('Introduce el código de verificación.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.post('/users/verify-email', { email: registeredEmail, code: verificationCode });
      if (res.data && res.data.token) {
        await login(res.data.token, res.data.user);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Código incorrecto o expirado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView testID="login-screen" contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.headerContainer}>
          <Text style={styles.brandTitle}>BULDER<Text style={{ color: Colors[activeTheme].accent }}>LAND</Text></Text>
          <Text testID="login-subtitle" style={styles.subtitle}>Plataforma de Entrenamiento</Text>
        </View>

        <View testID="login-form" style={styles.formContainer}>
          {errorMsg ? <View style={styles.errorBanner}><Text testID="login-error" style={styles.errorText}>{errorMsg}</Text></View> : null}
          {successMsg ? <View style={styles.successBanner}><Text style={styles.successText}>{successMsg}</Text></View> : null}

          {resetStep === 'request' ? (
            <>
              <Text style={styles.resetTitle}>Recuperar contraseña</Text>
              <Text style={styles.resetHint}>
                Te enviaremos un código de 6 dígitos a tu correo para elegir una nueva contraseña.
              </Text>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Correo de tu cuenta</Text>
                <TextInput
                  style={styles.input}
                  placeholder="tu@email.com"
                  placeholderTextColor={Colors[activeTheme].icon}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  testID="forgot-email-input"
                />
              </View>
              <TouchableOpacity
                style={styles.loginButton}
                onPress={handleForgotPasswordRequest}
                disabled={loading}
                testID="forgot-password-send"
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>ENVIAR CÓDIGO</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => {
                  setResetStep('idle');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
              >
                <Text style={styles.demoButtonText}>VOLVER AL LOGIN</Text>
              </TouchableOpacity>
            </>
          ) : resetStep === 'confirm' ? (
            <>
              <Text style={styles.resetTitle} testID="reset-password-title">Restablecer contraseña</Text>
              <Text style={styles.resetHint}>
                Código enviado a {resetEmail || email}. Revisa también la carpeta de spam.
              </Text>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Código del correo</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor={Colors[activeTheme].icon}
                  keyboardType="number-pad"
                  value={resetCode}
                  onChangeText={setResetCode}
                  maxLength={6}
                  testID="reset-code-input"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nueva contraseña</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                    placeholder="••••••••"
                    placeholderTextColor={Colors[activeTheme].icon}
                    secureTextEntry={!showNewPassword}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    testID="reset-new-password"
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNewPassword(!showNewPassword)}>
                    <Ionicons name={showNewPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors[activeTheme].icon} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirmar contraseña</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={Colors[activeTheme].icon}
                  secureTextEntry={!showNewPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  testID="reset-confirm-password"
                />
              </View>
              <TouchableOpacity style={styles.loginButton} onPress={handleResetPassword} disabled={loading} testID="reset-password-submit">
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>GUARDAR CONTRASEÑA</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => {
                  setResetStep('request');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
              >
                <Text style={styles.demoButtonText}>REENVIAR CÓDIGO</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.demoButton, { marginTop: 8 }]}
                onPress={() => {
                  setResetStep('idle');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
              >
                <Text style={styles.demoButtonText}>VOLVER AL LOGIN</Text>
              </TouchableOpacity>
            </>
          ) : isVerifying ? (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Código de Verificación</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor={Colors[activeTheme].icon}
                  keyboardType="number-pad"
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  maxLength={6}
                  testID="verification-input"
                />
                <Text style={{ fontSize: 12, color: Colors[activeTheme].icon, marginTop: 10, textAlign: 'center' }}>
                  Revisa en la consola de backend el enlace de Ethereal o tu email.
                </Text>
              </View>

              <TouchableOpacity style={styles.loginButton} onPress={handleVerification} disabled={loading} testID="verify-button">
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>VERIFICAR</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={styles.demoButton} onPress={() => setIsVerifying(false)} style={{ marginTop: 15 }}>
                <Text style={styles.demoButtonText}>VOLVER AL REGISTRO</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {isRegistering && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Nombre completo</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Juan Pérez"
                    placeholderTextColor={Colors[activeTheme].icon}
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
                  placeholderTextColor={Colors[activeTheme].icon}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  testID="email-input"
                  accessibilityLabel="email-input"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Contraseña</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                    placeholder="••••••••"
                    placeholderTextColor={Colors[activeTheme].icon}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    testID="password-input"
                    accessibilityLabel="password-input"
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color={Colors[activeTheme].icon} />
                  </TouchableOpacity>
                </View>
                {!isRegistering && (
                  <TouchableOpacity
                    onPress={() => {
                      setResetStep('request');
                      setResetEmail(email);
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    testID="forgot-password-link"
                  >
                    <Text style={styles.forgotLink}>¿Olvidaste tu contraseña?</Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity style={styles.loginButton} onPress={handleAuth} disabled={loading} testID="login-button" accessibilityLabel="login-button">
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
                  setSuccessMsg('');
                  setResetStep('idle');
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
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme: 'light' | 'dark') => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors[theme].surface,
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
    color: Colors[theme].primary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: Colors[theme].text,
    marginTop: 8,
    fontWeight: '500',
  },
  formContainer: {
    backgroundColor: Colors[theme].background,
    padding: 24,
    borderRadius: 20,
    shadowColor: Colors[theme].primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  errorBanner: {
    backgroundColor: theme === 'dark' ? 'rgba(244,67,54,0.15)' : '#ffebee',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f44336',
  },
  errorText: {
    color: theme === 'dark' ? '#ef9a9a' : '#c62828',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  successBanner: {
    backgroundColor: theme === 'dark' ? 'rgba(76,175,80,0.15)' : '#e8f5e9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4caf50',
  },
  successText: {
    color: theme === 'dark' ? '#a5d6a7' : '#2e7d32',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  resetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors[theme].text,
    marginBottom: 8,
    textAlign: 'center',
  },
  resetHint: {
    fontSize: 13,
    color: Colors[theme].icon,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  forgotLink: {
    fontSize: 13,
    color: Colors[theme].primary,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'right',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors[theme].secondary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    height: 54,
    backgroundColor: Colors[theme].surface,
    borderWidth: 1,
    borderColor: Colors[theme].border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors[theme].text,
  },
  loginButton: {
    height: 56,
    backgroundColor: Colors[theme].primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: Colors[theme].primary,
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
    backgroundColor: Colors[theme].border,
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 12,
    fontWeight: '700',
    color: Colors[theme].icon,
  },
  demoButton: {
    height: 50,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: Colors[theme].accent,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  demoButtonText: {
    color: Colors[theme].primary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  googleButton: {
    height: 54,
    backgroundColor: Colors[theme].background,
    borderWidth: 1,
    borderColor: Colors[theme].border,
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
    color: Colors[theme].text,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeBtn: {
    height: 54,
    backgroundColor: Colors[theme].surface,
    borderWidth: 1,
    borderColor: Colors[theme].border,
    borderLeftWidth: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
