/// <reference types="node" />
/**
 * Xác minh Firebase ID token cho các endpoint chỉ dành cho người dùng đã đăng nhập.
 * Dùng app Admin mặc định (đã khởi tạo trong `_exam-core`), KHÔNG nhận token từ body.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuth } from 'firebase-admin/auth';
import { getAdminDb } from './_exam-core.js';
import { getBearerToken } from './_ai-gateway-core.js';

export interface VerifiedUser {
  uid: string;
  email: string;
  isAnonymous: boolean;
}

/** Trả về người dùng hoặc đã tự trả 401 và trả null. */
export const requireVerifiedUser = async (req: VercelRequest, res: VercelResponse): Promise<VerifiedUser | null> => {
  const token = getBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Cần đăng nhập để dùng chức năng này.' });
    return null;
  }
  try {
    // Đảm bảo app Admin đã khởi tạo trước khi verify token.
    getAdminDb();
    const decoded = await getAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : '',
      isAnonymous: decoded.firebase?.sign_in_provider === 'anonymous',
    };
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử tiếp.' });
    return null;
  }
};
