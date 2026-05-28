# Pruebas E2E con Maestro

Suite completa de flujos contra la app Android (`com.diego.tfgbulderland`) con datos del **seed Maestro**.

## Requisitos

1. Backend + MongoDB en marcha.
2. `pnpm run seed:maestro` en el backend.
3. App instalada en emulador/dispositivo (`pnpm run android`).
4. `EXPO_PUBLIC_API_URL` correcto:
   - Emulador: `http://10.0.2.2:3000/api`
   - **Dispositivo físico**: `http://IP_DE_TU_PC:3000/api` (no uses `10.0.2.2`)
5. [Maestro CLI](https://maestro.mobile.dev/) instalado.

### Dispositivo físico (USB)

```bash
adb devices   # debe aparecer tu dispositivo, ej. RZGL12F7K0Z
ip -4 addr show | grep inet   # copia la IP LAN del PC (ej. 192.168.1.42)
# En .env del móvil: EXPO_PUBLIC_API_URL=http://192.168.1.42:3000/api
# Recompila/instala la app tras cambiar .env: pnpm run android
```

Los flujos esperan hasta **60 s** la pantalla de login (splash + carga de sesión).

## Preparación rápida

```bash
cd TFG-EntrenamientoApp-Backend
docker compose -f docker-compose.dev.yml up -d mongo   # Mongo en localhost:27017
pnpm run seed:maestro
cd ../TFG-EntrenamientoApp-Mobile && pnpm run maestro:e2e
```

## Credenciales (seed Maestro)

| Rol    | Email                         | Contraseña   |
|--------|-------------------------------|--------------|
| Admin  | <admin@test.com>                | password123  |
| Coach  | <coach.demo@bulderland.com>     | password123  |
| Atleta | <atleta.demo@bulderland.com>    | password123  |

- Plan inscrito: **Plan Fuerza Básica**
- Plan en Explorar: **Plan Exploración Voluntarios**
- Usuario eliminado (restaurar): ID `666666666666666666666664`

## Flujos

### Atleta

| Archivo | Qué prueba |
|---------|------------|
| `athlete-flow.yaml` | Panel, planes, calendario, sesiones (sin guardar log), stats, perfil, técnica, ajustes |
| `athlete-explore-flow.yaml` | Pestaña Explorar e inscripción (cancelar) |
| `athlete-notifications-flow.yaml` | Campana y listado de notificaciones |
| `athlete-stats-flow.yaml` | Progreso semanal y pestaña Estadísticas |
| `athlete-complete-workout-flow.yaml` | Registrar sesión de hoy (modifica BD; 1× por seed) |

### Entrenador

| Archivo | Qué prueba |
|---------|------------|
| `coach-flow.yaml` | Panel, planes, sesiones, calendario, stats, perfil |
| `coach-create-plan-flow.yaml` | Crear plan **Plan Maestro E2E** |
| `coach-manage-workout-flow.yaml` | Editar plan, crear sesión, editar metadatos de workout |

### Administrador

| Archivo | Qué prueba |
|---------|------------|
| `admin-flow.yaml` | Panel, técnica, crear roles, stats, perfil |
| `admin-technique-flow.yaml` | Listado de vídeos y formulario nuevo vídeo |
| `admin-create-coach-flow.yaml` | Alta de `coach.e2e@bulderland.com` |
| `admin-restore-user-flow.yaml` | Restaurar usuario eliminado |
| `admin-logout-flow.yaml` | Cerrar sesión desde panel admin |

### Cuenta / ajustes

| Archivo | Qué prueba |
|---------|------------|
| `settings-flow.yaml` | Ajustes, cambiar contraseña (modal), preferencias |

### Subflujos (`subflows/`)

| Archivo | Uso |
|---------|-----|
| `login.yaml` | Email + contraseña + ENTRAR |
| `logout.yaml` | Cerrar sesión desde Perfil |

## Comandos npm

```bash
pnpm run maestro:e2e              # seed + suite completa (orden en config.yaml)
pnpm run maestro                  # todos los flujos sin re-seed
pnpm run maestro:athlete
pnpm run maestro:coach
pnpm run maestro:admin
```

Flujo individual:

```bash
# Siempre con --config (variables PLAN_NAME, etc.)
maestro test --config config.yaml .maestro/login-flow.yaml
```

Los logins usan credenciales **fijas** en `subflows/login-athlete.yaml`, `login-coach.yaml` y `login-admin.yaml` (no más `undefined`).

```bash
maestro test --config config.yaml .maestro/athlete-flow.yaml
```

## Orden y repetibilidad

- El orden de la suite está en `config.yaml` → `flows`.
- `athlete-flow` **no guarda** el entrenamiento (cancela el diálogo) para poder repetirse.
- `athlete-complete-workout-flow` **sí guarda** el log: ejecutar **una vez** tras cada `seed:maestro`.
- `admin-restore-user-flow` consume el usuario eliminado: volver a ejecutar `seed:maestro` antes de repetirlo.

## Docker

```bash
docker compose -f docker-compose.dev.yml exec backend pnpm run seed:maestro
```
