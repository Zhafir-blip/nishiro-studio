import crypto from 'node:crypto';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BRAND_CONFIG } from '../src/config/brand';
import { getOfferBySlug } from '../src/data/catalog';
import { getSchemaBySlug } from '../src/data/schemas';
import type {
  DemoUser,
  EditorConfigState,
  OwnedOrder,
  RenderJobRecord,
  TransactionRecord,
} from '../src/types/preset';
import { ALLOW_DEMO_LOGIN, ensureServerDirectories, SERVER_DATA_DIR } from './config';

ensureServerDirectories();

export const db = new DatabaseSync(path.join(SERVER_DATA_DIR, 'nishiro.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    avatar_initials TEXT NOT NULL,
    avatar_url TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS owned_orders (
    order_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    slug TEXT NOT NULL,
    remaining_quota INTEGER NOT NULL,
    total_quota INTEGER NOT NULL,
    purchased_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    config_json TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    target_order_id TEXT,
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL,
    unique_code INTEGER NOT NULL,
    total_paid INTEGER NOT NULL,
    status TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'sandbox',
    provider_ref TEXT,
    qr_string TEXT,
    rrn_claim TEXT,
    created_at TEXT NOT NULL,
    paid_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS render_jobs (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    slug TEXT NOT NULL,
    preset_name TEXT NOT NULL,
    engine TEXT NOT NULL,
    resolution TEXT NOT NULL,
    fps_label TEXT NOT NULL,
    render_preset_id TEXT NOT NULL,
    test_clip INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT 'Dalam antrean',
    current_frame INTEGER NOT NULL DEFAULT 0,
    total_frames INTEGER NOT NULL DEFAULT 0,
    eta_sec INTEGER NOT NULL DEFAULT 0,
    output_file TEXT,
    error_message TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT,
    FOREIGN KEY (order_id) REFERENCES owned_orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS catalog_presets (
    slug TEXT PRIMARY KEY,
    data_json TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
`);

try {
  db.exec('ALTER TABLE users ADD COLUMN avatar_url TEXT');
} catch {
  // column already exists
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function makeInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'FD'
  );
}

export function cloneDefaultConfig(slug: string): EditorConfigState {
  const schema = getSchemaBySlug(slug);
  if (!schema) {
    return {
      media: {},
      crops: {},
      stickerMasks: {},
      texts: {},
      colors: {},
      audioUrl: '',
      audioFileName: 'Default Audio',
      audioStartSec: 0,
      renderPresetId: '1080p60',
      selectedAspect: '9:16',
      stickerMode: 'diecut',
      stickerFraming: 'upper',
      calendarDay: 12,
    };
  }
  return JSON.parse(JSON.stringify(schema.defaults)) as EditorConfigState;
}

// Seed default demo user + admin user if database is fresh
function seedInitialData(): void {
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (Number(countRow?.cnt ?? 0) > 0) return;

  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'usr_admin_01',
    'Admin NISHIRO STUDIO',
    'admin@nishiro.studio',
    hashPassword('admin123'),
    'admin',
    'NS',
    now
  );

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'usr_demo_01',
    'Kreator Demo',
    'kreator@nishiro.studio',
    hashPassword('demo123'),
    'user',
    'KD',
    now
  );

  // Give demo creator 1 unlocked preset (`teh-hijau-edit`) out of the box
  const tehConfig = cloneDefaultConfig('teh-hijau-edit');
  db.prepare(
    `INSERT INTO owned_orders (order_id, user_id, slug, remaining_quota, total_quota, purchased_at, updated_at, config_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'ORD-DEMO-01',
    'usr_demo_01',
    'teh-hijau-edit',
    3,
    3,
    now,
    now,
    JSON.stringify(tehConfig)
  );

  db.prepare(
    `INSERT INTO transactions (id, code, user_id, type, target_order_id, items_json, subtotal, discount, unique_code, total_paid, status, provider, provider_ref, created_at, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'tx_demo_01',
    'NS-202612-001',
    'usr_demo_01',
    'preset',
    null,
    JSON.stringify([{ slug: 'teh-hijau-edit', name: 'Teh Hijau Lyric Edit', price: 15000 }]),
    15000,
    0,
    142,
    15142,
    'LUNAS',
    'sandbox',
    'SBX-SEED-001',
    now,
    now
  );
}

if (ALLOW_DEMO_LOGIN) {
  seedInitialData();
}

export function mapUserRow(row: Record<string, unknown>): DemoUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role === 'admin' ? 'admin' : 'user',
    avatarInitials: String(row.avatar_initials),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
  };
}

export function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  db.prepare(
    `INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  ).run(token, userId, expires.toISOString(), now.toISOString());
  return token;
}

export function mapRenderJobRow(row: Record<string, unknown>): RenderJobRecord {
  const id = String(row.id);
  const slug = String(row.slug);
  const status = String(row.status) as RenderJobRecord['status'];
  const outputFile = row.output_file ? String(row.output_file) : '';
  const isExternalUrl = /^https?:\/\//i.test(outputFile);
  const externalDownloadUrl =
    isExternalUrl && outputFile.includes('/storage/v1/object/')
      ? `${outputFile}${outputFile.includes('?') ? '&' : '?'}download=${encodeURIComponent(`${slug}-${id}.mp4`)}`
      : outputFile;
  return {
    id,
    orderId: String(row.order_id),
    slug,
    presetName: String(row.preset_name),
    engine: String(row.engine),
    resolution: String(row.resolution),
    fpsLabel: String(row.fps_label),
    createdAt: String(row.created_at),
    expiresAt: row.expires_at ? String(row.expires_at) : String(row.created_at),
    downloadUrl: outputFile ? (isExternalUrl ? externalDownloadUrl : `/api/cloud/jobs/${id}/download`) : '',
    streamUrl: outputFile ? (isExternalUrl ? outputFile : `/storage/renders/${outputFile}`) : '',
    status,
    progress: Number(row.progress ?? 0),
    stage: String(row.stage ?? ''),
    currentFrame: Number(row.current_frame ?? 0),
    totalFrames: Number(row.total_frames ?? 0),
    etaSec: Number(row.eta_sec ?? 0),
    errorMessage: row.error_message ? String(row.error_message) : undefined,
  };
}

export function mapOwnedOrderRow(row: Record<string, unknown>): OwnedOrder {
  const orderId = String(row.order_id);
  const jobRows = db
    .prepare(
      `SELECT * FROM render_jobs WHERE order_id = ? AND status IN ('completed', 'queued', 'running') ORDER BY created_at DESC LIMIT 10`
    )
    .all(orderId);

  return {
    orderId,
    slug: String(row.slug),
    remainingQuota: Number(row.remaining_quota),
    totalQuota: Number(row.total_quota),
    purchasedAt: String(row.purchased_at),
    updatedAt: String(row.updated_at),
    config: JSON.parse(String(row.config_json)) as EditorConfigState,
    renderHistory: jobRows.map(mapRenderJobRow),
  };
}

export function mapTransactionRow(row: Record<string, unknown>): TransactionRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    type: row.type === 'quota' ? 'quota' : 'preset',
    items: JSON.parse(String(row.items_json)) as TransactionRecord['items'],
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    uniqueCode: Number(row.unique_code),
    totalPaid: Number(row.total_paid),
    status: String(row.status) === 'LUNAS' ? 'LUNAS' : 'PENDING',
    provider: String(row.provider ?? 'sandbox'),
    qrString: row.qr_string ? String(row.qr_string) : undefined,
    rrnClaim: row.rrn_claim ? String(row.rrn_claim) : undefined,
    createdAt: String(row.created_at),
  };
}

export function settleTransactionAndUnlock(txId: string): TransactionRecord | null {
  const txRow = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
  if (!txRow) return null;

  if (String(txRow.status) === 'LUNAS') {
    return mapTransactionRow(txRow);
  }

  const now = new Date().toISOString();
  const userId = String(txRow.user_id);
  const type = String(txRow.type);
  const items = JSON.parse(String(txRow.items_json)) as {
    slug: string;
    name: string;
    price: number;
  }[];

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`UPDATE transactions SET status = 'LUNAS', paid_at = ? WHERE id = ?`).run(
      now,
      txId
    );

    if (type === 'quota' && txRow.target_order_id) {
      db.prepare(
        `UPDATE owned_orders
         SET remaining_quota = remaining_quota + ?, total_quota = total_quota + ?, updated_at = ?
         WHERE order_id = ?`
      ).run(
        BRAND_CONFIG.topUpQuotaAmount,
        BRAND_CONFIG.topUpQuotaAmount,
        now,
        String(txRow.target_order_id)
      );
    } else {
      items.forEach((item, idx) => {
        const offer = getOfferBySlug(item.slug);
        if (!offer) return;

        const existing = db
          .prepare('SELECT * FROM owned_orders WHERE user_id = ? AND slug = ?')
          .get(userId, item.slug);

        if (existing) {
          db.prepare(
            `UPDATE owned_orders
             SET remaining_quota = remaining_quota + ?, total_quota = total_quota + ?, updated_at = ?
             WHERE order_id = ?`
          ).run(offer.defaultQuota, offer.defaultQuota, now, String(existing.order_id));
        } else {
          const randSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
          const newOrderId = `ORD-${Date.now().toString().slice(-4)}-${randSuffix}${idx}`;
          const defaultCfg = cloneDefaultConfig(item.slug);
          db.prepare(
            `INSERT INTO owned_orders (order_id, user_id, slug, remaining_quota, total_quota, purchased_at, updated_at, config_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            newOrderId,
            userId,
            item.slug,
            offer.defaultQuota,
            offer.defaultQuota,
            now,
            now,
            JSON.stringify(defaultCfg)
          );
        }
      });
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
  return updated ? mapTransactionRow(updated) : null;
}
