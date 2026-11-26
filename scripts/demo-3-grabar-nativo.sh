#!/usr/bin/env bash
# ============================================================================
#  Graba la coreografia de tres emuladores A RESOLUCION NATIVA, un fichero por
#  rol, capturando cada dispositivo por separado con `adb screenrecord`.
#
#  Es la alternativa a demo-3-grabar.sh, y la diferencia es que sacrifica el
#  triptico:
#
#    demo-3-grabar.sh   x11grab del escritorio -> los tres paneles comparten
#                       reloj por construccion, pero cada uno mide ~470x958.
#                       Sirve para el triptico y para clips pequenos.
#    este               screenrecord en cada dispositivo -> 1080x2280 de
#                       verdad, pero los tres relojes se van unos de otros.
#                       Sirve para clips que se ven de UNO EN UNO.
#
#  La desincronizacion que demo-3-grabar.sh evita solo arruina el montaje lado
#  a lado. Tres clips que se proyectan por separado no necesitan compartir
#  reloj: cada uno se ve solo, y lo que encadena el relato es lo que se cuenta
#  encima, no el fotograma exacto.
#
#  Lo que NO cambia respecto a demo-3-grabar.sh es lo importante: una sola
#  siembra y los tres roles sobre la misma base de datos, con las barreras
#  reales entre dispositivos. La cuenta del entrenador la crea el administrador
#  en vivo, asi que este cauce es el unico que puede grabar esa cadena (el de
#  demo-1/demo-2/demo-3-atleta resiembra antes de cada clip y la borraria).
#
#  Uso:
#    (backend + mongo en marcha)
#    ./scripts/demo-3-grabar-nativo.sh
#
#  Variables:
#    DEMO_LIMITE    techo de grabacion por dispositivo (por defecto 420); la
#                   captura se corta antes, al acabar la coreografia
#    DEMO_BITRATE   bits/s de screenrecord (por defecto 8000000)
#    DEMO_VIDEO_DIR carpeta de salida (por defecto recordings/demo3-nativo)
# ============================================================================
set -u
cd "$(dirname "$0")/.."

OUT=${DEMO_VIDEO_DIR:-recordings/demo3-nativo}
BASE=${DEMO_OUT:-/tmp/demo3}
LIMITE=${DEMO_LIMITE:-420}
BITRATE=${DEMO_BITRATE:-8000000}
APP=com.diego.tfgbulderland
STAMP=$(date +%Y%m%d_%H%M%S)
MARCAS="$OUT/marcas_${STAMP}.txt"
mkdir -p "$OUT" "$BASE"

declare -A ROL=( [5554]=admin [5556]=entrenador [5558]=escaladora )
PUERTOS="5554 5556 5558"

echo "== 1. Arrancando los tres emuladores =="
# Aqui no se recolocan ventanas: screenrecord captura la pantalla del
# dispositivo, no la ventana del escritorio, asi que da igual donde estan (e
# incluso da igual que esten tapadas). Por eso se reutiliza el arranque normal.
./scripts/demo-3-emuladores-arranque.sh || exit 1

echo
echo "== 2. Sitio en /sdcard =="
# El fichero crudo ronda BITRATE * LIMITE / 8 bytes. A 8 Mbps y 420 s son unos
# 420 MB por dispositivo; con -read-only eso vive en una capa temporal, asi que
# tambien consume disco del host. Se comprueba antes de empezar y no a mitad.
NECESARIO=$(( BITRATE * LIMITE / 8 / 1024 / 1024 ))
echo "   cada dispositivo necesita ~${NECESARIO} MB"
for p in $PUERTOS; do
  libre=$(adb -s "emulator-$p" shell df /sdcard 2>/dev/null | awk 'NR==2{print int($4/1024)}')
  printf "   emulator-%s (%-10s) libre=%s MB\n" "$p" "${ROL[$p]}" "${libre:-?}"
  if [ -n "${libre:-}" ] && [ "$libre" -eq "$libre" ] 2>/dev/null && [ "$libre" -lt "$NECESARIO" ]; then
    echo "   ERROR: no cabe. Baja DEMO_LIMITE o DEMO_BITRATE."
    exit 1
  fi
done

echo
echo "== 3. Sembrando la base de datos (UNA sola vez, para los tres) =="
( cd ../TFG-EntrenamientoApp-Backend && pnpm run seed:maestro:docker ) >"$BASE/seed.log" 2>&1 \
  || { echo "ERROR: fallo el seed"; tail -5 "$BASE/seed.log"; exit 1; }
echo "   ok"

echo
echo "== 4. Arrancando screenrecord en los tres =="
# --time-limit es solo un techo de seguridad: la grabacion se corta con SIGINT
# en cuanto la coreografia termina, asi que el limite se elige generoso y no
# cuesta nada pasarse.
#
# record-phone-e2e.sh avisa de que en este emulador un SIGINT corrompe el mp4 y
# que hay que esperar al --time-limit. Comprobado en esta imagen: no es asi,
# `pkill -INT screenrecord` cierra el fichero con su moov y ffprobe lo lee. El
# fichero roto ("moov atom not found") de la ultima pasada de demo-3-grabar.sh
# venia del ffmpeg de x11grab, que es otro proceso distinto. Si algun dia
# vuelve a aparecer un fichero ilegible, el paso 7 lo dice por su nombre.
: > "$MARCAS"
echo "limite=${LIMITE}s bitrate=${BITRATE}" >> "$MARCAS"
declare -A SR
for p in $PUERTOS; do
  # pre-lanzar la app: los ~15 s de arranque de Maestro se ven como la app y
  # no como el escritorio de Android
  adb -s "emulator-$p" shell monkey -p $APP -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  adb -s "emulator-$p" shell rm -f /sdcard/cap.mp4 2>/dev/null
done
sleep 3
T0=$(date +%s.%N)
for p in $PUERTOS; do
  adb -s "emulator-$p" shell screenrecord --time-limit "$LIMITE" \
      --bit-rate "$BITRATE" /sdcard/cap.mp4 &
  SR[$p]=$!
  echo "   emulator-$p (${ROL[$p]}) grabando"
done
sleep 1

echo
echo "== 5. Coreografia =="
TC0=$(date +%s.%N)
./scripts/demo-3-emuladores.sh; CODE=$?
TC1=$(date +%s.%N)
# Marcas relativas al inicio de la grabacion, para recortar despues sin ir a
# ojo: el corte util de cada clip empieza cerca de coreografia_ini.
awk -v a="$T0" -v b="$TC0" -v c="$TC1" 'BEGIN{
  printf "coreografia_ini=%.1fs\ncoreografia_fin=%.1fs\n", b-a, c-a }' | tee -a "$MARCAS"

echo
echo "== 6. Cerrando las grabaciones =="
for p in $PUERTOS; do
  adb -s "emulator-$p" shell pkill -INT screenrecord >/dev/null 2>&1
done
for p in $PUERTOS; do wait "${SR[$p]}" 2>/dev/null; done
# el moov se escribe al final: dar margen antes de tirar del fichero
sleep 3

echo
echo "== 7. Descargando =="
for p in $PUERTOS; do
  destino="$OUT/${ROL[$p]}_${STAMP}.mp4"
  adb -s "emulator-$p" pull /sdcard/cap.mp4 "$destino" >/dev/null 2>&1
  adb -s "emulator-$p" shell rm -f /sdcard/cap.mp4 2>/dev/null
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$destino" 2>/dev/null)
  geo=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$destino" 2>/dev/null)
  if [ -z "$dur" ]; then
    echo "   !! $destino ILEGIBLE (sin moov atom): la captura se corto antes de tiempo"
  else
    printf "   %s  %ss  %s\n" "$destino" "${dur%.*}" "$geo"
  fi
done

echo
echo "Marcas de recorte en $MARCAS"
echo "Coreografia exit=$CODE"
exit $CODE
