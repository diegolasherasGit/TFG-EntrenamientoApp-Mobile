import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Configuración de la URL de la API:
// En Android Emulator 'localhost' apunta al propio emulador, por lo que se usa '10.0.2.2'.
// En iOS Simulator o Web se puede usar 'localhost'.
// IMPORTANTE: Si estás probando en tu MÓVIL FÍSICO con Expo Go, 
// cambia esta URL por la IP local de tu PC (ejemplo: http://192.168.1.100:3000/api)
const API_URL = 'https://old-melons-cover.loca.lt/api';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
        'bypass-tunnel-reminder': 'true', // Bypass localtunnel landing page
    },
});

// Interceptor para añadir el token JWT a todas las peticiones
api.interceptors.request.use(
    async (config) => {
        const token = await SecureStore.getItemAsync('userToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
