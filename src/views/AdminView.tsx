import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CARD_SPRING } from '../components/ui/MotionPrimitives';
import {
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  Plus,
  RefreshCw,
  Shield,
  Wrench,
} from 'lucide-react';
import { formatRupiah } from '../config/brand';
import { api, type AdminOverviewResponse } from '../services/api';

interface AdminViewProps {
  onShowToast: (msg: string) => void;
  onRefreshGlobal: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ onShowToast, onRefreshGlobal }) => {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [buildingBundle, setBuildingBundle] = useState(false);
  const [error, setError] = useState('');

  const fetchOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.admin.overview();
      setData(res);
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

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      <div className="module-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#FF4D00]">
            <Shield className="h-3.5 w-3.5" />
            <span>MOD-ADM // CONSOLE PENGELOLA NISHIRO STUDIO</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
            Admin Studio & Render Worker
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void fetchOverview()}
          className="keycap px-4 py-2 text-xs font-bold"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {error && (
        <div className="module-panel p-6 border-[#FF4D00] text-sm font-semibold text-[#AD3200]">
          {error}
        </div>
      )}

      {data && (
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
                <span className="block text-[10px] text-[#7E8087]">DATABASE</span>
                <span className="font-bold text-[#007E43]">SQLite ({data.health.db}) ✓</span>
              </div>
              <div className="module-well p-3">
                <span className="block text-[10px] text-[#7E8087]">RENDER ENGINE</span>
                <span className="font-bold text-[#18191B]">
                  {data.health.renderEngine === 'github_actions' ? 'GITHUB ACTIONS' : 'LOCAL'} ·{' '}
                  {data.health.remotionAvailable ? 'Remotion ✓' : 'Remotion N/A'} ·{' '}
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
                        <span>Unduh MP4</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Transactions & Orders */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="module-panel p-5 space-y-3">
              <p className="font-mono-tech text-xs font-bold text-[#18191B]">
                TRANSAKSI QRIS & KLAIM RRN ({data.transactions.length})
              </p>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {data.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech font-bold">{tx.code}</span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                          tx.status === 'LUNAS'
                            ? 'bg-[#00A859]/15 text-[#007E43]'
                            : 'bg-[#D99B16]/20 text-[#8A6104]'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <p className="text-[#585A60]">
                      {tx.userName} ({tx.userEmail}) — {formatRupiah(tx.totalPaid)}
                    </p>
                    {tx.rrnClaim && (
                      <p className="font-mono-tech text-[11px] text-[#2E6BE6]">
                        Klaim RRN: {tx.rrnClaim}
                      </p>
                    )}
                    {tx.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => handleApproveTx(tx.id)}
                        className="keycap-primary px-3 py-1.5 text-xs font-bold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Setujui Lunas & Buka Preset ✓</span>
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
    </div>
  );
};
