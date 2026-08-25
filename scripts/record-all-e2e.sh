#!/usr/bin/env bash
# Graba en local los tres flows E2E (atleta, coach, admin), reseedeando antes de cada uno.
set -u
cd "$(dirname "$0")/.."
OUT=recordings
mkdir -p "$OUT"
STAMP=$(date +%Y%m%d_%H%M%S)
declare -A RES

seed_then_record () {
  local nombre="$1" flow="$2"
  echo "===================== $nombre ====================="
  echo "[seed] $nombre"
  pnpm run seed:maestro:docker >/tmp/seed_$nombre.log 2>&1 || { echo "SEED FALLO $nombre"; tail -5 /tmp/seed_$nombre.log; RES[$nombre]="SEED_FAIL"; return; }
  echo "[record] $nombre -> $OUT/${nombre}_${STAMP}.mp4"
  maestro record --local --config config.yaml ".maestro/$flow" "$OUT/${nombre}_${STAMP}.mp4" >"/tmp/rec_$nombre.log" 2>&1
  local code=$?
  RES[$nombre]=$code
  echo "[done] $nombre EXIT=$code"
  tail -4 "/tmp/rec_$nombre.log"
}

seed_then_record athlete athlete-full-e2e-flow.yaml
seed_then_record coach   coach-full-e2e-flow.yaml
seed_then_record admin   admin-full-e2e-flow.yaml

echo "===================== RESUMEN ====================="
for k in athlete coach admin; do echo "  $k -> EXIT ${RES[$k]:-?}"; done
echo "Vídeos en: $(pwd)/$OUT"
ls -la "$OUT"/*_${STAMP}.mp4 2>/dev/null
