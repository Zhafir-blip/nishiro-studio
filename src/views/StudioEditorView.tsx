import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from '../components/ui/MotionPrimitives';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  Camera,
  Check,
  Download,
  Eye,
  Film,
  Lock,
  Music,
  Paintbrush,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Shield,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND_CONFIG, formatRupiah } from '../config/brand';
import { getOfferBySlug } from '../data/catalog';
import { getSchemaOrFallback } from '../data/schemas';
import { api } from '../services/api';
import { createDefaultConfigForSlug } from '../services/studioStore';
import { LivePreviewStage } from '../components/editor/LivePreviewStage';
import { StickerBrushModal } from '../components/ui/StickerBrushModal';
import type {
  AspectRatioKey,
  EditorConfigState,
  EditorTabId,
  OwnedOrder,
  RenderJobRecord,
  TemplateOffer,
} from '../types/preset';

interface StudioEditorViewProps {
  catalog?: TemplateOffer[];
  slug: string;
  order?: OwnedOrder;
  isAdmin?: boolean;
  onNavigate: (hash: string) => void;
  onBuyNow: (slug: string) => void;
  onTopUpQuota: (orderId: string) => void;
  onOrderUpdated: (order: OwnedOrder) => void;
  onRefreshOrders: () => Promise<void>;
  onShowToast: (msg: string) => void;
}

const REMOTION_SUPPORTED_SLUGS = new Set([
  'teh-hijau-edit',
  'her-minimalist-sky',
  'her-wrapped-birthday',
]);

function formatTimecode(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

function formatEtaHuman(sec: number | undefined): string {
  const safe = Math.max(0, Math.round(sec ?? 0));
  if (safe <= 0) return 'Sesaat lagi';
  if (safe < 60) return `~${safe} detik`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem > 0 ? `~${mins} menit ${rem} detik` : `~${mins} menit`;
}

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StudioEditorView: React.FC<StudioEditorViewProps> = ({
  catalog,
  slug,
  order,
  isAdmin,
  onNavigate,
  onBuyNow,
  onTopUpQuota,
  onOrderUpdated,
  onRefreshOrders,
  onShowToast,
}) => {
  const offer = catalog?.find((o) => o.slug === slug) ?? getOfferBySlug(slug);
  const schema = offer ? getSchemaOrFallback(offer) : undefined;
  const isUnlocked = Boolean(order);
  const supportsRemotionStill = isUnlocked && REMOTION_SUPPORTED_SLUGS.has(slug);

  const [config, setConfig] = useState<EditorConfigState>(() =>
    order ? order.config : schema ? { ...schema.defaults } : createDefaultConfigForSlug(slug)
  );
  const [activeTab, setActiveTab] = useState<EditorTabId>('media');
  const [monitorMode, setMonitorMode] = useState<'video' | 'live' | 'still'>(
    isUnlocked ? 'live' : 'video'
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [updatingStill, setUpdatingStill] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Real Remotion Still state
  const [remotionStillUrl, setRemotionStillUrl] = useState<string | null>(null);
  const [renderingStill, setRenderingStill] = useState(false);

  // Brush modal & rendered video player modal
  const [brushTarget, setBrushTarget] = useState<{ key: string; label: string; src: string } | null>(
    null
  );
  const [playerJob, setPlayerJob] = useState<RenderJobRecord | null>(null);

  // Real render job state
  const [testClip, setTestClip] = useState(true);
  const [activeJob, setActiveJob] = useState<RenderJobRecord | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [unlockingAdmin, setUnlockingAdmin] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const configDirtyRef = useRef(false);
  const [audioPlaying, setAudioPlaying] = useState(false);

  useEffect(() => {
    configDirtyRef.current = false;
    setConfig(order ? order.config : schema ? { ...schema.defaults } : createDefaultConfigForSlug(slug));
    setMonitorMode(order ? 'live' : 'video');
    setRemotionStillUrl(null);
    setCurrentTime(0);
    setPlaying(false);
    setSaveStatus('idle');
    if (liveAudioRef.current) {
      liveAudioRef.current.pause();
    }
  }, [slug, order?.orderId]);

  // Debounced auto-save to SQLite backend
  useEffect(() => {
    if (!configDirtyRef.current || !order) return;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      configDirtyRef.current = false;
      api.cloud
        .saveConfig(order.orderId, config)
        .then((res) => {
          onOrderUpdated(res.order);
          setSaveStatus('saved');
        })
        .catch(() => {
          setSaveStatus('idle');
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [config, order?.orderId]);

  const isJobActiveStatus = (st?: string) =>
    st === 'queued' || st === 'running' || st === 'rendering';

  // Poll active render job status from backend worker
  useEffect(() => {
    if (!activeJob || !isJobActiveStatus(activeJob.status)) {
      return;
    }

    const timer = window.setInterval(async () => {
      try {
        const res = await api.cloud.getJob(activeJob.id);
        setActiveJob(res.job);

        if (res.job.status === 'completed') {
          window.clearInterval(timer);
          if (order) {
            const deduped = [
              res.job,
              ...order.renderHistory.filter((j) => j.id !== res.job.id),
            ].slice(0, 10);
            onOrderUpdated({
              ...order,
              remainingQuota: Math.max(0, order.remainingQuota - 1),
              renderHistory: deduped,
            });
          }
          await onRefreshOrders();
          onShowToast(`Render selesai! MP4 ${res.job.resolution} siap diputar & diunduh.`);
          window.setTimeout(() => setActiveJob(null), 600);
        } else if (res.job.status === 'failed' || res.job.status === 'cancelled') {
          window.clearInterval(timer);
          onShowToast(res.job.stage || 'Render dihentikan — kuota tidak terpotong.');
          window.setTimeout(() => setActiveJob(null), 900);
        }
      } catch {
        // retry on next tick
      }
    }, 1200);

    return () => window.clearInterval(timer);
  }, [activeJob?.id, activeJob?.status]);

  // Elapsed export timer (ticks every 1s while render is running)
  useEffect(() => {
    if (!activeJob || !isJobActiveStatus(activeJob.status)) {
      setElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeJob?.id, activeJob?.status]);

  // Smooth Live Preview timeline playback synced with audio track
  useEffect(() => {
    if (monitorMode !== 'live' || !playing || !offer) return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= offer.durationSec) {
          setPlaying(false);
          if (liveAudioRef.current) liveAudioRef.current.pause();
          return offer.durationSec;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [monitorMode, playing, offer?.durationSec]);

  // Pause live audio when leaving Live Preview mode or unmounting
  useEffect(() => {
    if (monitorMode !== 'live' && liveAudioRef.current) {
      liveAudioRef.current.pause();
    }
  }, [monitorMode]);

  useEffect(() => {
    return () => {
      liveAudioRef.current?.pause();
    };
  }, []);

  const pulseStillSync = () => {
    setUpdatingStill(true);
    window.setTimeout(() => setUpdatingStill(false), 380);
  };

  if (!offer || !schema) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-12">
        <div className="module-panel p-8 text-center space-y-3">
          <p className="font-display text-xl font-bold">Editor preset tidak ditemukan</p>
          <button
            type="button"
            onClick={() => onNavigate('#katalog')}
            className="keycap-primary px-5 py-2.5 text-xs font-bold"
          >
            Kembali ke Katalog
          </button>
        </div>
      </div>
    );
  }

  const updateConfig = (updater: (prev: EditorConfigState) => EditorConfigState) => {
    configDirtyRef.current = true;
    setConfig(updater);
    if (monitorMode === 'live') pulseStillSync();
  };

  const activeScene = useMemo(() => {
    let found = schema.scenes[0];
    for (const s of schema.scenes) {
      if (currentTime >= s.timeSec) found = s;
    }
    return found;
  }, [schema.scenes, currentTime]);

  const currentFrame = Math.min(
    offer.totalFrames,
    Math.round((currentTime / offer.durationSec) * offer.totalFrames)
  );

  const aspectKey: AspectRatioKey = offer.dualAspect ? config.selectedAspect : offer.aspectRatio;
  const monitorAspectClass =
    aspectKey === '16:9'
      ? 'aspect-video max-w-full'
      : aspectKey === '4:5'
      ? 'aspect-[4/5] max-w-[300px]'
      : aspectKey === '1:1'
      ? 'aspect-square max-w-[340px]'
      : 'aspect-[9/16] max-w-[270px]';

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(offer.durationSec, sec));
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    if (liveAudioRef.current && monitorMode === 'live') {
      try {
        liveAudioRef.current.currentTime = (config.audioStartSec || 0) + clamped;
      } catch {
        // ignore if audio metadata not yet loaded
      }
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
      videoRef.current.volume = next ? 0 : 1;
    }
    if (liveAudioRef.current) {
      liveAudioRef.current.muted = next;
      liveAudioRef.current.volume = next ? 0 : 1;
    }
  };

  const handleTogglePlay = () => {
    if (monitorMode === 'live' || monitorMode === 'still') {
      if (monitorMode === 'still') setMonitorMode('live');
      if (playing) {
        setPlaying(false);
        liveAudioRef.current?.pause();
        return;
      }
      const startFrom = currentTime >= offer.durationSec - 0.15 ? 0 : currentTime;
      if (startFrom === 0) setCurrentTime(0);
      setPlaying(true);
      const aud = liveAudioRef.current;
      if (aud) {
        aud.muted = false;
        aud.volume = 1;
        setMuted(false);
        try {
          aud.currentTime = (config.audioStartSec || 0) + startFrom;
        } catch {
          // ignore before metadata
        }
        aud.play().catch(() => {});
      }
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.muted = false;
      vid.volume = 1;
      setMuted(false);
      vid.play().then(() => setPlaying(true)).catch(() => {
        vid.muted = true;
        setMuted(true);
        vid.play().then(() => setPlaying(true)).catch(() => {});
      });
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const handleAdminTestUnlock = async () => {
    if (!isAdmin || unlockingAdmin) return;
    setUnlockingAdmin(true);
    try {
      const res = await api.admin.testUnlock(offer.slug);
      await onRefreshOrders();
      onShowToast('Mode Tes Admin aktif! Bebas ganti foto & tes ekspor MP4.');
      onNavigate(`#edit/${res.order.orderId}/${offer.slug}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal membuka akses tes Admin.');
    } finally {
      setUnlockingAdmin(false);
    }
  };

  const handleRenderRealStill = async () => {
    if (!order || !supportsRemotionStill) return;
    setRenderingStill(true);
    try {
      await api.cloud.saveConfig(order.orderId, config);
      const res = await api.cloud.previewStill(order.orderId, slug, currentTime, config);
      if (res.url) {
        setRemotionStillUrl(`${res.url}?t=${Date.now()}`);
        setMonitorMode('still');
        onShowToast(`Frame #${res.frame} berhasil dirender oleh Remotion!`);
      }
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal render frame Remotion');
    } finally {
      setRenderingStill(false);
    }
  };

  const handleSlotFileUpload = async (slotKey: string, file: File) => {
    if (order) {
      try {
        const res = await api.cloud.uploadPhoto(order.orderId, slotKey, file);
        updateConfig((prev) => {
          const nextMasks = { ...prev.stickerMasks };
          delete nextMasks[slotKey];
          return {
            ...prev,
            media: { ...prev.media, [slotKey]: res.url },
            stickerMasks: nextMasks,
          };
        });
        setMonitorMode('live');
        onShowToast(`Foto ${slotKey} tersimpan ke server`);
        return;
      } catch (err) {
        onShowToast(err instanceof Error ? err.message : 'Gagal upload foto ke server');
        return;
      }
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      updateConfig((prev) => {
        const nextMasks = { ...prev.stickerMasks };
        delete nextMasks[slotKey];
        return {
          ...prev,
          media: { ...prev.media, [slotKey]: dataUrl },
          stickerMasks: nextMasks,
        };
      });
      setMonitorMode('live');
      onShowToast(`Foto preview ${slotKey} diperbarui`);
    };
    reader.readAsDataURL(file);
  };

  const handleBulkUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files).slice(0, schema.mediaSlots.length);
    fileArr.forEach((file, idx) => {
      const slot = schema.mediaSlots[idx];
      if (slot) void handleSlotFileUpload(slot.key, file);
    });
  };

  const handleSwapWithNext = (idx: number) => {
    const curr = schema.mediaSlots[idx];
    const next = schema.mediaSlots[(idx + 1) % schema.mediaSlots.length];
    if (!curr || !next) return;
    updateConfig((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        [curr.key]: prev.media[next.key],
        [next.key]: prev.media[curr.key],
      },
      stickerMasks: {
        ...prev.stickerMasks,
        [curr.key]: prev.stickerMasks[next.key] ?? '',
        [next.key]: prev.stickerMasks[curr.key] ?? '',
      },
    }));
  };

  const handleResetSlot = (slotKey: string) => {
    updateConfig((prev) => {
      const nextMasks = { ...prev.stickerMasks };
      delete nextMasks[slotKey];
      return {
        ...prev,
        media: { ...prev.media, [slotKey]: schema.defaults.media[slotKey] ?? '' },
        stickerMasks: nextMasks,
      };
    });
  };

  const handleAudioUpload = async (file: File) => {
    if (order) {
      try {
        const res = await api.cloud.uploadAudio(order.orderId, file);
        updateConfig((prev) => ({
          ...prev,
          audioUrl: res.url,
          audioFileName: res.fileName,
          audioStartSec: 0,
        }));
        onShowToast(`Audio "${res.fileName}" tersimpan ke server`);
        return;
      } catch (err) {
        onShowToast(err instanceof Error ? err.message : 'Gagal upload audio');
        return;
      }
    }

    const objectUrl = URL.createObjectURL(file);
    updateConfig((prev) => ({
      ...prev,
      audioUrl: objectUrl,
      audioFileName: file.name,
      audioStartSec: 0,
    }));
    onShowToast(`Audio "${file.name}" dimuat ke preview`);
  };

  const handleExportPropsJson = () => {
    const payload = {
      compositionId: offer.remotionId,
      slug: offer.slug,
      aspect: aspectKey,
      renderPreset: config.renderPresetId,
      inputProps: {
        ...config.media,
        ...config.texts,
        ...config.colors,
        audioStartSec: config.audioStartSec,
        stickerMode: config.stickerMode,
        calendarDay: config.calendarDay,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${offer.slug}-props.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('File konfigurasi Remotion props JSON diunduh');
  };

  const handleStartRender = async () => {
    if (!order) {
      if (isAdmin) {
        await handleAdminTestUnlock();
      } else {
        onBuyNow(offer.slug);
      }
      return;
    }
    if (order.remainingQuota <= 0) {
      onTopUpQuota(order.orderId);
      return;
    }

    try {
      const res = await api.cloud.startRender(order.orderId, slug, config, testClip);
      setActiveJob(res.job);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal memulai worker render');
    }
  };

  const handleCancelRender = async () => {
    if (!activeJob) return;
    try {
      const res = await api.cloud.cancelJob(activeJob.id);
      setActiveJob(res.job);
      onShowToast('Render dibatalkan — kuota render tidak terpotong.');
      window.setTimeout(() => setActiveJob(null), 600);
    } catch {
      setActiveJob(null);
    }
  };

  const tabColorDot: Record<string, string> = {
    blue: 'bg-[#2E6BE6]',
    ochre: 'bg-[#D99B16]',
    mint: 'bg-[#00A859]',
    orange: 'bg-[#FF4D00]',
  };

  const isRenderingNow = Boolean(activeJob) && isJobActiveStatus(activeJob?.status);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7 space-y-5">
      {/* Top Workstation Header */}
      <div className="module-panel p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(isUnlocked ? '#template-saya' : `#video/${offer.slug}`)}
            className="keycap px-3 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isUnlocked ? 'Template Saya' : 'Detail'}</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                {offer.code}
              </span>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#18191B]">
                {offer.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                  isUnlocked
                    ? 'bg-[#00A859]/15 text-[#007E43] border border-[#00A859]'
                    : 'bg-[#D99B16]/15 text-[#9A6B04] border border-[#D99B16]'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <Check className="h-3 w-3" />
                    STUDIO TERBUKA
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" />
                    MODE INTIP EDITOR
                  </>
                )}
              </span>

              {isUnlocked && saveStatus !== 'idle' && (
                <span className="font-mono-tech text-[10px] text-[#585A60]">
                  {saveStatus === 'saving' ? 'MENYIMPAN...' : 'TERSIMPAN DI SERVER ✓'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#585A60]">{offer.tagline}</p>
          </div>
        </div>

        {/* Quota / Buy Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {order ? (
            <>
              <div className="lcd-screen px-3 py-1.5 font-mono-tech text-xs font-bold">
                KUOTA RENDER: {order.remainingQuota} / {order.totalQuota}
              </div>
              <button
                type="button"
                onClick={() => onTopUpQuota(order.orderId)}
                className="keycap px-3 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>
                  +{BRAND_CONFIG.topUpQuotaAmount} Kuota ({formatRupiah(BRAND_CONFIG.topUpQuotaPrice)})
                </span>
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  disabled={unlockingAdmin}
                  onClick={() => void handleAdminTestUnlock()}
                  className="keycap-dark px-3.5 py-2 text-xs font-bold"
                >
                  <Shield className="h-3.5 w-3.5 text-[#00A859]" />
                  <span>{unlockingAdmin ? 'Membuka...' : 'Buka Tes Admin (Gratis)'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onBuyNow(offer.slug)}
                className="keycap-primary px-4 py-2 text-xs font-bold"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Beli Preset Ini ({formatRupiah(offer.price)}) ↗</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mode Notice Banner */}
      {!isUnlocked && (
        <div className="rounded-xl border border-[#D99B16] bg-[#D99B16]/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#18191B]">
            <strong>Mode Intip Editor:</strong> Kamu bisa mencoba ganti teks, upload foto contoh, dan
            lihat <strong>Frame Asli (Live)</strong> secara bebas.{' '}
            {isAdmin
              ? 'Sebagai Admin, kamu bisa membuka akses tes gratis untuk uji ganti foto & ekspor MP4.'
              : 'Untuk ekspor MP4 60 FPS tanpa watermark, beli preset via QRIS.'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                disabled={unlockingAdmin}
                onClick={() => void handleAdminTestUnlock()}
                className="keycap-primary px-3.5 py-1.5 text-xs font-bold"
              >
                {unlockingAdmin ? 'Membuka...' : 'Buka Akses Tes Admin (Gratis) 🔓'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onBuyNow(offer.slug)}
              className="keycap-dark px-3.5 py-1.5 text-xs font-bold"
            >
              Buka Kunci & Render MP4 ↗
            </button>
          </div>
        </div>
      )}

      {/* Main Split Workstation */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT: STICKY MONITOR DECK */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="module-panel p-4 sm:p-5 space-y-4">
            {/* Monitor Mode Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap rounded-lg border border-[#b4b4ab] bg-[#DCDCD4] p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setMonitorMode('video')}
                  className={`rounded-md px-2 py-1 font-mono-tech text-[10px] font-bold cursor-pointer ${
                    monitorMode === 'video'
                      ? 'bg-[#18191B] text-[#C9D6C5]'
                      : 'text-[#585A60] hover:text-[#18191B]'
                  }`}
                >
                  VIDEO CONTOH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current && !videoRef.current.paused) {
                      videoRef.current.pause();
                      setPlaying(false);
                    }
                    setMonitorMode('live');
                  }}
                  className={`rounded-md px-2 py-1 font-mono-tech text-[10px] font-bold cursor-pointer ${
                    monitorMode === 'live'
                      ? 'bg-[#FF4D00] text-white'
                      : 'text-[#585A60] hover:text-[#18191B]'
                  }`}
                >
                  FRAME ASLI (LIVE)
                </button>
                {remotionStillUrl && (
                  <button
                    type="button"
                    onClick={() => setMonitorMode('still')}
                    className={`rounded-md px-2 py-1 font-mono-tech text-[10px] font-bold cursor-pointer ${
                      monitorMode === 'still'
                        ? 'bg-[#00A859] text-white'
                        : 'text-[#585A60] hover:text-[#18191B]'
                    }`}
                  >
                    REMOTION PNG
                  </button>
                )}
              </div>

              {/* Dual Aspect Switcher */}
              {offer.dualAspect && (
                <div className="inline-flex rounded-lg border border-[#b4b4ab] bg-[#DCDCD4] p-0.5">
                  {(['9:16', '16:9'] as AspectRatioKey[]).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => updateConfig((prev) => ({ ...prev, selectedAspect: ar }))}
                      className={`rounded-md px-2 py-1 font-mono-tech text-[10px] font-bold cursor-pointer ${
                        config.selectedAspect === ar ? 'bg-[#2E6BE6] text-white' : 'text-[#585A60]'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Monitor Screen */}
            <audio
              ref={liveAudioRef}
              src={config.audioUrl || offer.defaultAudio}
              preload="metadata"
              className="hidden"
            />
            <div
              className={`mx-auto w-full ${monitorAspectClass} overflow-hidden rounded-xl border-2 border-[#262A24] bg-[#121316] shadow-inner relative`}
            >
              <AnimatePresence mode="wait">
                {monitorMode === 'video' ? (
                  <motion.div
                    key="monitor-video"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="relative h-full w-full"
                  >
                    <video
                      ref={videoRef}
                      src={offer.previewVideo}
                      poster={offer.posterImage}
                      muted={muted}
                      playsInline
                      preload="metadata"
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onEnded={() => setPlaying(false)}
                      onClick={handleTogglePlay}
                      className="h-full w-full object-cover cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
                      className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white cursor-pointer"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                  </motion.div>
                ) : monitorMode === 'still' && remotionStillUrl ? (
                  <motion.div
                    key={remotionStillUrl}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="relative h-full w-full bg-black"
                  >
                    <img
                      src={remotionStillUrl}
                      alt="Hasil Render Frame Remotion"
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded bg-[#00A859] px-2 py-0.5 font-mono-tech text-[9px] font-bold text-white shadow">
                      REMOTION STILL PNG
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="monitor-live"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="relative h-full w-full"
                  >
                    <LivePreviewStage
                      offer={offer}
                      schema={schema}
                      config={config}
                      currentTimeSec={currentTime}
                      aspectOverride={aspectKey}
                      updatingStill={updatingStill}
                    />
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      title={muted ? 'Nyalakan Musik Live' : 'Matikan Musik Live'}
                      className="absolute right-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white cursor-pointer"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {supportsRemotionStill && (
              <button
                type="button"
                disabled={renderingStill}
                onClick={handleRenderRealStill}
                className="keycap w-full py-2 text-xs font-bold"
              >
                <Camera className="h-3.5 w-3.5 text-[#00A859]" />
                <span>
                  {renderingStill
                    ? 'Merender Frame Remotion (Gratis)...'
                    : `Render Frame Asli Remotion @ ${currentTime.toFixed(1)}s (Gratis)`}
                </span>
              </button>
            )}

            {/* Sage LCD Telemetry Strip */}
            <div className="lcd-screen px-3 py-2 font-mono-tech text-[11px]">
              <div className="flex items-center justify-between font-bold">
                <span>TC {formatTimecode(currentTime)}</span>
                <span>
                  FRM {String(currentFrame).padStart(4, '0')} / {offer.totalFrames}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#546656]">
                <span className="truncate">
                  SCENE {activeScene?.code}: {activeScene?.label}
                </span>
                <span>{offer.fps} FPS</span>
              </div>
            </div>

            {/* Timeline Scrubber + Transport */}
            <div className="space-y-2.5">
              <input
                type="range"
                min={0}
                max={offer.durationSec}
                step={0.2}
                value={currentTime}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="deck-slider"
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleSeek(currentTime - 1)}
                  className="keycap px-3 py-2 text-xs font-bold"
                  title="-1 detik"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  <span>-1s</span>
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="keycap-dark flex-1 py-2 text-xs font-bold"
                >
                  {playing ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#FF4D00]" />
                      <span>{monitorMode === 'live' ? 'Jeda Live' : 'Jeda Video'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#00A859]" />
                      <span>{monitorMode === 'live' ? 'Putar Live + Musik' : 'Putar Contoh'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleSeek(currentTime + 1)}
                  className="keycap px-3 py-2 text-xs font-bold"
                  title="+1 detik"
                >
                  <span>+1s</span>
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Scene Jump Pads */}
            <div className="border-t border-[#C6C6BE] pt-3 space-y-2">
              <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                LOMPAT ADEGAN ({schema.scenes.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {schema.scenes.map((scene) => {
                  const isAct = activeScene?.id === scene.id;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => handleSeek(scene.timeSec)}
                      className={`rounded-lg px-2.5 py-1.5 text-left font-mono-tech text-[10px] font-bold transition-all cursor-pointer ${
                        isAct
                          ? 'bg-[#18191B] text-[#C9D6C5]'
                          : 'bg-[#DCDCD4] text-[#585A60] border border-[#b4b4ab] hover:text-[#18191B]'
                      }`}
                    >
                      <span className="block truncate">
                        {scene.code} {scene.label}
                      </span>
                      <span className="text-[9px] opacity-70">{scene.timeSec.toFixed(1)}s</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT: PARAMETER CONTROL DECK */}
        <section className="lg:col-span-7 space-y-5 relative">
          <div className="module-panel overflow-hidden relative">
            {/* Active Render Overlay */}
            <AnimatePresence>
              {isRenderingNow && activeJob && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#E8E8E3]/92 p-6 backdrop-blur-[2px]"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={HARDWARE_SPRING}
                    className="module-panel w-full max-w-md p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold text-[#FF4D00]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FF4D00] led-pulse" />
                        {activeJob.engine === 'remotion' ? 'REMOTION WORKER' : 'FFMPEG WORKER'}
                      </span>
                      <span className="font-mono-tech text-xs font-bold text-[#18191B]">
                        {activeJob.progress ?? 0}%
                      </span>
                    </div>

                    <div className="lcd-screen p-3.5 space-y-1.5 font-mono-tech text-xs">
                      <p className="font-bold text-[#19241B]">{activeJob.stage}</p>
                      <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[#546656]">
                        <span>
                          FRAME: {activeJob.currentFrame ?? 0} / {activeJob.totalFrames ?? offer.totalFrames}
                        </span>
                        <span>BERJALAN: {formatElapsed(elapsedSec)}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 text-[11px] font-bold text-[#19241B]">
                        <span>ESTIMASI SISA: {formatEtaHuman(activeJob.etaSec)}</span>
                        <span className="font-normal text-[#546656]">
                          Simpan {BRAND_CONFIG.retentionHours} jam
                        </span>
                      </div>
                    </div>

                    <div className="h-3.5 w-full overflow-hidden rounded-full border border-[#9f9f96] bg-[#DCDCD4]">
                      <div
                        className="render-bar-striped h-full bg-[#FF4D00] transition-all duration-300"
                        style={{ width: `${activeJob.progress ?? 5}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#585A60]">
                      <span>Form dikunci sementara selama proses render</span>
                      <button
                        type="button"
                        onClick={handleCancelRender}
                        className="keycap px-3 py-1.5 text-xs font-bold text-[#FF4D00]"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Batalkan</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Color-coded Encoder Tabs */}
            <div className="grid grid-cols-3 border-b border-[#C6C6BE] bg-[#DCDCD4] p-1.5 gap-1.5">
              {schema.tabs.map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.id === 'media' ? Film : tab.id === 'text' ? Type : Music;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 font-mono-tech text-[11px] font-bold transition-colors cursor-pointer ${
                      active ? 'text-[#18191B]' : 'text-[#585A60] hover:text-[#18191B]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="editor-tab-pill"
                        transition={HARDWARE_SPRING}
                        className="absolute inset-0 rounded-lg bg-[#F4F4F0] border border-[#b4b4ab] shadow-[0_2px_0_#aeaea4]"
                      />
                    )}
                    <span className={`relative z-10 h-2 w-2 rounded-full ${tabColorDot[tab.color]}`} />
                    <Icon className="relative z-10 h-3.5 w-3.5 hidden sm:inline" />
                    <span className="relative z-10 truncate">
                      {tab.code} // {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT */}
            <div className="p-5 sm:p-6 space-y-6">
              <AnimatePresence mode="wait">
              {/* TAB 1: MEDIA & STICKER */}
              {activeTab === 'media' && (
                <motion.div
                  key="tab-media"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  <div className="rounded-xl border-2 border-dashed border-[#9f9f96] bg-[#FAF9F5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#18191B]">
                        Upload Banyak Foto Sekaligus ({schema.mediaSlots.length} Slot)
                      </p>
                      <p className="text-[11px] text-[#585A60]">
                        {isUnlocked
                          ? 'File langsung tersimpan ke server dan otomatis dipakai saat render MP4.'
                          : 'Pilih beberapa foto untuk preview langsung di editor.'}
                      </p>
                    </div>
                    <label className="keycap-dark px-4 py-2 text-xs font-bold shrink-0 cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-[#2E6BE6]" />
                      <span>Pilih Banyak Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleBulkUpload(e.target.files)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {schema.supportsStickerMode && (
                    <div className="module-well p-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1.5">
                          MODE STIKER GOYANG
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: 'diecut', label: 'Potong Subjek (AI)' },
                            { id: 'rounded', label: 'Kotak Rounded' },
                            { id: 'circle', label: 'Bulat' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  stickerMode: opt.id as EditorConfigState['stickerMode'],
                                }))
                              }
                              className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                config.stickerMode === opt.id
                                  ? 'bg-[#2E6BE6] text-white'
                                  : 'bg-[#F4F4F0] text-[#585A60] border border-[#b4b4ab]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1.5">
                          FRAMING POTONGAN STIKER
                        </p>
                        <div className="flex gap-1.5">
                          {[
                            { id: 'upper', label: 'Fokus Dada–Kepala' },
                            { id: 'full', label: 'Full Badan' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  stickerFraming: opt.id as EditorConfigState['stickerFraming'],
                                }))
                              }
                              className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                config.stickerFraming === opt.id
                                  ? 'bg-[#18191B] text-[#C9D6C5]'
                                  : 'bg-[#F4F4F0] text-[#585A60] border border-[#b4b4ab]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    {schema.mediaSlots.map((slot, idx) => {
                      const rawSrc = config.media[slot.key] || offer.posterImage;
                      const displaySrc = config.stickerMasks[slot.key] || rawSrc;
                      const hasCutout = Boolean(config.stickerMasks[slot.key]);

                      return (
                        <div
                          key={slot.key}
                          className="rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#b4b4ab] bg-[#DCDCD4]">
                              <img
                                src={displaySrc}
                                alt={slot.label}
                                className="h-full w-full object-cover"
                              />
                              {hasCutout && (
                                <span className="absolute bottom-0.5 right-0.5 rounded bg-[#00A859] px-1 font-mono-tech text-[8px] font-bold text-white">
                                  CUT
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-[#18191B] truncate">
                                {slot.label}
                              </p>
                              <p className="text-[11px] text-[#585A60] line-clamp-2">{slot.hint}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <label className="keycap px-2.5 py-1.5 text-[11px] font-bold cursor-pointer">
                              <Upload className="h-3 w-3 text-[#2E6BE6]" />
                              <span>Ganti</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleSlotFileUpload(slot.key, f);
                                }}
                                className="hidden"
                              />
                            </label>

                            {slot.supportsStickerAI && (
                              <button
                                type="button"
                                onClick={() =>
                                  setBrushTarget({
                                    key: slot.key,
                                    label: slot.label,
                                    src: rawSrc,
                                  })
                                }
                                className="keycap px-2.5 py-1.5 text-[11px] font-bold"
                              >
                                <Paintbrush className="h-3 w-3 text-[#FF4D00]" />
                                <span>Rapihin Stiker</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleSwapWithNext(idx)}
                              className="keycap p-1.5"
                              title="Tukar urutan dengan slot berikutnya"
                            >
                              <ArrowLeftRight className="h-3 w-3" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleResetSlot(slot.key)}
                              className="keycap p-1.5"
                              title="Kembalikan ke gambar bawaan"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* TAB 2: TEXT & COLOR */}
              {activeTab === 'text' && (
                <motion.div
                  key="tab-text"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  {schema.supportsCalendarDate && (
                    <div className="module-well p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold text-[#18191B]">
                          <Calendar className="h-3.5 w-3.5 text-[#FF4D00]" />
                          TANGGAL KALENDER DILINGKARI
                        </span>
                        <span className="lcd-screen px-2.5 py-0.5 font-mono-tech text-xs font-bold">
                          TGL {config.calendarDay}
                        </span>
                      </div>
                      <div className="grid grid-cols-7 sm:grid-cols-11 gap-1">
                        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() => updateConfig((prev) => ({ ...prev, calendarDay: day }))}
                            className={`rounded-md py-1 font-mono-tech text-[11px] font-bold cursor-pointer ${
                              config.calendarDay === day
                                ? 'bg-[#FF4D00] text-white'
                                : 'bg-[#F4F4F0] text-[#585A60] border border-[#b4b4ab] hover:text-[#18191B]'
                            }`}
                          >
                            {day}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    {schema.textFields.map((tf) => {
                      const val = config.texts[tf.key] ?? '';
                      return (
                        <div key={tf.key} className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#585A60]">
                              {tf.label}
                            </label>
                            {tf.maxLength && (
                              <span className="font-mono-tech text-[10px] text-[#7E8087]">
                                {val.length}/{tf.maxLength}
                              </span>
                            )}
                          </div>
                          {tf.type === 'textarea' ? (
                            <textarea
                              rows={3}
                              maxLength={tf.maxLength}
                              value={val}
                              placeholder={tf.placeholder}
                              onChange={(e) =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  texts: { ...prev.texts, [tf.key]: e.target.value },
                                }))
                              }
                              className="w-full rounded-xl border border-[#b4b4ab] bg-white px-3.5 py-2.5 text-sm text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
                            />
                          ) : (
                            <input
                              type="text"
                              maxLength={tf.maxLength}
                              value={val}
                              placeholder={tf.placeholder}
                              onChange={(e) =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  texts: { ...prev.texts, [tf.key]: e.target.value },
                                }))
                              }
                              className="w-full rounded-xl border border-[#b4b4ab] bg-white px-3.5 py-2.5 text-sm text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {schema.colorFields && schema.colorFields.length > 0 && (
                    <div className="border-t border-[#C6C6BE] pt-4 space-y-3">
                      <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                        PALET WARNA PRESET
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {schema.colorFields.map((cf) => {
                          const currentColor = config.colors[cf.key] ?? cf.swatches[0];
                          return (
                            <div
                              key={cf.key}
                              className="rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3 space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-[#18191B]">{cf.label}</span>
                                <span className="font-mono-tech text-[10px] text-[#585A60]">
                                  {currentColor}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {cf.swatches.map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    onClick={() =>
                                      updateConfig((prev) => ({
                                        ...prev,
                                        colors: { ...prev.colors, [cf.key]: hex },
                                      }))
                                    }
                                    className={`h-7 w-7 rounded-lg border-2 cursor-pointer ${
                                      currentColor === hex
                                        ? 'border-[#18191B] scale-110'
                                        : 'border-white shadow'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                    title={hex}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* TAB 3: AUDIO & EXPORT */}
              {activeTab === 'audio' && (
                <motion.div
                  key="tab-audio"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  <div className="module-well p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono-tech text-[10px] font-bold uppercase text-[#7E8087]">
                          AUDIO TRACK // MP3 / WAV / M4A
                        </p>
                        <p className="text-sm font-bold text-[#18191B] truncate">
                          {config.audioFileName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!audioRef.current) return;
                            if (audioRef.current.paused) {
                              audioRef.current.currentTime = config.audioStartSec;
                              audioRef.current.play().then(() => setAudioPlaying(true)).catch(() => {});
                            } else {
                              audioRef.current.pause();
                              setAudioPlaying(false);
                            }
                          }}
                          className="keycap px-3 py-1.5 text-xs font-bold"
                        >
                          {audioPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-[#00A859]" />
                          )}
                          <span>{audioPlaying ? 'Stop' : 'Tes Audio'}</span>
                        </button>

                        <label className="keycap-dark px-3 py-1.5 text-xs font-bold cursor-pointer">
                          <Upload className="h-3.5 w-3.5 text-[#00A859]" />
                          <span>Ganti Lagu</span>
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleAudioUpload(f);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <audio
                      ref={audioRef}
                      src={config.audioUrl}
                      onEnded={() => setAudioPlaying(false)}
                      className="hidden"
                    />

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono-tech text-[10px] font-bold text-[#585A60]">
                          POTONG MULAI DETIK KE-
                        </span>
                        <span className="lcd-screen px-2 py-0.5 font-mono-tech text-[11px] font-bold">
                          {config.audioStartSec.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        step={0.5}
                        value={config.audioStartSec}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            audioStartSec: Number(e.target.value),
                          }))
                        }
                        className="deck-slider"
                      />
                    </div>
                  </div>

                  {/* Render Resolution Presets */}
                  <div className="space-y-2.5">
                    <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                      KUALITAS EXPORT MP4
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {schema.renderPresets.map((rp) => {
                        const selected = config.renderPresetId === rp.id;
                        return (
                          <button
                            key={rp.id}
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({ ...prev, renderPresetId: rp.id }))
                            }
                            className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                              selected
                                ? 'border-[#FF4D00] bg-white ring-2 ring-[#FF4D00]/25'
                                : 'border-[#C6C6BE] bg-[#FAF9F5] hover:border-[#9f9f96]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-[#18191B]">{rp.label}</span>
                              {rp.badge && (
                                <span className="rounded bg-[#18191B] px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#C9D6C5]">
                                  {rp.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-mono-tech text-xs text-[#585A60]">
                              {rp.resolution} · {rp.fpsLabel}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>

              {/* Test Clip Toggle (visible when unlocked) */}
              {isUnlocked && (
                <div className="module-well px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#18191B]">
                      Mode Tes Cepat 5 Detik (540p)
                    </p>
                    <p className="text-[11px] text-[#585A60]">
                      Aktifkan untuk uji render MP4 nyata ~15–25 detik; matikan untuk render durasi
                      penuh ({offer.durationSec}s).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTestClip((v) => !v)}
                    className={`rounded-lg px-3 py-1.5 font-mono-tech text-xs font-bold cursor-pointer ${
                      testClip
                        ? 'bg-[#00A859] text-white'
                        : 'bg-[#F4F4F0] text-[#585A60] border border-[#b4b4ab]'
                    }`}
                  >
                    {testClip ? '5 DETIK (CEPAT)' : `FULL (${offer.durationSec}s)`}
                  </button>
                </div>
              )}

              {/* Bottom Action Strip */}
              <div className="border-t border-[#C6C6BE] pt-4 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateConfig(() => createDefaultConfigForSlug(slug));
                      onShowToast('Semua pengaturan dikembalikan ke default');
                    }}
                    className="keycap px-3 py-2 text-xs font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPropsJson}
                    className="keycap px-3 py-2 text-xs font-semibold"
                    title="Unduh JSON inputProps untuk Remotion"
                  >
                    <Save className="h-3.5 w-3.5 text-[#2E6BE6]" />
                    <span>Props JSON</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartRender}
                  disabled={isRenderingNow}
                  className="keycap-primary px-6 py-3 text-xs sm:text-sm font-bold"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {order
                      ? order.remainingQuota > 0
                        ? `Render Video MP4 (Sisa ${order.remainingQuota})`
                        : 'Kuota Habis — Beli +5 Kuota'
                      : isAdmin
                        ? unlockingAdmin
                          ? 'Membuka Akses Admin...'
                          : 'Buka Akses Tes Admin (Gratis) 🔓'
                        : 'Beli Preset untuk Render MP4'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Render History Box */}
          {order && (
            <div className="module-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs font-bold text-[#18191B]">
                  RIWAYAT RENDER (DISIMPAN {BRAND_CONFIG.retentionHours} JAM)
                </span>
                <span className="font-mono-tech text-[11px] text-[#585A60]">
                  {order.renderHistory.length} FILE
                </span>
              </div>

              {order.renderHistory.length === 0 ? (
                <div className="module-well p-4 text-center text-xs text-[#585A60]">
                  Belum ada file render. Klik <strong>Render Video MP4</strong> di atas untuk
                  menjalankan worker render server.
                </div>
              ) : (
                <div className="space-y-2">
                  {order.renderHistory.map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#18191B]">
                          {job.presetName} · {job.resolution}
                        </p>
                        <p className="font-mono-tech text-[10px] text-[#585A60]">
                          {new Date(job.createdAt).toLocaleString('id-ID')} · {job.fpsLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {job.streamUrl && (
                          <button
                            type="button"
                            onClick={() => setPlayerJob(job)}
                            className="keycap px-3 py-1.5 text-xs font-bold"
                          >
                            <Play className="h-3.5 w-3.5 text-[#FF4D00]" />
                            <span>Putar</span>
                          </button>
                        )}
                        <a href={job.downloadUrl} className="keycap-dark px-3 py-1.5 text-xs font-bold">
                          <Download className="h-3.5 w-3.5 text-[#00A859]" />
                          <span>Unduh MP4</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Interactive Sticker Canvas Brush Modal */}
      <StickerBrushModal
        open={Boolean(brushTarget)}
        slotLabel={brushTarget?.label ?? ''}
        imageUrl={brushTarget?.src ?? ''}
        onClose={() => setBrushTarget(null)}
        onSaveSticker={async (pngDataUrl) => {
          if (!brushTarget) return;
          if (order) {
            try {
              const res = await api.cloud.saveStickerMask(order.orderId, brushTarget.key, pngDataUrl);
              updateConfig((prev) => ({
                ...prev,
                stickerMasks: { ...prev.stickerMasks, [brushTarget.key]: res.url },
              }));
              setMonitorMode('live');
              onShowToast('Potongan stiker PNG tersimpan ke server!');
              return;
            } catch (err) {
              onShowToast(err instanceof Error ? err.message : 'Gagal simpan stiker PNG');
              return;
            }
          }

          updateConfig((prev) => ({
            ...prev,
            stickerMasks: { ...prev.stickerMasks, [brushTarget.key]: pngDataUrl },
          }));
          setMonitorMode('live');
          onShowToast('Potongan stiker disimpan ke slot!');
        }}
      />

      {/* Rendered MP4 Playback Modal */}
      <AnimatePresence>
        {playerJob && playerJob.streamUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={HARDWARE_SPRING}
              className="module-panel w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#DCDCD4] px-4 py-3">
                <span className="font-mono-tech text-xs font-bold text-[#18191B]">
                  HASIL RENDER // {playerJob.resolution}
                </span>
                <button
                  type="button"
                  onClick={() => setPlayerJob(null)}
                  className="rounded p-1 text-[#585A60] hover:bg-[#C6C6BE] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4 space-y-3 bg-[#141518]">
                <video
                  src={playerJob.streamUrl}
                  controls
                  autoPlay
                  playsInline
                  className="mx-auto max-h-[65vh] w-auto rounded-lg border border-white/20"
                />
                <div className="flex justify-end gap-2">
                  <a href={playerJob.downloadUrl} className="keycap-primary px-4 py-2 text-xs font-bold">
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh MP4</span>
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
