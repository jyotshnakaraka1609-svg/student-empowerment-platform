import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cookieParser from 'cookie-parser';
import { initSchema } from './db.js';
import { seedDatabase } from './seed.js';
import { authRouter } from './routes/auth.js';
import { profileRouter } from './routes/profile.js';
import { modulesRouter } from './routes/modules.js';
import { progressRouter } from './routes/progress.js';
import { adminRouter } from './routes/admin.js';

initSchema();
seedDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Trust Render's reverse proxy so secure cookies & forwarded headers work properly
app.set('trust proxy', 1);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'sqlite-connected', timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api', modulesRouter);
app.use('/api/progress', progressRouter);
app.use('/api/admin', adminRouter);

// API 404 handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built frontend in production
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.listen(PORT, HOST, () => {
  console.log(`Student Empowerment Platform API listening on http://${HOST}:${PORT}`);
});
