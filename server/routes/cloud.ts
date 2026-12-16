import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaBySlug, getSchemaOrFallback } from '../../src/data/schemas';
import type { DemoUser, EditorConfigState } from '../../src/types/preset';
import {
  RENDER_ENGINE,
  RENDER_WEBHOOK_SECRET,
  RENDERS_STORAGE_DIR,
} from '../config';
import { db, mapOwnedOrderRow } from '../db';
import { requireAuth } from '../middleware/auth';
import { getCatalogOfferBySlug, uploadOrderMedia } from '../services/catalogStore';
import {
  createCloudRenderJob,
  getCloudRenderJob,
  listCloudRenderJobsForOrder,
  updateCloudRenderJob,
} from '../services/cloudRenderStore';
import { dispatchGithubActionsRender } from '../services/githubActionsWorker';
import {
  buildRemotionProps,
  cancelRenderJob,
  enqueueRenderJob,
  isRemotionAvailable,
  REMOTION_SLUGS,
  renderRemotionStill,
} from '../services/renderWorker';

export const cloudRouter = Router();

const uploadMediaMemory = multer({
  storage: multer.memoryStorage(),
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

async function getOrHydrateAdminTestOrder(
  orderId: string,
  user: DemoUser,
  slugHint?: string
) {
  const existing = getAuthorizedOrder(orderId, user.id, user.role === 'admin');
  if (existing) return existing;

  // On Vercel cold serverless containers, re-hydrate Admin test orders transparently
  if (user.role === 'admin' && orderId.startsWith('ORD-ADM-')) {
    const slug = slugHint || 'teh-hijau-edit';
    const offer = (await getCatalogOfferBySlug(slug)) ?? getOfferBySlug(slug);
    if (!offer) return undefined;
    const schema = getSchemaOrFallback(offer);
    const now = new Date().toISOString();
    try {
      db.prepare(
        `INSERT OR IGNORE INTO owned_orders (
          order_id, user_id, slug, remaining_quota, total_quota,
          purchased_at, updated_at, config_json
        ) VALUES (?, ?, ?, 10, 10, ?, ?, ?)`
      ).run(orderId, user.id, offer.slug, now, now, JSON.stringify(schema.defaults));
    } catch {
      // ignore race
    }
    return db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(orderId);
  }

  return undefined;
}

cloudRouter.get('/order/:orderId', requireAuth, async (req, res) => {
  const row = await getOrHydrateAdminTestOrder(String(req.params.orderId), req.user!);
  if (!row) {
    res.status(404).json({ error: 'Order preset tidak ditemukan.' });
    return;
  }
  const order = mapOwnedOrderRow(row);
  order.renderHistory = await listCloudRenderJobsForOrder(order.orderId);
  res.json({ order });
});

cloudRouter.post('/save-config', requireAuth, async (req, res) => {
  const orderId = String(req.body?.orderId ?? '');
  const config = req.body?.config as EditorConfigState | undefined;
  if (!orderId || !config) {
    res.status(400).json({ error: 'orderId dan config wajib dikirim.' });
    return;
  }

  const row = await getOrHydrateAdminTestOrder(orderId, req.user!);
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
  const order = mapOwnedOrderRow(updated);
  order.renderHistory = await listCloudRenderJobsForOrder(order.orderId);
  res.json({ order });
});

cloudRouter.post('/upload-photo', requireAuth, uploadMediaMemory.single('file'), async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? '');
    const slotKey = String(req.body?.slotKey ?? '');
    if (!orderId || !slotKey || !req.file) {
      res.status(400).json({ error: 'orderId, slotKey, dan file foto wajib diisi.' });
      return;
    }

    const row = await getOrHydrateAdminTestOrder(orderId, req.user!);
    if (!row) {
      res.status(404).json({ error: 'Order preset tidak ditemukan.' });
      return;
    }

    const uploaded = await uploadOrderMedia(
      orderId,
      'media',
      `${slotKey}_${req.file.originalname}`,
      req.file.mimetype || 'image/jpeg',
      req.file.buffer
    );
    res.json({ url: uploaded.url, slotKey, storage: uploaded.storage });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal mengunggah foto.',
    });
  }
});

cloudRouter.post('/save-sticker-mask', requireAuth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? '');
    const slotKey = String(req.body?.slotKey ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
    const dataUrl = String(req.body?.dataUrl ?? '');

    if (!orderId || !slotKey || !dataUrl.startsWith('data:image/png;base64,')) {
      res.status(400).json({ error: 'Format PNG sticker tidak valid.' });
      return;
    }

    const row = await getOrHydrateAdminTestOrder(orderId, req.user!);
    if (!row) {
      res.status(404).json({ error: 'Order preset tidak ditemukan.' });
      return;
    }

    const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const uploaded = await uploadOrderMedia(
      orderId,
      'stickers',
      `${slotKey}.png`,
      'image/png',
      Buffer.from(b64, 'base64')
    );

    res.json({ url: uploaded.url, slotKey, storage: uploaded.storage });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menyimpan stiker.',
    });
  }
});

cloudRouter.post('/upload-audio', requireAuth, uploadMediaMemory.single('file'), async (req, res) => {
  try {
    const orderId = String(req.body?.orderId ?? '');
    if (!orderId || !req.file) {
      res.status(400).json({ error: 'orderId dan file audio wajib diisi.' });
      return;
    }

    const row = await getOrHydrateAdminTestOrder(orderId, req.user!);
    if (!row) {
      res.status(404).json({ error: 'Order preset tidak ditemukan.' });
      return;
    }

    const uploaded = await uploadOrderMedia(
      orderId,
      'media',
      req.file.originalname,
      req.file.mimetype || 'audio/mpeg',
      req.file.buffer
    );
    res.json({
      url: uploaded.url,
      fileName: req.file.originalname,
      storage: uploaded.storage,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal mengunggah audio.',
    });
  }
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
  try {
    const orderId = String(req.body?.orderId ?? '');
    const slug = String(req.body?.slug ?? '');
    const testClip = Boolean(req.body?.testClip);
    const config = req.body?.config as EditorConfigState | undefined;

    const row = await getOrHydrateAdminTestOrder(orderId, req.user!, slug);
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

    const isCloudWorker = RENDER_ENGINE === 'github_actions';
    const engine = isCloudWorker
      ? 'remotion'
      : REMOTION_SLUGS.has(slug) && isRemotionAvailable()
        ? 'remotion'
        : 'ffmpeg';
    const totalFrames = testClip ? Math.min(offer.totalFrames, 300) : offer.totalFrames;
    const resolutionLabel = testClip
      ? 'Tes Cepat 5 Detik (540p)'
      : chosenPreset?.resolution ?? `${offer.width} × ${offer.height}`;
    const fpsLabel = chosenPreset?.fpsLabel ?? `${offer.fps} FPS`;

    const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();

    const createdJob = await createCloudRenderJob({
      id: jobId,
      orderId,
      userId: String(row.user_id),
      slug,
      presetName: offer.name,
      engine,
      resolution: resolutionLabel,
      fpsLabel,
      renderPresetId: activeConfig.renderPresetId || '1080p60',
      testClip,
      totalFrames,
      etaSec: isCloudWorker ? (testClip ? 85 : 165) : testClip ? 20 : 60,
      stage: isCloudWorker
        ? 'Menghubungkan ke server render cloud GitHub Actions...'
        : 'Menunggu antrean worker...',
      createdAt: now,
    });

    if (isCloudWorker) {
      await dispatchGithubActionsRender({
        jobId,
        slug,
        config: activeConfig,
        totalFrames,
        fps: offer.fps,
        testClip,
        buildPropsFn: buildRemotionProps,
      });
      const updatedJob = (await getCloudRenderJob(jobId)) ?? createdJob;
      res.json({ job: updatedJob });
      return;
    }

    enqueueRenderJob(jobId);
    const updatedJob = (await getCloudRenderJob(jobId)) ?? createdJob;
    res.json({ job: updatedJob });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memulai render video.',
    });
  }
});

cloudRouter.get('/jobs/:jobId', requireAuth, async (req, res) => {
  const job = await getCloudRenderJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: 'Job render tidak ditemukan.' });
    return;
  }
  if (job.userId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke job ini.' });
    return;
  }
  res.json({ job });
});

cloudRouter.post('/jobs/:jobId/cancel', requireAuth, async (req, res) => {
  const jobId = String(req.params.jobId);
  const job = await getCloudRenderJob(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job render tidak ditemukan.' });
    return;
  }
  if (job.userId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke job ini.' });
    return;
  }

  cancelRenderJob(jobId);
  await updateCloudRenderJob(jobId, {
    status: 'cancelled',
    stage: 'Dibatalkan — kuota tidak terpotong',
    etaSec: 0,
  });
  const updated = (await getCloudRenderJob(jobId)) ?? { ...job, status: 'cancelled' as const };
  res.json({ job: updated });
});

cloudRouter.get('/jobs/:jobId/download', requireAuth, async (req, res) => {
  const job = await getCloudRenderJob(String(req.params.jobId));
  if (!job || !job.outputFile) {
    res.status(404).json({ error: 'File render belum tersedia.' });
    return;
  }
  if (job.userId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Tidak memiliki akses ke file ini.' });
    return;
  }

  if (/^https?:\/\//i.test(job.outputFile)) {
    const fileName = `${job.slug}-${job.id}.mp4`;
    const targetUrl = job.outputFile.includes('/storage/v1/object/')
      ? `${job.outputFile}${job.outputFile.includes('?') ? '&' : '?'}download=${encodeURIComponent(fileName)}`
      : job.outputFile;
    res.redirect(targetUrl);
    return;
  }

  const filePath = path.join(RENDERS_STORAGE_DIR, job.outputFile);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File MP4 tidak ditemukan di server.' });
    return;
  }
  const downloadName = `${job.slug}-${job.id}.mp4`;
  res.download(filePath, downloadName);
});

cloudRouter.post('/webhook/render-complete', async (req, res) => {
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

  const job = await getCloudRenderJob(jobId);
  if (!job) {
    res.status(404).json({ error: 'Render job tidak ditemukan.' });
    return;
  }

  if (status === 'failed') {
    await updateCloudRenderJob(jobId, {
      status: 'failed',
      stage: 'Cloud worker gagal — kuota aman',
      errorMessage: errorMessage || 'Cloud render gagal',
      etaSec: 0,
    });
    res.json({ ok: true, status: 'failed' });
    return;
  }

  if (!videoUrl) {
    res.status(400).json({ error: 'videoUrl wajib diisi saat completed.' });
    return;
  }

  const wasCompleted = job.status === 'completed';
  const expiresAt = new Date(Date.now() + BRAND_CONFIG.retentionHours * 60 * 60 * 1000).toISOString();

  await updateCloudRenderJob(jobId, {
    status: 'completed',
    progress: 100,
    stage: 'Selesai di Cloud Worker — siap diunduh',
    currentFrame: job.totalFrames,
    etaSec: 0,
    outputFile: videoUrl,
    expiresAt,
  });

  if (!wasCompleted) {
    try {
      db.prepare(
        `UPDATE owned_orders
         SET remaining_quota = MAX(0, remaining_quota - 1), updated_at = ?
         WHERE order_id = ?`
      ).run(new Date().toISOString(), job.orderId);
    } catch {
      // ignore if order is on another serverless instance
    }
  }

  res.json({ ok: true, status: 'completed' });
});
