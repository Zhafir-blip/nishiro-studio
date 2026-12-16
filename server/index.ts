import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { DIST_DIR, ensureServerDirectories, PORT, PREVIEWS_DIR, SAMPLES_DIR, STORAGE_DIR } from './config';
import { attachUser } from './middleware/auth';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { cloudRouter } from './routes/cloud';
import { paymentsRouter } from './routes/payments';
import { systemRouter } from './routes/system';

ensureServerDirectories();

const app = express();
app.set('trust proxy', 1);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '25mb' }));
app.use(attachUser);

// Static files for uploaded user assets, rendered stills/MP4s, and sample media
app.use('/storage', express.static(STORAGE_DIR));
app.use('/samples', express.static(SAMPLES_DIR));
app.use('/previews', express.static(PREVIEWS_DIR));

// API routes
app.use('/api', systemRouter);
app.use('/api/auth', authRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/cloud', cloudRouter);
app.use('/api/admin', adminRouter);

// Production frontend static fallback if built
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/storage/')) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[NISHIRO STUDIO API] Listening on http://0.0.0.0:${PORT}`);
});
