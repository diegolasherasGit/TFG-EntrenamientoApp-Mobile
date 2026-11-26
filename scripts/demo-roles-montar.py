#!/usr/bin/env python3
"""
Monta un vídeo de rol a partir de la grabación en bruto y del registro de
Maestro (--debug-output), sin tocar nada a mano.

Maestro apunta cada comando con su hora de inicio (epoch en ms, reloj del host)
y su duración. screenrecord no da marcas, pero el director apunta la hora del
host justo antes de lanzar cada segmento. Con las dos cosas se sabe qué pasa en
cada segundo del vídeo, y de ahí sale el montaje:

  - Se corta lo que hay antes del primer comando (el arranque de Maestro, que
    en pantalla es el panel quieto 15-20 s) y lo que sobra tras el último.
  - Lo que se teclea (inputText, eraseText) va acelerado: el espectador ve
    rellenarse el campo, pero no espera a que se escriba letra a letra.
  - Las esperas largas (guardados que van a la red, búsquedas con scroll) se
    dejan correr un momento a velocidad real y el resto se acelera.
  - Los huecos entre comandos (lo que Maestro tarda en evaluar la condición de
    un repeat, en buscar el siguiente elemento) también se aceleran: en
    pantalla son segundos de nada.
  - Las pausas para leer un resultado se marcan en el flujo con un
    extendedWaitUntil opcional sobre "__pausa__", que no aparece nunca: espera
    su timeout entero y aquí se deja a velocidad real.

Todo lo demás —toques, navegación, confirmaciones— queda a velocidad real: un
vídeo acelerado entero se lee como que se esconde lentitud.

Uso:
  demo-roles-montar.py --debug DIR --epochs FICHERO --out SALIDA.mp4 seg_0.mp4 [seg_1.mp4 ...]
"""
import argparse
import glob
import json
import os
import subprocess
import sys

# ---------------------------------------------------------------- criterio
ESCRITURA = {"inputTextCommand", "eraseTextCommand", "inputRandomCommand"}
PAUSA = {"waitForAnimationToEndCommand"}
SIN_PANTALLA = {"defineVariablesCommand", "applyConfigurationCommand",
                "evalScriptCommand", "runScriptCommand"}

MARCA_PAUSA = "__pausa__"

VEL_ESCRITURA = 4.5     # lo tecleado
VEL_ESPERA = 2.5        # el resto de un comando largo
VEL_HUECO = 3.0         # entre comandos
REAL_ANTES = 0.8        # segundos de un comando que se ven a velocidad real
HUECO_REAL = 0.3        # y de un hueco
PAUSA_MAX = 1.5         # tope de un waitForAnimationToEnd; lo que pase, acelerado
PREVIO = 0.8            # panel quieto antes del primer toque, para situarse
COLA = 0.6              # tras el último comando


def duracion(path):
    """Duración en segundos, o None si el fichero no se puede leer."""
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path], text=True)
    try:
        return float(out.strip())
    except ValueError:
        return None


def comandos(debug_dir):
    ficheros = glob.glob(os.path.join(debug_dir, "**", "commands-*.json"), recursive=True)
    if not ficheros:
        sys.exit(f"no hay commands-*.json en {debug_dir}")
    # el del flujo grabado es el más reciente
    f = max(ficheros, key=os.path.getmtime)
    lista = []
    for e in json.load(open(f)):
        cmd = e.get("command", {})
        meta = e.get("metadata", {})
        if not cmd or "timestamp" not in meta:
            continue
        tipo = next(iter(cmd))
        # runFlow/repeat envuelven a otros comandos que ya vienen en la lista:
        # contarlos también solaparía tramos
        if tipo in ("runFlowCommand", "repeatCommand", "retryCommand"):
            continue
        if tipo in SIN_PANTALLA:
            continue
        if MARCA_PAUSA in json.dumps(cmd, ensure_ascii=False):
            tipo = "pausa"
        ini = meta["timestamp"] / 1000.0
        lista.append((ini, ini + meta.get("duration", 0) / 1000.0, tipo))
    lista.sort()
    return lista


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--debug", required=True)
    ap.add_argument("--epochs", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--desfase", type=float, default=0.6,
                    help="lo que tarda screenrecord en empezar a grabar tras lanzarlo (s)")
    ap.add_argument("segmentos", nargs="+")
    a = ap.parse_args()

    epochs = [int(l) / 1000.0 + a.desfase for l in open(a.epochs) if l.strip()]
    segs = list(a.segmentos)
    durs = [duracion(s) for s in segs]
    # Si el flujo termina justo después de que empiece un segmento, ese trozo se
    # queda sin cerrar (ffprobe no le ve duración). Se descarta: son los últimos
    # segundos, que el recorte final tampoco usa.
    while durs and durs[-1] is None:
        print(f"  aviso: {os.path.basename(segs[-1])} quedó sin cerrar, se descarta")
        segs.pop()
        durs.pop()
    if not segs:
        sys.exit("ningún segmento utilizable")
    if any(d is None for d in durs):
        sys.exit("hay un segmento intermedio ilegible")
    epochs = epochs[:len(segs)]
    acum = [sum(durs[:i]) for i in range(len(durs))]

    def en_video(t):
        """Hora del host -> segundo del vídeo concatenado."""
        k = 0
        for i, e in enumerate(epochs):
            if t >= e:
                k = i
        return max(0.0, min(acum[k] + (t - epochs[k]), acum[-1] + durs[-1]))

    cmds = [(en_video(i), en_video(f), t) for i, f, t in comandos(a.debug)]
    if not cmds:
        sys.exit("el registro no trae comandos con pantalla")

    # Una pausa («__pausa__») es un extendedWaitUntil que nunca se cumple, así que
    # Maestro la apunta con duración cero: el tiempo real queda como hueco hasta
    # el comando siguiente. Sin esto, la pausa se aceleraría como un hueco más y
    # la pantalla que se quería enseñar se iría en un suspiro.
    fin_video = acum[-1] + durs[-1]
    for i, (c0, c1, tipo) in enumerate(cmds):
        if tipo != "pausa":
            continue
        hasta = cmds[i + 1][0] if i + 1 < len(cmds) else max(c1, fin_video - 1.2)
        cmds[i] = (c0, max(c1, hasta), tipo)

    ini = max(0.0, cmds[0][0] - PREVIO)
    fin = min(acum[-1] + durs[-1], cmds[-1][1] + COLA)

    # tramos [desde, hasta, velocidad] que cubren de ini a fin sin solaparse
    plan, t = [], ini

    def tramo(d, h, v):
        if h > d:
            plan.append([d, h, v])

    for c0, c1, tipo in cmds:
        c0, c1 = max(c0, ini), min(c1, fin)
        if c0 > t:                                   # hueco entre comandos
            if c0 - t > HUECO_REAL + 0.2:
                tramo(t, t + HUECO_REAL, 1.0)
                tramo(t + HUECO_REAL, c0, VEL_HUECO)
            else:
                tramo(t, c0, 1.0)
        c0 = max(c0, t)
        if c1 <= c0:
            continue
        if tipo == "pausa":
            tramo(c0, c1, 1.0)
        elif tipo in ESCRITURA:
            tramo(c0, c1, VEL_ESCRITURA)
        elif tipo in PAUSA and c1 - c0 > PAUSA_MAX:
            tramo(c0, c0 + PAUSA_MAX, 1.0)
            tramo(c0 + PAUSA_MAX, c1, VEL_ESPERA)
        elif tipo not in PAUSA and c1 - c0 > REAL_ANTES + 0.6:
            tramo(c0, c0 + REAL_ANTES, 1.0)
            tramo(c0 + REAL_ANTES, c1, VEL_ESPERA)
        else:
            tramo(c0, c1, 1.0)
        t = c1
    tramo(t, fin, 1.0)

    fusion = []
    for p in plan:
        if fusion and fusion[-1][2] == p[2] and abs(fusion[-1][1] - p[0]) < 1e-3:
            fusion[-1][1] = p[1]
        else:
            fusion.append(p)
    fusion = [p for p in fusion if p[1] - p[0] > 0.04]

    total = sum((h - d) / v for d, h, v in fusion)
    print(f"  bruto {acum[-1] + durs[-1]:.1f}s -> recorte {fin - ini:.1f}s -> montado {total:.1f}s"
          f" ({len(fusion)} tramos)")

    # concat de los segmentos en bruto y, sobre eso, un trim+setpts por tramo
    entradas = []
    for s in segs:
        entradas += ["-i", s]
    filtro = "".join(f"[{i}:v]" for i in range(len(segs)))
    filtro += f"concat=n={len(segs)}:v=1:a=0,fps=30,split={len(fusion)}"
    filtro += "".join(f"[s{i}]" for i in range(len(fusion))) + ";"
    for i, (d, h, v) in enumerate(fusion):
        filtro += (f"[s{i}]trim=start={d:.3f}:end={h:.3f},"
                   f"setpts=(PTS-STARTPTS)/{v}[t{i}];")
    filtro += "".join(f"[t{i}]" for i in range(len(fusion)))
    filtro += f"concat=n={len(fusion)}:v=1:a=0,fps=30,format=yuv420p[v]"

    subprocess.check_call(
        ["ffmpeg", "-v", "error", "-y", *entradas, "-filter_complex", filtro,
         "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-movflags", "+faststart", a.out])


if __name__ == "__main__":
    main()
