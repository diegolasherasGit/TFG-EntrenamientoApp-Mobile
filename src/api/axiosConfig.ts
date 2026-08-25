import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const getToken = async (): Promise<string | null> => {
    if (Platform.OS === 'web') {
        return typeof localStorage !== 'undefined' ? localStorage.getItem('userToken') : null;
    }
    return SecureStore.getItemAsync('userToken');
};

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/api';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
        'bypass-tunnel-reminder': 'true',
    },
});

let unauthorizedHandler: (() => void | Promise<void>) | null = null;

export function setUnauthorizedHandler(handler: (() => void | Promise<void>) | null) {
    unauthorizedHandler = handler;
}

let membershipRequiredHandler: (() => void | Promise<void>) | null = null;

export function setMembershipRequiredHandler(handler: (() => void | Promise<void>) | null) {
    membershipRequiredHandler = handler;
}

const AUTH_ROUTES_NO_LOGOUT = /\/users\/(login|register|forgot-password|reset-password|google-login|verify-email)(\/|$|\?)/;

function isPublicAuthRequest(config?: InternalAxiosRequestConfig): boolean {
    const url = config?.url ?? '';
    return AUTH_ROUTES_NO_LOGOUT.test(url);
}

api.interceptors.request.use(
    async (config) => {
        const token = await getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        if (error.response?.status === 401 && !isPublicAuthRequest(error.config) && unauthorizedHandler) {
            await unauthorizedHandler();
        }
        // El backend marca con code 'NO_ACTIVE_MEMBERSHIP' los 403 por falta de
        // abono activo en Bulderland (distintos de un 403 de permisos). En ese caso
        // llevamos al usuario a la pantalla informativa en vez de cerrar sesión.
        const data = error.response?.data as { code?: string } | undefined;
        if (error.response?.status === 403 && data?.code === 'NO_ACTIVE_MEMBERSHIP' && membershipRequiredHandler) {
            await membershipRequiredHandler();
        }
        return Promise.reject(error);
    }
);

export default api;
