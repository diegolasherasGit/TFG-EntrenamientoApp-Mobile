# Pruebas E2E con Maestro

Flujos *end-to-end* contra la app Android (`com.diego.tfgbulderland`) y el backend real, con el dataset determinista del **seed de Maestro**. Hay dos grupos:

- **Suite E2E**: un flujo completo por rol (atleta, entrenador y administrador) que recorre todas sus interacciones principales. Es la que lanzan los scripts de pnpm.
- **Flujos de demostración**: los que se usan para grabar los [vídeos del README](../README.md#-vídeos-de-demostración). No forman parte de la suite.

## Requisitos

1. Backend y MongoDB en Docker (`docker compose -f docker-compose.dev.yml up` en el backend).
2. El seed de Maestro cargado: `pnpm run seed:maestro:docker` en el backend.
3. La app instalada en el emulador o el dispositivo (`pnpm run android`, o la APK *release* para grabar).
4. `EXPO_PUBLIC_API_URL` apuntando al backend:
   - Emulador: `http://10.0.2.2:3000/api`
   - Dispositivo físico: `http://<IP-de-tu-PC>:3000/api` (no `10.0.2.2`)
5. [Maestro CLI](https://maestro.mobile.dev/) instalado.

### Dispositivo físico (USB)

```bash
adb devices                    # debe aparecer el dispositivo
ip -4 addr show | grep inet    # IP LAN del PC (p. ej. 192.168.1.42)
# En el .env del móvil: EXPO_PUBLIC_API_URL=http://192.168.1.42:3000/api
# Recompilar e instalar tras cambiar el .env: pnpm run android
```

Los flujos esperan hasta 15–25 s a la pantalla de login (splash y carga de la sesión).

## Ejecución

```bash
pnpm run maestro:e2e       # re-seed (Docker) + suite completa
pnpm run maestro           # suite completa sin re-seed
pnpm run maestro:athlete   # un rol suelto
pnpm run maestro:coach
pnpm run maestro:admin
```

Un flujo individual se lanza siempre con `--config`, que aporta las variables compartidas (`ATHLETE_EMAIL`, `PLAN_NAME`…):

```bash
maestro test --config config.yaml .maestro/athlete-full-e2e-flow.yaml
```

`config.yaml` existe en la raíz del proyecto (el que usan los scripts de pnpm) y en `.maestro/`, con el mismo contenido. Su lista `flows` limita la suite a los tres flujos completos, así que los de demostración no se ejecutan con `pnpm run maestro`.

## Dataset (seed de Maestro)

Cuentas ancla que usan los flujos (**no cambiar**), todas con contraseña `password123`:

| Rol | Email |
|---|---|
| Administrador | `administrador@bulderland.com` |
| Entrenador | `carlos.entrenador@bulderland.com` |
| Atleta | `laura.atleta@bulderland.com` (abono trimestral activo) |

Otros anclajes:

- Plan en el que está inscrita Laura: **Programa Élite - Fuerza y Escalada**.
- Plan de «Explorar» (inscripción de la atleta y borrado del administrador): **Plan de Iniciación al Boulder**.
- Solicitud de abono pendiente: **Rocío Lamas** (`rocio.atleta@bulderland.com`), con DNI aportado.
- Usuario que borra el administrador: `borrable@bulderland.com`.
- Usuario ya borrado que restaura el administrador: `eliminado.usuario@bulderland.com` (ID `666666666666666666666664`).

Además de los anclajes, el seed da volumen para que paneles y estadísticas no salgan vacíos:

- **2 entrenadores** (Carlos Mendoza y Elena Ruiz) y **7 atletas** activos, sin contar las cuentas borrable y eliminada.
- **Abonos en todos los estados**: activo, pendiente, caducado y sin abono. Nuria Cano no tiene abono ni plan, lo que cubre los *empty states*.
- **Planes en todos los estados**: en curso, finalizado, futuro y sin atletas inscritos.
- `WorkoutLog` y `TrainingStats` por atleta, para las gráficas y la actividad semanal del equipo.
- Notificaciones de los tipos que genera la app (`workout_updated` y `system`), leídas y sin leer.
- Videoteca con vídeos de fuerza, resistencia, escalada y «otro».

> El seed calcula las fechas en UTC. Cerca de medianoche conviene lanzarlo desde el host para que «hoy» coincida con el de la app.

## Suite E2E

| Flujo | Recorre |
|---|---|
| `athlete-full-e2e-flow.yaml` | Panel, explorar e inscribirse en un plan, abrir la sesión de hoy desde el calendario, confirmar asistencia, registrarla ejercicio a ejercicio (carga, notas, aviso de ejercicios pendientes, finalizar y guardar), estadísticas, perfil, videoteca, ajustes, plan con varias sesiones, métricas del panel y cierre de sesión |
| `coach-full-e2e-flow.yaml` | Panel, crear plan (con los errores de validación de campos vacíos y fechas), crear sesión y ejercicio según el tipo de seguimiento, duplicar sesión y plan, borrar (cancelar y confirmar), registros de un atleta del plan, editar plan y sesión, calendario, estadísticas, perfil, videoteca, ajustes y cierre de sesión |
| `admin-full-e2e-flow.yaml` | Crear un entrenador (con error de formulario vacío), videoteca, fotos de ejercicios, borrar un usuario y un entrenamiento, activar el abono pendiente de Rocío, estadísticas, restaurar el usuario borrado, perfil y cierre de sesión |

### Repetibilidad

- **Atleta**: guarda el registro de la sesión de hoy y se inscribe en un plan. Se ejecuta una vez por seed.
- **Entrenador**: crea «Plan Maestro E2E» y su copia y los borra al final, así que es idempotente respecto a esos datos.
- **Administrador**: consume la solicitud pendiente de Rocío, la cuenta `borrable@` y la restauración de `eliminado.usuario@`. Hay que volver a sembrar antes de repetirlo.

`pnpm run maestro:e2e` siembra antes de cada pasada, así que no hay que preocuparse de esto si se usa ese script.

## Flujos de demostración

| Fichero | Vídeo |
|---|---|
| `demo-roles/entrar.yaml` | No se graba: deja la app dentro, en el panel del rol, antes de empezar a grabar |
| `demo-roles/1-admin.yaml` · `2-entrenador.yaml` · `3-atleta.yaml` | Los tres vídeos de rol, en cadena sobre la misma siembra |
| `alta-y-abono-1-registro.yaml` · `alta-y-abono-2-activacion.yaml` | Alta de un atleta y activación del abono. La parte 1 se detiene en la pantalla del código de verificación; el código se lee del servidor y se pasa a la parte 2 con `-e CODIGO=…` |
| `repetir-sesion-otro-dia.yaml` | El entrenador duplica una sesión y cambia la fecha de la copia |

Los vídeos de rol se graban con [`scripts/demo-roles-grabar.sh`](../scripts/demo-roles-grabar.sh): siembra, entra en cada rol sin grabar, graba con `adb screenrecord` mientras corre el flujo y monta el resultado con [`scripts/demo-roles-montar.py`](../scripts/demo-roles-montar.py), que usa los tiempos de Maestro (`--debug-output`) para quitar el arranque y acelerar lo que se teclea y las esperas. Requiere la APK *release* instalada.

```bash
./scripts/demo-roles-grabar.sh                  # los tres roles, en orden
./scripts/demo-roles-grabar.sh entrenador       # uno suelto (DEMO_SEMBRAR=0 salta la siembra)
```

## Estructura

```
.maestro/
├── config.yaml                      # Variables compartidas y orden de la suite
├── athlete-full-e2e-flow.yaml       # Suite E2E: atleta
├── coach-full-e2e-flow.yaml         # Suite E2E: entrenador
├── admin-full-e2e-flow.yaml         # Suite E2E: administrador
├── demo-roles/                      # Vídeos de rol (entrar + uno por rol)
├── alta-y-abono-1-registro.yaml     # Vídeo: alta de atleta y abono (parte 1)
├── alta-y-abono-2-activacion.yaml   # Vídeo: alta de atleta y abono (parte 2)
├── repetir-sesion-otro-dia.yaml     # Vídeo: repetir una sesión
└── subflows/
    ├── login.yaml                   # Login parametrizado de la suite
    └── login-demo.yaml              # Login de las demos (sin hideKeyboard)
```

## Convenciones

### Login parametrizado

`subflows/login.yaml` recibe el correo y la contraseña por `runFlow.env`, para no duplicar un subflow por rol:

```yaml
- runFlow:
    file: subflows/login.yaml
    env:
      EMAIL: ${ATHLETE_EMAIL}   # definida en config.yaml
      PASSWORD: password123
```

### Diálogos de confirmación

Las confirmaciones (borrar, duplicar, finalizar, restaurar) usan un modal propio (`src/context/ConfirmContext.tsx`) con dos botones identificados por `testID`, así que los flujos no dependen del texto del botón:

| testID | Acción |
|---|---|
| `confirm-dialog-confirm` | Botón principal (Eliminar, Duplicar, Finalizar, Sí…) |
| `confirm-dialog-cancel` | Cancelar |

### Selectores de texto

Maestro compara el texto completo como expresión regular. Para buscar un fragmento hay que escribir `.*fragmento.*`.

### Listas largas

La lista de usuarios del administrador va en orden alfabético, así que el flujo hace `scrollUntilVisible` para llegar a «Usuario Borrable», que queda al final.

## Problemas conocidos

- **«Element not found» en un `testID` que sí está en el código**: la APK instalada está desfasada. Hay que recompilar e instalar.
- **Teclado y *edge-to-edge***: en los formularios largos, cada campo se cierra con Enter para que el teclado no tape el botón siguiente.
- **Emulador**: el modo *headless* con `swiftshader` se cuelga. Conviene arrancar el emulador con ventana y `-gpu host`.
