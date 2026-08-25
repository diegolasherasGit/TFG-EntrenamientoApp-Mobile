export type UserRole = 'athlete' | 'coach' | 'admin';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  photo?: string | null;
  notificationsEnabled?: boolean;
  expoPushToken?: string;
}

/** ID canónico: el backend envía `id` en login; otras respuestas pueden usar `_id`. */
export function getUserId(user: { id?: string; _id?: string } | null | undefined): string | undefined {
  if (!user) return undefined;
  const id = user.id ?? user._id;
  return id != null ? String(id) : undefined;
}

/** Normaliza respuestas de la API para que `id` esté siempre definido. */
export function normalizeUser(data: Record<string, unknown> | null | undefined): User | null {
  if (!data) return null;
  const id = getUserId(data as unknown as User);
  if (!id) return null;
  const role = data.role;
  return {
    id,
    _id: data._id != null ? String(data._id) : undefined,
    name: String(data.name ?? ''),
    email: String(data.email ?? ''),
    role: role === 'coach' || role === 'admin' ? role : 'athlete',
    photo: (data.photo as string | null | undefined) ?? null,
    notificationsEnabled: data.notificationsEnabled as boolean | undefined,
    expoPushToken: data.expoPushToken as string | undefined,
  };
}
