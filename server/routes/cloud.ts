import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaBySlug } from '../../src/data/schemas';
import type { EditorConfigState } from '../../src/types/preset';
import { ORDERS_STORAGE_DIR, RENDER_WEBHOOK_SECRET, RENDERS_STORAGE_DIR } from '../config';
import { db, mapOwnedOrderRow, mapRenderJobRow } from '../db';
import { requireAuth } from '../middleware/auth';
import { getCatalogOfferBySlug } from '../services/catalogStore';
import {
  cancelRenderJob,
  enqueueRenderJob,
  isRemotionAvailable,
  REMOTION_SLUGS,
  renderRemotionStill,
} from '../services/renderWorker';

export const cloudRouter = Router();

const uploadMedia = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const orderId = String(req.body?.orderId || req.query?.orderId || 'misc').replace(
        /[^a-zA-Z0-9_-]/g,
        ''
      );
      const dir = path.join(ORDERS_STORAGE_DIR, orderId, 'media');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const slotKey = String(req.body?.slotKey || 'slot').replace(/[^a-zA-Z0-9_-]/g, '');
      const ext = path.extname(file.originalname) || '.jpg';
      cb(null, `${slotKey}_${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function getAuthorizedOrder(orderId: string, userId: string, isAdmin: boolean) {
  const row = isAdmin
    ? db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(orderId)
    : db
        .prepare('SELECT * FROM owned_orders WHERE order_id = ? AND user_id = ?')
        .get(orderId, userId);
  return row;
}

cloudRouter.get('/order/:orderId', requireAuth, (req, res) => {
  const row = getAuthorizedOrder(
    String(req.params.orderId),
    req.user!.id,
    req.user!.role === 'admin'
  );
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }
  res.json({ order: mapOwnedOrderRow(row) });
});

cloudRouter.post('/save-config', requireAuth, (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  const config = req.body?.config as EditorConfigState | undefined;
  if (!orderId || !config) {
    res.status(400).json({ error: 'orderId dan config wajib dikirim.' });
    return;
  }

  const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`UPDATE owned_orders SET config_json = ?, updated_at = ? WHERE order_id = ?`).run(
    JSON.stringify(config),
    now,
    orderId
  );

  const updated = db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(orderId)!;
  res.json({ order: mapOwnedOrderRow(updated) });
});

cloudRouter.post('/upload-photo', requireAuth, uploadMedia.single('file'), (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  const slotKey = String(req.body?.slotKey ?? '');
  if (!orderId || !slotKey || !req.file) {
    res.status(400).json({ error: 'orderId, slotKey, dan file foto wajib diisi.' });
    return;
  }

  const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }

  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '');
  const publicUrl = `/storage/orders/${safeOrderId}/media/${req.file.filename}`;
  res.json({ url: publicUrl, slotKey });
});

cloudRouter.post('/save-sticker-mask', requireAuth, (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  const slotKey = String(req.body?.slotKey ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  const dataUrl = String(req.body?.dataUrl ?? '');

  if (!orderId || !slotKey || !dataUrl.startsWith('data:image/png;base64,')) {
    res.status(400).json({ error: 'Format PNG sticker tidak valid.' });
    return;
  }

  const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }

  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '');
  const dir = path.join(ORDERS_STORAGE_DIR, safeOrderId, 'stickers');
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${slotKey}_${Date.now()}.png`;
  const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(path.join(dir, filename), Buffer.from(b64, 'base64'));

  res.json({ url: `/storage/orders/${safeOrderId}/stickers/${filename}`, slotKey });
});

cloudRouter.post('/upload-audio', requireAuth, uploadMedia.single('file'), (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  if (!orderId || !req.file) {
    res.status(400).json({ error: 'orderId dan file audio wajib diisi.' });
    return;
  }

  const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }

  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '');
  res.json({
    url: `/storage/orders/${safeOrderId}/media/${req.file.filename}`,
    fileName: req.file.originalname,
  });
});

cloudRouter.post('/preview-still', requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? '');
    const slug = String(req.body?.slug ?? '');
    const timeSec = Number(req.body?.timeSec ?? 0);
    const config = req.body?.config as EditorConfigState | undefined;

    const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
    if (!row || !config) {
      res.status(404).json({ error: 'Order atau config tidak ditemukan.' });
      return;
    }

    const result = await renderRemotionStill({ orderId, slug, timeSec, config });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal merender preview frame Remotion.',
    });
  }
});

cloudRouter.post('/render', requireAuth, async (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  const slug = String(req.body?.slug ?? '');
  const testClip = Boolean(req.body?.testClip);
  const config = req.body?.config as EditorConfigState | undefined;

  const row = getAuthorizedOrder(orderId, req.user!.id, req.user!.role === 'admin');
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }

  if (Number(row.remaining_quota) <= 0) {
    res.status(402).json({ error: 'Kuota render habis. Silakan top-up +5 kuota.' });
    return;
  }

  const offer = (await getCatalogOfferBySlug(slug)) ?? getOfferBySlug(slug);
  const schema = getSchemaBySlug(slug);
  if (!offer) {
    res.status(400).json({ error: 'Preset tidak valid.' });
    return;
  }

  const activeConfig = config ?? (JSON.parse(String(row.config_json)) as EditorConfigState);
  db.prepare(`UPDATE owned_orders SET config_json = ?, updated_at = ? WHERE order_id = ?`).run(
    JSON.stringify(activeConfig),
    new Date().toISOString(),
    orderId
  );

  const chosenPreset =
    schema?.renderPresets.find((p) => p.id === activeConfig.renderPresetId) ??
    schema?.renderPresets[0];

  const engine =
    REMOTION_SLUGS.has(slug) && isRemotionAvailable() ? 'remotion' : 'ffmpeg';
  const totalFrames = testClip ? Math.min(offer.totalFrames, 300) : offer.totalFrames;
  const resolutionLabel = testClip
    ? 'Tes Cepat 5 Detik (540p)'
    : chosenPreset?.resolution ?? `${offer.width} × ${offer.height}`;
  const fpsLabel = chosenPreset?.fpsLabel ?? `${offer.fps} FPS`;

  const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO render_jobs (
      id, order_id, user_id, slug, preset_name, engine, resolution, fps_label,
      render_preset_id, test_clip, status, progress, stage, current_frame, total_frames, eta_sec, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, 'Menunggu antrean worker...', 0, ?, 20, ?)`
  ).run(
    jobId,
    orderId,
    String(row.user_id),
    slug,
    offer.name,
    engine,
    resolutionLabel,
    fpsLabel,
    activeConfig.renderPresetId,
    testClip ? 1 : 0,
    totalFrames,
    now
  );

  enqueueRenderJob(jobId);

  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId)!;
  res.json({ job: mapRenderJobRow(jobRow) });
});

cloudRouter.get('/jobs/:jobId', requireAuth, (req, res) => {
  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(req.params.jobId);
  if (!jobRow) {
    res.status(404).json({ error: 'Job render tidak ditemukan.' });
    return;
  }
  if (String(jobRow.user_id) !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke job ini.' });
    return;
  }
  res.json({ job: mapRenderJobRow(jobRow) });
});

cloudRouter.post('/jobs/:jobId/cancel', requireAuth, (req, res) => {
  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(req.params.jobId);
  if (!jobRow) {
    res.status(404).json({ error: 'Job render tidak ditemukan.' });
    return;
  }
  if (String(jobRow.user_id) !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke job ini.' });
    return;
  }

  const jobId = String(req.params.jobId);
  cancelRenderJob(jobId);
  const updated = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId)!;
  res.json({ job: mapRenderJobRow(updated) });
});

cloudRouter.get('/jobs/:jobId/download', requireAuth, (req, res) => {
  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(req.params.jobId);
  if (!jobRow || !jobRow.output_file) {
    res.status(404).json({ error: 'File render belum tersedia.' });
    return;
  }
  if (String(jobRow.user_id) !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke file ini.' });
    return;
  }

  const filePath = path.join(RENDERS_STORAGE_DIR, String(jobRow.output_file));
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File MP4 tidak ditemukan di server.' });
    return;
  }
  const downloadName = `${String(jobRow.slug)}-${String(jobRow.id)}.mp4`;
  res.download(filePath, downloadName);
});

cloudRouter.post('/webhook/render-complete', (req, res) => {
  const expectedSecret = RENDER_WEBHOOK_SECRET || 'dev-webhook-secret';
  const providedSecret = String(req.headers['x-webhook-secret'] || '');
  if (providedSecret !== expectedSecret) {
    res.status(401).json({ error: 'Webhook secret tidak valid.' });
    return;
  }

  const jobId = String(req.body?.jobId || '');
  const status = String(req.body?.status || 'completed');
  const videoUrl = String(req.body?.videoUrl || '');
  const errorMessage = req.body?.errorMessage ? String(req.body.errorMessage) : null;

  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId);
  if (!jobRow) {
    res.status(404).json({ error: 'Render job tidak ditemukan.' });
    return;
  }

  if (status === 'failed') {
    db.prepare(
      `UPDATE render_jobs SET status = 'failed', stage = 'Cloud worker gagal — kuota aman', error_message = ?, eta_sec = 0 WHERE id = ?`
    ).run(errorMessage || 'Cloud render gagal', jobId);
    res.json({ ok: true, status: 'failed' });
    return;
  }

  if (!videoUrl) {
    res.status(400).json({ error: 'videoUrl wajib diisi saat completed.' });
    return;
  }

  const wasCompleted = String(jobRow.status) === 'completed';
  const expiresAt = new Date(Date.now() + BRAND_CONFIG.retentionHours * 60 * 60 * 1000).toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE render_jobs
       SET status = 'completed', progress = 100, stage = 'Selesai di Cloud Worker — siap diunduh',
           current_frame = total_frames, eta_sec = 0, output_file = ?, expires_at = ?
       WHERE id = ?`
    ).run(videoUrl, expiresAt, jobId);

    if (!wasCompleted) {
      db.prepare(
        `UPDATE owned_orders
         SET remaining_quota = MAX(0, remaining_quota - 1), updated_at = ?
         WHERE order_id = ?`
      ).run(new Date().toISOString(), String(jobRow.order_id));
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal update webhook.' });
    return;
  }

  res.json({ ok: true, status: 'completed' });
});
