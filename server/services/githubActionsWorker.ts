import {
  GITHUB_REF,
  GITHUB_REPO,
  GITHUB_TOKEN,
  GITHUB_WORKFLOW_ID,
  PUBLIC_API_ORIGIN,
  RENDER_WEBHOOK_SECRET,
} from '../config';
import { getOfferBySlug } from '../../src/data/catalog';
import type { EditorConfigState } from '../../src/types/preset';
import { db } from '../db';

export async function dispatchGithubActionsRender(
  jobId: string,
  buildPropsFn: (slug: string, config: EditorConfigState, originOverride?: string) => Record<string, unknown>
): Promise<void> {
  const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId);
  if (!jobRow) return;

  const markFailed = (reason: string) => {
    db.prepare(
      `UPDATE render_jobs SET status = 'failed', stage = 'Gagal memicu GitHub Actions', error_message = ?, eta_sec = 0 WHERE id = ?`
    ).run(reason, jobId);
  };

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    markFailed('GITHUB_TOKEN atau GITHUB_REPO belum diisi di environment server.');
    return;
  }

  const orderRow = db
    .prepare('SELECT * FROM owned_orders WHERE order_id = ?')
    .get(String(jobRow.order_id));
  if (!orderRow) {
    markFailed('Order tidak ditemukan.');
    return;
  }

  const offer = getOfferBySlug(String(jobRow.slug));
  const compositionId = offer?.remotionId || 'TehHijauEdit';
  const config = JSON.parse(String(orderRow.config_json)) as EditorConfigState;
  const props = buildPropsFn(String(jobRow.slug), config, PUBLIC_API_ORIGIN);
  const webhookUrl = `${PUBLIC_API_ORIGIN.replace(/\/+$/, '')}/api/cloud/webhook/render-complete`;

  db.prepare(
    `UPDATE render_jobs SET status = 'rendering', progress = 10, stage = 'Mengirim job ke GitHub Actions cloud worker...', eta_sec = 90 WHERE id = ?`
  ).run(jobId);

  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${encodeURIComponent(GITHUB_WORKFLOW_ID)}/dispatches`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ref: GITHUB_REF,
          inputs: {
            job_id: jobId,
            composition_id: compositionId,
            props_json: JSON.stringify(props),
            total_frames: String(jobRow.total_frames),
            fps: String(offer?.fps ?? 60),
            webhook_url: webhookUrl,
            webhook_secret: RENDER_WEBHOOK_SECRET || 'dev-webhook-secret',
          },
        }),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      markFailed(`GitHub Actions HTTP ${res.status}: ${text.slice(0, 160)}`);
      return;
    }

    db.prepare(
      `UPDATE render_jobs SET progress = 25, stage = 'GitHub Actions Ubuntu worker sedang merender MP4...', eta_sec = 75 WHERE id = ?`
    ).run(jobId);
  } catch (err) {
    markFailed(err instanceof Error ? err.message : 'Gagal menghubungi GitHub Actions API.');
  }
}
