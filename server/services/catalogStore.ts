import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { TEMPLATE_CATALOG } from '../../src/data/catalog';
import type { AspectRatioKey, TemplateOffer } from '../../src/types/preset';
import {
  ORDERS_STORAGE_DIR,
  PRESETS_STORAGE_DIR,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_URL,
} from '../config';
import { db } from '../db';

interface CatalogOverrideRow {
  slug: string;
  data_json: string | TemplateOffer;
  is_deleted: number | boolean;
  updated_at: string;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

function supabaseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...(extra ?? {}),
  };
}

function parseOffer(raw: string | TemplateOffer): TemplateOffer | null {
  try {
    const obj = typeof raw === 'string' ? (JSON.parse(raw) as TemplateOffer) : raw;
    if (!obj || typeof obj.slug !== 'string' || typeof obj.name !== 'string') return null;
    return obj;
  } catch {
    return null;
  }
}

async function fetchOverrideRows(): Promise<CatalogOverrideRow[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?select=slug,data_json,is_deleted,updated_at`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        return (await resp.json()) as CatalogOverrideRow[];
      }
    } catch {
      // fall back to local SQLite
    }
  }

  return db
    .prepare('SELECT slug, data_json, is_deleted, updated_at FROM catalog_presets')
    .all() as unknown as CatalogOverrideRow[];
}

export async function listCatalog(): Promise<TemplateOffer[]> {
  const rows = await fetchOverrideRows();
  const bySlug = new Map<string, CatalogOverrideRow>();
  for (const row of rows) {
    bySlug.set(String(row.slug), row);
  }

  const builtInSlugs = new Set(TEMPLATE_CATALOG.map((item) => item.slug));
  const merged: TemplateOffer[] = [];

  for (const base of TEMPLATE_CATALOG) {
    const override = bySlug.get(base.slug);
    if (override) {
      if (override.is_deleted === 1 || override.is_deleted === true) continue;
      const parsed = parseOffer(override.data_json);
      merged.push(parsed ? { ...base, ...parsed, slug: base.slug } : base);
    } else {
      merged.push(base);
    }
  }

  const customItems: { offer: TemplateOffer; updatedAt: string }[] = [];
  for (const row of rows) {
    const slug = String(row.slug);
    if (slug.startsWith('__')) continue;
    if (builtInSlugs.has(slug)) continue;
    if (row.is_deleted === 1 || row.is_deleted === true) continue;
    const parsed = parseOffer(row.data_json);
    if (parsed) {
      customItems.push({ offer: parsed, updatedAt: String(row.updated_at || '') });
    }
  }

  customItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return [...customItems.map((c) => c.offer), ...merged];
}

export async function getCatalogOfferBySlug(slug: string): Promise<TemplateOffer | undefined> {
  const all = await listCatalog();
  return all.find((item) => item.slug === slug);
}

export function normalizePresetPayload(
  input: Partial<TemplateOffer> & { name: string; price: number }
): TemplateOffer {
  const rawSlug = String(input.slug || input.name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = rawSlug || `preset-${Date.now()}`;

  const builtIn = TEMPLATE_CATALOG.find((item) => item.slug === slug);
  const durationSec = Math.max(
    5,
    Math.min(180, Number(input.durationSec ?? builtIn?.durationSec ?? 20))
  );
  const fps = Math.max(24, Math.min(60, Number(input.fps ?? builtIn?.fps ?? 60)));

  const aspectRatio: AspectRatioKey =
    input.aspectRatio === '4:5' ||
    input.aspectRatio === '16:9' ||
    input.aspectRatio === '1:1' ||
    input.aspectRatio === '9:16'
      ? input.aspectRatio
      : builtIn?.aspectRatio ?? '9:16';

  const aspectLabel = String(
    input.aspectLabel ||
      builtIn?.aspectLabel ||
      (aspectRatio === '4:5'
        ? '4:5 Feed'
        : aspectRatio === '16:9'
          ? '16:9 Landscape'
          : aspectRatio === '1:1'
            ? '1:1 Square'
            : '9:16 TikTok')
  ).trim();

  const defaultW = aspectRatio === '16:9' ? 1920 : 1080;
  const defaultH =
    aspectRatio === '4:5' ? 1350 : aspectRatio === '16:9' || aspectRatio === '1:1' ? 1080 : 1920;
  const width = Number(input.width ?? builtIn?.width ?? defaultW);
  const height = Number(input.height ?? builtIn?.height ?? defaultH);

  const price = Math.max(1000, Math.round(Number(input.price)));
  const originalPrice = Math.max(price, Math.round(Number(input.originalPrice ?? builtIn?.originalPrice ?? price)));
  const discountPercent =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const pills = Array.isArray(input.pills)
    ? input.pills.map((p) => String(p).trim()).filter(Boolean)
    : builtIn?.pills ?? ['60 FPS · HD', 'Tanpa Watermark', 'Edit Foto & Musik'];

  const category: TemplateOffer['category'] =
    input.category === 'romantic' ||
    input.category === 'lyric' ||
    input.category === 'sticker' ||
    input.category === 'recap'
      ? input.category
      : builtIn?.category ?? 'lyric';

  return {
    slug,
    code: String(input.code || builtIn?.code || 'MOD-CUSTOM').trim(),
    remotionId: String(input.remotionId || builtIn?.remotionId || 'TehHijauEdit').trim(),
    name: String(input.name).trim(),
    tagline: String(
      input.tagline || builtIn?.tagline || 'Preset motion graphics 60 FPS siap edit & export.'
    ).trim(),
    category,
    aspectLabel,
    aspectRatio,
    dualAspect: input.dualAspect !== undefined ? Boolean(input.dualAspect) : builtIn?.dualAspect,
    width,
    height,
    fps,
    durationSec,
    totalFrames: Math.round(durationSec * fps),
    price,
    originalPrice,
    discountPercent,
    soldCount:
      input.soldCount !== undefined && input.soldCount !== null && Number.isFinite(Number(input.soldCount))
        ? Math.max(0, Math.round(Number(input.soldCount)))
        : builtIn?.soldCount ?? 0,
    defaultQuota: Math.max(1, Math.min(20, Math.round(Number(input.defaultQuota ?? builtIn?.defaultQuota ?? 3)))),
    previewVideo: String(
      input.previewVideo || builtIn?.previewVideo || '/previews/teh-hijau-edit.mp4'
    ).trim(),
    posterImage: String(
      input.posterImage || builtIn?.posterImage || '/previews/teh-hijau-edit.jpg'
    ).trim(),
    defaultAudio: String(
      input.defaultAudio || builtIn?.defaultAudio || '/samples/audio/teh-hijau-20s.mp3'
    ).trim(),
    defaultAudioTitle: String(
      input.defaultAudioTitle || builtIn?.defaultAudioTitle || 'Default Studio Track'
    ).trim(),
    pills,
    hasStickerAI:
      input.hasStickerAI !== undefined ? Boolean(input.hasStickerAI) : builtIn?.hasStickerAI,
    comingSoon: input.comingSoon !== undefined ? Boolean(input.comingSoon) : false,
    promoEndIso: input.promoEndIso ?? builtIn?.promoEndIso,
    productType:
      input.productType === 'digital_file'
        ? 'digital_file'
        : input.productType === 'cloud_editor'
          ? 'cloud_editor'
          : builtIn?.productType ?? 'cloud_editor',
    downloadUrl:
      typeof input.downloadUrl === 'string'
        ? input.downloadUrl.trim()
        : builtIn?.downloadUrl ?? '',
    downloadInstructions:
      typeof input.downloadInstructions === 'string'
        ? input.downloadInstructions.trim()
        : builtIn?.downloadInstructions ?? '',
  };
}

export async function upsertCatalogPreset(offer: TemplateOffer): Promise<TemplateOffer> {
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
     VALUES (?, ?, 0, ?)
     ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 0, updated_at = excluded.updated_at`
  ).run(offer.slug, JSON.stringify(offer), now);

  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`,
      {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        }),
        body: JSON.stringify({
          slug: offer.slug,
          data_json: offer,
          is_deleted: false,
          updated_at: now,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menyimpan preset ke Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }

  return offer;
}

export async function deleteCatalogPreset(slug: string): Promise<void> {
  if (slug.startsWith('__')) return;
  const builtIn = TEMPLATE_CATALOG.find((item) => item.slug === slug);
  const now = new Date().toISOString();

  if (builtIn) {
    // Mark built-in preset as deleted so listCatalog() permanently hides it
    db.prepare(
      `INSERT INTO catalog_presets (slug, data_json, is_deleted, updated_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(slug) DO UPDATE SET data_json = excluded.data_json, is_deleted = 1, updated_at = excluded.updated_at`
    ).run(slug, JSON.stringify(builtIn), now);

    if (isSupabaseConfigured()) {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/catalog_presets?on_conflict=slug`,
        {
          method: 'POST',
          headers: supabaseHeaders({
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=representation',
          }),
          body: JSON.stringify({
            slug,
            data_json: builtIn,
            is_deleted: true,
            updated_at: now,
          }),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!resp.ok) {
        const txt = await resp.text().catch(() => '');
        throw new Error(`Gagal menghapus preset di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
      }
    }
    return;
  }

  db.prepare('DELETE FROM catalog_presets WHERE slug = ?').run(slug);
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?slug=eq.${encodeURIComponent(slug)}`,
      {
        method: 'DELETE',
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal menghapus preset kustom di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
}

export async function restoreBuiltInPresets(): Promise<TemplateOffer[]> {
  db.prepare(`DELETE FROM catalog_presets WHERE is_deleted = 1 AND slug NOT LIKE '__%'`).run();
  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/catalog_presets?is_deleted=eq.true&slug=not.like.__*`,
      {
        method: 'DELETE',
        headers: supabaseHeaders(),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Gagal memulihkan preset di Supabase (${resp.status}): ${txt.slice(0, 140)}`);
    }
  }
  return listCatalog();
}

function buildSafeObjectName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
  const base =
    path
      .basename(originalName, path.extname(originalName))
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .slice(0, 32) || 'preset-media';
  return `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${base}${ext}`;
}

export async function createSignedPresetUpload(
  originalName: string,
  _contentType: string
): Promise<{ mode: 'supabase_signed' | 'proxy'; signedUrl?: string; publicUrl?: string }> {
  if (!isSupabaseConfigured()) {
    return { mode: 'proxy' };
  }

  const objectName = buildSafeObjectName(originalName);
  const resp = await fetch(
    `${SUPABASE_URL}/storage/v1/object/upload/sign/presets/${encodeURIComponent(objectName)}`,
    {
      method: 'POST',
      headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!resp.ok) {
    return { mode: 'proxy' };
  }

  const data = (await resp.json()) as { url?: string };
  if (!data.url) {
    return { mode: 'proxy' };
  }

  const signedUrl = data.url.startsWith('http')
    ? data.url
    : `${SUPABASE_URL}/storage/v1${data.url.startsWith('/') ? '' : '/'}${data.url}`;
  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/presets/${objectName}`;

  return { mode: 'supabase_signed', signedUrl, publicUrl };
}

export async function uploadPresetMedia(
  originalName: string,
  contentType: string,
  buffer: Buffer
): Promise<{ url: string; storage: 'supabase' | 'local' }> {
  const objectName = buildSafeObjectName(originalName);

  if (isSupabaseConfigured()) {
    const resp = await fetch(
      `${SUPABASE_URL}/storage/v1/object/presets/${encodeURIComponent(objectName)}`,
      {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': contentType || 'application/octet-stream',
          'x-upsert': 'true',
        }),
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(120000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Upload ke Supabase Storage gagal (${resp.status}): ${txt.slice(0, 140)}`);
    }
    return {
      url: `${SUPABASE_URL}/storage/v1/object/public/presets/${objectName}`,
      storage: 'supabase',
    };
  }

  fs.mkdirSync(PRESETS_STORAGE_DIR, { recursive: true });
  fs.writeFileSync(path.join(PRESETS_STORAGE_DIR, objectName), buffer);
  return {
    url: `/storage/presets/${objectName}`,
    storage: 'local',
  };
}

export async function uploadOrderMedia(
  orderId: string,
  folder: 'media' | 'stickers',
  originalName: string,
  contentType: string,
  buffer: Buffer
): Promise<{ url: string; storage: 'supabase' | 'local' }> {
  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '') || 'misc';
  const objectName = buildSafeObjectName(originalName);

  if (isSupabaseConfigured()) {
    const storagePath = `orders/${safeOrderId}/${folder}/${objectName}`;
    const resp = await fetch(
      `${SUPABASE_URL}/storage/v1/object/presets/${storagePath}`,
      {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': contentType || 'application/octet-stream',
          'x-upsert': 'true',
        }),
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(120000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Upload media ke Supabase Storage gagal (${resp.status}): ${txt.slice(0, 140)}`);
    }
    return {
      url: `${SUPABASE_URL}/storage/v1/object/public/presets/${storagePath}`,
      storage: 'supabase',
    };
  }

  const dir = path.join(ORDERS_STORAGE_DIR, safeOrderId, folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, objectName), buffer);
  return {
    url: `/storage/orders/${safeOrderId}/${folder}/${objectName}`,
    storage: 'local',
  };
}
