import crypto from 'node:crypto';
import { Router } from 'express';
import { ADMIN_EMAILS, ALLOW_DEMO_LOGIN, GOOGLE_CLIENT_ID } from '../config';
import {
  db,
  hashPassword,
  makeInitials,
  mapUserRow,
  verifyPassword,
} from '../db';
import { SESSION_COOKIE_NAME } from '../middleware/auth';
import { signSessionCookie } from '../services/sessionToken';

export const authRouter = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure:
    process.env.NODE_ENV === 'production' ||
    process.env.RENDER === 'true' ||
    Boolean(process.env.VERCEL),
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

authRouter.get('/me', (req, res) => {
  res.json({ user: req.user ?? null });
});

authRouter.get('/providers', (_req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || null,
    googleEnabled: Boolean(GOOGLE_CLIENT_ID),
    allowDemoLogin: ALLOW_DEMO_LOGIN,
  });
});

interface GoogleTokenInfo {
  aud?: string;
  iss?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  exp?: string | number;
}

authRouter.post('/google', async (req, res) => {
  if (!GOOGLE_CLIENT_ID) {
    res.status(503).json({ error: 'Google Login belum dikonfigurasi (GOOGLE_CLIENT_ID kosong).' });
    return;
  }

  const credential = String(req.body?.credential ?? '').trim();
  if (!credential) {
    res.status(400).json({ error: 'Credential token Google wajib dikirim.' });
    return;
  }

  let payload: GoogleTokenInfo;
  try {
    const resp = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!resp.ok) {
      res.status(401).json({ error: 'Token Google tidak valid atau kedaluwarsa.' });
      return;
    }
    payload = (await resp.json()) as GoogleTokenInfo;
  } catch {
    res.status(502).json({ error: 'Gagal memverifikasi token ke Google OAuth.' });
    return;
  }

  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
  const validIssuer =
    payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  const expiresAtMs = Number(payload.exp ?? 0) * 1000;
  const email = String(payload.email ?? '').trim().toLowerCase();

  if (
    !email ||
    !email.includes('@') ||
    payload.aud !== GOOGLE_CLIENT_ID ||
    !validIssuer ||
    !emailVerified ||
    !Number.isFinite(expiresAtMs) ||
    expiresAtMs <= Date.now()
  ) {
    res.status(401).json({ error: 'Token Google tidak valid atau kedaluwarsa.' });
    return;
  }

  const displayName = String(payload.name || email.split('@')[0] || 'Pengguna Google').trim();
  const avatarUrl = payload.picture ? String(payload.picture) : null;
  const isAdmin = ADMIN_EMAILS.has(email);

  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  let userId: string;

  if (existing) {
    userId = String(existing.id);
    const nextRole = isAdmin ? 'admin' : String(existing.role || 'user');
    db.prepare(
      `UPDATE users SET name = ?, avatar_url = ?, role = ?, avatar_initials = ? WHERE id = ?`
    ).run(displayName, avatarUrl, nextRole, makeInitials(displayName), userId);
  } else {
    userId = `usr_${crypto.randomBytes(6).toString('hex')}`;
    const randomPw = crypto.randomBytes(32).toString('hex');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      displayName,
      email,
      hashPassword(randomPw),
      isAdmin ? 'admin' : 'user',
      makeInitials(displayName),
      avatarUrl,
      now
    );
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)!;
  const user = mapUserRow(userRow);
  const token = signSessionCookie(user);
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user });
});

authRouter.post('/register', (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!name || !email || !email.includes('@')) {
    res.status(400).json({ error: 'Nama dan email yang valid wajib diisi.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password minimal 6 karakter.' });
    return;
  }
  if (ADMIN_EMAILS.has(email)) {
    res.status(403).json({ error: 'Email admin hanya dapat masuk melalui Google Login resmi.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
    return;
  }

  const id = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const initials = makeInitials(name);
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, created_at)
     VALUES (?, ?, ?, ?, 'user', ?, ?)`
  ).run(id, name, email, hashPassword(password), initials, now);

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id)!;
  const user = mapUserRow(userRow);
  const token = signSessionCookie(user);

  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user });
});

authRouter.post('/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email dan password wajib diisi.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  const user = mapUserRow(userRow);
  if (ADMIN_EMAILS.has(email)) {
    user.role = 'admin';
  }
  const token = signSessionCookie(user);
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user });
});

authRouter.post('/demo', (req, res) => {
  if (!ALLOW_DEMO_LOGIN) {
    res.status(403).json({ error: 'Login demo dinonaktifkan.' });
    return;
  }
  const account = req.body?.account === 'admin' ? 'admin' : 'user';
  const targetEmail = account === 'admin' ? 'admin@nishiro.studio' : 'kreator@nishiro.studio';
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail);

  if (!userRow) {
    res.status(404).json({ error: 'Akun demo tidak ditemukan.' });
    return;
  }

  const user = mapUserRow(userRow);
  const token = signSessionCookie(user);
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user });
});

authRouter.post('/logout', (req, res) => {
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});
