import { getUserId, normalizeUser } from '../src/types/user';

describe('user utils', () => {
  it('getUserId devuelve id cuando existe', () => {
    expect(getUserId({ id: 'abc', name: 'A', email: 'a@b.com', role: 'athlete' })).toBe('abc');
  });

  it('getUserId usa _id como fallback', () => {
    expect(
      getUserId({ _id: 'mongo123', name: 'A', email: 'a@b.com', role: 'coach' } as Parameters<typeof getUserId>[0] & { id?: string })
    ).toBe('mongo123');
  });

  it('normalizeUser unifica id desde _id', () => {
    const user = normalizeUser({
      _id: '507f1f77bcf86cd799439011',
      name: 'Test',
      email: 't@t.com',
      role: 'athlete',
    });
    expect(user?.id).toBe('507f1f77bcf86cd799439011');
    expect(user?.role).toBe('athlete');
  });
});
