import type { NextFunction, Request, Response } from 'express';
import type { DemoUser } from '../../src/types/preset';
import { db, makeInitials, mapUserRow } from '../db';
import { verifySessionCookie } from '../services/sessionToken';

export const SESSION_COOKIE_NAME = 'fd_session';

declare global {
  namespace Express {
    interface Request {
      user?: DemoUser;
      sessionToken?: string;
    }
  }
}

export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = typeof cookieToken === 'string' && cookieToken ? cookieToken : bearerToken;

  if (!token) {
    return next();
  }

  const signedUser = verifySessionCookie(token);
  if (signedUser) {
    // Ensure user row exists on cold serverless SQLite containers for foreign keys
    try {
      db.prepare(
        `INSERT OR IGNORE INTO users (id, name, email, password_hash, role, avatar_initials, avatar_url, created_at)
         VALUES (?, ?, ?, 'signed-session-placeholder', ?, ?, ?, ?)`
      ).run(
        signedUser.id,
        signedUser.name,
        signedUser.email,
        signedUser.role,
        signedUser.avatarInitials || makeInitials(signedUser.name),
        signedUser.avatarUrl ?? null,
        new Date().toISOString()
      );
    } catch {
      // ignore if concurrent request already created row
    }
    req.user = signedUser;
    req.sessionToken = token;
    return next();
  }

  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, new Date().toISOString());

  if (row) {
    req.user = mapUserRow(row);
    req.sessionToken = token;
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Silakan masuk ke akun terlebih dahulu.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Silakan masuk sebagai Admin.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Akses khusus Admin NISHIRO STUDIO.' });
    return;
  }
  next();
}
