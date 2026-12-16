import type { RenderJobRecord } from '../../src/types/preset';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from '../config';
import { db, mapRenderJobRow } from '../db';
import { isSupabaseConfigured } from './catalogStore';

export interface CloudRenderJobRow extends RenderJobRecord {
  userId: string;
  renderPresetId?: string;
  testClip?: boolean;
  outputFile?: string;
}

function supabaseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...(extra ?? {}),
  };
}

function mapSupabaseJobRow(row: Record<string, unknown>): CloudRenderJobRow {
  const mapped = mapRenderJobRow(row);
  return {
    ...mapped,
    userId: String(row.user_id ?? ''),
    renderPresetId: row.render_preset_id ? String(row.render_preset_id) : undefined,
    testClip: Boolean(row.test_clip),
    outputFile: row.output_file ? String(row.output_file) : undefined,
  };
}

export async function createCloudRenderJob(params: {
  id: string;
  orderId: string;
  userId: string;
  slug: string;
  presetName: string;
  engine: string;
  resolution: string;
  fpsLabel: string;
  renderPresetId: string;
  testClip: boolean;
  totalFrames: number;
  etaSec: number;
  stage: string;
  createdAt: string;
}): Promise<CloudRenderJobRow> {
  // Mirror to local SQLite if order exists locally
  try {
    db.prepare(
      `INSERT OR REPLACE INTO render_jobs (
        id, order_id, user_id, slug, preset_name, engine, resolution, fps_label,
        render_preset_id, test_clip, status, progress, stage, current_frame, total_frames, eta_sec, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, ?, 0, ?, ?, ?)`
    ).run(
      params.id,
      params.orderId,
      params.userId,
      params.slug,
      params.presetName,
      params.engine,
      params.resolution,
      params.fpsLabel,
      params.renderPresetId,
      params.testClip ? 1 : 0,
      params.stage,
      params.totalFrames,
      params.etaSec,
      params.createdAt
    );
  } catch {
    // ignore FK errors on cold serverless instances
  }

  if (isSupabaseConfigured()) {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/cloud_render_jobs`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({
        id: params.id,
        order_id: params.orderId,
        user_id: params.userId,
        slug: params.slug,
        preset_name: params.presetName,
        engine: params.engine,
        resolution: params.resolution,
        fps_label: params.fpsLabel,
        render_preset_id: params.renderPresetId,
        test_clip: params.testClip,
        status: 'queued',
        progress: 0,
        stage: params.stage,
        current_frame: 0,
        total_frames: params.totalFrames,
        eta_sec: params.etaSec,
        created_at: params.createdAt,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (resp.ok) {
      const rows = (await resp.json()) as Record<string, unknown>[];
      if (rows[0]) return mapSupabaseJobRow(rows[0]);
    }
  }

  return {
    id: params.id,
    orderId: params.orderId,
    userId: params.userId,
    slug: params.slug,
    presetName: params.presetName,
    engine: params.engine,
    resolution: params.resolution,
    fpsLabel: params.fpsLabel,
    renderPresetId: params.renderPresetId,
    testClip: params.testClip,
    status: 'queued',
    progress: 0,
    stage: params.stage,
    currentFrame: 0,
    totalFrames: params.totalFrames,
    etaSec: params.etaSec,
    createdAt: params.createdAt,
    expiresAt: params.createdAt,
    downloadUrl: '',
    streamUrl: '',
  };
}

export async function updateCloudRenderJob(
  jobId: string,
  patch: {
    status?: string;
    progress?: number;
    stage?: string;
    currentFrame?: number;
    etaSec?: number;
    outputFile?: string | null;
    errorMessage?: string | null;
    expiresAt?: string;
  }
): Promise<void> {
  const localCols: string[] = [];
  const localVals: unknown[] = [];
  const supaBody: Record<string, unknown> = {};

  if (patch.status !== undefined) {
    localCols.push('status = ?');
    localVals.push(patch.status);
    supaBody.status = patch.status;
  }
  if (patch.progress !== undefined) {
    const p = Math.max(0, Math.min(100, Math.round(patch.progress)));
    localCols.push('progress = ?');
    localVals.push(p);
    supaBody.progress = p;
  }
  if (patch.stage !== undefined) {
    localCols.push('stage = ?');
    localVals.push(patch.stage);
    supaBody.stage = patch.stage;
  }
  if (patch.currentFrame !== undefined) {
    localCols.push('current_frame = ?');
    localVals.push(patch.currentFrame);
    supaBody.current_frame = patch.currentFrame;
  }
  if (patch.etaSec !== undefined) {
    const eta = Math.max(0, Math.round(patch.etaSec));
    localCols.push('eta_sec = ?');
    localVals.push(eta);
    supaBody.eta_sec = eta;
  }
  if (patch.outputFile !== undefined) {
    localCols.push('output_file = ?');
    localVals.push(patch.outputFile);
    supaBody.output_file = patch.outputFile;
  }
  if (patch.errorMessage !== undefined) {
    localCols.push('error_message = ?');
    localVals.push(patch.errorMessage);
    supaBody.error_message = patch.errorMessage;
  }
  if (patch.expiresAt !== undefined) {
    localCols.push('expires_at = ?');
    localVals.push(patch.expiresAt);
    supaBody.expires_at = patch.expiresAt;
  }

  if (localCols.length > 0) {
    try {
      localVals.push(jobId);
      db.prepare(`UPDATE render_jobs SET ${localCols.join(', ')} WHERE id = ?`).run(...localVals);
    } catch {
      // ignore if job does not exist on this container
    }
  }

  if (isSupabaseConfigured() && Object.keys(supaBody).length > 0) {
    try {
      await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?id=eq.${encodeURIComponent(jobId)}`,
        {
          method: 'PATCH',
          headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(supaBody),
          signal: AbortSignal.timeout(8000),
        }
      );
    } catch {
      // ignore transient network errors
    }
  }
}

export async function getCloudRenderJob(jobId: string): Promise<CloudRenderJobRow | null> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?id=eq.${encodeURIComponent(jobId)}&limit=1`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        if (rows[0]) return mapSupabaseJobRow(rows[0]);
      }
    } catch {
      // fall through to SQLite
    }
  }

  const row = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId);
  if (!row) return null;
  return mapSupabaseJobRow(row as Record<string, unknown>);
}

export async function listCloudRenderJobsForOrder(orderId: string): Promise<RenderJobRecord[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?order_id=eq.${encodeURIComponent(orderId)}&status=eq.completed&order=created_at.desc&limit=10`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map((r) => mapRenderJobRow(r)).filter((j) => Boolean(j.streamUrl));
      }
    } catch {
      // fall through to SQLite
    }
  }

  const rows = db
    .prepare(
      `SELECT * FROM render_jobs WHERE order_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 10`
    )
    .all(orderId);
  return rows.map((r) => mapRenderJobRow(r as Record<string, unknown>)).filter((j) => Boolean(j.streamUrl));
}

export async function listCloudRenderJobsForUser(userId: string): Promise<RenderJobRecord[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?user_id=eq.${encodeURIComponent(userId)}&status=eq.completed&order=created_at.desc&limit=30`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map((r) => mapRenderJobRow(r)).filter((j) => Boolean(j.streamUrl));
      }
    } catch {
      // fall through to SQLite
    }
  }

  const rows = db
    .prepare(
      `SELECT * FROM render_jobs WHERE user_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 30`
    )
    .all(userId);
  return rows.map((r) => mapRenderJobRow(r as Record<string, unknown>)).filter((j) => Boolean(j.streamUrl));
}

export async function listRecentCloudRenderJobs(limit = 30): Promise<CloudRenderJobRow[]> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?order=created_at.desc&limit=${limit}`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Record<string, unknown>[];
        return rows.map((r) => mapSupabaseJobRow(r));
      }
    } catch {
      // fall through to SQLite
    }
  }

  const rows = db
    .prepare('SELECT * FROM render_jobs ORDER BY created_at DESC LIMIT ?')
    .all(limit);
  return rows.map((r) => mapSupabaseJobRow(r as Record<string, unknown>));
}

export async function countCompletedCloudRenderJobs(): Promise<number> {
  if (isSupabaseConfigured()) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/cloud_render_jobs?select=id&status=eq.completed`,
        {
          headers: supabaseHeaders({ Accept: 'application/json' }),
          signal: AbortSignal.timeout(6000),
        }
      );
      if (resp.ok) {
        const rows = (await resp.json()) as unknown[];
        return rows.length;
      }
    } catch {
      // fall through to SQLite
    }
  }

  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM render_jobs WHERE status = 'completed'`)
    .get();
  return Number(row?.cnt ?? 0);
}
