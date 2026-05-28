import React, { createContext, useState, useEffect, useContext } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { User } from '../types/user';
import { normalizeUser } from '../types/user';

const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  deleteItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

interface AuthContextType {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  login: (token: string, userData: User | Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  updateSession: (userData: User | Record<string, unknown>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const storedToken = await storage.getItem('userToken');
        const storedUser = await storage.getItem('userData');

        if (storedToken) {
          setToken(storedToken);
        }
        if (storedUser) {
          setUser(normalizeUser(JSON.parse(storedUser)));
        }
      } catch (e) {
        if (__DEV__) console.error('Error cargando datos de sesión', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadStorageData();
  }, []);

  const login = async (newToken: string, userData: User | Record<string, unknown>) => {
    const normalized = normalizeUser(userData as Record<string, unknown>) ?? (userData as User);
    setToken(newToken);
    setUser(normalized);
    await storage.setItem('userToken', newToken);
    await storage.setItem('userData', JSON.stringify(normalized));
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await storage.deleteItem('userToken');
    await storage.deleteItem('userData');
  };

  const updateSession = async (userData: User | Record<string, unknown>) => {
    const normalized = normalizeUser(userData as Record<string, unknown>) ?? (userData as User);
    setUser(normalized);
    await storage.setItem('userData', JSON.stringify(normalized));
  };

  return (
    <AuthContext.Provider value={{ token, user, isLoading, login, logout, updateSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};
