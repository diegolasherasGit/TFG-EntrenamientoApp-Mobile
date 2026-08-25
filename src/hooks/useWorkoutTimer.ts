import { useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';

export type TimerMode = 'stopwatch' | 'countdown';

const MIN_COUNTDOWN_SEC = 5;
const MAX_COUNTDOWN_SEC = 60 * 60;
const DEFAULT_COUNTDOWN_SEC = 60;
const TICK_MS = 200;
const FINISH_VIBRATION_PATTERN = [0, 400, 200, 400, 200, 400];

/**
 * Cronómetro/cuenta atrás para acompañar un entreno en curso. Se apoya en
 * timestamps (Date.now) en lugar de contar ticks para no desviarse si el
 * hilo de JS se retrasa (p. ej. al rellenar un ejercicio en la misma pantalla).
 */
export function useWorkoutTimer() {
  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [countdownTotalSec, setCountdownTotalSec] = useState(DEFAULT_COUNTDOWN_SEC);
  const [countdownRemainingMs, setCountdownRemainingMs] = useState(DEFAULT_COUNTDOWN_SEC * 1000);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Ancla temporal del último start(): "hace cuánto" se calcula sobre esto.
  const anchorRef = useRef(0);
  // Progreso acumulado (transcurrido o restante, en ms) en el momento del último start().
  const baseRef = useRef(0);

  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const start = () => {
    if (running) return;
    setFinished(false);
    anchorRef.current = Date.now();
    baseRef.current = mode === 'stopwatch'
      ? elapsedMs
      : (countdownRemainingMs > 0 ? countdownRemainingMs : countdownTotalSec * 1000);
    if (mode === 'countdown' && countdownRemainingMs <= 0) {
      setCountdownRemainingMs(countdownTotalSec * 1000);
    }

    intervalRef.current = setInterval(() => {
      const now = Date.now();
      if (mode === 'stopwatch') {
        setElapsedMs(baseRef.current + (now - anchorRef.current));
        return;
      }
      const remaining = Math.max(0, baseRef.current - (now - anchorRef.current));
      setCountdownRemainingMs(remaining);
      if (remaining <= 0) {
        clearTimer();
        setRunning(false);
        setFinished(true);
        Vibration.vibrate(FINISH_VIBRATION_PATTERN);
      }
    }, TICK_MS);
    setRunning(true);
  };

  const pause = () => {
    clearTimer();
    setRunning(false);
  };

  const reset = () => {
    clearTimer();
    setRunning(false);
    setFinished(false);
    if (mode === 'stopwatch') {
      setElapsedMs(0);
    } else {
      setCountdownRemainingMs(countdownTotalSec * 1000);
    }
  };

  const switchMode = (next: TimerMode) => {
    if (next === mode) return;
    clearTimer();
    setRunning(false);
    setFinished(false);
    setMode(next);
  };

  /** Ajusta la duración de la cuenta atrás en reposo (parada y sin acabar). */
  const adjustCountdown = (deltaSec: number) => {
    if (running) return;
    setCountdownTotalSec(prev => {
      const next = Math.min(MAX_COUNTDOWN_SEC, Math.max(MIN_COUNTDOWN_SEC, prev + deltaSec));
      setCountdownRemainingMs(next * 1000);
      return next;
    });
  };

  const setCountdownPreset = (seconds: number) => {
    if (running) return;
    const clamped = Math.min(MAX_COUNTDOWN_SEC, Math.max(MIN_COUNTDOWN_SEC, seconds));
    setCountdownTotalSec(clamped);
    setCountdownRemainingMs(clamped * 1000);
    setFinished(false);
  };

  return {
    mode,
    running,
    finished,
    elapsedSeconds: elapsedMs / 1000,
    countdownTotalSec,
    countdownRemainingSeconds: countdownRemainingMs / 1000,
    start,
    pause,
    reset,
    switchMode,
    adjustCountdown,
    setCountdownPreset,
  };
}

export type UseWorkoutTimerReturn = ReturnType<typeof useWorkoutTimer>;
