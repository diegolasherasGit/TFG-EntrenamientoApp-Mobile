#!/usr/bin/env bash
# ============================================================================
#  Demostracion coreografiada en tres emuladores — un rol por dispositivo
#
#  Los flujos de los tres roles corren sobre la misma base de datos y se
#  sincronizan SIN dormir a ciegas: el emulador que espera se queda en un
#  extendedWaitUntil sobre el cambio que provoca otro emulador, de modo que la
#  espera y la comprobacion son la misma instruccion. Si el cambio no llega,
#  el flujo falla en vez de seguir grabando algo que no demuestra nada.
#
#  Dos momentos ocurren de verdad en vivo, sin que nadie toque la pantalla que
#  cambia:
#    - Acto 1: el administrador activa el abono y la pantalla de la escaladora
#      pasa sola de "Solicitud en revision" a la aplicacion (no-membership.tsx
#      sondea cada 20 s).
#    - Acto 5: el chat del plan va por socket.io, asi que cada mensaje aparece
#      en el otro dispositivo al instante.
#  El resto de la causalidad se ve con un gesto (deslizar para refrescar) o al
#  volver a entrar en la pantalla, porque esas listas se recargan al enfocarse.
#
#  Dos cosas que hay que respetar o la ejecucion se rompe:
#    - XDG_CACHE_HOME por proceso. Sin el, los Maestro concurrentes comparten
#      ~/.cache/maestro/logs/<timestamp al segundo> y el primero que termina lo
#      borra mientras los demas lo recorren (NoSuchFileException al salir, con
#      codigo de salida enganoso). --debug-output NO lo evita.
#    - No mas de dos Maestro a la vez y con la JVM limitada. El OOM killer ya
#      se llevo un emulador entero con tres procesos sin limitar.
#
#  Uso:
#    ./scripts/demo-3-emuladores-arranque.sh     # tres emuladores -read-only
#    (backend + mongo en marcha y pnpm run seed:maestro aplicado)
#    ./scripts/demo-3-emuladores.sh
# ============================================================================
set -u
cd "$(dirname "$0")/.."

ADMIN=${ADMIN_DEV:-emulator-5554}
COACH=${COACH_DEV:-emulator-5556}
NURIA=${NURIA_DEV:-emulator-5558}

BASE=${DEMO_OUT:-/tmp/demo3}
LOG="$BASE/logs"; CACHE="$BASE/cache"
mkdir -p "$LOG" "$CACHE"
declare -A PID RES
FALLOS=0

# La JVM de Maestro sin limitar ronda 1 GB; con tope se queda en la mitad y
# deja aire para los tres emuladores.
export JAVA_OPTS="${JAVA_OPTS:--Xmx320m -XX:MaxMetaspaceSize=160m}"

run() {
  local dev="$1" seg="$2"
  mkdir -p "$CACHE/$seg"
  XDG_CACHE_HOME="$CACHE/$seg" maestro --udid "$dev" test \
      --config config.yaml ".maestro/demo3/$seg.yaml" > "$LOG/$seg.log" 2>&1 &
  PID[$seg]=$!
  echo "    · $seg  ($dev)"
}

join() {
  for seg in "$@"; do
    wait "${PID[$seg]}"; local c=$?
    RES[$seg]=$c
    if [ $c -ne 0 ]; then
      FALLOS=$((FALLOS+1))
      echo "    !! $seg FALLO (exit $c)"
      grep -E "FAILED|Assertion|Exception" "$LOG/$seg.log" | head -3 | sed 's/^/       /'
    fi
  done
}

# Preflight. Una JVM de Maestro puede sobrevivir a su propio emulador (por un
# timeout o un emulador caido) y dejar el driver a medias; a partir de ahi TODO
# falla con "UNAVAILABLE ... Command failed (tcp:7001): closed" y ni siquiera
# --reinstall-driver lo arregla. Se limpian antes de empezar.
#
# El patron ancla en la ruta de la JVM a proposito: un "pkill -f maestro" casa
# tambien con el shell que ejecuta este script y se mata a si mismo.
for pid in $(pgrep -f "^/usr/lib/jvm.*maestro.cli.AppKt" 2>/dev/null); do
  echo "Preflight: matando JVM de Maestro huerfana ($pid)"
  kill -9 "$pid" 2>/dev/null
done
for d in "$ADMIN" "$COACH" "$NURIA"; do
  adb -s "$d" forward --remove-all >/dev/null 2>&1
done

# Un unico flujo por rol y los tres a la vez. Antes eran trece segmentos
# encadenados por el director: cada "maestro test" cuesta 15-20 s de arranque
# (que en el video son pantallas congeladas) y el total era la SUMA de los tres
# roles. Con un flujo por rol el total pasa a ser el del rol mas largo, y las
# esperas entre dispositivos viven dentro de cada flujo como barreras.
echo "Lanzando los tres roles en paralelo"
run "$ADMIN" admin
run "$COACH" entrenador
run "$NURIA" escaladora
join admin entrenador escaladora

echo
echo "== RESUMEN =="
for k in admin entrenador escaladora; do
  printf "  %-12s exit %s\n" "$k" "${RES[$k]:-no ejecutado}"
done
echo "  fallos: $FALLOS"
exit $(( FALLOS > 0 ? 1 : 0 ))
