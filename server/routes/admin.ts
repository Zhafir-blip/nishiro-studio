import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaOrFallback } from '../../src/data/schemas';
import type { EditorConfigState } from '../../src/types/preset';
import {
  GOOGLE_CLIENT_ID,
  PAYMENT_PROVIDER,
  REMOTION_PROJECT_DIR,
  RENDER_ENGINE,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
} from '../config';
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
import {
  countCompletedCloudRenderJobs,
  listRecentCloudRenderJobs,
} from '../services/cloudRenderStore';
import {
  adjustOwnedOrderQuota,
  computeRealtimeSoldStats,
  createOwnedOrder,
  deleteOwnedOrderById,
  deleteTransactionById,
  ensureUserPersisted,
  getOwnedOrderByUserAndSlug,
  getRevenueAndPaidStats,
  listAllUsers,
  listRecentOwnedOrders,
  listRecentTransactions,
  settleTransactionAndUnlockAsync,
} from '../services/commerceStore';
import { getConfiguredQrisMeta } from '../services/paymentGateway';
import { getStoreSettings, saveStoreSettings } from '../services/storeSettings';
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
  try {
    const [
      users,
      recentTxs,
      recentOrders,
      recentJobs,
      revenueStats,
      completedRenders,
      ffmpegAvailable,
    ] = await Promise.all([
      listAllUsers(),
      listRecentTransactions(50),
      listRecentOwnedOrders(50),
      listRecentCloudRenderJobs(30),
      getRevenueAndPaidStats(),
      countCompletedCloudRenderJobs(),
      checkFfmpegAvailable(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const qrisMeta = getConfiguredQrisMeta();

    res.json({
      kpis: {
        totalRevenue: revenueStats.totalRevenue,
        paidTransactions: revenueStats.paidTransactions,
        totalUsers: users.length,
        totalOwnedOrders: recentOrders.length,
        completedRenders,
      },
      health: {
        ok: true,
        db: isSupabaseConfigured() ? 'supabase_postgres' : 'sqlite',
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
      transactions: recentTxs.map((tx) => {
        const u = userMap.get(tx.userId);
        const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...clean } = tx;
        return {
          ...clean,
          userName: u?.name || 'Pengguna',
          userEmail: u?.email || tx.userId,
        };
      }),
      ownedOrders: recentOrders.map((ord) => {
        const u = userMap.get(ord.userId);
        const { userId: _u, ...clean } = ord;
        return {
          ...clean,
          userName: u?.name || 'Pengguna',
          userEmail: u?.email || ord.userId,
        };
      }),
      renderJobs: recentJobs.map((job) => {
        const u = userMap.get(job.userId);
        return {
          ...job,
          userEmail: u?.email || job.userId,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat ringkasan Admin.',
    });
  }
});

adminRouter.post('/transactions/:txId/approve', async (req, res) => {
  try {
    const settled = await settleTransactionAndUnlockAsync(String(req.params.txId));
    if (!settled) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }
    res.json({ transaction: settled });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menyetujui transaksi.',
    });
  }
});

adminRouter.delete('/transactions/:txId', async (req, res) => {
  try {
    await deleteTransactionById(String(req.params.txId));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menghapus transaksi.',
    });
  }
});

adminRouter.post('/orders/:orderId/grant-quota', async (req, res) => {
  try {
    const amount = Math.max(1, Math.min(50, Number(req.body?.amount ?? 5)));
    const updated = await adjustOwnedOrderQuota(String(req.params.orderId), amount, amount);
    if (!updated) {
      res.status(404).json({ error: 'Order tidak ditemukan.' });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menambah kuota order.',
    });
  }
});

adminRouter.delete('/orders/:orderId', async (req, res) => {
  try {
    await deleteOwnedOrderById(String(req.params.orderId));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menghapus order.',
    });
  }
});

adminRouter.get('/settings', async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat pengaturan toko.',
    });
  }
});

adminRouter.post('/settings', async (req, res) => {
  try {
    const settings = await saveStoreSettings(req.body ?? {});
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan toko.',
    });
  }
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
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown,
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
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      preset: saved,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menyimpan preset.',
    });
  }
});

adminRouter.delete('/presets/:slug', async (req, res) => {
  try {
    await deleteCatalogPreset(String(req.params.slug));
    const [presets, soldStats] = await Promise.all([listCatalog(), computeRealtimeSoldStats()]);
    res.json({
      ok: true,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal menghapus preset.',
    });
  }
});

adminRouter.post('/presets/restore-defaults', async (_req, res) => {
  try {
    const presets = await restoreBuiltInPresets();
    const soldStats = await computeRealtimeSoldStats();
    res.json({
      ok: true,
      presets,
      soldCounts: soldStats.soldCounts,
      soldBreakdown: soldStats.breakdown,
    });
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

    const user = req.user!;
    await ensureUserPersisted(user);

    const existing = await getOwnedOrderByUserAndSlug(user.id, offer.slug);
    if (existing) {
      if (existing.remainingQuota <= 0) {
        const refilled = await adjustOwnedOrderQuota(existing.orderId, 10, 10);
        res.json({ order: refilled ?? existing });
        return;
      }
      const { userId: _u, ...clean } = existing;
      res.json({ order: clean });
      return;
    }

    const schema = getSchemaOrFallback(offer);
    const orderId = `ORD-ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const created = await createOwnedOrder({
      orderId,
      userId: user.id,
      slug: offer.slug,
      remainingQuota: 10,
      totalQuota: 10,
      config: JSON.parse(JSON.stringify(schema.defaults)) as EditorConfigState,
    });
    res.json({ order: created });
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
