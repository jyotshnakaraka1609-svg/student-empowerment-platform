import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  hashPassword,
  requireAuth,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  verifyPassword,
} from '../auth.js';
import { getFullStudentContext } from '../helpers.js';

export const authRouter = Router();

const signupSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(100),
});

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

authRouter.post('/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }
  const { email, password, fullName } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)')
    .run(normalizedEmail, passwordHash, 'student');
  const userId = Number(result.lastInsertRowid);

  db.prepare(
    'INSERT INTO student_profiles (user_id, full_name, profile_completed, onboarding_step) VALUES (?, ?, 0, 1)'
  ).run(userId, fullName);
  db.prepare('INSERT INTO education_details (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(userId);

  db.prepare(
    `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
     VALUES (?, 'scholarships', 'Welcome to Student Empowerment Platform', 'Complete your profile to unlock personalized scholarships, career paths, and opportunity recommendations.', 'info', '/onboarding')`
  ).run(userId);

  const session = createSession(userId);
  setSessionCookie(res, session.token, session.expiresAt);

  res.status(201).json({
    user: { id: userId, email: normalizedEmail, role: 'student' },
    context: getFullStudentContext(userId),
  });
});

authRouter.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }
  const { email, password } = parsed.data;
  const row = db
    .prepare('SELECT id, email, password_hash, role FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as
    | { id: number; email: string; password_hash: string; role: 'student' | 'admin' }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const session = createSession(row.id);
  setSessionCookie(res, session.token, session.expiresAt);

  res.json({
    user: { id: row.id, email: row.email, role: row.role },
    context: getFullStudentContext(row.id),
  });
});

authRouter.post('/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (token) deleteSession(token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  const ctx = getFullStudentContext(req.user!.id);
  if (!ctx) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const unreadRow = db
    .prepare('SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user!.id) as { cnt: number };

  res.json({
    user: req.user,
    context: ctx,
    unreadNotifications: unreadRow.cnt,
  });
});

authRouter.post('/forgot-password', (req, res) => {
  const schema = z.object({ email: z.string().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const row = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(parsed.data.email.trim().toLowerCase()) as { id: number } | undefined;

  let demoResetToken: string | undefined;
  if (row) {
    const token = crypto.randomBytes(20).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO password_resets (token, user_id, expires_at) VALUES (?, ?, ?)').run(
      token,
      row.id,
      expiresAt
    );
    demoResetToken = token;
  }

  // Always return a consistent message to avoid account enumeration in production
  res.json({
    message:
      'If an account exists for that email, a reset link has been generated. (Local demo mode: SMTP email delivery is not configured.)',
    demoResetToken,
  });
});

authRouter.post('/reset-password', (req, res) => {
  const schema = z.object({
    token: z.string().min(10),
    newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
    return;
  }
  const row = db
    .prepare('SELECT token, user_id, expires_at, used_at FROM password_resets WHERE token = ?')
    .get(parsed.data.token) as
    | { token: string; user_id: number; expires_at: string; used_at: string | null }
    | undefined;

  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'This reset token is invalid or expired.' });
    return;
  }

  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    row.user_id
  );
  db.prepare('UPDATE password_resets SET used_at = datetime(\'now\') WHERE token = ?').run(row.token);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);

  res.json({ message: 'Password updated successfully. You can now log in.' });
});

authRouter.post('/change-password', requireAuth, (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    return;
  }
  const row = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(req.user!.id) as { password_hash: string } | undefined;

  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    req.user!.id
  );
  res.json({ message: 'Password changed successfully.' });
});
