import crypto from 'node:crypto';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaOrFallback } from '../../src/data/schemas';
import type {
  DemoUser,
  EditorConfigState,
  OwnedOrder,
  TransactionRecord,
} from '../../src/types/preset';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from '../config';
import { db, hashPassword, makeInitials, mapUserRow } from '../db';
import { getCatalogOfferBySlug, isSupabaseConfigured, listCatalog } from './catalogStore';
import { listCloudRenderJobsForOrder } from './cloudRenderStore';

export interface StoredUserRecord extends DemoUser {
  passwordHash: string;
  createdAt: string;
}

export interface StoredTransactionRecord extends TransactionRecord {
  userId: string;
  targetOrderId: string | null;
  providerRef: string | null;
  paidAt: string | null;
}

export interface StoredOwnedOrderRecord extends OwnedOrder {
  userId: string;
}

function supabaseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...(extra ?? {}),
  };
}

function parseJsonField<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

function mapStoredUser(row: Record<string, unknown>): StoredUserRecord {
  return {
    ...mapUserRow(row),
    passwordHash: String(row.password_hash ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapStoredTransaction(row: Record<string, unknown>): StoredTransactionRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    userId: String(row.user_id),
    type: row.type === 'quota' ? 'quota' : 'preset',
    targetOrderId: row.target_order_id ? String(row.target_order_id) : null,
    items: parseJsonField<TransactionRecord['items']>(row.items_json, []),
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    uniqueCode: Number(row.unique_code ?? 0),
    totalPaid: Number(row.total_paid ?? 0),
    status: String(row.status) === 'LUNAS' ? 'LUNAS' : 'PENDING',
    provider: String(row.provider ?? 'qris_dynamic'),
    providerRef: row.provider_ref ? String(row.provider_ref) : null,
    qrString: row.qr_string ? String(row.qr_string) : undefined,
    rrnClaim: row.rrn_claim ? String(row.rrn_claim) : undefined,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapStoredOrderBase(row: Record<string, unknown>): StoredOwnedOrderRecord {
  const slug = String(row.slug);
  const fallbackOffer = getOfferBySlug(slug);
  const defaultCfg = fallbackOffer ? getSchemaOrFallback(fallbackOffer).defaults : ({} as EditorConfigState);
  return {
    orderId: String(row.order_id),
    userId: String(row.user_id),
    slug,
    remainingQuota: Number(row.remaining_quota ?? 0),
    totalQuota: Number(row.total_quota ?? 0),
    purchasedAt: String(row.purchased_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
    config: parseJsonField<EditorConfigState>(row.config_json, defaultCfg),
    renderHistory: [],
  };
}

function stripOrderUserId(order: StoredOwnedOrderRecord): OwnedOrder {
  const { userId: _u, ...rest } = order;
  return rest;
}

function stripTxMeta(tx: StoredTransactionRecord): TransactionRecord {
  const { userId: _u, targetOrderId: _t, providerRef: _p, paidAt: _pa, ...rest } = tx;
  return rest;
}

function mirrorUserLocal(user: StoredUserRecord): void {
  try {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, avatar_initials, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         role = excluded.role,
         avatar_initials = excluded.avatar_initials,
         avatar_url = excluded.avatar_url`
    ).run(
      user.id,
      user.name,
      user.email,
      user.passwordHash || 'supabase-synced',
      user.role,
      user.avatarInitials,
      user.avatarUrl ?? null,
      user.createdAt
    );
  } catch {
    // ignore local mirror conflicts
  }
}

/* ============================================================================
 * USERS
 * ========================================================================== */

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/users?email=eq.${encodeURIComponent(normalized)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows[0] ? mapStoredUser(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalized);
  return row ? mapStoredUser(row as Record<string, unknown>) : null;
}

export async function ensureUserPersisted(user: DemoUser): Promise<void> {
  const now = new Date().toISOString();
  const initials = user.avatarInitials || makeInitials(user.name);
  mirrorUserLocal({
    ...user,
    avatarInitials: initials,
    passwordHash: 'signed-session-placeholder',
    createdAt: now,
  });

  if (!isSupabaseConfigured()) return;

  try {
    await fetch(`${SUPABASE_URL}/rest/v1/users?on_conflict=id`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates',
      }),
      body: JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email.trim().toLowerCase(),
        password_hash: 'signed-session-placeholder',
        role: user.role,
        avatar_initials: initials,
        avatar_url: user.avatarUrl ?? null,
        created_at: now,
      }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    // non-fatal sync error
  }
}

export async function upsertGoogleUser(params: {
  email: string;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}): Promise<DemoUser> {
  const email = params.email.trim().toLowerCase();
  const initials = makeInitials(params.displayName);
  const existing = await findUserByEmail(email);

  if (existing) {
    const nextRole: 'user' | 'admin' = params.isAdmin ? 'admin' : existing.role;
    const updated: StoredUserRecord = {
      ...existing,
      name: params.displayName,
      avatarUrl: params.avatarUrl ?? existing.avatarUrl,
      avatarInitials: initials,
      role: nextRole,
    };

    mirrorUserLocal(updated);

    if (isSupabaseConfigured()) {
      try {
        await fetch(
          `${SUPABASE_URL}/rest/v1/users?id=eq.${encodeURIComponent(existing.id)}`,
          {
            method: 'PATCH',
            headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              name: updated.name,
              avatar_url: updated.avatarUrl ?? null,
              role: updated.role,
              avatar_initials: updated.avatarInitials,
            }),
            signal: AbortSignal.timeout(6000),
          }
        );
      } catch {
        // fallback already mirrored
      }
    }

    const { passwordHash: _p, createdAt: _c, ...demoUser } = updated;
    return demoUser;
  }

  const userId = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  const pwHash = hashPassword(crypto.randomBytes(32).toString('hex'));
  const created: StoredUserRecord = {
    id: userId,
    name: params.displayName,
    email,
    role: params.isAdmin ? 'admin' : 'user',
    avatarInitials: initials,
    avatarUrl: params.avatarUrl ?? undefined,
    passwordHash: pwHash,
    createdAt: now,
  };

  mirrorUserLocal(created);

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({
        id: created.id,
        name: created.name,
        email: created.email,
        password_hash: created.passwordHash,
        role: created.role,
        avatar_initials: created.avatarInitials,
        avatar_url: created.avatarUrl ?? null,
        created_at: created.createdAt,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      // If email raced in parallel, re-fetch
      const retry = await findUserByEmail(email);
      if (retry) {
        const { passwordHash: _p, createdAt: _c, ...demoUser } = retry;
        return demoUser;
      }
      throw new Error(`Gagal menyimpan akun Google ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }

  const { passwordHash: _p, createdAt: _c, ...demoUser } = created;
  return demoUser;
}

export async function registerPasswordUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<DemoUser> {
  const email = params.email.trim().toLowerCase();
  const id = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const initials = makeInitials(params.name);
  const now = new Date().toISOString();
  const pwHash = hashPassword(params.password);

  const created: StoredUserRecord = {
    id,
    name: params.name,
    email,
    role: 'user',
    avatarInitials: initials,
    passwordHash: pwHash,
    createdAt: now,
  };

  mirrorUserLocal(created);

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({
        id: created.id,
        name: created.name,
        email: created.email,
        password_hash: created.passwordHash,
        role: created.role,
        avatar_initials: created.avatarInitials,
        avatar_url: null,
        created_at: created.createdAt,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal mendaftarkan akun ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }

  const { passwordHash: _p, createdAt: _c, ...demoUser } = created;
  return demoUser;
}

export async function listAllUsers(): Promise<DemoUser[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/users?select=id,name,email,role,avatar_initials,avatar_url,created_at&order=created_at.desc&limit=500`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map((r) => mapUserRow(r));
      }
    } catch {
      // fall back to SQLite
    }
  }

  const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  return rows.map((r) => mapUserRow(r as Record<string, unknown>));
}

/* ============================================================================
 * OWNED ORDERS
 * ========================================================================== */

export async function getOwnedOrderById(orderId: string): Promise<StoredOwnedOrderRecord | null> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows[0] ? mapStoredOrderBase(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const row = db.prepare('SELECT * FROM owned_orders WHERE order_id = ?').get(orderId);
  return row ? mapStoredOrderBase(row as Record<string, unknown>) : null;
}

export async function getAuthorizedOwnedOrder(
  orderId: string,
  userId: string,
  isAdmin: boolean
): Promise<StoredOwnedOrderRecord | null> {
  const order = await getOwnedOrderById(orderId);
  if (!order) return null;
  if (!isAdmin && order.userId !== userId) return null;
  return order;
}

export async function getOwnedOrderByUserAndSlug(
  userId: string,
  slug: string
): Promise<StoredOwnedOrderRecord | null> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?user_id=eq.${encodeURIComponent(userId)}&slug=eq.${encodeURIComponent(slug)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows[0] ? mapStoredOrderBase(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const row = db
    .prepare('SELECT * FROM owned_orders WHERE user_id = ? AND slug = ?')
    .get(userId, slug);
  return row ? mapStoredOrderBase(row as Record<string, unknown>) : null;
}

export async function createOwnedOrder(params: {
  orderId: string;
  userId: string;
  slug: string;
  remainingQuota: number;
  totalQuota: number;
  config: EditorConfigState;
  purchasedAt?: string;
}): Promise<OwnedOrder> {
  const now = params.purchasedAt || new Date().toISOString();

  try {
    db.prepare(
      `INSERT OR REPLACE INTO owned_orders (
        order_id, user_id, slug, remaining_quota, total_quota, purchased_at, updated_at, config_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      params.orderId,
      params.userId,
      params.slug,
      params.remainingQuota,
      params.totalQuota,
      now,
      now,
      JSON.stringify(params.config)
    );
  } catch {
    // ignore local mirror errors
  }

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/owned_orders?on_conflict=order_id`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify({
        order_id: params.orderId,
        user_id: params.userId,
        slug: params.slug,
        remaining_quota: params.remainingQuota,
        total_quota: params.totalQuota,
        config_json: params.config,
        purchased_at: now,
        updated_at: now,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menyimpan order ke Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }

  return {
    orderId: params.orderId,
    slug: params.slug,
    remainingQuota: params.remainingQuota,
    totalQuota: params.totalQuota,
    purchasedAt: now,
    updatedAt: now,
    config: params.config,
    renderHistory: [],
  };
}

export async function updateOwnedOrderConfig(
  orderId: string,
  config: EditorConfigState
): Promise<OwnedOrder | null> {
  const now = new Date().toISOString();

  try {
    db.prepare(`UPDATE owned_orders SET config_json = ?, updated_at = ? WHERE order_id = ?`).run(
      JSON.stringify(config),
      now,
      orderId
    );
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: 'PATCH',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify({
          config_json: config,
          updated_at: now,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (resp.ok) {
      const rows = (await resp.json()) as Record<string, unknown>[];
      if (rows[0]) {
        const order = stripOrderUserId(mapStoredOrderBase(rows[0]));
        order.renderHistory = await listCloudRenderJobsForOrder(orderId);
        return order;
      }
    }
  }

  const existing = await getOwnedOrderById(orderId);
  if (!existing) return null;
  const order = stripOrderUserId(existing);
  order.renderHistory = await listCloudRenderJobsForOrder(orderId);
  return order;
}

export async function adjustOwnedOrderQuota(
  orderId: string,
  deltaRemaining: number,
  deltaTotal = 0
): Promise<OwnedOrder | null> {
  const existing = await getOwnedOrderById(orderId);
  if (!existing) return null;

  const nextRemaining = Math.max(0, existing.remainingQuota + deltaRemaining);
  const nextTotal = Math.max(nextRemaining, existing.totalQuota + deltaTotal);
  const now = new Date().toISOString();

  try {
    db.prepare(
      `UPDATE owned_orders SET remaining_quota = ?, total_quota = ?, updated_at = ? WHERE order_id = ?`
    ).run(nextRemaining, nextTotal, now, orderId);
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: 'PATCH',
        headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          remaining_quota: nextRemaining,
          total_quota: nextTotal,
          updated_at: now,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
  }

  const order: OwnedOrder = {
    ...stripOrderUserId(existing),
    remainingQuota: nextRemaining,
    totalQuota: nextTotal,
    updatedAt: now,
  };
  order.renderHistory = await listCloudRenderJobsForOrder(orderId);
  return order;
}

export async function listOwnedOrdersForUser(userId: string): Promise<OwnedOrder[]> {
  let baseOrders: StoredOwnedOrderRecord[] = [];

  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc&limit=50`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        baseOrders = rows.map(mapStoredOrderBase);
      }
    } catch {
      // fall back to SQLite below
    }
  } else {
    const rows = db
      .prepare(`SELECT * FROM owned_orders WHERE user_id = ? ORDER BY updated_at DESC`)
      .all(userId);
    baseOrders = rows.map((r) => mapStoredOrderBase(r as Record<string, unknown>));
  }

  return Promise.all(
    baseOrders.map(async (ord) => {
      const clean = stripOrderUserId(ord);
      clean.renderHistory = await listCloudRenderJobsForOrder(clean.orderId);
      return clean;
    })
  );
}

export async function listRecentOwnedOrders(limit = 50): Promise<StoredOwnedOrderRecord[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/owned_orders?order=updated_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map(mapStoredOrderBase);
      }
    } catch {
      // fall back to SQLite
    }
  }

  const rows = db
    .prepare(`SELECT * FROM owned_orders ORDER BY updated_at DESC LIMIT ?`)
    .all(limit);
  return rows.map((r) => mapStoredOrderBase(r as Record<string, unknown>));
}

export async function deleteOwnedOrderById(orderId: string): Promise<void> {
  try {
    db.prepare('DELETE FROM owned_orders WHERE order_id = ?').run(orderId);
  } catch {
    // ignore
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/owned_orders?order_id=eq.${encodeURIComponent(orderId)}`,
      {
        method: 'DELETE',
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menghapus order di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
}

export async function deleteTransactionById(txId: string): Promise<void> {
  try {
    db.prepare('DELETE FROM transactions WHERE id = ?').run(txId);
  } catch {
    // ignore
  }
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}`,
      {
        method: 'DELETE',
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menghapus transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }
}

/* ============================================================================
 * TRANSACTIONS
 * ========================================================================== */

export async function createTransactionRecord(params: {
  id: string;
  code: string;
  userId: string;
  type: 'preset' | 'quota';
  targetOrderId: string | null;
  items: TransactionRecord['items'];
  subtotal: number;
  discount: number;
  uniqueCode: number;
  totalPaid: number;
  provider: string;
  providerRef: string | null;
  qrString: string;
  createdAt: string;
}): Promise<TransactionRecord> {
  try {
    db.prepare(
      `INSERT OR REPLACE INTO transactions (
        id, code, user_id, type, target_order_id, items_json,
        subtotal, discount, unique_code, total_paid, status,
        provider, provider_ref, qr_string, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`
    ).run(
      params.id,
      params.code,
      params.userId,
      params.type,
      params.targetOrderId,
      JSON.stringify(params.items),
      params.subtotal,
      params.discount,
      params.uniqueCode,
      params.totalPaid,
      params.provider,
      params.providerRef,
      params.qrString,
      params.createdAt
    );
  } catch {
    // ignore local mirror errors
  }

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/transactions`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({
        id: params.id,
        code: params.code,
        user_id: params.userId,
        type: params.type,
        target_order_id: params.targetOrderId,
        items_json: params.items,
        subtotal: params.subtotal,
        discount: params.discount,
        unique_code: params.uniqueCode,
        total_paid: params.totalPaid,
        status: 'PENDING',
        provider: params.provider,
        provider_ref: params.providerRef,
        qr_string: params.qrString,
        created_at: params.createdAt,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal membuat transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
  }

  return {
    id: params.id,
    code: params.code,
    type: params.type,
    items: params.items,
    subtotal: params.subtotal,
    discount: params.discount,
    uniqueCode: params.uniqueCode,
    totalPaid: params.totalPaid,
    status: 'PENDING',
    provider: params.provider,
    qrString: params.qrString,
    createdAt: params.createdAt,
  };
}

export async function getTransactionById(txId: string): Promise<StoredTransactionRecord | null> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows[0] ? mapStoredTransaction(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
  return row ? mapStoredTransaction(row as Record<string, unknown>) : null;
}

export async function getTransactionByCode(code: string): Promise<StoredTransactionRecord | null> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?code=eq.${encodeURIComponent(code)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows[0] ? mapStoredTransaction(rows[0]) : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const row = db.prepare('SELECT * FROM transactions WHERE code = ?').get(code);
  return row ? mapStoredTransaction(row as Record<string, unknown>) : null;
}

export async function listTransactionsForUser(userId: string): Promise<TransactionRecord[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=50`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map((r) => stripTxMeta(mapStoredTransaction(r)));
      }
    } catch {
      // fall back to SQLite
    }
  }

  const rows = db
    .prepare(`SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId);
  return rows.map((r) => stripTxMeta(mapStoredTransaction(r as Record<string, unknown>)));
}

export async function claimTransactionRrn(
  txId: string,
  userId: string,
  rrn: string
): Promise<StoredTransactionRecord | null> {
  const existing = await getTransactionById(txId);
  if (!existing || existing.userId !== userId) return null;

  try {
    db.prepare('UPDATE transactions SET rrn_claim = ? WHERE id = ?').run(rrn, txId);
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}`,
      {
        method: 'PATCH',
        headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ rrn_claim: rrn }),
        signal: AbortSignal.timeout(8000),
      }
    );
  }

  return { ...existing, rrnClaim: rrn };
}

export async function listRecentTransactions(limit = 50): Promise<StoredTransactionRecord[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?order=created_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map(mapStoredTransaction);
      }
    } catch {
      // fall back to SQLite
    }
  }

  const rows = db
    .prepare(`SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?`)
    .all(limit);
  return rows.map((r) => mapStoredTransaction(r as Record<string, unknown>));
}

export async function getRevenueAndPaidStats(): Promise<{
  totalRevenue: number;
  paidTransactions: number;
}> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?select=total_paid&status=eq.LUNAS`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as { total_paid?: number }[];
        let totalRevenue = 0;
        for (const r of rows) {
          totalRevenue += Number(r.total_paid ?? 0);
        }
        return { totalRevenue, paidTransactions: rows.length };
      }
    } catch {
      // fall back to SQLite
    }
  }

  const row = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN status = 'LUNAS' THEN total_paid ELSE 0 END), 0) AS total_revenue,
        COUNT(CASE WHEN status = 'LUNAS' THEN 1 END) AS paid_count
       FROM transactions`
    )
    .get();
  return {
    totalRevenue: Number(row?.total_revenue ?? 0),
    paidTransactions: Number(row?.paid_count ?? 0),
  };
}

export async function settleTransactionAndUnlockAsync(
  txId: string
): Promise<TransactionRecord | null> {
  const tx = await getTransactionById(txId);
  if (!tx) return null;
  if (tx.status === 'LUNAS') return stripTxMeta(tx);

  const now = new Date().toISOString();

  // Atomically transition PENDING -> LUNAS so concurrent webhooks/approvals never double-grant
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/transactions?id=eq.${encodeURIComponent(txId)}&status=eq.PENDING`,
      {
        method: 'PATCH',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify({ status: 'LUNAS', paid_at: now }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal konfirmasi transaksi di Supabase (${resp.status}): ${txt.slice(0, 120)}`);
    }
    const updatedRows = (await resp.json()) as Record<string, unknown>[];
    if (updatedRows.length === 0) {
      // Already settled by another concurrent request
      const latest = await getTransactionById(txId);
      return latest ? stripTxMeta(latest) : stripTxMeta({ ...tx, status: 'LUNAS' });
    }
  }

  try {
    db.prepare(`UPDATE transactions SET status = 'LUNAS', paid_at = ? WHERE id = ?`).run(now, txId);
  } catch {
    // ignore local mirror error
  }

  if (tx.type === 'quota' && tx.targetOrderId) {
    await adjustOwnedOrderQuota(
      tx.targetOrderId,
      BRAND_CONFIG.topUpQuotaAmount,
      BRAND_CONFIG.topUpQuotaAmount
    );
  } else {
    for (let idx = 0; idx < tx.items.length; idx += 1) {
      const item = tx.items[idx];
      const offer = (await getCatalogOfferBySlug(item.slug)) ?? getOfferBySlug(item.slug);
      if (!offer) continue;

      const existing = await getOwnedOrderByUserAndSlug(tx.userId, offer.slug);
      if (existing) {
        await adjustOwnedOrderQuota(existing.orderId, offer.defaultQuota, offer.defaultQuota);
      } else {
        const randSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
        const newOrderId = `ORD-${Date.now().toString().slice(-4)}-${randSuffix}${idx}`;
        const schema = getSchemaOrFallback(offer);
        await createOwnedOrder({
          orderId: newOrderId,
          userId: tx.userId,
          slug: offer.slug,
          remainingQuota: offer.defaultQuota,
          totalQuota: offer.defaultQuota,
          config: JSON.parse(JSON.stringify(schema.defaults)) as EditorConfigState,
          purchasedAt: now,
        });
      }
    }
  }

  return stripTxMeta({ ...tx, status: 'LUNAS', paidAt: now });
}

/* ============================================================================
 * REAL-TIME SOLD COUNTS (Admin Base + Real Web LUNAS Purchases)
 * ========================================================================== */

export async function computeRealtimeSoldStats(): Promise<{
  soldCounts: Record<string, number>;
  breakdown: Record<string, { base: number; real: number; total: number }>;
}> {
  const catalog = await listCatalog();
  const baseBySlug: Record<string, number> = {};
  const realBySlug: Record<string, number> = {};

  for (const item of catalog) {
    baseBySlug[item.slug] = Math.max(0, Math.round(Number(item.soldCount ?? 0)));
    realBySlug[item.slug] = 0;
  }

  let paidItemsList: TransactionRecord['items'][] = [];

  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/transactions?select=items_json&status=eq.LUNAS&type=eq.preset`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as { items_json: unknown }[];
        paidItemsList = rows.map((r) =>
          parseJsonField<TransactionRecord['items']>(r.items_json, [])
        );
      }
    } catch {
      // fall back to SQLite
    }
  } else {
    const rows = db
      .prepare(`SELECT items_json FROM transactions WHERE status = 'LUNAS' AND type = 'preset'`)
      .all();
    paidItemsList = rows.map((r) =>
      parseJsonField<TransactionRecord['items']>((r as Record<string, unknown>).items_json, [])
    );
  }

  for (const items of paidItemsList) {
    for (const item of items) {
      if (!item?.slug) continue;
      realBySlug[item.slug] = (realBySlug[item.slug] ?? 0) + 1;
    }
  }

  const soldCounts: Record<string, number> = {};
  const breakdown: Record<string, { base: number; real: number; total: number }> = {};

  const allSlugs = new Set([...Object.keys(baseBySlug), ...Object.keys(realBySlug)]);
  for (const slug of allSlugs) {
    const base = baseBySlug[slug] ?? 0;
    const real = realBySlug[slug] ?? 0;
    const total = base + real;
    soldCounts[slug] = total;
    breakdown[slug] = { base, real, total };
  }

  return { soldCounts, breakdown };
}
