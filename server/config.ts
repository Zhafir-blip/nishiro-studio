import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const SERVER_DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nishiro-data')
  : path.join(ROOT_DIR, 'server', 'data');
export const STORAGE_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nishiro-storage')
  : path.join(ROOT_DIR, 'server', 'storage');
export const ORDERS_STORAGE_DIR = path.join(STORAGE_DIR, 'orders');
export const STILLS_STORAGE_DIR = path.join(STORAGE_DIR, 'stills');
export const RENDERS_STORAGE_DIR = path.join(STORAGE_DIR, 'renders');
export const PRESETS_STORAGE_DIR = path.join(STORAGE_DIR, 'presets');
export const TMP_STORAGE_DIR = path.join(STORAGE_DIR, 'tmp');
export const REMOTION_BUNDLE_DIR = path.join(STORAGE_DIR, 'remotion-bundle');

export const SAMPLES_DIR = path.join(ROOT_DIR, 'public', 'samples');
export const PREVIEWS_DIR = path.join(ROOT_DIR, 'public', 'previews');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const LOCAL_WORKER_DIR = path.join(ROOT_DIR, 'remotion-worker');

export const PORT = Number(process.env.PORT || 3001);
export const API_LOCAL_ORIGIN = `http://127.0.0.1:${PORT}`;
export const PUBLIC_API_ORIGIN = (
  process.env.PUBLIC_API_ORIGIN ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : API_LOCAL_ORIGIN)
).replace(/\/+$/, '');

const ENV_REMOTION_DIR = (process.env.REMOTION_PROJECT_DIR || '').trim();
export const REMOTION_PROJECT_DIR =
  ENV_REMOTION_DIR && fs.existsSync(ENV_REMOTION_DIR)
    ? ENV_REMOTION_DIR
    : fs.existsSync(LOCAL_WORKER_DIR)
      ? LOCAL_WORKER_DIR
      : ENV_REMOTION_DIR || 'd:\\my_project\\tiktok-studio';

export const REMOTION_CLI_JS = path.join(
  REMOTION_PROJECT_DIR,
  'node_modules',
  '@remotion',
  'cli',
  'remotion-cli.js'
);

const DEFAULT_FFMPEG = path.join(
  process.env.LOCALAPPDATA || '',
  'Programs',
  'ffmpeg',
  'bin',
  'ffmpeg.exe'
);
export const FFMPEG_BIN =
  process.env.FFMPEG_BIN ||
  (DEFAULT_FFMPEG && fs.existsSync(DEFAULT_FFMPEG) ? DEFAULT_FFMPEG : 'ffmpeg');

export const STATIC_QRIS_PAYLOAD = (process.env.STATIC_QRIS_PAYLOAD || '').trim();

export const PAYMENT_PROVIDER: 'qris_dynamic' | 'midtrans' | 'sandbox' =
  process.env.PAYMENT_PROVIDER === 'midtrans' && process.env.MIDTRANS_SERVER_KEY
    ? 'midtrans'
    : STATIC_QRIS_PAYLOAD && process.env.PAYMENT_PROVIDER !== 'sandbox'
      ? 'qris_dynamic'
      : 'sandbox';

export const ALLOW_SANDBOX_CONFIRM = process.env.ALLOW_SANDBOX_CONFIRM
  ? process.env.ALLOW_SANDBOX_CONFIRM === 'true'
  : PAYMENT_PROVIDER === 'sandbox';

export const RENDER_ENGINE: 'local' | 'github_actions' =
  process.env.RENDER_ENGINE === 'github_actions' ? 'github_actions' : 'local';

export const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();
export const GITHUB_REPO = (process.env.GITHUB_REPO || '').trim();
export const GITHUB_WORKFLOW_ID = (process.env.GITHUB_WORKFLOW_ID || 'render-video.yml').trim();
export const GITHUB_REF = (process.env.GITHUB_REF || 'main').trim();
export const RENDER_WEBHOOK_SECRET = (process.env.RENDER_WEBHOOK_SECRET || '').trim();

export const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
export const TELEGRAM_CHAT_ID = (process.env.TELEGRAM_CHAT_ID || '').trim();

export const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
export const ALLOW_DEMO_LOGIN = process.env.ALLOW_DEMO_LOGIN
  ? process.env.ALLOW_DEMO_LOGIN === 'true'
  : !IS_SERVERLESS;

const defaultAdmins = ALLOW_DEMO_LOGIN
  ? 'zhafirsulaiman2@gmail.com,admin@nishiro.studio'
  : 'zhafirsulaiman2@gmail.com';
export const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || defaultAdmins)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export const SESSION_SECRET = (
  process.env.SESSION_SECRET ||
  process.env.RENDER_WEBHOOK_SECRET ||
  'nishiro-studio-session-secret-2026'
).trim();

export const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
export const SUPABASE_SERVICE_ROLE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
).trim();

export const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
export const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true';

export function ensureServerDirectories(): void {
  [
    SERVER_DATA_DIR,
    STORAGE_DIR,
    ORDERS_STORAGE_DIR,
    STILLS_STORAGE_DIR,
    RENDERS_STORAGE_DIR,
    PRESETS_STORAGE_DIR,
    TMP_STORAGE_DIR,
  ].forEach((dir) => {
    fs.mkdirSync(dir, { recursive: true });
  });
}
