# TFG-EntrenamientoApp-Mobile 👋

Aplicación móvil multiplataforma desarrollada con **Expo** y **React Native** para la gestión y seguimiento de entrenamientos.

## ✨ Características Principales
- **Navegación por Roles**: Interfaces diferenciadas para Atletas, Entrenadores y Administradores.
- **Seguridad Integrada**: Gestión de sesión mediante JWT almacenado de forma segura en el dispositivo.
- **Calendario de Entrenamiento**: Visualización de sesiones programadas.
- **Chat en Tiempo Real**: Comunicación instantánea entre atletas y entrenadores por plan usando WebSockets.
- **Sincronización en Tiempo Real**: Comunicación con el Backend mediante Axios con interceptores de seguridad automáticos.

## 🛠️ Tecnologías
- **React Native & Expo**: Framework de desarrollo móvil.
- **Expo Router**: Navegación basada en archivos.
- **TypeScript**: Tipado estático para mayor robustez.
- **SecureStore**: Almacenamiento cifrado de tokens de sesión.
- **Socket.io Client**: Conexión bidireccional y en tiempo real para el chat integrado.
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
Copia `.env.example` a `.env` y ajusta `EXPO_PUBLIC_API_URL` (IP local en dispositivo físico, `10.0.2.2` en emulador Android):
```bash
cp .env.example .env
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
- `coach/`: Detalle de planes y sesiones para entrenadores (desde la pestaña Mis Planes).
- `(tabs)`: Interfaz principal para atletas (Calendario, Perfil, Workouts).
- `(auth)`: Flujo de Login y Registro.

---

## 🧪 Tests
Para ejecutar la suite de pruebas unitarias:
```bash
pnpm test
```

### E2E con Maestro
1. Backend en marcha y seed Maestro cargado:
   ```bash
   cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro
   ```
2. App instalada en emulador/dispositivo (`pnpm run android`).
3. Ejecutar flujos:
   ```bash
   pnpm run maestro:e2e    # seed + todos los flujos
   pnpm run maestro:athlete
   ```

Documentación completa en [.maestro/README.md](.maestro/README.md).
