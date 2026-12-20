import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export interface AuthRequest extends Request {
  userId?: string;
  cookies: Record<string, any>;
}

export function extractAuthToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = (req as AuthRequest).cookies?.token;
  return typeof cookieToken === 'string' && cookieToken ? cookieToken : null;
}

export function verifySessionToken(token: string): { userId: string } {
  const decoded = jwt.verify(token, JWT_SECRET) as { userId?: unknown; kind?: unknown };
  if (typeof decoded?.userId !== 'string' || (decoded.kind && decoded.kind !== 'session')) {
    throw new Error('Invalid or expired token');
  }
  return { userId: decoded.userId };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = extractAuthToken(req);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = verifySessionToken(token);
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
