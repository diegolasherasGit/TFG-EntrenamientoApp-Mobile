# Pruebas E2E con Maestro

Suite de flujos end-to-end contra la app Android (`com.diego.tfgbulderland`) con datos del **seed Maestro**. Hay un flujo "completo" por rol que recorre todas las interacciones principales.

## Requisitos

1. Backend + MongoDB en marcha.
2. `pnpm run seed:maestro` en el backend (o `seed:maestro:docker`).
3. App instalada en emulador/dispositivo (`pnpm run android`).
4. `EXPO_PUBLIC_API_URL` correcto:
   - Emulador: `http://10.0.2.2:3000/api`
   - **Dispositivo físico**: `http://IP_DE_TU_PC:3000/api` (no uses `10.0.2.2`)
5. [Maestro CLI](https://maestro.mobile.dev/) instalado.

### Dispositivo físico (USB)

```bash
adb devices                    # debe aparecer tu dispositivo
ip -4 addr show | grep inet    # copia la IP LAN del PC (ej. 192.168.1.42)
# En .env del móvil: EXPO_PUBLIC_API_URL=http://192.168.1.42:3000/api
# Recompila/instala la app tras cambiar .env: pnpm run android
```

Los flujos esperan hasta **15–20 s** la pantalla de login (splash + carga de sesión).

## Preparación rápida

```bash
cd TFG-EntrenamientoApp-Backend
docker compose -f docker-compose.dev.yml up -d mongo   # Mongo en localhost:27017
pnpm run seed:maestro
cd ../TFG-EntrenamientoApp-Mobile && pnpm run maestro:e2e
```

## Credenciales (seed Maestro)

Cuentas que usan los flujos (anclajes — **no cambiar**):

| Rol    | Email                              | Contraseña  |
|--------|------------------------------------|-------------|
| Admin  | administrador@bulderland.com       | password123 |
| Coach  | carlos.entrenador@bulderland.com   | password123 |
| Escalador/a | laura.atleta@bulderland.com        | password123 |

- Plan inscrito (escalador/a): **Programa Élite - Fuerza y Escalada**
- Plan en Explorar / borrable por admin: **Plan de Iniciación al Boulder**
- Usuario borrable por admin (Gestionar): `borrable@bulderland.com`
- Usuario eliminado (restaurar): `eliminado.usuario@bulderland.com` (ID `666666666666666666666664`)

### Dataset "tamaño producción"

El seed siembra un instante realista para que un suite verde sea una señal
creíble de *listo para producción* (paneles, estadísticas de equipo y métricas
de plataforma con datos no triviales). Además de los anclajes:

- **2 entrenadores** (Carlos y Elena Ruiz) y **6 escaladores/as**.
- **Planes en todos los estados**: en curso, finalizado (fechas pasadas), futuro,
  sin escaladores/as inscritos, y un escalador/a (**Nuria Cano**) sin plan → cubre *empty states*.
- `TrainingStats` y `WorkoutLog` por escalador/a → gráficas y actividad de equipo reales.
- Notificaciones de los tipos que la app genera de verdad (`workout_updated` y `system`), leídas y no leídas. `plan_assigned` y `other` existen en el enum pero ningún flujo de la app los produce.
- Videoteca con los cuatro `exerciseType` (fuerza, resistencia, escalada, otro).

> Los flujos solo dependen de los anclajes citados; el resto del dataset da volumen.
> La lista de usuarios va ordenada alfabéticamente, por lo que el flujo admin hace
> `scrollUntilVisible` para llegar a "Usuario Borrable" (al final por la "U").

## Estructura

```
.maestro/
├── athlete-full-e2e-flow.yaml   # Flujo completo del escalador/a
├── coach-full-e2e-flow.yaml     # Flujo completo del entrenador
├── admin-full-e2e-flow.yaml     # Flujo completo del administrador
├── config.yaml                  # Variables compartidas + orden de flujos
├── README.md
└── subflows/
    └── login.yaml               # Login parametrizado (EMAIL + PASSWORD)
```

> Hay además un `config.yaml` en la **raíz** del proyecto móvil (idéntico en variables);
> es el que cargan los scripts de pnpm con `--config config.yaml`.

### Flujos

| Archivo | Qué prueba |
|---------|------------|
| `athlete-full-e2e-flow.yaml` | Login, panel, registrar la sesión de hoy (modificar carga/notas, completar ejercicios, **finalizar y guardar**), calendario, estadísticas, perfil, técnica, ajustes y logout. |
| `coach-full-e2e-flow.yaml` | Login, panel, crear plan, crear sesión, añadir ejercicio, **duplicar** sesión y plan, **borrar** (cancelar + confirmar) los planes creados, editar plan/sesión, calendario, estadísticas, perfil y logout. |
| `admin-full-e2e-flow.yaml` | Login, crear rol (coach), videoteca de técnica, estadísticas, **restaurar usuario eliminado**, perfil/ajustes y logout. |

### Subflow de login (parametrizado)

`subflows/login.yaml` recibe el correo y la contraseña por `runFlow.env`, evitando duplicar un subflow por rol:

```yaml
- runFlow:
    file: subflows/login.yaml
    env:
      EMAIL: ${ATHLETE_EMAIL}   # variable definida en config.yaml
      PASSWORD: password123
```

## Diálogos de confirmación

Las confirmaciones (borrar, duplicar, finalizar, restaurar) usan un modal propio
(`src/context/ConfirmContext.tsx`) con dos botones identificados por **testID**, de modo
que los flujos no dependen del texto del botón:

| testID | Acción |
|--------|--------|
| `confirm-dialog-confirm` | Botón principal (Eliminar / Duplicar / Finalizar / Sí…) |
| `confirm-dialog-cancel`  | Botón Cancelar |

```yaml
- tapOn:
    id: "confirm-dialog-confirm"
```

## Comandos pnpm

```bash
pnpm run maestro:e2e     # re-seed (docker) + suite completa
pnpm run maestro         # suite completa sin re-seed
pnpm run maestro:athlete
pnpm run maestro:coach
pnpm run maestro:admin
```

Flujo individual (siempre con `--config`, que aporta las variables `ATHLETE_EMAIL`, etc.):

```bash
maestro test --config config.yaml .maestro/athlete-full-e2e-flow.yaml
```

## Repetibilidad

- **Escalador/a**: guarda el log de "Sesión de hoy - Fuerza". Ejecutar **una vez** por seed;
  para repetir, vuelve a lanzar `seed:maestro`.
- **Coach**: crea "Plan Maestro E2E" y su copia, y **los borra al final**, por lo que el
  flujo es idempotente respecto a esos datos.
- **Admin**: la restauración consume `eliminado@bulderland.com`; vuelve a sembrar antes de
  repetir el flujo admin.

## Docker

```bash
docker compose -f docker-compose.dev.yml exec backend pnpm run seed:maestro
```
