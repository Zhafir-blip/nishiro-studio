import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CARD_SPRING, HARDWARE_SPRING } from '../components/ui/MotionPrimitives';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  Edit3,
  Eye,
  Film,
  HardDrive,
  Image as ImageIcon,
  Megaphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  applyStoreSettings,
  DEFAULT_STORE_SETTINGS,
  formatRupiah,
  type AnnouncementMode,
  type AnnouncementTone,
  type StoreSettings,
} from '../config/brand';
import { AnnouncementPopup } from '../components/ui/AnnouncementOverlay';
import { api, type AdminOverviewResponse, type SoldBreakdownMap } from '../services/api';
import type { AspectRatioKey, ProductType, TemplateOffer } from '../types/preset';

interface AdminViewProps {
  onShowToast: (msg: string) => void;
  onRefreshGlobal: () => void;
  onCatalogUpdated?: (presets: TemplateOffer[]) => void;
  onSettingsUpdated?: (settings: StoreSettings) => void;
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
  productType: ProductType;
  downloadUrl: string;
  downloadInstructions: string;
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
  productType: 'cloud_editor',
  downloadUrl: '',
  downloadInstructions: '',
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
    productType: offer.productType === 'digital_file' ? 'digital_file' : 'cloud_editor',
    downloadUrl: offer.downloadUrl ?? '',
    downloadInstructions: offer.downloadInstructions ?? '',
  };
}

export const AdminView: React.FC<AdminViewProps> = ({
  onShowToast,
  onRefreshGlobal,
  onCatalogUpdated,
  onSettingsUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'presets' | 'settings'>('overview');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [presets, setPresets] = useState<TemplateOffer[]>([]);
  const [soldBreakdown, setSoldBreakdown] = useState<SoldBreakdownMap>({});
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [buildingBundle, setBuildingBundle] = useState(false);
  const [savingPreset, setSavingPreset] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingField, setUploadingField] = useState<'video' | 'poster' | 'digital' | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<PresetFormState>(EMPTY_PRESET_FORM);
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetModalMode, setPresetModalMode] = useState<'create' | 'edit'>('create');
  const [formError, setFormError] = useState('');
  const [presetSearch, setPresetSearch] = useState('');
  const [txFilter, setTxFilter] = useState<'all' | 'pending' | 'lunas'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [highlightSlug, setHighlightSlug] = useState<string | null>(null);
  const [storeForm, setStoreForm] = useState<StoreSettings>(() => ({ ...DEFAULT_STORE_SETTINGS }));
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const openCreatePresetModal = () => {
    const nextNum = String(presets.length + 1).padStart(2, '0');
    setPresetModalMode('create');
    setFormError('');
    setForm({
      ...EMPTY_PRESET_FORM,
      code: `MOD-${nextNum}`,
    });
    setPresetModalOpen(true);
    window.setTimeout(() => nameInputRef.current?.focus(), 80);
  };

  const openEditPresetModal = (offer: TemplateOffer) => {
    setPresetModalMode('edit');
    setFormError('');
    setForm(offerToFormState(offer));
    setPresetModalOpen(true);
  };

  const closePresetModal = () => {
    if (savingPreset || uploadingField !== null) return;
    setPresetModalOpen(false);
    setFormError('');
  };

  useEffect(() => {
    if (!presetModalOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !savingPreset && uploadingField === null) {
        setPresetModalOpen(false);
        setFormError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presetModalOpen, savingPreset, uploadingField]);

  const fetchOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, presetsRes, settingsRes] = await Promise.all([
        api.admin.overview(),
        api.admin.presets(),
        api.admin.getSettings().catch(() => null),
      ]);
      setData(overviewRes);
      setPresets(presetsRes.presets);
      if (presetsRes.soldBreakdown) setSoldBreakdown(presetsRes.soldBreakdown);
      setStorageMode(presetsRes.storageMode);
      if (settingsRes?.settings) {
        const merged = { ...DEFAULT_STORE_SETTINGS, ...settingsRes.settings };
        setStoreForm(merged);
        applyStoreSettings(merged);
        onSettingsUpdated?.(merged);
      }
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

  const handleDeleteTx = async (txId: string, code: string) => {
    if (!window.confirm(`Hapus transaksi "${code}" dari riwayat?`)) return;
    try {
      await api.admin.deleteTx(txId);
      onShowToast(`Transaksi ${code} dihapus.`);
      await fetchOverview();
      onRefreshGlobal();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menghapus transaksi');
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

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm(`Hapus order "${orderId}" (misal order tes Admin)?`)) return;
    try {
      await api.admin.deleteOrder(orderId);
      onShowToast(`Order ${orderId} berhasil dihapus.`);
      await fetchOverview();
      onRefreshGlobal();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menghapus order');
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.admin.saveSettings(storeForm);
      const merged = { ...DEFAULT_STORE_SETTINGS, ...res.settings };
      setStoreForm(merged);
      applyStoreSettings(merged);
      onSettingsUpdated?.(merged);
      onRefreshGlobal();
      onShowToast('Pengaturan toko & pemberitahuan berhasil disimpan permanen!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan toko.');
    } finally {
      setSavingSettings(false);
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

  const handleUploadMedia = async (field: 'video' | 'poster' | 'digital', file: File) => {
    setUploadingField(field);
    setFormError('');
    try {
      const uploaded = await api.admin.uploadPresetMedia(file);
      setForm((prev) => ({
        ...prev,
        ...(field === 'video'
          ? { previewVideo: uploaded.url }
          : field === 'poster'
            ? { posterImage: uploaded.url }
            : { downloadUrl: uploaded.url }),
      }));
      const label =
        field === 'video'
          ? 'Video preview'
          : field === 'poster'
            ? 'Thumbnail'
            : 'File preset digital';
      onShowToast(
        `${label} berhasil diupload (${
          uploaded.storage === 'supabase' ? 'Supabase' : 'Server Lokal'
        })!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah file preset.';
      setFormError(msg);
      onShowToast(msg);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = form.name.trim();
    const numericPrice = Math.round(Number(form.price) || 0);
    const numericOriginalPrice = Math.round(Number(form.originalPrice) || 0);
    const numericDuration = Number(form.durationSec);
    const numericQuota = Math.round(Number(form.defaultQuota) || 3);

    if (!cleanName) {
      setFormError('Nama preset wajib diisi dulu ya.');
      nameInputRef.current?.focus();
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 1000) {
      setFormError('Harga jual minimal Rp 1.000 (bebas angka berapa pun, tidak harus kelipatan 500).');
      return;
    }
    if (!Number.isFinite(numericDuration) || numericDuration < 5 || numericDuration > 180) {
      setFormError('Durasi video harus antara 5 sampai 180 detik.');
      return;
    }
    if (form.productType === 'digital_file' && !form.downloadUrl.trim()) {
      setFormError('Untuk tipe Preset File / Link Digital, wajib isi link atau upload file preset dulu.');
      return;
    }

    setSavingPreset(true);
    try {
      const res = await api.admin.savePreset({
        slug: form.slug.trim() || undefined,
        code: form.code.trim() || 'MOD-NEW',
        name: cleanName,
        tagline: form.tagline.trim(),
        aspectRatio: form.aspectRatio,
        aspectLabel: form.aspectLabel.trim(),
        category: form.category,
        durationSec: numericDuration,
        price: numericPrice,
        originalPrice: numericOriginalPrice > numericPrice ? numericOriginalPrice : numericPrice,
        soldCount: Math.max(0, Math.round(Number(form.soldCount) || 0)),
        defaultQuota: form.productType === 'digital_file' ? 1 : Math.max(1, Math.min(20, numericQuota)),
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
        productType: form.productType,
        downloadUrl: form.downloadUrl.trim(),
        downloadInstructions: form.downloadInstructions.trim(),
      });
      setPresets(res.presets);
      if (res.soldBreakdown) setSoldBreakdown(res.soldBreakdown);
      onCatalogUpdated?.(res.presets);
      onRefreshGlobal();
      setPresetModalOpen(false);
      setFormError('');
      setHighlightSlug(res.preset.slug);
      window.setTimeout(() => {
        setHighlightSlug((curr) => (curr === res.preset.slug ? null : curr));
      }, 3200);
      onShowToast(
        presetModalMode === 'create'
          ? `Preset baru "${res.preset.name}" berhasil ditambahkan & tayang!`
          : `Perubahan preset "${res.preset.name}" berhasil disimpan!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan preset.';
      setFormError(msg);
      onShowToast(msg);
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
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#18191B] text-[#C9D6C5]'
                  : 'text-[#585A60] hover:text-[#18191B]'
              }`}
            >
              Pengaturan Toko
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

              {data.health.renderEngine !== 'github_actions' && (
                <button
                  type="button"
                  disabled={buildingBundle}
                  onClick={handleBuildBundle}
                  className="keycap-dark px-3.5 py-2 text-xs font-bold"
                >
                  <Wrench className="h-3.5 w-3.5 text-[#FF4D00]" />
                  <span>{buildingBundle ? 'Building Bundle...' : 'Build Remotion Bundle'}</span>
                </button>
              )}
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
            {(() => {
              const pendingCount = data.transactions.filter((t) => t.status === 'PENDING').length;
              const q = txSearch.trim().toLowerCase();
              const filteredTxs = data.transactions.filter((tx) => {
                if (txFilter === 'pending' && tx.status !== 'PENDING') return false;
                if (txFilter === 'lunas' && tx.status !== 'LUNAS') return false;
                if (
                  q &&
                  !tx.code.toLowerCase().includes(q) &&
                  !tx.userEmail.toLowerCase().includes(q) &&
                  !tx.userName.toLowerCase().includes(q) &&
                  !(tx.rrnClaim || '').toLowerCase().includes(q)
                ) {
                  return false;
                }
                return true;
              });

              return (
                <div className="module-panel p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono-tech text-xs font-bold text-[#18191B]">
                      TRANSAKSI QRIS &amp; KLAIM RRN ({filteredTxs.length})
                    </p>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'all', label: 'Semua' },
                          { id: 'pending', label: `Pending (${pendingCount})` },
                          { id: 'lunas', label: 'Lunas' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setTxFilter(tab.id)}
                          className={`rounded-md px-2 py-1 font-mono-tech text-[10px] font-bold cursor-pointer ${
                            txFilter === tab.id
                              ? tab.id === 'pending' && pendingCount > 0
                                ? 'bg-[#FF4D00] text-white'
                                : 'bg-[#18191B] text-[#C9D6C5]'
                              : 'bg-[#ECECE6] text-[#585A60] hover:text-[#18191B]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E8087]" />
                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Cari kode invoice, email, atau nomor RRN..."
                      className="w-full rounded-lg border border-[#b4b4ab] bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#FF4D00] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {filteredTxs.length === 0 ? (
                      <div className="module-well p-4 text-center text-xs text-[#585A60]">
                        Belum ada transaksi pada filter ini.
                      </div>
                    ) : (
                      filteredTxs.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 text-xs"
                        >
                          <div className="min-w-0">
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

                          <div className="flex items-center gap-1.5">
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
                                <span>Setujui &amp; Buka Akses</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteTx(tx.id, tx.code)}
                              className="keycap px-2 py-1.5 text-[#AD3200]"
                              title="Hapus transaksi (bersihkan data tes)"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="module-panel p-5 space-y-3">
              <p className="font-mono-tech text-xs font-bold text-[#18191B]">
                ORDER PELANGGAN &amp; KUOTA RENDER ({data.ownedOrders.length})
              </p>
              <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                {data.ownedOrders.length === 0 ? (
                  <div className="module-well p-4 text-center text-xs text-[#585A60]">
                    Belum ada order aktif.
                  </div>
                ) : (
                  data.ownedOrders.map((ord) => (
                    <div
                      key={ord.orderId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-mono-tech font-bold text-[#18191B]">
                            {ord.orderId} · {ord.slug}
                          </p>
                          {ord.orderId.startsWith('ORD-ADM-') && (
                            <span className="rounded bg-[#2E6BE6]/15 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#1F4FB2]">
                              TES ADMIN
                            </span>
                          )}
                        </div>
                        <p className="text-[#585A60]">
                          {ord.userName} ({ord.userEmail})
                        </p>
                        <p className="font-mono-tech text-[11px] font-bold text-[#007E43]">
                          Sisa Kuota: {ord.remainingQuota} / {ord.totalQuota}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleGrantQuota(ord.orderId)}
                          className="keycap px-3 py-1.5 text-xs font-bold"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>+5 Kuota</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteOrder(ord.orderId)}
                          className="keycap px-2 py-1.5 text-[#AD3200]"
                          title="Hapus order (bersihkan order tes)"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {data && activeTab === 'presets' && (() => {
        const q = presetSearch.trim().toLowerCase();
        const filteredPresets = q
          ? presets.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                item.slug.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q)
            )
          : presets;

        return (
          <div className="module-panel p-5 sm:p-6 space-y-5">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6C6BE] pb-4">
              <div>
                <p className="font-mono-tech text-[11px] font-bold uppercase text-[#585A60]">
                  DAFTAR PRESET KATALOG ({presets.length})
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                      storageMode === 'supabase'
                        ? 'bg-[#00A859]/15 text-[#007E43]'
                        : 'bg-[#FF4D00]/10 text-[#AD3200]'
                    }`}
                  >
                    {storageMode === 'supabase'
                      ? 'Storage: Supabase Permanen ✓'
                      : 'Mode Sementara (Pasang Supabase untuk permanen)'}
                  </span>
                  <span className="text-[11px] text-[#585A60]">
                    Klik <strong>+ Tambah Preset Baru</strong> untuk membuka form preset baru.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E8087]" />
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder="Cari preset..."
                    className="w-44 sm:w-52 rounded-lg border border-[#b4b4ab] bg-white pl-8 pr-3 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleRestoreDefaults()}
                  className="keycap px-3 py-2 text-xs font-bold"
                  title="Pulihkan preset bawaan yang sempat dihapus"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Pulihkan Bawaan</span>
                </button>
                <button
                  type="button"
                  onClick={openCreatePresetModal}
                  className="keycap-primary px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Preset Baru</span>
                </button>
              </div>
            </div>

            {/* Preset Cards Grid */}
            {filteredPresets.length === 0 ? (
              <div className="module-well p-8 text-center space-y-3">
                <p className="font-display text-base font-bold text-[#18191B]">
                  {q ? `Tidak ada preset yang cocok dengan "${presetSearch}"` : 'Belum ada preset di katalog'}
                </p>
                <p className="text-xs text-[#585A60]">
                  {q
                    ? 'Coba kata kunci lain atau hapus pencarian.'
                    : 'Mulai dengan menambahkan preset video pertama kamu.'}
                </p>
                <div className="flex justify-center gap-2 pt-1">
                  {q && (
                    <button
                      type="button"
                      onClick={() => setPresetSearch('')}
                      className="keycap px-4 py-2 text-xs font-bold"
                    >
                      Reset Pencarian
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreatePresetModal}
                    className="keycap-primary px-5 py-2.5 text-xs font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah Preset Baru</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPresets.map((item) => {
                  const globalIdx = presets.findIndex((p) => p.slug === item.slug);
                  const breakdown = soldBreakdown[item.slug];
                  const totalSold = breakdown?.total ?? item.soldCount;
                  const isHighlighted = highlightSlug === item.slug;

                  return (
                    <div
                      key={item.slug}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all ${
                        isHighlighted
                          ? 'border-[#00A859] bg-[#00A859]/5 ring-2 ring-[#00A859]/30 shadow-md'
                          : 'border-[#C6C6BE] bg-[#FAF9F5] hover:border-[#9f9f96]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <img
                          src={item.posterImage}
                          alt={item.name}
                          className="h-20 w-16 shrink-0 rounded-xl border border-[#262A24] object-cover bg-[#18191B]"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                              {item.code}
                            </span>
                            {globalIdx === 0 && (
                              <span className="rounded bg-[#FF4D00]/15 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#FF4D00]">
                                VIDEO #1
                              </span>
                            )}
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${
                                item.productType === 'digital_file'
                                  ? 'bg-[#2E6BE6]/15 text-[#1F4FB2]'
                                  : 'bg-[#18191B] text-[#C9D6C5]'
                              }`}
                            >
                              {item.productType === 'digital_file' ? 'FILE DIGITAL' : 'CLOUD MP4'}
                            </span>
                            {item.comingSoon && (
                              <span className="rounded bg-[#DCDCD4] px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#585A60]">
                                SEGERA
                              </span>
                            )}
                            {isHighlighted && (
                              <span className="rounded bg-[#00A859] px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-white">
                                BARU DISIMPAN ✓
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#18191B] leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-[#585A60] line-clamp-2">{item.tagline}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCDCD4] pt-3">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-display text-sm font-bold text-[#007E43]">
                              {formatRupiah(item.price)}
                            </span>
                            {item.originalPrice > item.price && (
                              <span className="font-mono-tech text-[10px] line-through text-[#7E8087]">
                                {formatRupiah(item.originalPrice)}
                              </span>
                            )}
                          </div>
                          <p className="font-mono-tech text-[10px] text-[#585A60]">
                            {item.aspectLabel} · {item.durationSec}s · <strong>{totalSold} Terjual</strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditPresetModal(item)}
                            className="keycap px-3 py-1.5 text-xs font-bold"
                            title="Edit / Ganti Video Preset"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteOrResetPreset(item)}
                            className="keycap px-2.5 py-1.5 text-xs text-[#AD3200]"
                            title="Hapus Preset dari Toko"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {data && activeTab === 'settings' && (
        <form onSubmit={handleSaveStoreSettings} className="space-y-6 max-w-4xl">
          {/* Announcement Banner & Welcome Popup Settings */}
          <div className="module-panel p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6C6BE] pb-3.5">
              <div>
                <div className="flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase text-[#FF4D00]">
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>BANNER &amp; POPUP PEMBERITAHUAN MASUK</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#18191B]">
                  Pengumuman Pengunjung (Bisa ON/OFF &amp; Edit Kapan Saja)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewNoticeOpen(true)}
                  className="keycap px-3 py-2 text-xs font-bold"
                >
                  <Eye className="h-3.5 w-3.5 text-[#2E6BE6]" />
                  <span>Tes Pratinjau Popup</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setStoreForm((p) => ({ ...p, announcementEnabled: !p.announcementEnabled }))
                  }
                  className={`rounded-lg px-3.5 py-2 font-mono-tech text-xs font-bold cursor-pointer transition ${
                    storeForm.announcementEnabled
                      ? 'bg-[#00A859] text-white shadow'
                      : 'bg-[#DCDCD4] text-[#585A60] border border-[#b4b4ab]'
                  }`}
                >
                  {storeForm.announcementEnabled ? 'AKTIF (ON) ✓' : 'NONAKTIF (OFF)'}
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Mode Tampilan
                </label>
                <select
                  value={storeForm.announcementMode}
                  onChange={(e) =>
                    setStoreForm((p) => ({
                      ...p,
                      announcementMode: e.target.value as AnnouncementMode,
                    }))
                  }
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
                >
                  <option value="both">Banner Atas + Popup Masuk (Rekomendasi)</option>
                  <option value="banner">Banner Atas Saja</option>
                  <option value="popup">Popup Masuk Saja</option>
                </select>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Warna Tema Banner &amp; Popup
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'orange', label: 'Oranye', dot: 'bg-[#FF4D00]' },
                      { id: 'blue', label: 'Biru', dot: 'bg-[#2E6BE6]' },
                      { id: 'green', label: 'Hijau', dot: 'bg-[#00A859]' },
                      { id: 'red', label: 'Merah', dot: 'bg-[#D63329]' },
                    ] as { id: AnnouncementTone; label: string; dot: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStoreForm((p) => ({ ...p, announcementTone: t.id }))}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-bold cursor-pointer ${
                        storeForm.announcementTone === t.id
                          ? 'border-[#18191B] bg-[#18191B] text-[#F4F4F0]'
                          : 'border-[#b4b4ab] bg-white text-[#585A60] hover:text-[#18191B]'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Teks Banner Atas (1 baris singkat, bisa diklik user untuk buka detail)
                </label>
                <input
                  type="text"
                  value={storeForm.announcementBannerText}
                  onChange={(e) =>
                    setStoreForm((p) => ({ ...p, announcementBannerText: e.target.value }))
                  }
                  placeholder="🧡 Full server gratis! Maaf kalau render kadang antre..."
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-medium focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Judul Popup Pemberitahuan Masuk
                </label>
                <input
                  type="text"
                  value={storeForm.announcementPopupTitle}
                  onChange={(e) =>
                    setStoreForm((p) => ({ ...p, announcementPopupTitle: e.target.value }))
                  }
                  placeholder="Catatan Kecil Sebelum Mulai 🎬"
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Isi Pesan Popup (Tekan Enter untuk baris / paragraf baru)
                </label>
                <textarea
                  rows={4}
                  value={storeForm.announcementPopupBody}
                  onChange={(e) =>
                    setStoreForm((p) => ({ ...p, announcementPopupBody: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs leading-relaxed focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Teks Tombol Aksi Popup (Kosong = Tanpa Tombol)
                </label>
                <input
                  type="text"
                  value={storeForm.announcementCtaLabel}
                  onChange={(e) =>
                    setStoreForm((p) => ({ ...p, announcementCtaLabel: e.target.value }))
                  }
                  placeholder="Lihat Katalog Preset ↗"
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                  Link Tujuan Tombol (#katalog, #video/..., atau https://...)
                </label>
                <input
                  type="text"
                  value={storeForm.announcementCtaHref}
                  onChange={(e) =>
                    setStoreForm((p) => ({ ...p, announcementCtaHref: e.target.value }))
                  }
                  placeholder="#katalog"
                  className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#585A60]">
              Tips: Banner atas &amp; popup pemberitahuan akan muncul otomatis setiap pengunjung
              membuka atau me-refresh halaman (dan tetap bisa diklik kapan saja dari banner atas).
              Kalau ingin disembunyikan sementara, cukup ubah sakelar di kanan atas ke{' '}
              <strong>NONAKTIF (OFF)</strong> lalu simpan.
            </p>
          </div>

          {/* Store Identity, WA & Promo Settings */}
          <div className="module-panel p-5 sm:p-6 space-y-5">
            <div className="border-b border-[#C6C6BE] pb-3">
              <div className="flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase text-[#FF4D00]">
                <Settings className="h-3.5 w-3.5" />
                <span>PENGATURAN TOKO // TERSIMPAN PERMANEN DI SUPABASE</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#18191B]">
                Atur WhatsApp Admin, Kode Promo &amp; Identitas Toko
              </h2>
            </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                Nama Toko
              </label>
              <input
                type="text"
                value={storeForm.storeName}
                onChange={(e) => setStoreForm((p) => ({ ...p, storeName: e.target.value }))}
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                Nomor WhatsApp Admin (format 628...)
              </label>
              <input
                type="text"
                value={storeForm.whatsappNumber}
                onChange={(e) => setStoreForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                placeholder="6285188794067"
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 font-mono-tech text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
              />
              <p className="mt-1 font-mono-tech text-[10px] text-[#007E43]">
                Link aktif: wa.me/{storeForm.whatsappNumber.replace(/[^0-9]/g, '').replace(/^0/, '62')}
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                Tagline Toko
              </label>
              <input
                type="text"
                value={storeForm.tagline}
                onChange={(e) => setStoreForm((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                Pesan Otomatis Tombol Hubungi Admin (WA)
              </label>
              <textarea
                rows={2}
                value={storeForm.whatsappDefaultMessage}
                onChange={(e) =>
                  setStoreForm((p) => ({ ...p, whatsappDefaultMessage: e.target.value }))
                }
                className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 module-well p-4 space-y-3">
              <span className="block font-mono-tech text-[10px] font-bold uppercase text-[#18191B]">
                PENGATURAN KODE PROMO &amp; TOP-UP KUOTA RENDER
              </span>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-mono-tech text-[10px] text-[#585A60] mb-1">
                    Kode Promo (kosong = nonaktif)
                  </label>
                  <input
                    type="text"
                    value={storeForm.promoCode}
                    onChange={(e) =>
                      setStoreForm((p) => ({ ...p, promoCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="NISHIRO5K"
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs font-bold focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] text-[#585A60] mb-1">
                    Potongan Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={storeForm.promoDiscount}
                    onChange={(e) =>
                      setStoreForm((p) => ({ ...p, promoDiscount: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] text-[#585A60] mb-1">
                    Min. Belanja Promo (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={storeForm.promoMinSpend}
                    onChange={(e) =>
                      setStoreForm((p) => ({ ...p, promoMinSpend: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 pt-1">
                <div>
                  <label className="block font-mono-tech text-[10px] text-[#585A60] mb-1">
                    Jumlah Kuota per Top-Up
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    value={storeForm.topUpQuotaAmount}
                    onChange={(e) =>
                      setStoreForm((p) => ({
                        ...p,
                        topUpQuotaAmount: Math.max(1, Number(e.target.value) || 5),
                      }))
                    }
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] text-[#585A60] mb-1">
                    Harga Top-Up Kuota (Rp)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1}
                    value={storeForm.topUpQuotaPrice}
                    onChange={(e) =>
                      setStoreForm((p) => ({
                        ...p,
                        topUpQuotaPrice: Math.max(1000, Number(e.target.value) || 5000),
                      }))
                    }
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="keycap-primary px-6 py-3 text-xs font-bold"
            >
              <Save className="h-4 w-4" />
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Semua Pengaturan Toko ✓'}</span>
            </button>
          </div>

          <AnnouncementPopup
            settings={storeForm}
            open={previewNoticeOpen}
            onClose={() => setPreviewNoticeOpen(false)}
            onNavigate={() => setPreviewNoticeOpen(false)}
          />
        </form>
      )}

      {/* Dedicated Modal Popup for Adding / Editing Preset */}
      <AnimatePresence>
        {presetModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closePresetModal();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={HARDWARE_SPRING}
              className="module-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#C6C6BE] bg-[#DCDCD4] px-5 py-3.5">
                <div>
                  <span className="font-mono-tech text-[10px] font-bold uppercase text-[#FF4D00]">
                    {presetModalMode === 'edit'
                      ? `EDIT PRESET // ${form.slug}`
                      : 'FORM PRESET BARU'}
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#18191B]">
                    {presetModalMode === 'edit'
                      ? `Edit "${form.name || form.slug}"`
                      : 'Tambah Preset Baru ke Katalog'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closePresetModal}
                  disabled={savingPreset || uploadingField !== null}
                  className="rounded-lg p-1.5 text-[#585A60] hover:bg-[#C6C6BE] hover:text-[#18191B] cursor-pointer disabled:opacity-40"
                  title="Tutup Form"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                noValidate
                onSubmit={handleSavePreset}
                className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
              >
                {/* Product Type Selector */}
                <div className="module-well p-3.5 space-y-2.5">
                  <span className="block font-mono-tech text-[10px] font-bold uppercase text-[#18191B]">
                    TIPE PRODUK PRESET
                  </span>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setForm((p) => ({ ...p, productType: 'cloud_editor' }));
                      }}
                      className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                        form.productType === 'cloud_editor'
                          ? 'border-[#FF4D00] bg-white ring-2 ring-[#FF4D00]/20'
                          : 'border-[#C6C6BE] bg-[#FAF9F5] hover:border-[#9f9f96]'
                      }`}
                    >
                      <span className="block font-display text-xs font-bold text-[#18191B]">
                        Studio Editor Cloud MP4
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#585A60]">
                        Pembeli ganti foto/teks/lagu di web &amp; render MP4 di cloud.
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setForm((p) => ({ ...p, productType: 'digital_file' }));
                      }}
                      className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                        form.productType === 'digital_file'
                          ? 'border-[#2E6BE6] bg-white ring-2 ring-[#2E6BE6]/20'
                          : 'border-[#C6C6BE] bg-[#FAF9F5] hover:border-[#9f9f96]'
                      }`}
                    >
                      <span className="block font-display text-xs font-bold text-[#18191B]">
                        Preset File / Link Digital
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#585A60]">
                        Jual file XML AM, CapCut, AE, ZIP, atau link Drive (otomatis terbuka saat LUNAS).
                      </span>
                    </button>
                  </div>

                  {form.productType === 'digital_file' && (
                    <div className="mt-2 space-y-2.5 border-t border-[#C6C6BE] pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-mono-tech text-[10px] font-bold uppercase text-[#1F4FB2]">
                          Link / File Preset (Aman — Terbuka Khusus Pembeli LUNAS) *
                        </label>
                        <label className="keycap-dark px-2.5 py-1 text-[10px] font-bold cursor-pointer">
                          <Upload className="h-3 w-3 text-[#2E6BE6]" />
                          <span>
                            {uploadingField === 'digital' ? 'Mengunggah...' : 'Upload File Preset'}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleUploadMedia('digital', file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={form.downloadUrl}
                        onChange={(e) => {
                          setFormError('');
                          setForm((p) => ({ ...p, downloadUrl: e.target.value }));
                        }}
                        placeholder="https://drive.google.com/... atau upload file (.zip / .xml / .amproj)"
                        className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-[11px] focus:border-[#2E6BE6] focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={form.downloadInstructions}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, downloadInstructions: e.target.value }))
                        }
                        placeholder="Panduan untuk pembeli (opsional), misal: Import XML ke Alight Motion lalu ganti 3 foto..."
                        className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 text-xs focus:border-[#2E6BE6] focus:outline-none"
                      />
                    </div>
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
                      Nama Preset <span className="text-[#FF4D00]">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        setFormError('');
                        setForm((p) => ({ ...p, name: e.target.value }));
                      }}
                      placeholder="Contoh: Velocity Jedag Jedug 60FPS"
                      className="w-full rounded-lg border border-[#b4b4ab] bg-white px-3 py-2 text-xs font-semibold focus:border-[#FF4D00] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono-tech text-[10px] font-bold uppercase text-[#585A60] mb-1">
                      Kode Modul & Slug URL
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.code}
                        onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                        placeholder="MOD-02"
                        className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={form.slug}
                        readOnly={presetModalMode === 'edit'}
                        onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                        placeholder="otomatis-dari-nama"
                        className={`w-full rounded-lg border border-[#b4b4ab] px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none ${
                          presetModalMode === 'edit' ? 'bg-[#ECECE6] text-[#585A60]' : 'bg-white'
                        }`}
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
                      Harga Jual (Rp) & Harga Coret (0 = Tanpa Coret)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1000}
                        step={1}
                        value={form.price}
                        onChange={(e) => {
                          setFormError('');
                          setForm((p) => ({ ...p, price: Number(e.target.value) }));
                        }}
                        className="w-full rounded-lg border border-[#b4b4ab] bg-white px-2.5 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={form.originalPrice}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, originalPrice: Number(e.target.value) }))
                        }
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
                                  : ratio === '1:1'
                                    ? '1:1 Square'
                                    : '9:16 TikTok',
                          }));
                        }}
                        className="rounded-lg border border-[#b4b4ab] bg-white px-2 py-2 text-xs focus:border-[#FF4D00] focus:outline-none"
                      >
                        <option value="9:16">9:16 TikTok</option>
                        <option value="1:1">1:1 Square</option>
                        <option value="4:5">4:5 Feed</option>
                        <option value="16:9">16:9 Wide</option>
                      </select>
                      <input
                        type="number"
                        min={5}
                        max={180}
                        step="any"
                        value={form.durationSec}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, durationSec: Number(e.target.value) }))
                        }
                        className="rounded-lg border border-[#b4b4ab] bg-white px-2 py-2 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        step={1}
                        value={form.defaultQuota}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, defaultQuota: Number(e.target.value) }))
                        }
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
                        {Math.max(0, Math.round(Number(form.soldCount) || 0)) +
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
                        <strong>+{form.slug ? soldBreakdown[form.slug]?.real ?? 0 : 0}</strong>) —
                        naik otomatis setiap ada pembelian LUNAS.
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

                {formError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2.5 text-xs font-semibold text-[#AD3200]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#C6C6BE] pt-4">
                  <button
                    type="button"
                    onClick={closePresetModal}
                    disabled={savingPreset || uploadingField !== null}
                    className="keycap px-4 py-2.5 text-xs font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPreset || uploadingField !== null}
                    className="keycap-primary px-6 py-2.5 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {savingPreset
                        ? 'Menyimpan Preset...'
                        : presetModalMode === 'edit'
                          ? 'Simpan Perubahan ✓'
                          : 'Simpan & Tayangkan Preset Baru ✓'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
