#!/usr/bin/env bash
# ============================================================================
#  Graba los tres vídeos de rol de la defensa, uno detrás de otro, en un solo
#  emulador y sobre una sola siembra: lo que crea el administrador lo usa el
#  entrenador, y lo de los dos lo usa la escaladora.
#
#  Por cada rol:
#    1. entra con .maestro/demo-roles/entrar.yaml SIN grabar (ningún vídeo
#       enseña el login);
#    2. arranca screenrecord y lanza el flujo del rol con --debug-output;
#    3. para la grabación, se la baja y la monta con demo-roles-montar.py, que
#       usa los tiempos de Maestro para quitar el arranque y acelerar solo lo
#       que se teclea y las esperas.
#
#  Requisitos: backend y Mongo en Docker, el emulador arrancado con la APK
#  release instalada. La siembra la hace este script (DEMO_SEMBRAR=0 la salta).
#
#  Uso:  ./scripts/demo-roles-grabar.sh [admin] [entrenador] [atleta]
#        (sin argumentos, los tres en orden)
# ============================================================================
set -uo pipefail
cd "$(dirname "$0")/.."

DEV=${DEMO_DEVICE:-emulator-5554}
OUT=${DEMO_VIDEO_DIR:-recordings/demo-roles}
TMP=${DEMO_TMP:-/tmp/demo-roles}
FLOWS=.maestro/demo-roles
mkdir -p "$OUT" "$TMP"

ROLES=("$@")
[ ${#ROLES[@]} -eq 0 ] && ROLES=(admin entrenador atleta)

declare -A FLUJO=([admin]=1-admin.yaml [entrenador]=2-entrenador.yaml [atleta]=3-atleta.yaml)
declare -A EMAIL=([admin]=administrador@bulderland.com
                  [entrenador]=hugo.entrenador@bulderland.com
                  [atleta]=rocio.atleta@bulderland.com)
declare -A PASS=([admin]=password123 [entrenador]=Password123 [atleta]=password123)
declare -A BIENVENIDA=([admin]="Panel de Administrador"
                       [entrenador]=".*Hola, Hugo.*"
                       [atleta]=".*Hola, Roc.*")

# El teclado normal y sin corrector ortográfico. El de voz (el de demo3) es
# más fiable para Maestro, pero en vídeo enseña un panel con un micrófono y
# «Try saying something»; y el corrector subraya en rojo cada palabra en
# español. Maestro ya cierra el teclado con Enter donde tapa un botón.
teclado_normal() {
  adb -s "$DEV" shell ime set com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME >/dev/null 2>&1
  adb -s "$DEV" shell settings put secure spell_checker_enabled 0 >/dev/null 2>&1
}

if [ "${DEMO_SEMBRAR:-1}" = "1" ] && [ "${ROLES[0]}" = "admin" ]; then
  echo ">> Sembrando la base de datos"
  (cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro:docker) >"$TMP/seed.log" 2>&1 \
    || { echo "ERROR en la siembra (ver $TMP/seed.log)"; exit 1; }
fi

adb -s "$DEV" shell cmd uimode night no >/dev/null 2>&1

for rol in "${ROLES[@]}"; do
  echo ">> [$rol]"

  # Hugo nace en el vídeo del administrador, sin escaladores: sin esto sus
  # estadísticas saldrían a cero al final del suyo
  if [ "$rol" = "entrenador" ]; then
    (cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:demo-entrenador:docker) \
        >"$TMP/seed-entrenador.log" 2>&1 \
      || { echo "ERROR preparando al entrenador (ver $TMP/seed-entrenador.log)"; exit 1; }
  fi

  # 1. dentro, sin grabar
  if ! maestro --device "$DEV" test "$FLOWS/entrar.yaml" \
        -e EMAIL="${EMAIL[$rol]}" -e PASSWORD="${PASS[$rol]}" \
        -e BIENVENIDA="${BIENVENIDA[$rol]}" >"$TMP/entrar-$rol.log" 2>&1; then
    echo "ERROR al entrar como $rol (ver $TMP/entrar-$rol.log)"; exit 1
  fi
  teclado_normal

  # 2. grabación en segmentos de 170 s (screenrecord corta a los 180)
  STOP="$TMP/stop-$rol"; EPOCHS="$TMP/epochs-$rol.txt"
  rm -f "$STOP" "$EPOCHS"
  adb -s "$DEV" shell 'rm -f /sdcard/demo_seg_*.mp4' >/dev/null 2>&1
  (
    i=0
    while [ ! -f "$STOP" ]; do
      date +%s%3N >>"$EPOCHS"
      adb -s "$DEV" shell screenrecord --bit-rate 8000000 --time-limit 170 \
          "/sdcard/demo_seg_$i.mp4" >/dev/null 2>&1
      i=$((i+1))
    done
  ) &
  GRABADOR=$!
  sleep 1

  DBG="$TMP/debug-$rol"; rm -rf "$DBG"
  maestro --device "$DEV" test --debug-output "$DBG" --flatten-debug-output \
      "$FLOWS/${FLUJO[$rol]}" >"$TMP/flujo-$rol.log" 2>&1
  estado=$?

  sleep 1.5
  touch "$STOP"
  adb -s "$DEV" shell 'pkill -INT screenrecord' >/dev/null 2>&1
  wait "$GRABADOR" 2>/dev/null
  sleep 1

  # 3. bajar y montar
  segs=()
  n=$(wc -l <"$EPOCHS")
  for ((i=0; i<n; i++)); do
    adb -s "$DEV" pull "/sdcard/demo_seg_$i.mp4" "$TMP/$rol-seg_$i.mp4" >/dev/null 2>&1 \
      && segs+=("$TMP/$rol-seg_$i.mp4")
  done

  if [ $estado -ne 0 ]; then
    echo "ERROR: el flujo de $rol ha fallado (ver $TMP/flujo-$rol.log)."
    echo "       La grabación en bruto queda en $TMP/$rol-seg_*.mp4"
    exit 1
  fi

  python3 scripts/demo-roles-montar.py --debug "$DBG" --epochs "$EPOCHS" \
      --out "$OUT/$rol.mp4" "${segs[@]}" || { echo "ERROR al montar $rol"; exit 1; }
  echo "   -> $OUT/$rol.mp4"
done
