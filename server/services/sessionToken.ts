import crypto from 'node:crypto';
import type { DemoUser } from '../../src/types/preset';
import { ADMIN_EMAILS, ALLOW_DEMO_LOGIN, SESSION_SECRET } from '../config';

interface SessionPayload {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatarInitials: string;
  avatarUrl?: string;
  exp: number;
}

function hmacSign(data: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
}

/**
 * Signs a stateless session token so auth survives across Vercel serverless instances.
 */
export function signSessionCookie(user: DemoUser, ttlMs: number = 7 * 24 * 60 * 60 * 1000): string {
  const payload: SessionPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarInitials: user.avatarInitials,
    avatarUrl: user.avatarUrl,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(encoded);
  return `${encoded}.${sig}`;
}

/**
 * Verifies HMAC signature, expiry, and current ADMIN_EMAILS rules.
 */
export function verifySessionCookie(token: string): DemoUser | null {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;

  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;

  const expected = hmacSign(encoded);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed?.id || !parsed?.email || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    const email = String(parsed.email).trim().toLowerCase();
    const isAdmin =
      ADMIN_EMAILS.has(email) || (ALLOW_DEMO_LOGIN && parsed.role === 'admin');

    return {
      id: String(parsed.id),
      name: String(parsed.name || email),
      email,
      role: isAdmin ? 'admin' : 'user',
      avatarInitials: String(parsed.avatarInitials || 'NS'),
      avatarUrl: parsed.avatarUrl ? String(parsed.avatarUrl) : undefined,
    };
  } catch {
    return null;
  }
}
