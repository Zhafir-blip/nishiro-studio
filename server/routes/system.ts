import { Router } from 'express';
import {
  GOOGLE_CLIENT_ID,
  PAYMENT_PROVIDER,
  REMOTION_PROJECT_DIR,
  RENDER_ENGINE,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
} from '../config';
import { isSupabaseConfigured, listCatalog } from '../services/catalogStore';
import { getStoreSettings } from '../services/storeSettings';
import { getConfiguredQrisMeta } from '../services/paymentGateway';
import {
  checkFfmpegAvailable,
  getActiveRenderJobId,
  isBundleReady,
  isRemotionAvailable,
} from '../services/renderWorker';

export const systemRouter = Router();

systemRouter.get('/health', async (_req, res) => {
  const ffmpegAvailable = await checkFfmpegAvailable();
  const qrisMeta = getConfiguredQrisMeta();
  res.json({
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
  });
});

systemRouter.get('/catalog', async (_req, res) => {
  try {
    const rawPresets = await listCatalog();
    // Never expose private digital downloadUrl to unauthenticated public catalog visitors
    const presets = rawPresets.map(({ downloadUrl, ...rest }) => ({
      ...rest,
      hasDownloadFile: Boolean(downloadUrl),
    }));
    res.json({
      presets,
      storageMode: isSupabaseConfigured() ? 'supabase' : 'local',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat katalog preset.',
    });
  }
});

systemRouter.get('/settings', async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat pengaturan toko.',
    });
  }
});
