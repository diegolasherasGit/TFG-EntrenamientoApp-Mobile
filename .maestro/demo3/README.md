# Demostración coreografiada en tres emuladores

Un rol por dispositivo, los tres a la vez y sobre la misma base de datos, para
que se vea **qué provoca cada acción en los demás**. De aquí salen cuatro
vídeos: el tríptico con las tres pantallas y un vídeo por rol, recortado de esa
misma grabación (por eso los tres van sincronizados entre sí).

| Dispositivo | Rol | Cuenta |
|---|---|---|
| `emulator-5554` | Administrador | `administrador@bulderland.com` |
| `emulator-5556` | Entrenador (Hugo) | `hugo.entrenador@bulderland.com` — **la crea el administrador durante la demostración** |
| `emulator-5558` | Escaladora (Nuria) | `nuria.atleta@bulderland.com` |

Nuria es la escaladora que el seed deja **sin abono, sin DNI y sin plan**: es la
única cuenta que permite arrancar la cadena desde el principio. El DNI **no** va
sembrado a propósito —lo teclea ella en `no-membership` durante la grabación—,
porque es el dato que el administrador verifica después: sembrado, su emulador
arrancaría directamente en «Solicitud en revisión» y ese eslabón no se vería.
Para que el flujo E2E del administrador (`admin-full-e2e-flow.yaml`) siga
teniendo a alguien en el filtro «Pendientes» sin depender de otro dispositivo, el
seed trae a **Rocío Lamas** con la solicitud ya presentada.

La cuenta del entrenador **no está sembrada**: la da de alta el administrador
como primera acción de su flujo, y es con esa con la que entra el `emulator-5556`.
Antes el entrenador entraba con una cuenta del seed y el alta que hacía el
administrador era una cuenta suelta que no volvía a aparecer: se veían dos cosas
parecidas sin relación. Ahora el clip 1 no solo enseña el alta, sino que el clip 2
no puede empezar hasta que ocurre.

## Puesta en marcha

Hay dos cauces de grabación sobre la **misma** coreografía, y la elección es
resolución contra tríptico:

```bash
# backend + mongo en marcha
cd TFG-EntrenamientoApp-Mobile

./scripts/demo-3-grabar.sh          # x11grab del escritorio: tríptico + 3 recortes
./scripts/demo-3-grabar-nativo.sh   # screenrecord por dispositivo: 3 clips a 1080x2280
```

| | `demo-3-grabar.sh` | `demo-3-grabar-nativo.sh` |
|---|---|---|
| Captura | el escritorio entero, una vez | cada dispositivo por separado |
| Resolución por rol | ~470×958 | 1080×2280 |
| Relojes | compartidos por construcción | independientes |
| Sirve para | el tríptico y clips pequeños | clips que se proyectan de uno en uno |

Los tres relojes solo hacen falta si los paneles se ven a la vez. Tres clips
que se proyectan por separado no los necesitan: lo que encadena el relato es lo
que se cuenta encima. Lo que **no** cambia entre los dos cauces es lo que
importa —una sola siembra, los tres roles sobre la misma base y las barreras
reales—, así que los dos graban la cadena completa.

O sin grabar, solo para comprobar que la coreografía sigue verde:

```bash
./scripts/demo-3-emuladores-arranque.sh
cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro:docker
cd ../TFG-EntrenamientoApp-Mobile && ./scripts/demo-3-emuladores.sh
```

## Tres flujos, uno por rol, corriendo a la vez

Hay **un solo fichero por rol** (`admin.yaml`, `entrenador.yaml`,
`escaladora.yaml`) y los tres se lanzan en paralelo. No están troceados en
segmentos a propósito: cada `maestro test` cuesta 15-20 s de arranque —que en el
vídeo son pantallas congeladas— y encadenarlos hace que la duración total sea la
**suma** de los tres roles en vez de la del más largo.

| Rol | Qué hace | De qué depende |
|---|---|---|
| Administrador | Da de alta al entrenador, recibe la solicitud de abono en su bandeja, verifica el DNI y activa el abono de Nuria, publica un vídeo de técnica, consulta la fototeca, revisa los entrenamientos de todo el centro, busca y desactiva una cuenta, mira las métricas de la plataforma, restaura esa misma cuenta y sale | De la **solicitud** de la escaladora; para lo demás, de nadie |
| Entrenador | Entra con la cuenta recién creada, crea el plan con sus fechas, la sesión y el ejercicio, duplica la sesión y edita el plan, habla por el chat, abre lo que la escaladora ha registrado, exporta a Excel, su bandeja, calendario, métricas y sale | Del **alta** y el **vídeo** del administrador, y de la **inscripción** y el **registro** de la escaladora |
| Escaladora | Entra sin abono, **pide la activación con su DNI**, lee su bandeja, recorre perfil, la biblioteca de técnica con sus filtros y los ajustes, se inscribe, chatea, se apunta a la sesión, usa el cronómetro, registra carga y notas, la cierra, revisa su progreso y sale | Del **abono** del administrador y del **plan** del entrenador |

Los cuatro hilos que atraviesan los roles son el **alta del entrenador** (sin el
administrador no hay con qué entrar en el 5556), la **solicitud de abono** (sin
la escaladora el administrador no tiene qué activar), el **abono** (sin el
administrador Nuria no entra) y el **vídeo de técnica** (del administrador al
entrenador y de este a la sesión que Nuria acaba viendo). Las acciones que
desbloquean a otro dispositivo van las primeras de cada flujo, y en ese orden.

La solicitud y el abono se cruzan pero no se bloquean: la escaladora pide la
activación nada más entrar, sin depender de nadie, y el administrador la espera
después de haber dado de alta al entrenador.

## Cómo se sincroniza sin dormir a ciegas

No hay ningún `sleep`. El dispositivo que espera se queda en un
`extendedWaitUntil` —o en un `repeat ... while` cuando la pantalla solo se
recarga al enfocarse— sobre el cambio que provoca **otro** dispositivo, de modo
que la espera y la comprobación son la misma instrucción: si el cambio no llega,
el flujo falla en vez de seguir grabando algo que no demuestra nada.

## Son flujos para grabar, no para probar

Estos tres ficheros **no llevan aserciones de más**: ni un `assertVisible` ni un
`extendedWaitUntil` justo antes de un toque, porque `tapOn` ya espera por su
cuenta a que aparezca el elemento y en un vídeo una comprobación no se ve, solo
se paga. Los `extendedWaitUntil` que quedan son de tres clases y todos hacen
falta: el login, los guardados que van a la red, y las barreras entre
dispositivos.

Sí llevan `waitForAnimationToEnd`, pero **solo detrás de una confirmación**
—abono activado, usuario creado, plan guardado, mensaje recibido, sesión
registrada—. Ahí no son una comprobación: son el tiempo que la acción principal
tarda en poder leerse. Sin ellos el flujo salta al fotograma siguiente en cuanto
el elemento existe y el resultado no llega a verse, que es justo lo que el vídeo
tiene que enseñar. En cualquier otro sitio siguen siendo tiempo muerto.

Para *verificar* la aplicación están los flujos completos de `.maestro/`
(`athlete-full-e2e-flow.yaml` y compañía), que sí recorren casos de error y
comprueban resultados.

## Las notificaciones que sí se ven

Las de la **bandeja de la app** (la campana de la cabecera), que es donde queda
por escrito lo que ha hecho otro dispositivo: al administrador le llega la
solicitud de Nuria con su DNI dentro —y de ahí sale el dato que verifica—, a
ella el «Abono activado», y al entrenador el «Nuevo atleta apuntado» y el
«Entrenamiento completado». Los tres flujos abren la campana en el momento en
que el aviso ya existe, y cada uno desliza para refrescar: la bandeja se puebla
al arrancar la app y con un sondeo de 60 s, así que sin el gesto se estaría
esperando hasta un minuto a que apareciera algo que ya está en el servidor.

Los **push del sistema** (la banderola sobre la pantalla) no salen en estos
vídeos y no es un fallo de la coreografía: `usePushNotifications` solo pide token
si `Device.isDevice`, que en un emulador es `false`, así que no hay token que
registrar y el backend no tiene a dónde enviar. Para verlos haría falta un
dispositivo real con una build de EAS.

Solo dos enlaces se ven cambiar **sin tocar la pantalla**:

- **Abono** — `app/no-membership.tsx` sondea `/users/membership` cada 20 s y hace
  `router.replace('/(tabs)')` en cuanto hay acceso.
- **Chat** — `socket.io` con `join_plan_room` y difusión de `new_message`.

Las demás listas se recargan con `useFocusEffect`, así que su causalidad se ve al
volver a entrar en la pantalla o al deslizar para refrescar (la lista de planes
tiene `RefreshControl`).

## Cosas que hay que respetar

- **`-read-only` en las tres instancias.** Se usa un único AVD lanzado tres veces
  en vez de clonarlo: evita copiar 5,9 GB por clon. Si una instancia arranca sin
  `-read-only`, retiene el bloqueo de escritura y las otras dos se niegan a
  arrancar. Contrapartida: ninguna persiste cambios, así que para **instalar un
  APK nuevo** hay que arrancar una sola instancia sin esa opción.
- **El teclado de voz como predeterminado, y hay que reponerlo en cada
  arranque.** Con `-read-only` el ajuste no persiste, y el emulador vuelve al
  teclado normal. Eso rompe la grabación de dos maneras distintas: el panel tapa
  los botones de la mitad inferior —«Crear Usuario» en el alta, «Solicitar
  activación» en el DNI— y Maestro los da por pulsados, porque el elemento está
  en la jerarquía aunque el toque aterrice en el teclado; y los campos que
  quedan debajo del panel dejan de encontrarse (`coach-plan-desc-input`), con la
  misma pinta de APK obsoleto. `demo-3-emuladores-arranque.sh` lo pone en los
  tres al terminar de arrancar.
- **Ni un `hideKeyboard` en los tres flujos.** Se graban con el teclado de voz
  como predeterminado —no autocorrige ni tapa pantalla—, así que no hay teclado
  que ocultar y Maestro lo traduce en un «atrás» que saca de la pantalla: el
  toque siguiente falla con `Element not found` sobre un testID que sí existe, y
  parece un APK obsoleto sin serlo. Los campos se encadenan tocando el
  siguiente directamente.
- **`XDG_CACHE_HOME` distinto por proceso Maestro.** Si no, los procesos
  concurrentes comparten `~/.cache/maestro/logs/<timestamp al segundo>` y el
  primero que termina lo borra mientras los demás lo recorren: excepción al salir
  y código de salida engañoso. `--debug-output` **no** lo evita.
- **Matar las JVM de Maestro huérfanas antes de empezar.** Una que sobreviva a su
  emulador deja el driver a medias y a partir de ahí todo falla con
  `UNAVAILABLE ... Command failed (tcp:7001): closed`; ni `--reinstall-driver` lo
  arregla. El director ya lo hace. Ojo con el patrón: un `pkill -f maestro` casa
  también con el propio script y se mata a sí mismo.
- **Memoria.** Es el recurso crítico: el OOM killer se llevó un emulador entero
  durante las pruebas. Bajar la RAM del huésped **no ayuda** (el RSS lo dominan
  los búferes de GPU: ~2,3 GB tanto a 2048 como a 1536 MB) y por debajo de 2048
  la instrumentación de Maestro ya no arranca. El margen se saca limitando la JVM
  de Maestro y no solapando más de dos procesos. **Conviene cerrar el IDE y el
  navegador antes de grabar.**
- **La duración se garantiza en el montaje.** El paso final acelera la grabación
  lo justo para entrar en el máximo pedido (`DEMO_MAX_SEG`, 175 s por defecto).
  No se recorta ningún paso: se reproduce más rápido. Se conserva también el
  vídeo a velocidad real.
- **No grabar cada emulador por separado.** Tres `adb screenrecord` simultáneos
  con el mismo `--time-limit 120` devolvieron 149,5 / 110,8 / 170,9 s: al
  montarlos uno al lado de otro los paneles se desincronizan. Se captura el
  escritorio una sola vez con `x11grab` y se recorta cada rol de ahí.
- **Colocación de ventanas sin `wmctrl` ni `xdotool`** (no están instalados): el
  emulador lee `window.x`, `window.y` y `window.scale` de `emulator-user.ini` al
  arrancar, así que el script reescribe ese fichero entre un lanzamiento y el
  siguiente.

## Lo que no entra

- **«Ver técnica» no se pulsa.** El botón queda a la vista dentro del ejercicio,
  pero abre el vídeo con `Linking.openURL`, es decir, fuera de la app: el clip
  acabaría enseñando un navegador. Que el vídeo llega hasta la escaladora ya se
  ve en su biblioteca, filtrada por «Fuerza».
- **Borrar un mensaje propio del chat** (mantener pulsado) se queda fuera: para
  enseñarlo habría que escribir un mensaje de relleno y borrarlo, y a cambio se
  pierde la conversación que sí importa.
- **La foto del ejercicio no se sube desde el flujo**: `(admin)/photos/create.tsx`
  abre el selector de la galería del sistema (`ImagePicker.launchImageLibraryAsync`),
  que queda fuera del árbol de la app. La fototeca se enseña consultándola, y el
  ejercicio usa una foto ya sembrada. El vídeo de técnica sí se da de alta en
  vivo porque es una URL.
