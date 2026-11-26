/**
 * Categorías de ejercicio. Las claves deben coincidir con las del backend
 * (src/constants/exerciseTypes.js): son las que viaja en el campo exerciseType
 * de los vídeos de técnica y las fotos de ejercicio, y en el type de los
 * ejercicios de una sesión.
 *
 * El orden sigue el de una sesión de entrenamiento, de calentamiento a
 * estiramientos, porque es el que se usa para pintar los chips y los filtros.
 */
export const EXERCISE_TYPES = [
    { value: 'warmup', label: 'Calentamiento' },
    { value: 'mobility', label: 'Movilidad' },
    { value: 'strength', label: 'Fuerza' },
    { value: 'endurance', label: 'Resistencia' },
    { value: 'climbing', label: 'Escalada' },
    { value: 'technique', label: 'Técnica' },
    { value: 'stretching', label: 'Estiramientos' },
    { value: 'other', label: 'Otro' },
] as const;

/** Clave -> etiqueta, para las insignias de los listados. */
export const EXERCISE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
    EXERCISE_TYPES.map((t) => [t.value, t.label]),
);

/** Opciones del formulario de alta y edición, con la de dejarlo sin clasificar. */
export const EXERCISE_TYPE_OPTIONS: [string | null, string][] = [
    [null, 'Sin categoría'],
    ...EXERCISE_TYPES.map((t) => [t.value, t.label] as [string, string]),
];

/** Opciones del filtro de los listados, con la de no filtrar. */
export const EXERCISE_TYPE_FILTERS: [string, string][] = [
    ['all', 'Todos'],
    ...EXERCISE_TYPES.map((t) => [t.value, t.label] as [string, string]),
];
