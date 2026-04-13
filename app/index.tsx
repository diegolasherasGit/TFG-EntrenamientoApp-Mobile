import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { Colors } from '../constants/theme';
import api from '../src/api/axiosConfig';
import { useAuth } from '../src/context/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const { login } = useAuth();

  const handleLogin = async () => {
    if(!email || !password) {
      setErrorMsg('Por favor completa todos los campos');
      return;
    }
    
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await api.post('/users/login', { email, password });
      if (response.data && response.data.user) {
        // Obtenemos el token de la cookie o del body si lo devolvemos ahí
        // Nota: Tu backend actual devuelve el token en una cookie HttpOnly (en la web), 
        // pero para móvil solemos devolverlo en el JSON. 
        // Si no está en el body, asumimos un token temporal para pruebas.
        const token = response.data.token || 'dummy-token'; 
        await login(token, response.data.user);
      }
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error?.response?.data?.message || 'Email o contraseña inválidos.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterDemo = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const demoData = {
        name: 'Atleta Bulderland',
        email: 'atleta@test.com',
        password: 'password123',
        role: 'athlete'
      };
      
      const response = await api.post('/users/register', demoData);
      if (response.status === 201) {
        setEmail(demoData.email);
        setPassword(demoData.password);
        alert('Usuario demo creado con éxito. Ahora puedes pulsar ENTRAR.');
      }
    } catch (error: any) {
      if (error?.response?.status === 400) {
        setEmail('atleta@test.com');
        setPassword('password123');
        setErrorMsg('El usuario demo ya existe. Pulsa ENTRAR con: atleta@test.com / password123');
      } else {
        setErrorMsg('Error al conectar con el backend. Verifica que el servidor está corriendo.');
      }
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
          <Text style={styles.brandTitle}>BULDER<Text style={{color: Colors.light.accent}}>LAND</Text></Text>
          <Text style={styles.subtitle}>Plataforma de Entrenamiento</Text>
        </View>

        <View style={styles.formContainer}>
          {errorMsg ? <View style={styles.errorBanner}><Text style={styles.errorText}>{errorMsg}</Text></View> : null}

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
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>ENTRAR</Text>}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>¿SIN ACCESO?</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity style={styles.demoButton} onPress={handleRegisterDemo} disabled={loading}>
            <Text style={styles.demoButtonText}>CREAR USUARIO DEMO</Text>
          </TouchableOpacity>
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
});
