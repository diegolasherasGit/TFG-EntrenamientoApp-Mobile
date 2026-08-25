#!/usr/bin/env bash
# Captura SOLO la pantalla del móvil. En este emulador screenrecord solo cierra bien
# el mp4 al alcanzar --time-limit (SIGINT lo corrompe), así que se usa un límite
# generoso y luego se recorta. Pre-lanza la app para que el arranque de Maestro
# (~15s) no muestre el escritorio Android. Registra marcas de tiempo para recorte.
set -u
cd "$(dirname "$0")/.."
OUT=recordings
mkdir -p "$OUT"
APP=com.diego.tfgbulderland

cap(){
  local nombre="$1" flow="$2" limit="$3"
  echo "===== $nombre (limit ${limit}s) ====="
  pnpm run seed:maestro:docker >/tmp/seed_$nombre.log 2>&1 || { echo "SEED FALLO $nombre"; return 1; }
  # pre-lanzar la app: el preroll de arranque de Maestro mostrará la app, no el escritorio
  adb shell monkey -p $APP -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 3
  adb shell rm -f /sdcard/cap.mp4 2>/dev/null
  local t0=$(date +%s.%N)
  adb shell screenrecord --time-limit "$limit" --bit-rate 14000000 /sdcard/cap.mp4 &
  local sr=$!
  sleep 1
  local tm0=$(date +%s.%N)
  maestro test --config config.yaml ".maestro/$flow" >"/tmp/cap_$nombre.log" 2>&1
  local code=$?
  local tm1=$(date +%s.%N)
  echo "[flow] $nombre EXIT=$code"
  # marcas relativas al inicio de screenrecord (para recorte posterior)
  awk -v a=$t0 -v b=$tm0 -v c=$tm1 'BEGIN{printf "  sr_start=0  maestro_start=%.1f  maestro_end=%.1f (offsets en el vídeo)\n", b-a, c-a}' | tee /tmp/marks_$nombre.txt
  # esperar a que screenrecord alcance el límite y cierre el mp4 limpio
  wait $sr 2>/dev/null
  adb pull /sdcard/cap.mp4 "$OUT/${nombre}_raw.mp4" >/dev/null 2>&1
  adb shell rm -f /sdcard/cap.mp4 2>/dev/null
  echo "  raw dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/${nombre}_raw.mp4" 2>/dev/null)s"
}

cap athlete athlete-full-e2e-flow.yaml 300
cap coach   coach-full-e2e-flow.yaml   340
echo "DONE"
