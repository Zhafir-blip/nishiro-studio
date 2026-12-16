import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CARD_SPRING } from '../components/ui/MotionPrimitives';
import {
  CheckCircle2,
  Cpu,
  Download,
  Edit3,
  Film,
  HardDrive,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { formatRupiah } from '../config/brand';
import { api, type AdminOverviewResponse, type SoldBreakdownMap } from '../services/api';
import type { AspectRatioKey, TemplateOffer } from '../types/preset';

interface AdminViewProps {
  onShowToast: (msg: string) => void;
  onRefreshGlobal: () => void;
  onCatalogUpdated?: (presets: TemplateOffer[]) => void;
}

interface PresetFormState {
  slug: string;
  code: string;
  name: string;
  tagline: string;
  aspectRatio: AspectRatioKey;
  aspectLabel: string;
  category: TemplateOffer['category'];
  durationSec: number;
  price: number;
  originalPrice: number;
  soldCount: number;
  defaultQuota: number;
  previewVideo: string;
  posterImage: string;
  defaultAudio: string;
  defaultAudioTitle: string;
  pillsText: string;
  comingSoon: boolean;
  hasStickerAI: boolean;
  dualAspect: boolean;
}

const EMPTY_PRESET_FORM: PresetFormState = {
  slug: '',
  code: 'MOD-NEW',
  name: '',
  tagline: 'Preset motion graphics 60 FPS siap edit foto, teks, dan lagu.',
  aspectRatio: '9:16',
  aspectLabel: '9:16 TikTok',
  category: 'lyric',
  durationSec: 20,
  price: 15000,
  originalPrice: 25000,
  soldCount: 0,
  defaultQuota: 3,
  previewVideo: '/previews/teh-hijau-edit.mp4',
  posterImage: '/previews/teh-hijau-edit.jpg',
  defaultAudio: '/samples/audio/teh-hijau-20s.mp3',
  defaultAudioTitle: 'Default Studio Track',
  pillsText: '60 FPS · HD\nBebas Watermark\nEdit Foto & Lagu',
  comingSoon: false,
  hasStickerAI: false,
  dualAspect: false,
};

function offerToFormState(offer: TemplateOffer): PresetFormState {
  return {
    slug: offer.slug,
    code: offer.code,
    name: offer.name,
    tagline: offer.tagline,
    aspectRatio: offer.aspectRatio,
    aspectLabel: offer.aspectLabel,
    category: offer.category,
    durationSec: offer.durationSec,
    price: offer.price,
    originalPrice: offer.originalPrice,
    soldCount: offer.soldCount ?? 0,
    defaultQuota: offer.defaultQuota,
    previewVideo: offer.previewVideo,
    posterImage: offer.posterImage,
    defaultAudio: offer.defaultAudio,
    defaultAudioTitle: offer.defaultAudioTitle,
    pillsText: offer.pills.join('\n'),
    comingSoon: Boolean(offer.comingSoon),
    hasStickerAI: Boolean(offer.hasStickerAI),
    dualAspect: Boolean(offer.dualAspect),
  };
}

export const AdminView: React.FC<AdminViewProps> = ({
  onShowToast,
  onRefreshGlobal,
  onCatalogUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'presets'>('overview');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [presets, setPresets] = useState<TemplateOffer[]>([]);
  const [soldBreakdown, setSoldBreakdown] = useState<SoldBreakdownMap>({});
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [buildingBundle, setBuildingBundle] = useState(false);
  const [savingPreset, setSavingPreset] = useState(false);
  const [uploadingField, setUploadingField] = useState<'video' | 'poster' | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<PresetFormState>(EMPTY_PRESET_FORM);

  const fetchOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, presetsRes] = await Promise.all([
        api.admin.overview(),
        api.admin.presets(),
      ]);
      setData(overviewRes);
      setPresets(presetsRes.presets);
      if (presetsRes.soldBreakdown) setSoldBreakdown(presetsRes.soldBreakdown);
      setStorageMode(presetsRes.storageMode);
      onCatalogUpdated?.(presetsRes.presets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat console admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOverview();
  }, []);

  const handleApproveTx = async (txId: string) => {
    try {
      await api.admin.approveTx(txId);
      onShowToast('Transaksi disetujui Lunas & preset dibuka!');
      await fetchOverview();
      onRefreshGlobal();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menyetujui transaksi');
    }
  };

  const handleGrantQuota = async (orderId: string) => {
    try {
      await api.admin.grantQuota(orderId, 5);
      onShowToast(`+5 kuota ditambahkan ke ${orderId}`);
      await fetchOverview();
      onRefreshGlobal();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal tambah kuota');
    }
  };

  const handleBuildBundle = async () => {
    setBuildingBundle(true);
    try {
      await api.admin.prebuildBundle(true);
      onShowToast('Remotion bundle berhasil di-build ulang!');
      await fetchOverview();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal build Remotion bundle');
    } finally {
      setBuildingBundle(false);
    }
  };

  const handleUploadMedia = async (field: 'video' | 'poster', file: File) => {
    setUploadingField(field);
    try {
      const uploaded = await api.admin.uploadPresetMedia(file);
      setForm((prev) => ({
        ...prev,
        ...(field === 'video' ? { previewVideo: uploaded.url } : { posterImage: uploaded.url }),
      }));
      onShowToast(
        `${field === 'video' ? 'Video preview' : 'Thumbnail'} berhasil diupload (${
          uploaded.storage === 'supabase' ? 'Supabase' : 'Server Lokal'
        })!`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal mengunggah file preset.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onShowToast('Nama preset wajib diisi.');
      return;
    }
    setSavingPreset(true);
    try {
      const res = await api.admin.savePreset({
        slug: form.slug.trim() || undefined,
        code: form.code.trim() || 'MOD-NEW',
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        aspectRatio: form.aspectRatio,
        aspectLabel: form.aspectLabel.trim(),
        category: form.category,
        durationSec: form.durationSec,
        price: form.price,
        originalPrice: form.originalPrice,
        soldCount: Math.max(0, Math.round(Number(form.soldCount) || 0)),
        defaultQuota: form.defaultQuota,
        previewVideo: form.previewVideo.trim(),
        posterImage: form.posterImage.trim(),
        defaultAudio: form.defaultAudio.trim(),
        defaultAudioTitle: form.defaultAudioTitle.trim(),
        pills: form.pillsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        comingSoon: form.comingSoon,
        hasStickerAI: form.hasStickerAI,
        dualAspect: form.dualAspect,
      });
      setPresets(res.presets);
      if (res.soldBreakdown) setSoldBreakdown(res.soldBreakdown);
      onCatalogUpdated?.(res.presets);
      onRefreshGlobal();
      setForm(offerToFormState(res.preset));
      onShowToast(`Preset "${res.preset.name}" berhasil disimpan & tayang!`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menyimpan preset.');
    } finally {
      setSavingPreset(false);
    }
  };

  const handleDeleteOrResetPreset = async (offer: TemplateOffer) => {
    if (!window.confirm(`Hapus preset "${offer.name}" dari toko?`)) return;
    try {
      const res = await api.admin.deletePreset(offer.slug);
      setPresets(res.presets);
      if (res.soldBreakdown) setSoldBreakdown(res.soldBreakdown);
      onCatalogUpdated?.(res.presets);
      onRefreshGlobal();
      if (form.slug === offer.slug) {
        setForm(EMPTY_PRESET_FORM);
      }
      onShowToast(`Preset "${offer.name}" berhasil dihapus dari toko.`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menghapus preset.');
    }
  };

  const handleRestoreDefaults = async () => {
    try {
      const res = await api.admin.restoreDefaultPresets();
      setPresets(res.presets);
      if (res.soldBreakdown) setSoldBreakdown(res.soldBreakdown);
      onCatalogUpdated?.(res.presets);
      onRefreshGlobal();
      onShowToast('Preset bawaan yang terhapus berhasil dipulihkan!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal memulihkan preset bawaan.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      <div className="module-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#FF4D00]">
            <Shield className="h-3.5 w-3.5" />
            <span>MOD-ADM // CONSOLE PENGELOLA NISHIRO STUDIO</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
            Admin Studio & Upload Preset
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#b4b4ab] bg-[#DCDCD4] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#18191B] text-[#C9D6C5]'
                  : 'text-[#585A60] hover:text-[#18191B]'
              }`}
            >
              Ringkasan & Order
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-[#FF4D00] text-white'
                  : 'text-[#585A60] hover:text-[#18191B]'
              }`}
            >
              Kelola & Upload Preset ({presets.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void fetchOverview()}
            className="keycap px-4 py-2 text-xs font-bold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="module-panel p-6 border-[#FF4D00] text-sm font-semibold text-[#AD3200]">
          {error}
        </div>
      )}

      {data && activeTab === 'overview' && (
        <>
          {/* KPI LCDs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'TOTAL OMZET', val: formatRupiah(data.kpis.totalRevenue) },
              { label: 'TRANSAKSI LUNAS', val: `${data.kpis.paidTransactions} ORDER` },
              { label: 'KOLEKSI AKTIF USER', val: `${data.kpis.totalOwnedOrders} PRESET` },
              { label: 'MP4 SELESAI DIRENDER', val: `${data.kpis.completedRenders} VIDEO` },
            ].map((kpi, idx) => (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, ...CARD_SPRING }}
                whileHover={{ y: -2 }}
                className="module-panel p-4 space-y-1.5"
              >
                <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">{kpi.label}</span>
                <div className="lcd-screen px-3 py-2 font-mono-tech text-lg font-bold">{kpi.val}</div>
              </motion.div>
            ))}
          </div>

          {/* Engine Diagnostics */}
          <div className="module-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#18191B]">
                <Cpu className="h-4 w-4 text-[#FF4D00]" />
                <span>DIAGNOSTIK ENGINE SERVER</span>
              </div>

              <button
                type="button"
                disabled={buildingBundle}
                onClick={handleBuildBundle}
                className="keycap-dark px-3.5 py-2 text-xs font-bold"
              >
                <Wrench className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>{buildingBundle ? 'Building Bundle...' : 'Build Remotion Bundle'}</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 font-mono-tech text-xs">
              <div className="module-well p-3">
                <span className="block text-[10px] text-[#7E8087]">DATABASE & STORAGE</span>
                <span className="font-bold text-[#007E43]">
                  {data.health.supabaseConfigured ? 'Supabase Permanen ✓' : `SQLite Lokal (${data.health.db})`}
                </span>
              </div>
              <div className="module-well p-3">
                <span className="block text-[10px] text-[#7E8087]">RENDER ENGINE</span>
                <span className="font-bold text-[#18191B]">
                  {data.health.renderEngine === 'github_actions' ? 'GITHUB ACTIONS' : 'LOCAL'} ·{' '}
                  {data.health.remotionAvailable ? 'Remotion ✓' : 'Remotion Cloud/N/A'} ·{' '}
                  {data.health.ffmpegAvailable ? 'FFmpeg ✓' : 'No FFmpeg'}
                </span>
              </div>
              <div className="module-well p-3">
                <span className="block text-[10px] text-[#7E8087]">QRIS & PAYMENT GATEWAY</span>
                <span className="font-bold uppercase text-[#007E43]">
                  {data.health.paymentProvider} · {data.health.qrisMerchantName || 'Sandbox'}
                </span>
                {data.health.qrisNmid && (
                  <span className="mt-0.5 block text-[10px] text-[#585A60]">
                    NMID: {data.health.qrisNmid}
                  </span>
                )}
              </div>
              <div className="module-well p-3">
                <span className="block text-[10px] text-[#7E8087]">GOOGLE LOGIN & TELEGRAM</span>
                <span className="font-bold text-[#18191B]">
                  Google:{' '}
                  <span className={data.health.googleAuthConfigured ? 'text-[#007E43]' : 'text-[#585A60]'}>
                    {data.health.googleAuthConfigured ? 'Aktif ✓' : 'Belum Diset'}
                  </span>
                </span>
                <span className="mt-0.5 block text-[10px] text-[#585A60]">
                  Telegram: {data.health.telegramConfigured ? 'Aktif ✓' : 'Opsional (Belum Diset)'}
                </span>
              </div>
            </div>
          </div>

          {/* Render Jobs */}
          <div className="module-panel p-5 space-y-3">
            <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#18191B]">
              <HardDrive className="h-4 w-4 text-[#2E6BE6]" />
              <span>ANTREAN & RIWAYAT RENDER WORKER ({data.renderJobs.length})</span>
            </div>

            {data.renderJobs.length === 0 ? (
              <div className="module-well p-4 text-xs text-[#585A60]">Belum ada job render.</div>
            ) : (
              <div className="space-y-2">
                {data.renderJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech font-bold text-[#18191B]">{job.id}</span>
                        <span className="rounded bg-[#18191B] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#C9D6C5]">
                          {job.engine?.toUpperCase()}
                        </span>
                        <span className="font-bold text-[#FF4D00] uppercase">{job.status}</span>
                      </div>
                      <p className="text-[#585A60]">
                        {job.presetName} · {job.resolution} · User: {job.userEmail}
                      </p>
                      <p className="font-mono-tech text-[10px] text-[#7E8087]">
                        {job.stage} ({job.progress ?? 0}%)
                      </p>
                    </div>

                    {job.status === 'completed' && job.downloadUrl && (
                      <a
                        href={job.downloadUrl}
                        className="keycap-dark px-3 py-1.5 text-xs font-bold"
                      >
                        <Download className="h-3.5 w-3.5 text-[#00A859]" />
                        <span>MP4</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Transactions & Owned Orders */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="module-panel p-5 space-y-3">
              <p className="font-mono-tech text-xs font-bold text-[#18191B]">
                TRANSAKSI QRIS & KLAIM RRN ({data.transactions.length})
              </p>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {data.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-mono-tech font-bold text-[#18191B]">{tx.code}</p>
                      <p className="text-[#585A60]">
                        {tx.userName} ({tx.userEmail}) — {formatRupiah(tx.totalPaid)}
                      </p>
                      {tx.rrnClaim && (
                        <p className="mt-1 font-mono-tech text-[11px] font-bold text-[#2E6BE6]">
                          Klaim RRN: {tx.rrnClaim}
                        </p>
                      )}
                    </div>

                    {tx.status === 'LUNAS' ? (
                      <span className="rounded bg-[#00A859]/15 px-2.5 py-1 font-mono-tech text-[11px] font-bold text-[#007E43]">
                        LUNAS
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApproveTx(tx.id)}
                        className="keycap-primary px-3 py-1.5 text-xs font-bold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Setujui & Buka Akses</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="module-panel p-5 space-y-3">
              <p className="font-mono-tech text-xs font-bold text-[#18191B]">
                ORDER PELANGGAN & KUOTA RENDER ({data.ownedOrders.length})
              </p>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {data.ownedOrders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-mono-tech font-bold text-[#18191B]">
                        {ord.orderId} · {ord.slug}
                      </p>
                      <p className="text-[#585A60]">
                        {ord.userName} ({ord.userEmail})
                      </p>
                      <p className="font-mono-tech text-[11px] font-bold text-[#007E43]">
                        Sisa Kuota: {ord.remainingQuota} / {ord.totalQuota}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGrantQuota(ord.orderId)}
                      className="keycap px-3 py-1.5 text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
                      <span>+5 Kuota</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {data && activeTab === 'presets' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Preset List (including Video #1) */}
          <div className="lg:col-span-5 module-panel p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono-tech text-[11px] font-bold uppercase text-[#585A60]">
                  DAFTAR PRESET KATALOG ({presets.length})
                </p>
                <span
                  className={`mt-1 inline-block rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                    storageMode === 'supabase'
                      ? 'bg-[#00A859]/15 text-[#007E43]'
                      : 'bg-[#FF4D00]/10 text-[#AD3200]'
                  }`}
                >
                  {storageMode === 'supabase'
                    ? 'Storage: Supabase Permanen ✓'
                    : 'Mode Sementara (Pasang Supabase untuk permanen)'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleRestoreDefaults()}
                  className="keycap px-2.5 py-1.5 text-[11px] font-bold"
                  title="Pulihkan preset bawaan yang sempat dihapus"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Pulihkan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setForm(EMPTY_PRESET_FORM)}
                  className="keycap-primary px-3 py-1.5 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Preset Baru</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {presets.map((item, idx) => (
                <div
                  key={item.slug}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${
                    form.slug === item.slug
                      ? 'border-[#FF4D00] bg-white shadow'
                      : 'border-[#C6C6BE] bg-[#FAF9F5]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.posterImage}
                      alt={item.name}
                      className="h-14 w-11 shrink-0 rounded-lg border border-[#262A24] object-cover bg-[#18191B]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                          {item.code}
                        </span>
                        {idx === 0 && (
                          <span className="rounded bg-[#FF4D00]/15 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#FF4D00]">
                            VIDEO #1
                          </span>
                        )}
                        {item.comingSoon && (
                          <span className="rounded bg-[#DCDCD4] px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#585A60]">
                            SEGERA
                          </span>
                        )}
                      </div>
                      <p className="font-display font-bold text-[#18191B] truncate">{item.name}</p>
                      <p className="font-mono-tech text-[11px] font-semibold text-[#007E43]">
                        {formatRupiah(item.price)} · {item.aspectLabel} ·{' '}
                        <span className="text-[#585A60]">
                          {soldBreakdown[item.slug]?.total ?? item.soldCount} Terjual
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setForm(offerToFormState(item))}
                      className="keycap px-2.5 py-1.5 text-[11px] font-bold"
                      title="Edit / Ganti Video Preset"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteOrResetPreset(item)}
                      className="keycap px-2 py-1.5 text-[11px] text-[#AD3200]"
                      title="Hapus Preset dari Toko"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Upload & Edit Preset Form */}
          <form onSubmit={handleSavePreset} className="lg:col-span-7 module-panel p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6C6BE] pb-3">
              <div>
                <span className="font-mono-tech text-[10px] font-bold text-[#FF4D00]">
                  {form.slug ? `EDIT PRESET // ${form.slug}` : 'TAMBAH PRESET BARU'}
                </span>
                <h2 className="font-display text-lg font-bold text-[#18191B]">
                  Upload Video & Atur Detail Preset
                </h2>
              </div>
              {form.slug && (
                <button
                  type="button"
                  onClick={() => setForm(EMPTY_PRESET_FORM)}
                  className="keycap px-3 py-1.5 text-xs font-semibold"
                >
                  Buat Baru
                </button>
              )}
            </div>

            {/* Live Media Uploaders */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="module-well p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold text-[#18191B]">
                    <Film className="h-3.5 w-3.5 text-[#FF4D00]" />
                    <span>VIDEO PREVIEW (.MP4)</span>
                  </span>
                  <label className="keycap-dark px-2.5 py-1 text-[10px] font-bold cursor-pointer">
                    <Upload className="h-3 w-3 text-[#FF4D00]" />
                    <span>{uploadingField === 'video' ? 'Mengunggah...' : 'Upload MP4'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadMedia('video', file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {form.previewVideo && (
                  <video
                    src={form.previewVideo}
                    poster={form.posterImage}
                    muted
                    controls
                    playsInline
                    className="h-36 w-full rounded-lg border border-[#262A24] bg-black object-contain"
                  />
                )}
                <input
                  type="text"
                  value={form.previewVideo}
                  onChange={(e) => setForm((p) => ({ ...p, previewVideo: e.target.value }))}
                  placeholder="/previews/video.mp4 atau https://..."
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-1.5 font-mono-tech text-[11px] focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div className="module-well p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold text-[#18191B]">
                    <ImageIcon className="h-3.5 w-3.5 text-[#2E6BE6]" />
                    <span>THUMBNAIL (.JPG / .PNG)</span>
                  </span>
                  <label className="keycap px-2.5 py-1 text-[10px] font-bold cursor-pointer">
                    <Upload className="h-3 w-3 text-[#2E6BE6]" />
                    <span>{uploadingField === 'poster' ? 'Mengunggah...' : 'Upload Gambar'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadMedia('poster', file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {form.posterImage && (
                  <img
                    src={form.posterImage}
                    alt="Thumbnail Preview"
                    className="h-36 w-full rounded-lg border border-[#262A24] bg-[#18191B] object-cover"
                  />
                )}
                <input
                  type="text"
                  value={form.posterImage}
                  onChange={(e) => setForm((p) => ({ ...p, posterImage: e.target.value }))}
                  placeholder="/previews/poster.jpg atau https://..."
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-1.5 font-mono-tech text-[11px] focus:border-[#FF4D00] focus:outline-none"
                />
              </div>
            </div>

            {/* Metadata Fields */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Nama Preset
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Contoh: Teh Hijau Lyric Edit"
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Kode Modul & Slug
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="MOD-01"
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="otomatis-dari-nama"
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Tagline / Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Harga Jual (Rp) & Harga Coret
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={form.originalPrice}
                    onChange={(e) => setForm((p) => ({ ...p, originalPrice: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Rasio Video, Durasi (dtk) & Kuota
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={form.aspectRatio}
                    onChange={(e) => {
                      const ratio = e.target.value as AspectRatioKey;
                      setForm((p) => ({
                        ...p,
                        aspectRatio: ratio,
                        aspectLabel:
                          ratio === '4:5'
                            ? '4:5 Feed'
                            : ratio === '16:9'
                              ? '16:9 Landscape'
                              : '9:16 TikTok',
                      }));
                    }}
                    className="rounded-lg border border-[#b4b4ab] bg-white px-2 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
                  >
                    <option value="9:16">9:16 TikTok</option>
                    <option value="4:5">4:5 Feed</option>
                    <option value="16:9">16:9 Wide</option>
                  </select>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={form.durationSec}
                    onChange={(e) => setForm((p) => ({ ...p, durationSec: Number(e.target.value) }))}
                    className="rounded-lg border border-[#b4b4ab] bg-white px-2 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.defaultQuota}
                    onChange={(e) => setForm((p) => ({ ...p, defaultQuota: Number(e.target.value) }))}
                    className="rounded-lg border border-[#b4b4ab] bg-white px-2 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 module-well p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-mono-tech text-[10px] font-bold uppercase text-[#18191B]">
                    Jumlah Terjual (Real-Time + Manual Admin)
                  </label>
                  <span className="rounded bg-[#18191B] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#C9D6C5]">
                    TAMPIL DI TOKO:{' '}
                    {(Math.max(0, Math.round(Number(form.soldCount) || 0))) +
                      (form.slug ? soldBreakdown[form.slug]?.real ?? 0 : 0)}{' '}
                    TERJUAL
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.soldCount}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        soldCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-28 rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-1.5 font-mono-tech text-xs font-bold focus:border-[#FF4D00] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, soldCount: 0 }))}
                    className="keycap px-2.5 py-1.5 font-mono-tech text-[10px] font-bold"
                  >
                    Reset Awal ke 0
                  </button>
                  <span className="text-[11px] text-[#585A60]">
                    Angka awal/manual ({Math.max(0, Math.round(Number(form.soldCount) || 0))}) +
                    pembeli web LUNAS (
                    <strong>+{form.slug ? soldBreakdown[form.slug]?.real ?? 0 : 0}</strong>) — naik
                    otomatis setiap ada pembelian LUNAS.
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Fitur / Pills (1 baris per label)
                </label>
                <textarea
                  rows={2}
                  value={form.pillsText}
                  onChange={(e) => setForm((p) => ({ ...p, pillsText: e.target.value }))}
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#18191B]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.comingSoon}
                  onChange={(e) => setForm((p) => ({ ...p, comingSoon: e.target.checked }))}
                />
                <span>Tandai Segera Hadir (Belum bisa dibeli)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hasStickerAI}
                  onChange={(e) => setForm((p) => ({ ...p, hasStickerAI: e.target.checked }))}
                />
                <span>Fitur Stiker AI</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingPreset || uploadingField !== null}
              className="keycap-primary w-full py-3 text-xs font-bold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{savingPreset ? 'Menyimpan Preset...' : 'Simpan & Tayangkan Preset ✓'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
