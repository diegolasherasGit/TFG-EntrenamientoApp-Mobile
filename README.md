# TFG-EntrenamientoApp-Mobile 👋

Aplicación móvil multiplataforma desarrollada con **Expo** y **React Native** para la gestión y seguimiento de entrenamientos.

## ✨ Características Principales
- **Navegación por Roles**: Interfaces diferenciadas para Atletas, Entrenadores y Administradores.
- **Seguridad Integrada**: Gestión de sesión mediante JWT almacenado de forma segura en el dispositivo.
- **Calendario de Entrenamiento**: Visualización de sesiones programadas.
- **Sincronización en Tiempo Real**: Comunicación con el Backend mediante Axios con interceptores de seguridad automáticos.

## 🛠️ Tecnologías
- **React Native & Expo**: Framework de desarrollo móvil.
- **Expo Router**: Navegación basada en archivos.
- **TypeScript**: Tipado estático para mayor robustez.
- **SecureStore**: Almacenamiento cifrado de tokens de sesión.
- **Axios**: Cliente HTTP configurado con interceptores para inyección de JWT.

---

## 🚀 Inicio Rápido

### 1. Requisitos Previos
- Node.js instalado.
- Backend en ejecución (ver README del backend).

### 2. Instalación
```bash
npm install
```

### 3. Configuración de la API
Edita el archivo `src/api/axiosConfig.ts` para apuntar a la IP de tu servidor backend:
```typescript
const API_URL = 'http://TU_IP_LOCAL:3000/api';
```

### 4. Ejecución
```bash
npx expo start
```
- Presiona `a` para Android.
- Presiona `i` para iOS.
- Escanea el código QR con la app **Expo Go** para probar en un dispositivo físico.

---

## 📂 Estructura de Navegación
La app utiliza grupos de rutas para separar responsabilidades:
- `(admin)`: Panel de control para administradores.
- `(coach)`: Herramientas de planificación para entrenadores.
- `(tabs)`: Interfaz principal para atletas (Calendario, Perfil, Workouts).
- `(auth)`: Flujo de Login y Registro.

---

## 🧪 Tests
Para ejecutar la suite de pruebas:
```bash
npm test
```
Los tests cubren el contexto de autenticación, pantallas principales y lógica de negocio.
