#!/usr/bin/env bash
# ============================================================================
#  Graba la demostracion coreografiada de los tres emuladores.
#
#  NO se graba cada emulador por separado con adb screenrecord: en este equipo
#  tres capturas lanzadas a la vez con el mismo --time-limit 120 devolvieron
#  149,5 / 110,8 / 170,9 s. Al montarlas una al lado de otra los paneles se
#  desincronizan y la causalidad —que es lo unico que este video demuestra—
#  deja de verse. Se captura el escritorio entero UNA sola vez con x11grab, de
#  modo que los tres paneles comparten reloj por construccion, y despues se
#  recorta cada rol de esa misma grabacion: los tres videos individuales salen
#  sincronizados entre si sin alinear nada.
#
#  Las ventanas se colocan sin wmctrl ni xdotool (no estan instalados y harian
#  falta permisos de root): el emulador lee window.x/window.y/window.scale de
#  emulator-user.ini AL ARRANCAR, asi que se reescribe el fichero entre un
#  lanzamiento y el siguiente. Por eso los emuladores se arrancan aqui y no con
#  demo-3-emuladores-arranque.sh.
# ============================================================================
set -u
cd "$(dirname "$0")/.."
SDK=${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}
AVD=${DEMO_AVD:-e2e_pixel}
INI="$HOME/.android/avd/$AVD.avd/emulator-user.ini"
OUT=${DEMO_VIDEO_DIR:-recordings/demo3}
BASE=${DEMO_OUT:-/tmp/demo3}
mkdir -p "$OUT" "$BASE/emu"

# Geometria: el AVD es 1080x2280; a escala 0,42 cada ventana ocupa 454x958 y
# las tres caben de sobra en un escritorio de 1920x1080.
ESCALA=${DEMO_SCALE:-0.42}
Y=${DEMO_Y:-40}
declare -A X=( [5554]=40 [5556]=510 [5558]=980 )
declare -A ROL=( [5554]=admin [5556]=entrenador [5558]=escaladora )
REGION=${DEMO_REGION:-1420x1010+30+30}   # WxH+X+Y del escritorio a capturar

echo "== 1. Apagando emuladores =="
for p in 5554 5556 5558; do adb -s "emulator-$p" emu kill >/dev/null 2>&1; done
sleep 8

echo "== 2. Arrancando cada emulador en su posicion =="
for p in 5554 5556 5558; do
  cat > "$INI" <<INI
window.x = ${X[$p]}
window.y = $Y
window.scale = $ESCALA
resizable.config.id = -1
posture = 0
INI
  echo "   emulator-$p (${ROL[$p]}) en x=${X[$p]}"
  nohup "$SDK/emulator/emulator" -avd "$AVD" -read-only -port "$p" \
      -memory "${DEMO_RAM:-2048}" -gpu host -no-snapshot -no-boot-anim -no-audio \
      > "$BASE/emu/emu_$p.log" 2>&1 &
  # se espera a que arranque antes de reescribir el ini para el siguiente
  for i in $(seq 1 60); do
    [ "$(timeout 5 adb -s "emulator-$p" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
    sleep 5
  done
done
adb devices

echo "== 3. Sembrando la base de datos =="
( cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro:docker ) >"$BASE/seed.log" 2>&1 \
  || { echo "ERROR: fallo el seed"; tail -5 "$BASE/seed.log"; exit 1; }

echo "== 4. Grabando el escritorio ($REGION) =="
STAMP=$(date +%Y%m%d_%H%M%S)
CRUDO="$OUT/demo3_${STAMP}.mp4"
ffmpeg -y -f x11grab -framerate 24 -video_size "${REGION%%+*}" \
       -i ":0.0+${REGION#*+}" -c:v libx264 -preset ultrafast -crf 20 \
       -pix_fmt yuv420p "$CRUDO" > "$BASE/ffmpeg.log" 2>&1 &
FF=$!
sleep 3

echo "== 5. Coreografia =="
./scripts/demo-3-emuladores.sh; CODE=$?

echo "== 6. Cerrando la grabacion =="
kill -INT $FF 2>/dev/null; wait $FF 2>/dev/null
echo "   $CRUDO  ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$CRUDO" 2>/dev/null)s)"

echo "== 7. Recortando un video por rol de la MISMA captura =="
# Ancho de cada panel dentro de la region capturada. Se deduce de la separacion
# entre ventanas para no depender de medir a mano.
ANCHO=$(( ${X[5556]} - ${X[5554]} ))
for i in 0 1 2; do
  p=$(echo "5554 5556 5558" | cut -d' ' -f$((i+1)))
  ffmpeg -y -v error -i "$CRUDO" -filter:v "crop=${ANCHO}:in_h:$((i*ANCHO)):0" \
         -c:v libx264 -preset veryfast -crf 22 "$OUT/${ROL[$p]}_${STAMP}.mp4" \
    && echo "   $OUT/${ROL[$p]}_${STAMP}.mp4"
done

echo "== 8. Ajustando la duracion al maximo pedido =="
# El limite de duracion se garantiza aqui y no confiando en que la coreografia
# salga corta: se acelera lo justo para entrar en LIMITE segundos. Ningun paso
# se recorta, solo se reproduce mas rapido.
LIMITE=${DEMO_MAX_SEG:-175}
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$CRUDO" 2>/dev/null | cut -d. -f1)
if [ -n "$DUR" ] && [ "$DUR" -gt "$LIMITE" ]; then
  FACTOR=$(awk -v d="$DUR" -v l="$LIMITE" 'BEGIN{printf "%.3f", d/l}')
  echo "   $DUR s -> $LIMITE s (x$FACTOR)"
  for v in "$OUT"/*_${STAMP}.mp4; do
    ffmpeg -y -v error -i "$v" -filter:v "setpts=PTS/$FACTOR" -an \
           -c:v libx264 -preset veryfast -crf 22 "${v%.mp4}_3min.mp4" \
      && echo "   ${v%.mp4}_3min.mp4"
  done
else
  echo "   $DUR s: ya cabe en $LIMITE s, no se acelera"
fi

echo
echo "Coreografia exit=$CODE"
ls -lh "$OUT"/*_${STAMP}.mp4 | awk '{print "  ", $5, $9}'
exit $CODE
