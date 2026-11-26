#!/usr/bin/env bash
# ============================================================================
#  Arranca las tres instancias del emulador para la demostracion coreografiada.
#
#  Se usa UN SOLO AVD (e2e_pixel) lanzado tres veces con -read-only en vez de
#  clonarlo: evita copiar 5,9 GB por clon y garantiza que los tres dispositivos
#  tengan exactamente la misma configuracion. -read-only debe ir en TODAS las
#  instancias; si una arranca sin el, retiene el bloqueo de escritura y las
#  demas se niegan a arrancar.
#
#  Contrapartida de -read-only: ninguna instancia persiste cambios en userdata.
#  Para instalar un APK nuevo hay que arrancar una sola instancia SIN la opcion.
#
#  La memoria es el recurso critico: el OOM killer se llevo un emulador. Bajar la
#  RAM del huesped NO ayuda (el RSS lo dominan los buferes de GPU: 2,3 GB tanto
#  a 2048 como a 1536 MB) y por debajo de 2048 la instrumentacion de Maestro ya
#  no arranca. El margen se saca limitando la JVM de Maestro y no solapando mas
#  de dos procesos Maestro a la vez.
# ============================================================================
set -u
SDK=${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}
AVD=${DEMO_AVD:-e2e_pixel}
RAM=${DEMO_RAM:-2048}
LOGDIR=${DEMO_OUT:-/tmp/demo3}/emu
mkdir -p "$LOGDIR"

libre=$(free -m | awk 'NR==2{print $7}')
echo "Memoria disponible antes de arrancar: ${libre} MB"
if [ "$libre" -lt 7000 ]; then
  echo "AVISO: por debajo de ~7 GB disponibles el OOM killer puede llevarse un"
  echo "       emulador a mitad de grabacion. Cierra el IDE y el navegador."
fi

for p in 5554 5556 5558; do
  if adb -s "emulator-$p" get-state >/dev/null 2>&1; then
    echo "  emulator-$p ya esta levantado"
    continue
  fi
  echo "  arrancando emulator-$p (${RAM} MB)"
  nohup "$SDK/emulator/emulator" -avd "$AVD" -read-only -port "$p" \
      -memory "$RAM" -gpu host -no-snapshot -no-boot-anim -no-audio \
      > "$LOGDIR/emu_$p.log" 2>&1 &
  sleep 20
done

# El teclado de voz como predeterminado. Con el teclado normal, el panel tapa
# los botones de la mitad inferior (el "Crear Usuario" del alta, el "Solicitar
# activacion" del DNI) y Maestro los da por pulsados: el toque aterriza en el
# teclado y el flujo sigue como si nada hasta fallar en la comprobacion
# siguiente. Las instancias van con -read-only, asi que esto NO persiste y hay
# que reponerlo en cada arranque.
ime_de_voz() {
  local voz="com.google.android.tts/com.google.android.apps.speech.tts.googletts.settings.asr.voiceime.VoiceInputMethodService"
  for p in 5554 5556 5558; do
    adb -s "emulator-$p" shell ime enable "$voz" >/dev/null 2>&1
    adb -s "emulator-$p" shell ime set "$voz" >/dev/null 2>&1
  done
  echo "  teclado de voz puesto como predeterminado en los tres"
}

echo "Esperando a que arranquen los tres..."
for i in $(seq 1 60); do
  n=0
  for p in 5554 5556 5558; do
    [ "$(timeout 5 adb -s "emulator-$p" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && n=$((n+1))
  done
  printf "\r  arrancados=%s/3  libre=%sMB " "$n" "$(free -m | awk 'NR==2{print $7}')"
  [ $n -eq 3 ] && { echo; ime_de_voz; echo "Listos."; adb devices; exit 0; }
  sleep 10
done
echo; echo "ERROR: no arrancaron los tres a tiempo"; adb devices; exit 1
