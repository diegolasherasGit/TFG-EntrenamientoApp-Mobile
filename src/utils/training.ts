/**
 * Normaliza respuestas de la API de workouts por plan.
 * El backend devuelve { total, count, workouts }; en tests a veces se mockea un array directo.
 */
export function parseWorkoutsList(data: unknown): any[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === 'object' && Array.isArray((data as { workouts?: unknown }).workouts)) {
    return (data as { workouts: any[] }).workouts;
  }
  return [];
}

export type ExerciseFormInput = {
  name: string;
  sets?: string;
  reps?: string;
  load?: string;
  notes?: string;
};

/** Formato esperado por el modelo Mongoose (parameters embebidos). */
export function buildExercisePayload(input: ExerciseFormInput) {
  return {
    name: input.name.trim(),
    type: 'strength' as const,
    parameters: {
      sets: input.sets ? parseInt(input.sets, 10) : 0,
      reps: input.reps ? parseInt(input.reps, 10) : 0,
      load: input.load || '0',
    },
    notes: input.notes || '',
  };
}

/** Lee series/reps/carga desde el documento guardado o desde parameters. */
export function getExerciseDisplayFields(exercise: any) {
  const params = exercise?.parameters || {};
  return {
    name: exercise?.name ?? '',
    sets: exercise?.sets ?? params.sets ?? 0,
    reps: exercise?.reps ?? params.reps ?? 0,
    load: exercise?.load ?? params.load ?? '0',
    notes: exercise?.notes ?? '',
  };
}
