import {
  parseWorkoutsList,
  buildExercisePayload,
  getExerciseDisplayFields,
  formatWorkoutTime,
  getWorkoutSortValue,
  formatDistance,
  parseDistance,
} from '../src/utils/training';

describe('training utils', () => {
  describe('parseWorkoutsList', () => {
    it('extrae workouts del objeto paginado de la API', () => {
      const data = {
        total: 2,
        count: 2,
        workouts: [{ _id: 'w1', name: 'Sesión 1' }, { _id: 'w2', name: 'Sesión 2' }],
      };
      expect(parseWorkoutsList(data)).toHaveLength(2);
      expect(parseWorkoutsList(data)[0].name).toBe('Sesión 1');
    });

    it('acepta un array directo (mocks de tests)', () => {
      const data = [{ _id: 'w1', name: 'Test' }];
      expect(parseWorkoutsList(data)).toEqual(data);
    });

    it('devuelve array vacío si la respuesta no es válida', () => {
      expect(parseWorkoutsList(null)).toEqual([]);
      expect(parseWorkoutsList({})).toEqual([]);
    });
  });

  describe('buildExercisePayload / getExerciseDisplayFields', () => {
    it('guarda y lee ejercicios por repeticiones', () => {
      const payload = buildExercisePayload({
        name: 'Dominadas',
        trackingType: 'reps',
        sets: '3',
        reps: '10',
        intensityType: 'RIR',
        intensityValue: '2',
        restTime: '90s',
      });
      expect(payload.parameters).toEqual({ trackingType: 'reps', sets: 3, reps: 10, intensityType: 'RIR', intensityValue: '2', restTime: '90s' });

      const display = getExerciseDisplayFields(payload);
      expect(display.trackingType).toBe('reps');
      expect(display.sets).toBe(3);
      expect(display.reps).toBe(10);
      expect(display.intensityType).toBe('RIR');
      expect(display.intensityValue).toBe('2');
    });

    it('guarda y lee ejercicios por tiempo', () => {
      const payload = buildExercisePayload({
        name: 'Plancha',
        trackingType: 'time',
        sets: '3',
        duration: '60s',
        intensityValue: '+10kg',
      });
      expect(payload.parameters.duration).toBe('60s');
      expect(payload.parameters.intensityValue).toBe('+10kg');

      const display = getExerciseDisplayFields(payload);
      expect(display.trackingType).toBe('time');
      expect(display.duration).toBe('60s');
    });

    it('guarda y lee ejercicios por distancia', () => {
      const payload = buildExercisePayload({
        name: 'Carrera',
        trackingType: 'distance',
        distance: '5km',
        duration: '25m',
      });
      expect(payload.parameters.distance).toBe('5km');

      const display = getExerciseDisplayFields(payload);
      expect(display.trackingType).toBe('distance');
      expect(display.distance).toBe('5km');
    });
  });

  describe('formatDistance / parseDistance', () => {
    it('combina valor y unidad en metros', () => {
      expect(formatDistance('50', 'metros')).toBe('50 m');
    });

    it('combina valor y unidad en movimientos', () => {
      expect(formatDistance('12', 'movimientos')).toBe('12 movs');
    });

    it('devuelve cadena vacía si no hay valor', () => {
      expect(formatDistance('', 'metros')).toBe('');
    });

    it('separa el valor numérico y detecta metros', () => {
      expect(parseDistance('50 m')).toEqual({ value: '50', unit: 'metros' });
    });

    it('separa el valor numérico y detecta movimientos', () => {
      expect(parseDistance('12 movs')).toEqual({ value: '12', unit: 'movimientos' });
    });

    it('trata unidades desconocidas (datos antiguos en km) como metros', () => {
      expect(parseDistance('5km')).toEqual({ value: '5', unit: 'metros' });
    });

    it('devuelve metros por defecto si la cadena está vacía', () => {
      expect(parseDistance('')).toEqual({ value: '', unit: 'metros' });
    });
  });

  describe('formatWorkoutTime', () => {
    it('devuelve la hora explícita (time) si está presente', () => {
      expect(formatWorkoutTime({ time: '18:30' })).toBe('18:30');
    });

    it('devuelve cadena vacía si la fecha es inválida', () => {
      expect(formatWorkoutTime({ date: 'no-es-fecha' })).toBe('');
    });

    it('devuelve cadena vacía a medianoche (sin hora significativa)', () => {
      const midnight = new Date(2026, 0, 1, 0, 0, 0);
      expect(formatWorkoutTime({ date: midnight.toISOString() })).toBe('');
    });

    it('deriva la hora de la fecha cuando no hay time', () => {
      const d = new Date(2026, 0, 1, 9, 15, 0);
      expect(formatWorkoutTime({ date: d.toISOString() })).toMatch(/\d{1,2}:\d{2}/);
    });
  });

  describe('getWorkoutSortValue', () => {
    it('devuelve 0 para fechas inválidas', () => {
      expect(getWorkoutSortValue({ date: 'invalida' })).toBe(0);
    });

    it('ordena por fecha y hora combinadas', () => {
      const earlier = getWorkoutSortValue({ date: new Date(2026, 0, 1, 8, 0).toISOString(), time: '08:00' });
      const later = getWorkoutSortValue({ date: new Date(2026, 0, 1, 18, 0).toISOString(), time: '18:00' });
      expect(later).toBeGreaterThan(earlier);
    });
  });
});
