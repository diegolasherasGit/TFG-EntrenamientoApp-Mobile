# Bulderland · App móvil

[![Mobile CI](https://github.com/diegolasherasGit/TFG-EntrenamientoApp-Mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/diegolasherasGit/TFG-EntrenamientoApp-Mobile/actions/workflows/ci.yml)
![Expo SDK 54](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white)
![React Native 0.81](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=black)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Maestro E2E](https://img.shields.io/badge/E2E-Maestro-6E40C9)
![pnpm 11](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)

Aplicación móvil multiplataforma (Android/iOS) de **Bulderland**, un centro de escalada. Los entrenadores del centro diseñan planes de entrenamiento y los atletas los siguen, registran sus resultados y hablan con su entrenador. Todo se hace desde la misma app, con tres interfaces según el rol: **atleta**, **entrenador** y **administrador**.

> Trabajo Fin de Grado · Grado en Ingeniería Informática · Escuela de Ingeniería y Arquitectura, Universidad de Zaragoza (septiembre de 2026).
> *Desarrollo del sistema base y módulo de gestión de entrenamientos para una aplicación móvil de escalada.*
> Autor: **Diego Lasheras Blasco** · Director: Ricardo Julio Rodríguez Fernández · Codirector: Rafael Galán Rodríguez.

El servidor (API REST + Socket.IO) está en **[TFG-EntrenamientoApp-Backend](https://github.com/diegolasherasGit/TFG-EntrenamientoApp-Backend)**.

---

## Índice

- [Vídeos de demostración](#-vídeos-de-demostración)
- [Funcionalidades por rol](#-funcionalidades-por-rol)
- [Funcionalidades transversales](#-funcionalidades-transversales)
- [Arquitectura](#-arquitectura)
- [Stack tecnológico](#-stack-tecnológico)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Navegación](#-navegación)
- [Puesta en marcha en local](#-puesta-en-marcha-en-local)
- [Variables de entorno](#-variables-de-entorno)
- [Builds (EAS)](#-builds-eas)
- [Pruebas](#-pruebas)
- [Integración continua](#-integración-continua)
- [Decisiones de diseño y detalles de plataforma](#-decisiones-de-diseño-y-detalles-de-plataforma)
- [Scripts disponibles](#-scripts-disponibles)
- [Licencia](#-licencia)

---

## 🎬 Vídeos de demostración

Grabados en un emulador Android con flujos de [Maestro](https://maestro.mobile.dev/) contra el backend real. Las vistas previas van a 4× y **al pinchar se abre el vídeo completo** a velocidad normal.

### Los tres roles, en cadena

Los tres vídeos se graban seguidos sobre la misma base de datos. Lo que crea el administrador lo usa el entrenador, y lo de los dos lo usa la atleta.

| 1 · Administrador (1:16) | 2 · Entrenador (1:54) | 3 · Atleta (1:03) |
|:---:|:---:|:---:|
| <a href="docs/videos/rol-admin.mp4"><img src="docs/previews/rol-admin.gif" width="220" alt="Vídeo del administrador"></a> | <a href="docs/videos/rol-entrenador.mp4"><img src="docs/previews/rol-entrenador.gif" width="220" alt="Vídeo del entrenador"></a> | <a href="docs/videos/rol-atleta.mp4"><img src="docs/previews/rol-atleta.gif" width="220" alt="Vídeo de la atleta"></a> |
| Crea la cuenta del entrenador, activa el abono de la atleta, publica un vídeo de técnica, restaura una cuenta borrada (borrado lógico) y consulta las estadísticas de la plataforma. | Con la cuenta recién creada: crea un plan, programa una sesión con un ejercicio que enlaza el vídeo de técnica del administrador, escribe en el chat del plan y revisa los registros y estadísticas de sus atletas. | Con el abono recién activado: se inscribe en el plan, lee el mensaje del entrenador y le contesta, hace la sesión viendo el vídeo de técnica, la registra y la ve en su progreso. |

### Flujos concretos

| Alta de atleta y activación del abono (2:00) | Repetir una sesión otro día (0:45) |
|:---:|:---:|
| <a href="docs/videos/alta-escalador-y-abono.mp4"><img src="docs/previews/alta-escalador-y-abono.gif" width="220" alt="Alta de atleta y abono"></a> | <a href="docs/videos/repetir-sesion-otro-dia.mp4"><img src="docs/previews/repetir-sesion-otro-dia.gif" width="220" alt="Repetir sesión otro día"></a> |
| El atleta se registra desde la app y verifica el correo con un código de 6 dígitos. Sin abono no ve el contenido, así que lo solicita con su DNI. El administrador revisa la solicitud pendiente, activa un abono mensual y el atleta ya entra. | El entrenador duplica una sesión ya montada y cambia la fecha de la copia. Así repite un entrenamiento sin volver a crearlo ejercicio por ejercicio. |

> Los MP4 están en [`docs/videos/`](docs/videos) y las vistas previas en [`docs/previews/`](docs/previews). Los flujos que los generan están en [`.maestro/demo-roles/`](.maestro/demo-roles) y [`scripts/demo-roles-grabar.sh`](scripts/demo-roles-grabar.sh).

---

## 👥 Funcionalidades por rol

### 🧗 Atleta

- **Registro de autoservicio** con verificación de correo por código. También permite **Google Sign-In**.
- **Solicitud de abono** aportando el DNI/NIE. Mientras no está activo, la app muestra una pantalla que explica cómo conseguirlo (`no-membership`).
- **Panel de inicio** con la sesión de hoy, las próximas y un resumen de actividad.
- **Calendario** mensual con sus sesiones programadas.
- **Explorar planes** e **inscribirse** en ellos.
- **Ejecutar una sesión**: ejercicio a ejercicio, con **cronómetro** flotante, vídeo de técnica y foto del ejercicio. Registra series, repeticiones, tiempo, distancia, carga y notas.
- **Confirmar asistencia** a una sesión.
- **Progreso y estadísticas**: sesiones completadas, horas entrenadas, evolución por ejercicio y gráficas semanales.
- **Chat del plan** con el entrenador y el resto de atletas, en tiempo real.
- **Videoteca de técnica**, filtrable por categoría.

### 🏋️ Entrenador

- **Planes de entrenamiento**: crear, editar, duplicar y borrar.
- **Sesiones**: fecha, hora y duración estimada, con ejercicios por **repeticiones, tiempo o distancia**, descanso, carga y notas. A cada ejercicio le asigna una **categoría** (calentamiento, movilidad, fuerza, resistencia, escalada, técnica, estiramientos) y le enlaza un **vídeo de técnica** y una **foto** de la biblioteca, con selectores filtrados por categoría.
- **Duplicar una sesión** a otra fecha.
- **Seguimiento**: qué atletas del plan han completado sesiones, el detalle de los registros de cada uno y un panel con la actividad semanal del equipo (sesiones programadas frente a completadas).
- **Exportar a Excel** los registros de todos sus atletas (hoja de estadísticas + una hoja por atleta) y compartir el fichero desde el móvil.
- **Chat** con los atletas de cada plan.

### 🛡 Administrador

- **Crear cuentas** de entrenador y de administrador.
- **Gestionar usuarios**: buscar, filtrar por solicitudes de abono **pendientes**, ver el DNI aportado y **activar el abono** (mensual, trimestral o anual; la caducidad se calcula sola) o desactivarlo.
- **Borrar y restaurar** usuarios (borrado lógico y reversible).
- **Videoteca de técnica** y **biblioteca de fotos de ejercicios**: alta, edición y borrado, con categoría.
- **Estadísticas de la plataforma**.

---

## 🔁 Funcionalidades transversales

- **Sesión segura**: el JWT se guarda cifrado con `expo-secure-store` y un interceptor de Axios lo inyecta en cada petición. Un `401` cierra la sesión (`UnauthorizedHandler`) y un `403 NO_ACTIVE_MEMBERSHIP` redirige a la pantalla del abono (`MembershipHandler`).
- **Notificaciones *push*** con `expo-notifications` (FCM en Android) y **bandeja de notificaciones** dentro de la app con contador de no leídas.
- **Chat en tiempo real** con `socket.io-client`, con historial, lista invertida y borrado del propio mensaje.
- **Mensajes de error claros**: se distinguen los errores de red de los de credenciales, y los avisos usan *toasts* y diálogos de confirmación propios (`ToastContext`, `ConfirmContext`).
- **Accesibilidad sin romper el diseño**: se respeta el tamaño de fuente del sistema hasta ×1,1 (`ScaledText`) y la densidad de pantalla de fábrica en Android.
- **Monitorización de errores** con Sentry (opcional).

---

## 🏛 Arquitectura

```mermaid
flowchart TB
    subgraph App["📱 App (Expo Router)"]
        direction TB
        ROUTES["app/ — pantallas por rol<br/>(tabs) · athlete · coach · (admin)"]
        CTX["Contextos<br/>Auth · Notifications · Toast · Confirm"]
        HOOKS["Hooks<br/>usePushNotifications · useWorkoutTimer · useNotifications"]
        API["src/api/axiosConfig<br/>interceptor JWT + manejo 401/403"]
        SOCK["socket.io-client<br/>chat del plan"]
        STORE[("SecureStore<br/>token + usuario")]
    end

    BACK["Backend<br/>API REST + Socket.IO"]
    PUSH["Expo Push / FCM"]

    ROUTES --> CTX --> API
    ROUTES --> HOOKS
    CTX --> STORE
    ROUTES --> SOCK
    API -- "HTTPS /api" --> BACK
    SOCK -- "WSS" --> BACK
    BACK -- "push" --> PUSH -- "notificación" --> HOOKS
```

---

## 🧰 Stack tecnológico

| Área | Tecnología |
|---|---|
| Framework | Expo SDK 54 · React Native 0.81 · React 19 (Nueva Arquitectura) |
| Lenguaje | TypeScript 5.9 |
| Navegación | Expo Router 6 (enrutado por ficheros), React Navigation 7 |
| HTTP | Axios con interceptores |
| Tiempo real | socket.io-client 4 |
| Almacenamiento | expo-secure-store |
| Notificaciones | expo-notifications + Firebase Cloud Messaging |
| Autenticación social | @react-native-google-signin/google-signin |
| UI | react-native-calendars, expo-image, react-native-keyboard-controller, Reanimated 4, gráficas propias |
| Ficheros | expo-image-picker, expo-file-system, expo-sharing (Excel) |
| Observabilidad | @sentry/react-native |
| Pruebas | Jest 29 + jest-expo + React Native Testing Library · Maestro (E2E) |
| Calidad | ESLint (eslint-config-expo) · `tsc --noEmit` |
| Builds | EAS Build |

---

## 📂 Estructura del proyecto

```
TFG-EntrenamientoApp-Mobile/
├── app/                         # Pantallas (Expo Router: la ruta es la ruta del fichero)
│   ├── _layout.tsx              # Proveedores globales (Auth, Toast, Confirm, Notifications…)
│   ├── index.tsx                # Redirección según sesión y rol
│   ├── login.tsx                # Login, registro, verificación y recuperación
│   ├── no-membership.tsx        # Sin abono: solicitud con DNI / en revisión
│   ├── notifications.tsx        # Bandeja de notificaciones
│   ├── settings.tsx
│   ├── (tabs)/                  # Pestañas de atleta y entrenador (contenido según rol)
│   │   ├── index.tsx            #   Inicio / panel
│   │   ├── calendar.tsx         #   Calendario
│   │   ├── workouts.tsx         #   Planes (explorar / mis planes)
│   │   ├── stats.tsx            #   Estadísticas
│   │   └── profile.tsx          #   Perfil
│   ├── athlete/                 # Detalle de plan, chat, ejecución de sesión, videoteca
│   ├── coach/                   # Detalle de plan, chat, editor de sesión, registros de un atleta
│   └── (admin)/                 # Panel, crear roles, gestionar, restaurar, vídeos, fotos, estadísticas
├── src/
│   ├── api/                     # Axios + API de notificaciones
│   ├── components/              # ScaledText, ProfileView, WorkoutTimerModal, gráficas, handlers 401/403…
│   ├── context/                 # AuthContext, NotificationsContext, ToastContext, ConfirmContext
│   ├── hooks/                   # Push, notificaciones, cronómetro
│   ├── types/
│   └── utils/                   # Errores de API, exportación a Excel, cronómetro, entrenamiento
├── constants/                   # Tema (colores) y categorías de ejercicio
├── plugins/                     # Config plugin: densidad de fábrica en Android
├── __tests__/                   # 35 suites de Jest
├── .maestro/                    # Flujos E2E y de demostración (ver .maestro/README.md)
├── scripts/                     # Grabación y montaje de los vídeos de demostración
├── docs/                        # Vídeos y vistas previas del README
├── app.json · app.config.js     # Configuración de Expo
└── eas.json                     # Perfiles de build (development, preview, production)
```

---

## 🧭 Navegación

```mermaid
flowchart LR
    START(("Inicio")) --> IDX{"¿Sesión?"}
    IDX -- no --> LOGIN["/login"]
    IDX -- "sí, admin" --> ADMIN["/(admin)"]
    IDX -- "sí, atleta o entrenador" --> TABS["/(tabs)"]
    LOGIN --> IDX
    TABS -- "atleta sin abono (403)" --> NOM["/no-membership"]
    TABS -- atleta --> ATH["/athlete/…"]
    TABS -- entrenador --> COACH["/coach/…"]
```

Atleta y entrenador comparten las pestañas de `(tabs)`, que muestran un contenido distinto según el rol. Las pantallas de detalle están separadas en `athlete/` y `coach/`. El administrador tiene su propio grupo `(admin)`.

---

## 🚀 Puesta en marcha en local

### Requisitos

- Node.js 22 y [pnpm](https://pnpm.io/) 11.
- Android Studio con un emulador (o un dispositivo con depuración USB). Para iOS, Xcode en macOS.
- El [backend](https://github.com/diegolasherasGit/TFG-EntrenamientoApp-Backend) en marcha (`docker compose -f docker-compose.dev.yml up`).

### Pasos

```bash
git clone git@github.com:diegolasherasGit/TFG-EntrenamientoApp-Mobile.git
cd TFG-EntrenamientoApp-Mobile
pnpm install
cp .env.example .env          # ajusta EXPO_PUBLIC_API_URL
```

La app usa módulos nativos (Google Sign-In, notificaciones, Sentry), así que **no funciona en Expo Go**. Hay que compilar un *development build*:

```bash
pnpm run android              # compila e instala en el emulador/dispositivo
pnpm start                    # en siguientes ocasiones: solo el servidor de Metro
```

Para las notificaciones *push* en Android hace falta el `google-services.json` del proyecto de Firebase en la raíz (está en `.gitignore`).

---

## ⚙️ Variables de entorno

Plantilla en [`.env.example`](.env.example). Solo se usa en desarrollo local; las builds de EAS toman sus valores de [`eas.json`](eas.json).

| Variable | Descripción |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL base de la API, sin barra final. Emulador Android: `http://10.0.2.2:3000/api`. Simulador iOS: `http://localhost:3000/api`. Dispositivo físico: `http://<IP-de-tu-PC>:3000/api` |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` · `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | *Client IDs* de OAuth para Google Sign-In (opcional) |
| `EXPO_PUBLIC_SENTRY_DSN` | Monitorización de errores (opcional; sin DSN queda desactivada) |

---

## 📦 Builds (EAS)

| Perfil | Uso | API |
|---|---|---|
| `development` | *Development client* para depurar | La de `.env` |
| `preview` | APK de distribución interna para probar en dispositivos reales | Producción (`https://crono.unizar.es:3443/api`) |
| `production` | Build de tienda (versión autoincremental) | Producción |

```bash
eas build -p android --profile preview
```

En EAS, `google-services.json` llega como variable de entorno de tipo fichero (`GOOGLE_SERVICES_JSON`) y `app.config.js` la resuelve.

---

## 🧪 Pruebas

### Unitarias y de componentes (Jest)

**35 suites · 211 tests** con Jest, `jest-expo` y React Native Testing Library.

```bash
pnpm test             # una pasada
pnpm run test:watch   # modo watch
```

Cubren las pantallas principales de los tres roles (paneles, gestión de usuarios, abonos, videoteca, fotos, planes, editor de sesión, ejecución de sesión, registros, calendario, notificaciones, login), los contextos (autenticación y su almacenamiento, confirmación, *toast*), los hooks y las utilidades (errores de API, exportación a Excel, cálculos de entrenamiento).

### End-to-end (Maestro)

Hay un flujo completo por rol que recorre todas sus interacciones principales contra el backend real y un dataset determinista:

```bash
# 1. Backend + Mongo en Docker y seed de Maestro
cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro:docker

# 2. App instalada en el emulador y suite completa
cd ../TFG-EntrenamientoApp-Mobile
pnpm run maestro:e2e        # re-seed + atleta + entrenador + administrador
pnpm run maestro:athlete    # o un rol suelto
```

| Flujo | Recorre |
|---|---|
| `athlete-full-e2e-flow.yaml` | Panel, explorar e inscribirse, abrir una sesión desde el calendario, confirmar asistencia, registrarla ejercicio a ejercicio (carga, notas, aviso de ejercicios pendientes), estadísticas, videoteca, ajustes y cierre de sesión |
| `coach-full-e2e-flow.yaml` | Crear plan (con los errores de validación), crear sesión y ejercicio por tipo de seguimiento, duplicar sesión y plan, borrar, editar plan y sesión, registros de un atleta, calendario, estadísticas, videoteca y ajustes |
| `admin-full-e2e-flow.yaml` | Crear roles, videoteca, fotos de ejercicios, borrar un usuario y un entrenamiento, activar un abono pendiente, estadísticas, restaurar usuario y perfil |
| `alta-y-abono-*.yaml` · `repetir-sesion-otro-dia.yaml` · `demo-roles/` | Flujos de demostración usados para grabar los vídeos |

Credenciales, dataset, convenciones de `testID` y problemas conocidos en **[`.maestro/README.md`](.maestro/README.md)**.

---

## 🔄 Integración continua

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) se ejecuta en cada *push* y *pull request* a `main`:

1. Node 22 + pnpm 11 con caché de dependencias.
2. `pnpm install --frozen-lockfile`
3. **Lint**: `pnpm run lint` (ESLint con la configuración de Expo).
4. **Tipos**: `pnpm exec tsc --noEmit`.
5. **Tests**: `pnpm run test --ci`.

Las pruebas de Maestro necesitan emulador y backend, así que se lanzan en local.

---

## 🧩 Decisiones de diseño y detalles de plataforma

- **Una sola app para tres roles**: la ruta inicial (`app/index.tsx`) redirige según el rol, y atleta y entrenador comparten pestañas para no duplicar la navegación.
- **El abono se decide en el servidor**: la app no comprueba fechas. Reacciona al `403 NO_ACTIVE_MEMBERSHIP` del backend, así que la caducidad automática tiene efecto en la siguiente petición.
- **`ScaledText`**: `Text` y `TextInput` se importan siempre de `@/src/components/ScaledText`, que limita `maxFontSizeMultiplier` a 1,1. Con 1,3 seguían desbordándose diseños en dispositivos reales.
- **Densidad de fábrica en Android** (`plugins/withFixedAndroidDensity.js`): parchea `MainActivity` y `MainApplication` para que el ajuste «Tamaño de pantalla» del sistema no descuadre el diseño.
- **Teclado y *edge-to-edge***: con *edge-to-edge* Android ya no redimensiona la ventana, así que los formularios usan `KeyboardAwareScrollView`. En Android 16 el chat devuelve el *inset* inferior para que el teclado no tape la barra de escritura.
- **Categorías de ejercicio compartidas** con el backend (`constants/exerciseTypes.ts`): las mismas claves sirven para los ejercicios, la videoteca y las fotos, y así los selectores del entrenador pueden filtrar por la categoría del ejercicio.

---

## 📜 Scripts disponibles

| Script | Descripción |
|---|---|
| `pnpm start` | Servidor de Metro |
| `pnpm run android` · `pnpm run ios` | Compila e instala el *development build* |
| `pnpm run lint` | ESLint |
| `pnpm test` · `pnpm run test:watch` | Jest |
| `pnpm run maestro` | Suite Maestro completa (sin re-seed) |
| `pnpm run maestro:e2e` | Re-seed (Docker) + suite Maestro completa |
| `pnpm run maestro:athlete` · `:coach` · `:admin` | Flujo Maestro de un rol |
| `pnpm run seed:maestro` · `seed:maestro:docker` | Lanza el seed de Maestro del backend |

---

## 📄 Licencia

**Todos los derechos reservados.** Este repositorio es público solo para que se pueda consultar como muestra de mi trabajo (portfolio, procesos de selección y evaluación del TFG). No está permitido usar, ejecutar, desplegar, copiar, modificar ni redistribuir el código, ni conectar clientes a los servidores de la aplicación, sin mi autorización por escrito. Las instrucciones de puesta en marcha documentan cómo se desarrolló el proyecto; no conceden permiso de uso. Consulta [`LICENSE`](LICENSE).
