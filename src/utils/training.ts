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

export type ExerciseTrackingType = 'reps' | 'time' | 'distance';

export type DistanceUnit = 'metros' | 'movimientos';

const DISTANCE_UNIT_SUFFIX: Record<DistanceUnit, string> = {
  metros: 'm',
  movimientos: 'movs',
};

/** Combina el valor numérico y la unidad elegida en el string que se guarda como `distance`. */
export function formatDistance(value: string, unit: DistanceUnit): string {
  const trimmed = (value || '').trim();
  return trimmed ? `${trimmed} ${DISTANCE_UNIT_SUFFIX[unit]}` : '';
}

/** Inversa de formatDistance: separa el valor numérico de la unidad para poder editarlo. */
export function parseDistance(raw: string): { value: string; unit: DistanceUnit } {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^(-?\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!match) return { value: trimmed, unit: 'metros' };
  const unit: DistanceUnit = match[2].toLowerCase().startsWith('mov') ? 'movimientos' : 'metros';
  return { value: match[1], unit };
}

export type ExerciseFormInput = {
  name: string;
  trackingType: ExerciseTrackingType;
  /** Categoría del ejercicio (ver constants/exerciseTypes.ts). */
  exerciseType?: string | null;
  sets?: string;
  reps?: string;
  duration?: string;
  distance?: string;
  intensityType?: string;
  intensityValue?: string;
  restTime?: string;
  load?: string; // Kept for backwards compatibility
  notes?: string;
  /** Id del vídeo de la videoteca que muestra la técnica (null = sin vídeo). */
  techniqueVideoId?: string | null;
  /** Id de la foto de la biblioteca que ilustra el ejercicio (null = sin foto). */
  exercisePhotoId?: string | null;
};

/** Formato esperado por el modelo Mongoose (parameters embebidos). */
export function buildExercisePayload(input: ExerciseFormInput) {
  const parameters: any = {
    trackingType: input.trackingType || 'reps',
    restTime: input.restTime || '',
  };

  if (input.trackingType === 'reps') {
    parameters.sets = input.sets ? parseInt(input.sets, 10) : 0;
    parameters.reps = input.reps ? parseInt(input.reps, 10) : 0;
    parameters.intensityType = input.intensityType || '';
    parameters.intensityValue = input.intensityValue || input.load || '';
  } else if (input.trackingType === 'time') {
    parameters.sets = input.sets ? parseInt(input.sets, 10) : 0;
    parameters.duration = input.duration || '';
    parameters.intensityType = input.intensityType || '';
    parameters.intensityValue = input.intensityValue || '';
  } else if (input.trackingType === 'distance') {
    parameters.distance = input.distance || '';
    parameters.duration = input.duration || '';
  }

  return {
    name: input.name.trim(),
    type: input.exerciseType || 'strength',
    parameters,
    notes: input.notes || '',
    techniqueVideo: input.techniqueVideoId || null,
    exercisePhoto: input.exercisePhotoId || null,
  };
}

/** Lee los campos desde el documento guardado o desde parameters. */
export function getExerciseDisplayFields(exercise: any) {
  const params = exercise?.parameters || {};
  return {
    name: exercise?.name ?? '',
    trackingType: params.trackingType || 'reps',
    exerciseType: exercise?.type ?? null,
    sets: exercise?.sets ?? params.sets ?? 0,
    reps: exercise?.reps ?? params.reps ?? 0,
    duration: params.duration || '',
    distance: params.distance || '',
    intensityType: params.intensityType || '',
    intensityValue: params.intensityValue || exercise?.load || params.load || '',
    restTime: params.restTime || '',
    load: exercise?.load ?? params.load ?? '', // backwards compatibility
    notes: exercise?.notes ?? '',
    // Poblados por la API ({ _id, title, ... }) o ids sueltos tras guardar
    techniqueVideo: exercise?.techniqueVideo ?? null,
    exercisePhoto: exercise?.exercisePhoto ?? null,
  };
}

/**
 * Prepara los ejercicios para el PUT: la API devuelve techniqueVideo poblado
 * ({ _id, title, ... }) y el backend espera el id (o null) al guardar.
 */
export function normalizeExercisesForSave(exercises: any[]) {
  return (exercises || []).map((ex) => ({
    ...ex,
    techniqueVideo: ex?.techniqueVideo?._id ?? ex?.techniqueVideo ?? null,
    exercisePhoto: ex?.exercisePhoto?._id ?? ex?.exercisePhoto ?? null,
  }));
}

export function formatWorkoutTime(workout: any): string {
  const rawTime = typeof workout?.time === 'string' ? workout.time.trim() : '';
  if (rawTime) {
    return rawTime;
  }

  const date = new Date(workout?.date);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const hours = date.getHours();
  const minutes = date.getMinutes();
  if (hours === 0 && minutes === 0) {
    return '';
  }

  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getWorkoutSortValue(workout: any): number {
  const date = new Date(workout?.date);
  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  const [hours = '0', minutes = '0'] = formatWorkoutTime(workout).split(':');
  const copy = new Date(date);
  copy.setHours(parseInt(hours, 10) || 0, parseInt(minutes, 10) || 0, 0, 0);
  return copy.getTime();
}
