import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import WorkoutTimerModal from '../src/components/WorkoutTimerModal';
import { useWorkoutTimer } from '../src/hooks/useWorkoutTimer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => 'Icon',
}));

function TimerHost({ visible = true, onClose = jest.fn() }: { visible?: boolean; onClose?: () => void }) {
  const timer = useWorkoutTimer();
  return <WorkoutTimerModal visible={visible} onClose={onClose} timer={timer} />;
}

describe('WorkoutTimerModal', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('arranca en modo cronómetro parado en 00:00', () => {
    const { getByTestId } = render(<TimerHost />);
    expect(getByTestId('timer-display').props.children).toBe('00:00');
  });

  it('cuenta hacia arriba al iniciar el cronómetro y se detiene al pausar', () => {
    const { getByTestId } = render(<TimerHost />);

    fireEvent.press(getByTestId('timer-start-btn'));
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(getByTestId('timer-display').props.children).toBe('00:03');

    fireEvent.press(getByTestId('timer-pause-btn'));
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(getByTestId('timer-display').props.children).toBe('00:03');
  });

  it('permite elegir una cuenta atrás preestablecida y termina en 00:00', () => {
    const { getByTestId } = render(<TimerHost />);

    fireEvent.press(getByTestId('timer-mode-countdown'));
    fireEvent.press(getByTestId('timer-preset-30'));
    expect(getByTestId('timer-display').props.children).toBe('00:30');

    fireEvent.press(getByTestId('timer-start-btn'));
    act(() => {
      jest.advanceTimersByTime(30200);
    });

    expect(getByTestId('timer-display').props.children).toBe('00:00');
  });

  it('el stepper ajusta la duración de la cuenta atrás en pasos de 15s', () => {
    const { getByTestId } = render(<TimerHost />);

    fireEvent.press(getByTestId('timer-mode-countdown'));
    fireEvent.press(getByTestId('timer-adjust-plus'));
    expect(getByTestId('timer-display').props.children).toBe('01:15');

    fireEvent.press(getByTestId('timer-adjust-minus'));
    fireEvent.press(getByTestId('timer-adjust-minus'));
    expect(getByTestId('timer-display').props.children).toBe('00:45');
  });

  it('resetear vuelve el cronómetro a cero', () => {
    const { getByTestId } = render(<TimerHost />);

    fireEvent.press(getByTestId('timer-start-btn'));
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(getByTestId('timer-display').props.children).toBe('00:05');

    fireEvent.press(getByTestId('timer-reset-btn'));
    expect(getByTestId('timer-display').props.children).toBe('00:00');
  });

  it('el botón de cerrar invoca onClose', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<TimerHost onClose={onClose} />);

    fireEvent.press(getByTestId('close-timer-modal'));
    expect(onClose).toHaveBeenCalled();
  });
});
