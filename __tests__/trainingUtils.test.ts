import {
  parseWorkoutsList,
  buildExercisePayload,
  getExerciseDisplayFields,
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
    it('guarda y lee series/reps/carga en parameters', () => {
      const payload = buildExercisePayload({
        name: 'Dominadas',
        sets: '3',
        reps: '10',
        load: 'RPE 8',
        notes: 'Descanso 2 min',
      });
      expect(payload.parameters).toEqual({ sets: 3, reps: 10, load: 'RPE 8' });

      const display = getExerciseDisplayFields(payload);
      expect(display.sets).toBe(3);
      expect(display.reps).toBe(10);
      expect(display.load).toBe('RPE 8');
    });
  });
});
