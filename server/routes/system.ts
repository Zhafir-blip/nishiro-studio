import { Router } from 'express';
import {
  GOOGLE_CLIENT_ID,
  PAYMENT_PROVIDER,
  REMOTION_PROJECT_DIR,
  RENDER_ENGINE,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
} from '../config';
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
    activeRenderJobId: getActiveRenderJobId(),
  });
});
