import {
  GITHUB_REF,
  GITHUB_REPO,
  GITHUB_TOKEN,
  GITHUB_WORKFLOW_ID,
  PUBLIC_API_ORIGIN,
  RENDER_WEBHOOK_SECRET,
} from '../config';
import type { EditorConfigState } from '../../src/types/preset';
import { updateCloudRenderJob } from './cloudRenderStore';

export async function dispatchGithubActionsRender(params: {
  jobId: string;
  slug: string;
  remotionId?: string;
  config: EditorConfigState;
  totalFrames: number;
  fps: number;
  testClip: boolean;
  buildPropsFn: (
    slug: string,
    config: EditorConfigState,
    originOverride?: string
  ) => Record<string, unknown>;
}): Promise<void> {
  const { jobId, slug, remotionId, config, totalFrames, fps, testClip, buildPropsFn } = params;

  const markFailed = async (reason: string) => {
    await updateCloudRenderJob(jobId, {
      status: 'failed',
      stage: 'Gagal memicu GitHub Actions',
      errorMessage: reason,
      etaSec: 0,
    });
  };

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    await markFailed('GITHUB_TOKEN atau GITHUB_REPO belum diisi di environment server.');
    return;
  }

  const isHerPaper = slug === 'her-paper-editorial' || remotionId === 'HerPaperPreset';
  const isRetroCassette = slug === 'retro-cassette-1x1' || remotionId === 'RetroCassetteEdit';
  const compositionId = isHerPaper
    ? 'HerPaperPreset'
    : isRetroCassette
      ? 'RetroCassetteEdit'
      : 'TehHijauEdit';
  const targetSlug = isHerPaper
    ? 'her-paper-editorial'
    : isRetroCassette
      ? 'retro-cassette-1x1'
      : 'teh-hijau-edit';
  const props = buildPropsFn(targetSlug, config, PUBLIC_API_ORIGIN);
  const webhookUrl = `${PUBLIC_API_ORIGIN.replace(/\/+$/, '')}/api/cloud/webhook/render-complete`;
  const estTotalSec = testClip ? 80 : isHerPaper ? 420 : isRetroCassette ? 240 : 150;

  await updateCloudRenderJob(jobId, {
    status: 'rendering',
    progress: 12,
    stage: 'Mengirim job ke GitHub Actions cloud worker...',
    etaSec: estTotalSec,
  });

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
            total_frames: String(totalFrames),
            fps: String(fps),
            scale: testClip ? '0.5' : '1',
            webhook_url: webhookUrl,
            webhook_secret: RENDER_WEBHOOK_SECRET || 'dev-webhook-secret',
          },
        }),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      await markFailed(`GitHub Actions HTTP ${res.status}: ${text.slice(0, 160)}`);
      return;
    }

    await updateCloudRenderJob(jobId, {
      status: 'rendering',
      progress: 28,
      stage: 'GitHub Actions Ubuntu worker sedang menyiapkan Chromium & merender MP4...',
      etaSec: testClip ? 65 : isHerPaper ? 390 : 135,
    });
  } catch (err) {
    await markFailed(err instanceof Error ? err.message : 'Gagal menghubungi GitHub Actions API.');
  }
}
