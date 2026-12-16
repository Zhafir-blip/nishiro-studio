import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaOrFallback } from '../../src/data/schemas';
import {
  GOOGLE_CLIENT_ID,
  PAYMENT_PROVIDER,
  REMOTION_PROJECT_DIR,
  RENDER_ENGINE,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
} from '../config';
import { db, mapOwnedOrderRow, mapRenderJobRow, mapTransactionRow, settleTransactionAndUnlock } from '../db';
import { requireAdmin } from '../middleware/auth';
import {
  createSignedPresetUpload,
  deleteCatalogPreset,
  getCatalogOfferBySlug,
  isSupabaseConfigured,
  listCatalog,
  normalizePresetPayload,
  restoreBuiltInPresets,
  uploadPresetMedia,
  upsertCatalogPreset,
} from '../services/catalogStore';
import { getConfiguredQrisMeta } from '../services/paymentGateway';
import {
  checkFfmpegAvailable,
  ensureRemotionBundle,
  getActiveRenderJobId,
  isBundleReady,
  isRemotionAvailable,
} from '../services/renderWorker';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get('/overview', async (_req, res) => {
  const txRows = db
    .prepare(
      `SELECT t.*, u.name AS user_name, u.email AS user_email
       FROM transactions t
       JOIN users u ON u.id = t.user_id
       ORDER BY t.created_at DESC
       LIMIT 40`
    )
    .all();

  const orderRows = db
    .prepare(
      `SELECT o.*, u.name AS user_name, u.email AS user_email
       FROM owned_orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.updated_at DESC
       LIMIT 40`
    )
    .all();

  const jobRows = db
    .prepare(
      `SELECT j.*, u.email AS user_email
       FROM render_jobs j
       JOIN users u ON u.id = j.user_id
       ORDER BY j.created_at DESC
       LIMIT 30`
    )
    .all();

  const statsRow = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN status = 'LUNAS' THEN total_paid ELSE 0 END), 0) AS total_revenue,
        COUNT(CASE WHEN status = 'LUNAS' THEN 1 END) AS paid_count
       FROM transactions`
    )
    .get();

  const userCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM users`).get();
  const completedRendersRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM render_jobs WHERE status = 'completed'`)
    .get();

  const ffmpegAvailable = await checkFfmpegAvailable();
  const qrisMeta = getConfiguredQrisMeta();

  res.json({
    kpis: {
      totalRevenue: Number(statsRow?.total_revenue ?? 0),
      paidTransactions: Number(statsRow?.paid_count ?? 0),
      totalUsers: Number(userCountRow?.cnt ?? 0),
      totalOwnedOrders: orderRows.length,
      completedRenders: Number(completedRendersRow?.cnt ?? 0),
    },
    health: {
      ok: true,
      db: 'sqlite',
      remotionAvailable: isRemotionAvailable(),
      remotionProjectDir: REMOTION_PROJECT_DIR,
      bundleReady: isBundleReady(),
      ffmpegAvailable,
      paymentProvider: PAYMENT_PROVIDER,
      qrisMerchantName: qrisMeta.merchantName,
      qrisNmid: qrisMeta.nmid,
      renderEngine: RENDER_ENGINE,
      telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID),
      googleAuthConfigured: Boolean(GOOGLE_CLIENT_ID),
      supabaseConfigured: isSupabaseConfigured(),
      activeRenderJobId: getActiveRenderJobId(),
    },
    transactions: txRows.map((row) => ({
      ...mapTransactionRow(row),
      userName: String(row.user_name),
      userEmail: String(row.user_email),
    })),
    ownedOrders: orderRows.map((row) => ({
      ...mapOwnedOrderRow(row),
      userName: String(row.user_name),
      userEmail: String(row.user_email),
    })),
    renderJobs: jobRows.map((row) => ({
      ...mapRenderJobRow(row),
      userEmail: String(row.user_email),
    })),
  });
});

adminRouter.post('/transactions/:txId/approve', (req, res) => {
  const settled = settleTransactionAndUnlock(req.params.txId);
  if (!settled) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  res.json({ transaction: settled });
});

adminRouter.post('/orders/:orderId/grant-quota', (req, res) => {
  const amount = Math.max(1, Math.min(50, Number(req.body?.amount ?? 5)));
  const row = db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(req.params.orderId);
  if (!row) {
    res.status(404).json({ error: 'Order tidak ditemukan.' });
    return;
  }

  db.prepare(
    `UPDATE owned_orders
     SET remaining_quota = remaining_quota + ?, total_quota = total_quota + ?, updated_at = ?
     WHERE order_id = ?`
  ).run(amount, amount, new Date().toISOString(), req.params.orderId);

  const updated = db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(req.params.orderId)!;
  res.json({ order: mapOwnedOrderRow(updated) });
});

adminRouter.post('/remotion/prebuild-bundle', async (req, res) => {
  try {
    const force = Boolean(req.body?.force);
    await ensureRemotionBundle(force);
    res.json({ ok: true, bundleReady: isBundleReady() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal build Remotion bundle.',
    });
  }
});

const uploadPresetMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

adminRouter.get('/presets', async (_req, res) => {
  try {
    const presets = await listCatalog();
    res.json({
      presets,
      storageMode: isSupabaseConfigured() ? 'supabase' : 'local',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat daftar preset.',
    });
  }
});

adminRouter.post('/presets', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const price = Number(req.body?.price ?? 0);
    if (!name || !Number.isFinite(price) || price < 1000) {
      res.status(400).json({ error: 'Nama preset dan harga minimal Rp 1.000 wajib diisi.' });
      return;
    }
    const normalized = normalizePresetPayload({ ...req.body, name, price });
    const saved = await upsertCatalogPreset(normalized);
    const presets = await listCatalog();
    res.json({ preset: saved, presets });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menyimpan preset.',
    });
  }
});

adminRouter.delete('/presets/:slug', async (req, res) => {
  try {
    await deleteCatalogPreset(String(req.params.slug));
    const presets = await listCatalog();
    res.json({ ok: true, presets });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menghapus preset.',
    });
  }
});

adminRouter.post('/presets/restore-defaults', async (_req, res) => {
  try {
    const presets = await restoreBuiltInPresets();
    res.json({ ok: true, presets });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memulihkan preset bawaan.',
    });
  }
});

adminRouter.post('/presets/signed-upload', async (req, res) => {
  try {
    const fileName = String(req.body?.fileName ?? 'preset.mp4');
    const contentType = String(req.body?.contentType ?? 'application/octet-stream');
    const result = await createSignedPresetUpload(fileName, contentType);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal membuat signed upload URL.',
    });
  }
});

adminRouter.post('/test-unlock', async (req, res) => {
  try {
    const slug = String(req.body?.slug ?? '').trim();
    if (!slug) {
      res.status(400).json({ error: 'Slug preset wajib dikirim.' });
      return;
    }

    const offer = (await getCatalogOfferBySlug(slug)) ?? getOfferBySlug(slug);
    if (!offer) {
      res.status(404).json({ error: 'Preset tidak ditemukan.' });
      return;
    }

    const userId = req.user!.id;
    const now = new Date().toISOString();
    const existing = db
      .prepare('SELECT * FROM owned_orders WHERE user_id = ? AND slug = ?')
      .get(userId, slug);

    if (existing) {
      if (Number(existing.remaining_quota) <= 0) {
        db.prepare(
          `UPDATE owned_orders SET remaining_quota = 10, total_quota = MAX(total_quota, 10), updated_at = ? WHERE order_id = ?`
        ).run(now, String(existing.order_id));
      }
      const refreshed = db
        .prepare('SELECT * FROM owned_orders WHERE order_id = ?')
        .get(String(existing.order_id))!;
      res.json({ order: mapOwnedOrderRow(refreshed) });
      return;
    }

    const schema = getSchemaOrFallback(offer);
    const orderId = `ORD-ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    db.prepare(
      `INSERT INTO owned_orders (
        order_id, user_id, slug, remaining_quota, total_quota,
        purchased_at, updated_at, config_json
      ) VALUES (?, ?, ?, 10, 10, ?, ?, ?)`
    ).run(orderId, userId, slug, now, now, JSON.stringify(schema.defaults));

    const created = db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(orderId)!;
    res.json({ order: mapOwnedOrderRow(created) });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal membuka akses tes Admin.',
    });
  }
});

adminRouter.post('/presets/upload', uploadPresetMemory.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'File media wajib diunggah.' });
      return;
    }
    const uploaded = await uploadPresetMedia(
      req.file.originalname,
      req.file.mimetype,
      req.file.buffer
    );
    res.json(uploaded);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal mengunggah media preset.',
    });
  }
});
