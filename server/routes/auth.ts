import crypto from 'node:crypto';
import { Router } from 'express';
import {
  createSessionForUser,
  db,
  hashPassword,
  makeInitials,
  mapUserRow,
  verifyPassword,
} from '../db';
import { SESSION_COOKIE_NAME } from '../middleware/auth';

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

  const token = createSessionForUser(id);
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id)!;

  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user: mapUserRow(userRow) });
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

  const token = createSessionForUser(String(userRow.id));
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user: mapUserRow(userRow) });
});

authRouter.post('/demo', (req, res) => {
  const account = req.body?.account === 'admin' ? 'admin' : 'user';
  const targetEmail = account === 'admin' ? 'admin@nishiro.studio' : 'kreator@nishiro.studio';
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail);

  if (!userRow) {
    res.status(404).json({ error: 'Akun demo tidak ditemukan.' });
    return;
  }

  const token = createSessionForUser(String(userRow.id));
  res.cookie(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ user: mapUserRow(userRow) });
});

authRouter.post('/logout', (req, res) => {
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});
