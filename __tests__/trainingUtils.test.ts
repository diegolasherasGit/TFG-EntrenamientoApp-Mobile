import {
  parseWorkoutsList,
  buildExercisePayload,
  getExerciseDisplayFields,
  formatWorkoutTime,
  getWorkoutSortValue,
  formatDistance,
  parseDistance,
  normalizeExercisesForSave,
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

  describe('buildExercisePayload: tipos de seguimiento distintos de reps', () => {
    it('guarda un ejercicio por tiempo', () => {
      const payload = buildExercisePayload({
        name: 'Plancha',
        trackingType: 'time',
        sets: '4',
        duration: '45s',
        intensityType: 'RPE',
        intensityValue: '7',
        restTime: '60s',
      });
      expect(payload.parameters).toEqual({
        trackingType: 'time', sets: 4, duration: '45s',
        intensityType: 'RPE', intensityValue: '7', restTime: '60s',
      });
    });

    it('guarda un ejercicio por distancia, sin series ni intensidad', () => {
      const payload = buildExercisePayload({
        name: 'Carrera',
        trackingType: 'distance',
        distance: '5 km',
        duration: '25min',
        restTime: '',
      });
      expect(payload.parameters).toEqual({
        trackingType: 'distance', distance: '5 km', duration: '25min', restTime: '',
      });
      expect(payload.parameters.sets).toBeUndefined();
    });

    it('rellena series y repeticiones a cero si el tipo es reps y los campos van vacíos', () => {
      const payload = buildExercisePayload({
        name: '  Sentadilla  ', trackingType: 'reps', sets: '', reps: '',
      } as any);
      expect(payload.name).toBe('Sentadilla');
      expect(payload.parameters.sets).toBe(0);
      expect(payload.parameters.reps).toBe(0);
      expect(payload.parameters.intensityType).toBe('');
      expect(payload.parameters.restTime).toBe('');
    });

    it('sin trackingType marca reps, pero no rellena sus campos', () => {
      // parameters.trackingType usa el valor por defecto, mientras que los tres
      // bloques comparan input.trackingType, que aquí sigue siendo undefined.
      const payload = buildExercisePayload({ name: 'Sentadilla' } as any);
      expect(payload.parameters.trackingType).toBe('reps');
      expect(payload.parameters.sets).toBeUndefined();
      expect(payload.parameters.reps).toBeUndefined();
    });

    it('usa load como intensidad si no se indica intensityValue', () => {
      const payload = buildExercisePayload({
        name: 'Press', trackingType: 'reps', sets: '3', reps: '8', load: '60 kg',
      } as any);
      expect(payload.parameters.intensityValue).toBe('60 kg');
    });
  });

  describe('getExerciseDisplayFields sin parameters', () => {
    it('cae a los valores por defecto si el ejercicio no trae parameters', () => {
      const display = getExerciseDisplayFields({ name: 'Suelto' });
      expect(display.name).toBe('Suelto');
      expect(display.trackingType).toBe('reps');
      expect(display.sets).toBe(0);
      expect(display.reps).toBe(0);
    });

    it('tolera un ejercicio indefinido', () => {
      expect(getExerciseDisplayFields(undefined).name).toBe('');
    });
  });

  describe('normalizeExercisesForSave', () => {
    it('reduce el vídeo y la foto poblados a su identificador', () => {
      const [ex] = normalizeExercisesForSave([
        { name: 'Dominadas', techniqueVideo: { _id: 'v1', title: 'Técnica' }, exercisePhoto: { _id: 'f1' } },
      ]);
      expect(ex.techniqueVideo).toBe('v1');
      expect(ex.exercisePhoto).toBe('f1');
    });

    it('conserva el identificador si ya viene plano y pone null si falta', () => {
      const [conId, sinNada] = normalizeExercisesForSave([
        { techniqueVideo: 'v2', exercisePhoto: 'f2' },
        { name: 'Sin material' },
      ]);
      expect(conId.techniqueVideo).toBe('v2');
      expect(conId.exercisePhoto).toBe('f2');
      expect(sinNada.techniqueVideo).toBeNull();
      expect(sinNada.exercisePhoto).toBeNull();
    });

    it('devuelve un array vacío si no hay ejercicios', () => {
      expect(normalizeExercisesForSave(undefined as any)).toEqual([]);
    });
  });

  describe('categoría del ejercicio', () => {
    it('guarda la categoría elegida en el campo type', () => {
      const payload = buildExercisePayload({
        name: 'Movilidad de hombro', trackingType: 'time', duration: '5min', exerciseType: 'mobility',
      } as any);
      expect(payload.type).toBe('mobility');
    });

    it('mantiene fuerza como valor por defecto si no se elige categoría', () => {
      const payload = buildExercisePayload({ name: 'Dominadas', trackingType: 'reps', sets: '3', reps: '8' } as any);
      expect(payload.type).toBe('strength');
    });

    it('devuelve la categoría al leer el ejercicio guardado', () => {
      expect(getExerciseDisplayFields({ name: 'Plancha', type: 'stretching' }).exerciseType).toBe('stretching');
      expect(getExerciseDisplayFields({ name: 'Suelto' }).exerciseType).toBeNull();
    });
  });
});
