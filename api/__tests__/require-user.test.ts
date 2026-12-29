import { describe, expect, it, vi, beforeEach } from 'vitest';

const decode = (token: string) => {
  if (token === 'valid') return { uid: 'u1', email: 'teacher@example.com' };
  throw new Error('bad token');
};

vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({ verifyIdToken: async (token: string) => decode(token) }),
}));

vi.mock('../_exam-core.js', () => ({ getAdminDb: () => ({}) }));

const makeRes = () => {
  const res: any = { statusCode: 0, body: undefined };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (body: unknown) => { res.body = body; return res; };
  return res;
};

const { requireVerifiedUser } = await import('../_require-user');

describe('requireVerifiedUser', () => {
  beforeEach(() => vi.clearAllMocks());

  it('từ chối yêu cầu không có Bearer token', async () => {
    const res = makeRes();
    const user = await requireVerifiedUser({ headers: {} } as never, res);
    expect(user).toBeNull();
    expect(res.statusCode).toBe(401);
  });

  it('trả uid khi token hợp lệ', async () => {
    const res = makeRes();
    const user = await requireVerifiedUser({ headers: { authorization: 'Bearer valid' } } as never, res);
    expect(user).toEqual({ uid: 'u1', email: 'teacher@example.com', isAnonymous: false });
  });

  it('trả 401 khi token không xác minh được', async () => {
    const res = makeRes();
    const user = await requireVerifiedUser({ headers: { authorization: 'Bearer broken' } } as never, res);
    expect(user).toBeNull();
    expect(res.statusCode).toBe(401);
  });
});
