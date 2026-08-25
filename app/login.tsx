import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../src/context/ToastContext';
import { Colors } from '../constants/theme';
import api from '../src/api/axiosConfig';
import { useAuth } from '../src/context/AuthContext';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Ionicons } from '@expo/vector-icons';

// Configuramos el cliente web de Google
try {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });
} catch (e) {
  if (__DEV__) console.warn("Google Sign-in no está disponible en este entorno.");
}

export default function LoginScreen() {
  const toast = useToast();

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

  const { login } = useAuth();

  const scrollViewRef = useRef<ScrollView>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const newPasswordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmPasswordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const scrollToInput = (inputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>) => {
    // Da tiempo a que el teclado empiece a abrirse antes de medir la posición.
    setTimeout(() => {
      if (!inputRef.current || !scrollViewRef.current) return;
      inputRef.current.measureLayout(
        scrollViewRef.current.getScrollableNode(),
        (_x: number, y: number) => {
          scrollViewRef.current?.scrollTo({ y: Math.max(y - 40, 0), animated: true });
        },
        () => { }
      );
    }, 50);
  };

  const signInWithGoogleNative = async () => {
    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      // v13+ devuelve { data: { idToken } }; mantenemos el fallback legacy a idToken top-level
      const res = userInfo as { data?: { idToken?: string | null }; idToken?: string | null };
      const token = res.data?.idToken || res.idToken;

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
        toast.info('Un momento', 'Ya estamos iniciando sesión, dame un segundo...');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        toast.error('No disponible', 'Tu dispositivo no tiene Google Play Services, así que no podemos usar el acceso con Google.');
      } else {
        toast.error('Error con Google', 'No hemos podido verificar tu cuenta de Google. Inténtalo de nuevo.');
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
          toast.error('No se pudo iniciar sesión', 'No hemos podido completar el inicio de sesión. Inténtalo de nuevo.');
          return;
        }
        await login(backendResponse.data.token, backendResponse.data.user);
      }
    } catch (error: any) {
      if (__DEV__) console.error(error);
      toast.error('No se pudo iniciar sesión', error?.response?.data?.message || 'No hemos podido iniciar sesión con Google. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    if (!email || !password || (isRegistering && !name)) {
      toast.error('Faltan datos', 'Completa todos los campos para continuar.');
      return;
    }

    if (isRegistering) {
      const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{7,}$/;
      if (!passwordRegex.test(password)) {
        toast.error('Contraseña débil', 'La contraseña necesita al menos 7 caracteres, una mayúscula y un número.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isRegistering) {
        const regResponse = await api.post('/users/register', { name, email, password, role: 'athlete' });
        if (regResponse.status === 201) {
          if (regResponse.data.requireVerification) {
            setRegisteredEmail(email);
            setIsVerifying(true);
            toast.success('Código enviado', 'Se ha enviado un código a tu correo. Revisa tu bandeja de entrada.');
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
            toast.error('No se pudo iniciar sesión', 'No hemos podido completar el inicio de sesión. Inténtalo de nuevo.');
            return;
          }
          await login(response.data.token, response.data.user);
        }
      }
    } catch (error: any) {
      if (__DEV__) console.error(error);
      toast.error(
        isRegistering ? 'No se pudo crear la cuenta' : 'No se pudo iniciar sesión',
        error?.response?.data?.message || 'No hemos podido iniciar sesión. Revisa tus datos e inténtalo de nuevo.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordRequest = async () => {
    if (!resetEmail.trim()) {
      toast.error('Falta el correo', 'Introduce el correo de tu cuenta.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/users/forgot-password', { email: resetEmail.trim() });
      toast.success('Correo enviado', res.data?.message || 'Revisa tu correo. Te hemos enviado un código de recuperación.');
      setResetStep('confirm');
      setEmail(resetEmail.trim());
    } catch (err: any) {
      toast.error('No se pudo enviar', err?.response?.data?.message || 'No se pudo enviar el correo. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{7,}$/;
    if (!resetCode.trim() || resetCode.length < 6) {
      toast.error('Código incompleto', 'Introduce el código de 6 dígitos del correo.');
      return;
    }
    if (!passwordRegex.test(newPassword)) {
      toast.error('Contraseña débil', 'La contraseña requiere: mín. 7 caracteres, una mayúscula y un número.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('No coinciden', 'Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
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
      toast.success('¡Listo!', res.data?.message || 'Contraseña actualizada. Ya puedes iniciar sesión.');
      setResetStep('idle');
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error('No se pudo restablecer', err?.response?.data?.message || 'Código incorrecto o expirado.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async () => {
    if (!verificationCode || verificationCode.length < 5) {
      toast.error('Falta el código', 'Introduce el código de verificación.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/users/verify-email', { email: registeredEmail, code: verificationCode });
      if (res.data && res.data.token) {
        await login(res.data.token, res.data.user);
      }
    } catch (err: any) {
      toast.error('Código incorrecto', err?.response?.data?.message || 'Código incorrecto o expirado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView ref={scrollViewRef} testID="login-screen" contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.headerContainer}>
          <Text style={styles.brandTitle}>BULDER<Text style={{ fontWeight: '400' }}>LAND</Text></Text>
          <Text testID="login-subtitle" style={styles.subtitle}>Plataforma de Entrenamiento</Text>
        </View>

        <View testID="login-form" style={styles.formContainer}>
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
                  placeholderTextColor={Colors.icon}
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
                style={[styles.demoButton, { marginTop: 16 }]}
                onPress={() => setResetStep('idle')}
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
                  placeholderTextColor={Colors.icon}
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
                    ref={newPasswordInputRef}
                    style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.icon}
                    secureTextEntry={!showNewPassword}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    onFocus={() => scrollToInput(newPasswordInputRef)}
                    testID="reset-new-password"
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNewPassword(!showNewPassword)}>
                    <Ionicons name={showNewPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors.icon} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirmar contraseña</Text>
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.icon}
                  secureTextEntry={!showNewPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => scrollToInput(confirmPasswordInputRef)}
                  testID="reset-confirm-password"
                />
              </View>
              <TouchableOpacity style={styles.loginButton} onPress={handleResetPassword} disabled={loading} testID="reset-password-submit">
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>GUARDAR CONTRASEÑA</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.demoButton, { marginTop: 16 }]}
                onPress={() => setResetStep('request')}
              >
                <Text style={styles.demoButtonText}>REENVIAR CÓDIGO</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.demoButton, { marginTop: 16 }]}
                onPress={() => setResetStep('idle')}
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
                  placeholderTextColor={Colors.icon}
                  keyboardType="number-pad"
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  maxLength={6}
                  testID="verification-input"
                />
                <Text style={{ fontSize: 12, color: Colors.icon, marginTop: 10, textAlign: 'center' }}>
                  Revisa en la consola de backend el enlace de Ethereal o tu email.
                </Text>
              </View>

              <TouchableOpacity style={styles.loginButton} onPress={handleVerification} disabled={loading} testID="verify-button">
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>VERIFICAR</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={[styles.demoButton, { marginTop: 15 }]} onPress={() => setIsVerifying(false)}>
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
                    placeholderTextColor={Colors.icon}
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
                  placeholder="escalador@bulderland.com"
                  placeholderTextColor={Colors.icon}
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
                    ref={passwordInputRef}
                    style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.icon}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => scrollToInput(passwordInputRef)}
                    testID="password-input"
                    accessibilityLabel="password-input"
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color={Colors.icon} />
                  </TouchableOpacity>
                </View>
                {!isRegistering && (
                  <TouchableOpacity
                    onPress={() => {
                      setResetStep('request');
                      setResetEmail(email);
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
                    testID="google-signin-button"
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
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
    color: Colors.link,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.text,
    marginTop: 8,
    fontWeight: '500',
  },
  formContainer: {
    backgroundColor: Colors.background,
    padding: 24,
    borderRadius: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  resetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  resetHint: {
    fontSize: 13,
    color: Colors.icon,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  forgotLink: {
    fontSize: 13,
    color: Colors.link,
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
    color: Colors.secondary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    height: 54,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.text,
  },
  loginButton: {
    height: 56,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: Colors.primary,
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
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.icon,
  },
  demoButton: {
    height: 50,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.accent,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  demoButtonText: {
    color: Colors.link,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  googleButton: {
    height: 54,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  googleButtonText: {
    color: Colors.text,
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
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
