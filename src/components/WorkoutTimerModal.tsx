import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Pressable } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { formatClock } from '../utils/timer';
import { UseWorkoutTimerReturn } from '../hooks/useWorkoutTimer';

type Props = {
  visible: boolean;
  onClose: () => void;
  timer: UseWorkoutTimerReturn;
};

const COUNTDOWN_PRESETS_SEC = [30, 60, 90, 120, 180, 300];

export default function WorkoutTimerModal({ visible, onClose, timer }: Props) {
  const {
    mode, running, finished, elapsedSeconds,
    countdownTotalSec, countdownRemainingSeconds,
    start, pause, reset, switchMode, adjustCountdown, setCountdownPreset,
  } = timer;

  const displaySeconds = mode === 'stopwatch' ? elapsedSeconds : countdownRemainingSeconds;
  const isCountdownUntouched = mode === 'countdown' && !running
    && countdownRemainingSeconds === countdownTotalSec;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} testID="timer-modal-overlay">
        <Pressable style={styles.panel} onPress={() => {}} testID="timer-modal">
          <View style={styles.header}>
            <Text style={styles.title}>Temporizador</Text>
            <TouchableOpacity onPress={onClose} testID="close-timer-modal">
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              testID="timer-mode-stopwatch"
              style={[styles.tab, mode === 'stopwatch' && styles.tabActive]}
              onPress={() => switchMode('stopwatch')}
              disabled={running}
            >
              <Text style={[styles.tabText, mode === 'stopwatch' && styles.tabTextActive]}>Cronómetro</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="timer-mode-countdown"
              style={[styles.tab, mode === 'countdown' && styles.tabActive]}
              onPress={() => switchMode('countdown')}
              disabled={running}
            >
              <Text style={[styles.tabText, mode === 'countdown' && styles.tabTextActive]}>Cuenta atrás</Text>
            </TouchableOpacity>
          </View>

          <Text
            testID="timer-display"
            style={[styles.display, finished && styles.displayFinished]}
          >
            {formatClock(displaySeconds)}
          </Text>

          {finished ? (
            <Text style={styles.finishedText}>¡Tiempo cumplido!</Text>
          ) : null}

          {mode === 'countdown' && !running ? (
            <>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  testID="timer-adjust-minus"
                  style={styles.stepperBtn}
                  onPress={() => adjustCountdown(-15)}
                >
                  <Ionicons name="remove" size={20} color={Colors.primary} />
                </TouchableOpacity>
                <Text style={styles.stepperLabel}>{formatClock(countdownTotalSec)}</Text>
                <TouchableOpacity
                  testID="timer-adjust-plus"
                  style={styles.stepperBtn}
                  onPress={() => adjustCountdown(15)}
                >
                  <Ionicons name="add" size={20} color={Colors.primary} />
                </TouchableOpacity>
              </View>
              <View style={styles.presetsRow}>
                {COUNTDOWN_PRESETS_SEC.map(sec => (
                  <TouchableOpacity
                    key={sec}
                    testID={`timer-preset-${sec}`}
                    style={[styles.presetChip, countdownTotalSec === sec && isCountdownUntouched && styles.presetChipActive]}
                    onPress={() => setCountdownPreset(sec)}
                  >
                    <Text style={[styles.presetChipText, countdownTotalSec === sec && isCountdownUntouched && styles.presetChipTextActive]}>
                      {formatClock(sec)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}

          <View style={styles.controlsRow}>
            <TouchableOpacity testID="timer-reset-btn" style={styles.secondaryBtn} onPress={reset}>
              <Ionicons name="refresh" size={22} color={Colors.text} />
            </TouchableOpacity>
            {running ? (
              <TouchableOpacity testID="timer-pause-btn" style={styles.mainBtn} onPress={pause}>
                <Ionicons name="pause" size={30} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity testID="timer-start-btn" style={styles.mainBtn} onPress={start}>
                <Ionicons name="play" size={30} color="#fff" />
              </TouchableOpacity>
            )}
            <View style={styles.secondaryBtnPlaceholder} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  panel: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: { fontSize: 18, fontWeight: '800', color: Colors.text },

  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 14, fontWeight: '700', color: Colors.icon },
  tabTextActive: { color: '#fff' },

  display: {
    fontSize: 64,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    marginBottom: 8,
  },
  displayFinished: { color: Colors.error },
  finishedText: {
    textAlign: 'center',
    color: Colors.error,
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 16,
  },

  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 16,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 70,
    textAlign: 'center',
  },

  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: '#e8f5fd',
    borderColor: Colors.primary,
  },
  presetChipText: { fontSize: 13, fontWeight: '700', color: Colors.icon },
  presetChipTextActive: { color: Colors.primary },

  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  mainBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  secondaryBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnPlaceholder: { width: 48, height: 48 },
});
