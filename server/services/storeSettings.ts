import {
  DEFAULT_STORE_SETTINGS,
  type AnnouncementMode,
  type AnnouncementTone,
  type StoreSettings,
} from '../../src/config/brand';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from '../config';
import { db } from '../db';
import { isSupabaseConfigured } from './catalogStore';

export const STORE_SETTINGS_SLUG = '__store_settings__';

function supabaseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...(extra ?? {}),
  };
}

export function getDefaultStoreSettings(): StoreSettings {
  return { ...DEFAULT_STORE_SETTINGS };
}

export function normalizeStoreSettings(input: Partial<StoreSettings>): StoreSettings {
  const def = getDefaultStoreSettings();
  const cleanWa = String(input.whatsappNumber ?? def.whatsappNumber)
    .replace(/[^0-9]/g, '')
    .replace(/^0/, '62');
  const rawMode = input.announcementMode;
  const announcementMode: AnnouncementMode =
    rawMode === 'banner' || rawMode === 'popup' || rawMode === 'both'
      ? rawMode
      : def.announcementMode;
  const rawTone = input.announcementTone;
  const announcementTone: AnnouncementTone =
    rawTone === 'orange' || rawTone === 'blue' || rawTone === 'green' || rawTone === 'red'
      ? rawTone
      : def.announcementTone;

  return {
    storeName: String(input.storeName ?? def.storeName).trim() || def.storeName,
    tagline: String(input.tagline ?? def.tagline).trim() || def.tagline,
    whatsappNumber: cleanWa.length >= 9 ? cleanWa : def.whatsappNumber,
    whatsappDefaultMessage:
      String(input.whatsappDefaultMessage ?? def.whatsappDefaultMessage).trim() ||
      def.whatsappDefaultMessage,
    promoCode: String(input.promoCode ?? def.promoCode)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, ''),
    promoDiscount: Math.max(0, Math.round(Number(input.promoDiscount ?? def.promoDiscount) || 0)),
    promoMinSpend: Math.max(0, Math.round(Number(input.promoMinSpend ?? def.promoMinSpend) || 0)),
    topUpQuotaAmount: Math.max(
      1,
      Math.min(50, Math.round(Number(input.topUpQuotaAmount ?? def.topUpQuotaAmount) || def.topUpQuotaAmount))
    ),
    topUpQuotaPrice: Math.max(
      1000,
      Math.round(Number(input.topUpQuotaPrice ?? def.topUpQuotaPrice) || def.topUpQuotaPrice)
    ),
    announcementEnabled:
      input.announcementEnabled !== undefined
        ? Boolean(input.announcementEnabled)
        : def.announcementEnabled,
    announcementMode,
    announcementTone,
    announcementBannerText:
      typeof input.announcementBannerText === 'string'
        ? input.announcementBannerText.trim()
        : def.announcementBannerText,
    announcementPopupTitle:
      typeof input.announcementPopupTitle === 'string'
        ? input.announcementPopupTitle.trim()
        : def.announcementPopupTitle,
    announcementPopupBody:
      typeof input.announcementPopupBody === 'string'
        ? input.announcementPopupBody.trim()
        : def.announcementPopupBody,
    announcementCtaLabel:
      typeof input.announcementCtaLabel === 'string'
        ? input.announcementCtaLabel.trim()
        : def.announcementCtaLabel,
    announcementCtaHref:
      typeof input.announcementCtaHref === 'string'
        ? input.announcementCtaHref.trim()
        : def.announcementCtaHref,
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?slug=eq.${encodeURIComponent(STORE_SETTINGS_SLUG)}&select=data_json&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as { data_json?: unknown }[];
        if (rows[0]?.data_json) {
          const parsed =
            typeof rows[0].data_json === 'string'
              ? (JSON.parse(rows[0].data_json) as Partial<StoreSettings>)
              : (rows[0].data_json as Partial<StoreSettings>);
          return normalizeStoreSettings(parsed);
        }
      }
    } catch {
      // fall back to local SQLite
    }
  }

  try {
    const row = db
      .prepare('SELECT data_json FROM catalog_presets WHERE slug = ?')
      .get(STORE_SETTINGS_SLUG);
    if (row?.data_json) {
      return normalizeStoreSettings(JSON.parse(String(row.data_json)) as Partial<StoreSettings>);
    }
  } catch {
    // use defaults
  }

  return getDefaultStoreSettings();
}

export async function saveStoreSettings(input: Partial<StoreSettings>): Promise<StoreSettings> {
  const normalized = normalizeStoreSettings(input);
  const now = new Date().toISOString();

  try {
    db.prepare(
      `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
       VALUES (?, ?, 0, ?)
       ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 0, updated_at = excluded.updated_at`
    ).run(STORE_SETTINGS_SLUG, JSON.stringify(normalized), now);
  } catch {
    // ignore local mirror error
  }

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify({
        slug: STORE_SETTINGS_SLUG,
        data_json: normalized,
        is_deleted: false,
        updated_at: now,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menyimpan pengaturan toko ke Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }

  return normalized;
}
