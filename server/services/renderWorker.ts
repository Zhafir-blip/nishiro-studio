import { type ChildProcess, execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BRAND_CONFIG } from '../../src/config/brand';
import { getOfferBySlug } from '../../src/data/catalog';
import { getSchemaBySlug } from '../../src/data/schemas';
import type { EditorConfigState } from '../../src/types/preset';
import {
  API_LOCAL_ORIGIN,
  FFMPEG_BIN,
  PREVIEWS_DIR,
  REMOTION_BUNDLE_DIR,
  REMOTION_CLI_JS,
  REMOTION_PROJECT_DIR,
  RENDERS_STORAGE_DIR,
  ROOT_DIR,
  SAMPLES_DIR,
  STILLS_STORAGE_DIR,
  STORAGE_DIR,
  TMP_STORAGE_DIR,
} from '../config';
import { db } from '../db';

export const REMOTION_SLUGS = new Set([
  'teh-hijau-edit',
  'her-paper-editorial',
  'her-minimalist-sky',
  'her-wrapped-birthday',
  'retro-cassette-1x1',
]);

let bundlePromise: Promise<void> | null = null;
let stillLock: Promise<unknown> = Promise.resolve();
const renderQueue: string[] = [];
let workerActive = false;
let activeRenderJobId: string | null = null;
const activeProcesses = new Map<string, ChildProcess>();
const cancelledJobs = new Set<string>();

export function isRemotionAvailable(): boolean {
  return fs.existsSync(REMOTION_CLI_JS) && fs.existsSync(path.join(REMOTION_PROJECT_DIR, 'src', 'index.ts'));
}

export function isBundleReady(): boolean {
  return fs.existsSync(path.join(REMOTION_BUNDLE_DIR, 'index.html'));
}

export function getActiveRenderJobId(): string | null {
  return activeRenderJobId;
}

export function checkFfmpegAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    execFile(FFMPEG_BIN, ['-version'], { windowsHide: true }, (err) => {
      resolve(!err);
    });
  });
}

function runProcess(
  cmd: string,
  args: string[],
  cwd: string,
  onOutput?: (chunk: string) => void,
  jobId?: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    if (jobId) {
      activeProcesses.set(jobId, child);
    }

    let stderrBuf = '';
    child.stdout?.on('data', (d: Buffer) => {
      const txt = d.toString();
      onOutput?.(txt);
    });
    child.stderr?.on('data', (d: Buffer) => {
      const txt = d.toString();
      stderrBuf = (stderrBuf + txt).slice(-4000);
      onOutput?.(txt);
    });

    child.on('error', (err) => {
      if (jobId) activeProcesses.delete(jobId);
      reject(err);
    });

    child.on('close', (code) => {
      if (jobId) activeProcesses.delete(jobId);
      if (jobId && cancelledJobs.has(jobId)) {
        reject(new Error('CANCELLED'));
        return;
      }
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Process exited with code ${code}: ${stderrBuf.trim().slice(-400)}`));
      }
    });
  });
}

export async function ensureRemotionBundle(force = false): Promise<void> {
  if (!isRemotionAvailable()) {
    throw new Error(`Remotion CLI tidak ditemukan di ${REMOTION_PROJECT_DIR}`);
  }
  if (!force && isBundleReady()) {
    return;
  }
  if (bundlePromise) {
    return bundlePromise;
  }

  bundlePromise = (async () => {
    fs.mkdirSync(REMOTION_BUNDLE_DIR, { recursive: true });
    await runProcess(
      process.execPath,
      [REMOTION_CLI_JS, 'bundle', 'src/index.ts', '--out-dir', REMOTION_BUNDLE_DIR],
      REMOTION_PROJECT_DIR
    );
  })().finally(() => {
    bundlePromise = null;
  });

  return bundlePromise;
}

function resolveMediaUrlForRemotion(
  val: string | undefined,
  originOverride: string = API_LOCAL_ORIGIN
): string {
  if (!val) return '';
  if (val.startsWith('/storage/') || val.startsWith('/samples/') || val.startsWith('/previews/')) {
    return `${originOverride}${val}`;
  }
  return val;
}

function resolveLocalDiskPath(val: string | undefined): string | null {
  if (!val) return null;
  if (val.startsWith('/storage/')) {
    const p = path.join(STORAGE_DIR, val.replace('/storage/', ''));
    return fs.existsSync(p) ? p : null;
  }
  if (val.startsWith('/samples/')) {
    const p = path.join(SAMPLES_DIR, val.replace('/samples/', ''));
    return fs.existsSync(p) ? p : null;
  }
  if (val.startsWith('/previews/')) {
    const p = path.join(PREVIEWS_DIR, val.replace('/previews/', ''));
    return fs.existsSync(p) ? p : null;
  }
  const pubFallback = path.join(ROOT_DIR, 'public', val.replace(/^\/+/, ''));
  return fs.existsSync(pubFallback) ? pubFallback : null;
}

export function buildRemotionProps(
  slug: string,
  config: EditorConfigState,
  originOverride: string = API_LOCAL_ORIGIN
): Record<string, unknown> {
  const schema = getSchemaBySlug(slug);
  const defMedia = schema?.defaults.media ?? {};
  const defTexts = schema?.defaults.texts ?? {};
  const defColors = schema?.defaults.colors ?? {};

  const pickMedia = (key: string) =>
    resolveMediaUrlForRemotion(
      config.stickerMasks[key] || config.media[key] || defMedia[key],
      originOverride
    );

  if (slug === 'teh-hijau-edit') {
    const customAudio =
      config.audioUrl && /^https?:\/\//i.test(config.audioUrl)
        ? config.audioUrl
        : config.audioUrl && config.audioUrl.startsWith('/storage/')
          ? resolveMediaUrlForRemotion(config.audioUrl, originOverride)
          : undefined;

    return {
      photo1: pickMedia('photo1'),
      photo2: pickMedia('photo2'),
      photo3: pickMedia('photo3'),
      songTitle: config.texts.songTitle ?? defTexts.songTitle ?? 'TEH HIJAU — TULUS',
      watermarkTag: config.texts.watermarkTag ?? defTexts.watermarkTag ?? '@nishiro.studio',
      matchaColor: config.colors.matchaColor ?? defColors.matchaColor ?? '#6A9E5B',
      creamBg: config.colors.creamBg ?? defColors.creamBg ?? '#FAF6EE',
      stampColor: config.colors.stampColor ?? defColors.stampColor ?? '#E04F3E',
      ...(customAudio ? { audioUrl: customAudio } : {}),
    };
  }

  if (slug === 'her-paper-editorial') {
    const customAudio =
      config.audioUrl && /^https?:\/\//i.test(config.audioUrl)
        ? config.audioUrl
        : config.audioUrl && config.audioUrl.startsWith('/storage/')
          ? resolveMediaUrlForRemotion(config.audioUrl, originOverride)
          : undefined;

    return {
      accentColor: config.colors.accentColor ?? defColors.accentColor ?? '#D63329',
      headline: config.texts.headline ?? defTexts.headline ?? 'Happy Birthday,',
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? 'Someone Special',
      dateStamp: config.texts.dateStamp ?? defTexts.dateStamp ?? '12 · 17 · 26',
      closingMessage:
        config.texts.closingMessage ??
        defTexts.closingMessage ??
        'I never really knew what I was looking for—until I found you. Thank you for being my favorite chapter, my calm, and my home.',
      photo01: pickMedia('photo01'),
      photo02: pickMedia('photo02'),
      photo03: pickMedia('photo03'),
      photo04: pickMedia('photo04'),
      photo05: pickMedia('photo05'),
      photo06: pickMedia('photo06'),
      photo07: pickMedia('photo07'),
      photo08: pickMedia('photo08'),
      photo09: pickMedia('photo09'),
      ...(customAudio ? { audioUrl: customAudio } : {}),
    };
  }

  if (slug === 'retro-cassette-1x1') {
    const customAudio =
      config.audioUrl && /^https?:\/\//i.test(config.audioUrl)
        ? config.audioUrl
        : config.audioUrl && config.audioUrl.startsWith('/storage/')
          ? resolveMediaUrlForRemotion(config.audioUrl, originOverride)
          : undefined;

    return {
      photo1: pickMedia('photo1'),
      photo2: pickMedia('photo2'),
      photo3: pickMedia('photo3'),
      photo4: pickMedia('photo4'),
      photo5: pickMedia('photo5'),
      photo6: pickMedia('photo6'),
      photo7: pickMedia('photo7'),
      photo8: pickMedia('photo8'),
      accentColor: config.colors.accentColor ?? defColors.accentColor ?? '#8E1A2A',
      paperBg: config.colors.paperBg ?? defColors.paperBg ?? '#EFE7D6',
      watermarkTag: config.texts.watermarkTag ?? defTexts.watermarkTag ?? '@nishiro.studio',
      ...(customAudio ? { audioUrl: customAudio } : {}),
    };
  }

  if (slug === 'her-minimalist-sky') {
    return {
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? 'Nama Pasangan',
      birthdayDate: config.texts.birthdayDate ?? defTexts.birthdayDate ?? '01 JANUARI 2027',
      closingMessage: config.texts.closingMessage ?? defTexts.closingMessage ?? '',
      blossomCover: pickMedia('blossomCover'),
      p01: pickMedia('p01'),
      p02: pickMedia('p02'),
      p03: pickMedia('p03'),
      p04: pickMedia('p04'),
      p05: pickMedia('p05'),
      p06: pickMedia('p06'),
      p07: pickMedia('p07'),
      p08: pickMedia('p08'),
      p09: pickMedia('p09'),
    };
  }

  if (slug === 'her-wrapped-birthday') {
    return {
      recipientName: config.texts.recipientName ?? defTexts.recipientName ?? 'Nama Pasangan',
      birthdayDate: config.texts.birthdayDate ?? defTexts.birthdayDate ?? '01 JANUARI 2027',
      closingMessage: config.texts.closingMessage ?? defTexts.closingMessage ?? '',
      photo01: pickMedia('photo01'),
      photo02: pickMedia('photo02'),
      photo03: pickMedia('photo03'),
      photo04: pickMedia('photo04'),
      photo05: pickMedia('photo05'),
      photo06: pickMedia('photo06'),
      photo07: pickMedia('photo07'),
      photo08: pickMedia('photo08'),
      photo09: pickMedia('photo09'),
      photo10: pickMedia('photo10'),
      photo11: pickMedia('photo11'),
      photo12: pickMedia('photo12'),
    };
  }

  return {};
}

export async function renderRemotionStill(params: {
  orderId: string;
  slug: string;
  timeSec: number;
  config: EditorConfigState;
}): Promise<{ url: string; frame: number; engine: 'remotion' | 'client-live' }> {
  const offer = getOfferBySlug(params.slug);
  if (!offer || !REMOTION_SLUGS.has(params.slug) || !isRemotionAvailable()) {
    return { url: '', frame: 0, engine: 'client-live' };
  }

  const runStill = async () => {
    await ensureRemotionBundle();

    const frame = Math.max(
      0,
      Math.min(offer.totalFrames - 1, Math.round(params.timeSec * offer.fps))
    );
    const propsObj = buildRemotionProps(params.slug, params.config);
    const hash = crypto
      .createHash('sha1')
      .update(JSON.stringify({ orderId: params.orderId, slug: params.slug, frame, propsObj }))
      .digest('hex')
      .slice(0, 14);

    const outName = `still_${params.slug}_${frame}_${hash}.png`;
    const outPath = path.join(STILLS_STORAGE_DIR, outName);

    if (!fs.existsSync(outPath)) {
      const propsFile = path.join(TMP_STORAGE_DIR, `props_${hash}.json`);
      fs.writeFileSync(propsFile, JSON.stringify(propsObj), 'utf8');
      try {
        await runProcess(
          process.execPath,
          [
            REMOTION_CLI_JS,
            'still',
            REMOTION_BUNDLE_DIR,
            offer.remotionId,
            outPath,
            '--frame',
            String(frame),
            '--props',
            propsFile,
            '--gl',
            'angle',
            '--scale',
            '0.5',
            '--log',
            'error',
          ],
          REMOTION_PROJECT_DIR
        );
      } finally {
        fs.rmSync(propsFile, { force: true });
      }
    }

    return {
      url: `/storage/stills/${outName}`,
      frame,
      engine: 'remotion' as const,
    };
  };

  const task = stillLock.then(runStill, runStill);
  stillLock = task.catch(() => {});
  return task;
}

function updateJobProgress(
  jobId: string,
  fields: {
    status?: string;
    progress?: number;
    stage?: string;
    currentFrame?: number;
    totalFrames?: number;
    etaSec?: number;
    outputFile?: string;
    errorMessage?: string;
    expiresAt?: string;
  }
): void {
  const parts: string[] = [];
  const vals: unknown[] = [];

  if (fields.status !== undefined) {
    parts.push('status = ?');
    vals.push(fields.status);
  }
  if (fields.progress !== undefined) {
    parts.push('progress = ?');
    vals.push(Math.max(0, Math.min(100, Math.round(fields.progress))));
  }
  if (fields.stage !== undefined) {
    parts.push('stage = ?');
    vals.push(fields.stage);
  }
  if (fields.currentFrame !== undefined) {
    parts.push('current_frame = ?');
    vals.push(fields.currentFrame);
  }
  if (fields.totalFrames !== undefined) {
    parts.push('total_frames = ?');
    vals.push(fields.totalFrames);
  }
  if (fields.etaSec !== undefined) {
    parts.push('eta_sec = ?');
    vals.push(Math.max(0, Math.round(fields.etaSec)));
  }
  if (fields.outputFile !== undefined) {
    parts.push('output_file = ?');
    vals.push(fields.outputFile);
  }
  if (fields.errorMessage !== undefined) {
    parts.push('error_message = ?');
    vals.push(fields.errorMessage);
  }
  if (fields.expiresAt !== undefined) {
    parts.push('expires_at = ?');
    vals.push(fields.expiresAt);
  }

  if (parts.length === 0) return;
  vals.push(jobId);
  db.prepare(`UPDATE render_jobs SET ${parts.join(', ')} WHERE id = ?`).run(...vals);
}

async function applyCustomAudioIfNeeded(
  videoPath: string,
  config: EditorConfigState,
  durationSec: number,
  jobId: string
): Promise<string> {
  const audioDisk = resolveLocalDiskPath(config.audioUrl);
  const needsAudioSwap =
    (config.audioUrl.startsWith('/storage/') || config.audioStartSec > 0.2) && Boolean(audioDisk);

  if (!needsAudioSwap || !audioDisk) return videoPath;

  const muxedPath = videoPath.replace(/\.mp4$/, '_audio.mp4');
  await runProcess(
    FFMPEG_BIN,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      videoPath,
      '-ss',
      String(Math.max(0, config.audioStartSec || 0)),
      '-i',
      audioDisk,
      '-t',
      String(durationSec),
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      '-y',
      muxedPath,
    ],
    ROOT_DIR,
    undefined,
    jobId
  );

  fs.rmSync(videoPath, { force: true });
  fs.renameSync(muxedPath, videoPath);
  return videoPath;
}

async function executeRemotionJob(jobRow: Record<string, unknown>): Promise<string> {
  const jobId = String(jobRow.id);
  const orderId = String(jobRow.order_id);
  const slug = String(jobRow.slug);
  const renderPresetId = String(jobRow.render_preset_id);
  const testClip = Number(jobRow.test_clip) === 1;

  const offer = getOfferBySlug(slug)!;
  const orderRow = db.prepare('SELECT config_json FROM owned_orders WHERE order_id = ?').get(orderId);
  const config = JSON.parse(String(orderRow?.config_json ?? '{}')) as EditorConfigState;

  updateJobProgress(jobId, { progress: 6, stage: 'Menyiapkan bundle & proyek Remotion', etaSec: 25 });
  await ensureRemotionBundle();
  if (cancelledJobs.has(jobId)) throw new Error('CANCELLED');

  const propsObj = buildRemotionProps(slug, config);
  const propsFile = path.join(TMP_STORAGE_DIR, `render_props_${jobId}.json`);
  fs.writeFileSync(propsFile, JSON.stringify(propsObj), 'utf8');

  const scale =
    testClip || renderPresetId === 'draft540'
      ? '0.5'
      : renderPresetId === '1620x1620'
      ? '1.5'
      : renderPresetId === '2k60'
      ? '1.3333'
      : '1';
  const crf = renderPresetId === 'draft540' || testClip ? '23' : '18';

  const maxFrame = testClip ? Math.min(offer.totalFrames - 1, 299) : offer.totalFrames - 1;
  const targetTotalFrames = maxFrame + 1;
  const outName = `${jobId}.mp4`;
  const finalOutPath = path.join(RENDERS_STORAGE_DIR, outName);

  const startedAt = Date.now();
  const CHUNK_SIZE = 650;
  const chunkFiles: string[] = [];

  try {
    const totalChunks = testClip || targetTotalFrames <= 900 ? 1 : Math.ceil(targetTotalFrames / CHUNK_SIZE);

    for (let c = 0; c < totalChunks; c++) {
      if (cancelledJobs.has(jobId)) throw new Error('CANCELLED');

      const startF = c * CHUNK_SIZE;
      const endF = totalChunks === 1 ? maxFrame : Math.min(maxFrame, startF + CHUNK_SIZE - 1);
      const chunkOut =
        totalChunks === 1 ? finalOutPath : path.join(TMP_STORAGE_DIR, `${jobId}_chunk_${c}.mp4`);
      chunkFiles.push(chunkOut);

      const args = [
        REMOTION_CLI_JS,
        'render',
        REMOTION_BUNDLE_DIR,
        offer.remotionId,
        chunkOut,
        `--frames=${startF}-${endF}`,
        '--props',
        propsFile,
        '--gl',
        'angle',
        '--concurrency=2',
        '--scale',
        scale,
        '--crf',
        crf,
        '--muted',
      ];

      // Remotion renders audio internally when single chunk; mute only if concatenating raw chunks?
      // Actually keep audio on single chunk, and mute only if we swap custom audio later.
      if (totalChunks === 1) {
        args.pop();
      } else {
        // Keep audio for each chunk too so concat preserves audio!
        args.pop();
      }

      await runProcess(
        process.execPath,
        args,
        REMOTION_PROJECT_DIR,
        (chunkTxt) => {
          const match = chunkTxt.match(/Rendered\s+(\d+)\s*\/\s*(\d+)/i);
          if (match) {
            const doneInChunk = Number(match[1]);
            const globalDone = startF + doneInChunk;
            const pct = 10 + Math.round((globalDone / targetTotalFrames) * 82);
            const elapsedSec = Math.max(1, (Date.now() - startedAt) / 1000);
            const fpsRate = globalDone / elapsedSec;
            const eta = fpsRate > 0 ? Math.round((targetTotalFrames - globalDone) / fpsRate) : 15;
            updateJobProgress(jobId, {
              progress: Math.min(92, pct),
              currentFrame: globalDone,
              totalFrames: targetTotalFrames,
              stage:
                totalChunks > 1
                  ? `Render segmen ${c + 1}/${totalChunks} (${globalDone}/${targetTotalFrames} frame)`
                  : `Render ${globalDone} / ${targetTotalFrames} frame (${offer.fps}fps)`,
              etaSec: eta,
            });
          }
        },
        jobId
      );
    }

    if (totalChunks > 1) {
      updateJobProgress(jobId, {
        progress: 94,
        stage: 'Menggabungkan segmen video lossless (FFmpeg)',
        etaSec: 4,
      });
      const listPath = path.join(TMP_STORAGE_DIR, `${jobId}_concat.txt`);
      fs.writeFileSync(
        listPath,
        chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'),
        'utf8'
      );
      await runProcess(
        FFMPEG_BIN,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listPath,
          '-c',
          'copy',
          '-movflags',
          '+faststart',
          '-y',
          finalOutPath,
        ],
        ROOT_DIR,
        undefined,
        jobId
      );
      fs.rmSync(listPath, { force: true });
      chunkFiles.forEach((f) => fs.rmSync(f, { force: true }));
    }

    updateJobProgress(jobId, {
      progress: 97,
      stage: 'Finalisasi audio & simpan MP4',
      etaSec: 2,
    });
    const dur = testClip ? Math.min(offer.durationSec, 5) : offer.durationSec;
    await applyCustomAudioIfNeeded(finalOutPath, config, dur, jobId);

    return outName;
  } finally {
    fs.rmSync(propsFile, { force: true });
    if (chunkFiles.length > 1) {
      chunkFiles.forEach((f) => fs.rmSync(f, { force: true }));
    }
  }
}

async function executeFfmpegSlideshowJob(jobRow: Record<string, unknown>): Promise<string> {
  const jobId = String(jobRow.id);
  const orderId = String(jobRow.order_id);
  const slug = String(jobRow.slug);
  const renderPresetId = String(jobRow.render_preset_id);
  const testClip = Number(jobRow.test_clip) === 1;

  const offer = getOfferBySlug(slug)!;
  const orderRow = db.prepare('SELECT config_json FROM owned_orders WHERE order_id = ?').get(orderId);
  const config = JSON.parse(String(orderRow?.config_json ?? '{}')) as EditorConfigState;

  const mediaKeys = Object.keys(config.media);
  const diskImages = mediaKeys
    .map((k) => resolveLocalDiskPath(config.stickerMasks[k] || config.media[k]))
    .filter((p): p is string => Boolean(p));

  if (diskImages.length === 0) {
    throw new Error('Tidak ada file gambar valid ditemukan untuk dirender.');
  }

  let outW = 1080;
  let outH = offer.aspectRatio === '1:1' ? 1080 : 1350;
  if (slug === 'rekap-tahun-dual') {
    const isLand = config.selectedAspect === '16:9' || renderPresetId.startsWith('16:9');
    outW = isLand ? 1280 : 720;
    outH = isLand ? 720 : 1280;
  } else if (renderPresetId === '1440x1800') {
    outW = 1080;
    outH = 1350;
  } else if (renderPresetId === 'draft540') {
    outW = 540;
    outH = offer.aspectRatio === '1:1' ? 540 : 675;
  }

  const totalSec = testClip ? 5 : Math.min(20, offer.durationSec);
  const perSlide = Math.max(1.2, Number((totalSec / diskImages.length).toFixed(2)));
  const outName = `${jobId}.mp4`;
  const finalOutPath = path.join(RENDERS_STORAGE_DIR, outName);

  updateJobProgress(jobId, {
    progress: 25,
    stage: 'Menyusun komposisi foto & filter FFmpeg',
    etaSec: 5,
  });

  const inputs: string[] = [];
  const filters: string[] = [];
  diskImages.forEach((imgPath, i) => {
    inputs.push('-loop', '1', '-t', String(perSlide), '-i', imgPath);
    filters.push(
      `[${i}:v]scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},setsar=1,fps=30[v${i}]`
    );
  });

  const audioDisk = resolveLocalDiskPath(config.audioUrl);
  const concatInputs = diskImages.map((_, i) => `[v${i}]`).join('');
  const filterComplex = `${filters.join(';')};${concatInputs}concat=n=${diskImages.length}:v=1:a=0[vout]`;

  const ffArgs = ['-hide_banner', '-loglevel', 'error', ...inputs];
  if (audioDisk) {
    ffArgs.push('-ss', String(Math.max(0, config.audioStartSec || 0)), '-i', audioDisk);
  }
  ffArgs.push('-filter_complex', filterComplex, '-map', '[vout]');
  if (audioDisk) {
    ffArgs.push('-map', `${diskImages.length}:a:0`, '-c:a', 'aac', '-b:a', '128k', '-shortest');
  }
  ffArgs.push(
    '-t',
    String(totalSec),
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '22',
    '-movflags',
    '+faststart',
    '-y',
    finalOutPath
  );

  updateJobProgress(jobId, {
    progress: 58,
    stage: 'Encoding H.264 MP4 di server...',
    etaSec: 4,
  });

  await runProcess(FFMPEG_BIN, ffArgs, ROOT_DIR, undefined, jobId);
  return outName;
}

async function processQueue(): Promise<void> {
  if (workerActive) return;
  workerActive = true;

  while (renderQueue.length > 0) {
    const jobId = renderQueue.shift()!;
    if (cancelledJobs.has(jobId)) {
      cancelledJobs.delete(jobId);
      continue;
    }

    const jobRow = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId);
    if (!jobRow || String(jobRow.status) === 'cancelled') continue;

    activeRenderJobId = jobId;
    updateJobProgress(jobId, {
      status: 'running',
      progress: 4,
      stage: 'Memulai worker render...',
      etaSec: 20,
    });

    try {
      const engine = String(jobRow.engine);
      const outputFile =
        engine === 'remotion'
          ? await executeRemotionJob(jobRow)
          : await executeFfmpegSlideshowJob(jobRow);

      if (cancelledJobs.has(jobId)) {
        fs.rmSync(path.join(RENDERS_STORAGE_DIR, outputFile), { force: true });
        cancelledJobs.delete(jobId);
        continue;
      }

      const expires = new Date(Date.now() + BRAND_CONFIG.retentionHours * 60 * 60 * 1000).toISOString();

      db.exec('BEGIN IMMEDIATE');
      try {
        updateJobProgress(jobId, {
          status: 'completed',
          progress: 100,
          stage: 'Selesai — siap diunduh',
          currentFrame: Number(jobRow.total_frames),
          etaSec: 0,
          outputFile,
          expiresAt: expires,
        });
        db.prepare(
          `UPDATE owned_orders
           SET remaining_quota = MAX(0, remaining_quota - 1), updated_at = ?
           WHERE order_id = ?`
        ).run(new Date().toISOString(), String(jobRow.order_id));
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    } catch (err) {
      if (cancelledJobs.has(jobId) || (err instanceof Error && err.message === 'CANCELLED')) {
        updateJobProgress(jobId, {
          status: 'cancelled',
          stage: 'Dibatalkan — kuota tidak terpotong',
          etaSec: 0,
        });
        cancelledJobs.delete(jobId);
      } else {
        updateJobProgress(jobId, {
          status: 'failed',
          stage: 'Render gagal — kuota tidak terpotong',
          errorMessage: err instanceof Error ? err.message : 'Unknown render error',
          etaSec: 0,
        });
      }
    } finally {
      activeRenderJobId = null;
    }
  }

  workerActive = false;
}

export function enqueueRenderJob(jobId: string): void {
  renderQueue.push(jobId);
  void processQueue();
}

export function cancelRenderJob(jobId: string): void {
  cancelledJobs.add(jobId);
  updateJobProgress(jobId, {
    status: 'cancelled',
    stage: 'Dibatalkan — kuota tidak terpotong',
    etaSec: 0,
  });

  const proc = activeProcesses.get(jobId);
  if (proc?.pid) {
    if (process.platform === 'win32') {
      execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { windowsHide: true }, () => {});
    } else {
      proc.kill('SIGKILL');
    }
  }
}
