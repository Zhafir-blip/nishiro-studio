import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from './MotionPrimitives';
import { CheckCircle2, Clock, Copy, Download, MessageCircle, QrCode, Send, X } from 'lucide-react';
import { BRAND_CONFIG, formatRupiah, getWhatsAppUrl } from '../../config/brand';
import { api } from '../../services/api';
import type { TransactionRecord } from '../../types/preset';

export interface QrisCheckoutRequest {
  title: string;
  type: 'preset' | 'quota';
  slugs?: string[];
  promoCode?: string;
  orderId?: string;
  onSettled: () => void;
}

interface QrisModalProps {
  request: QrisCheckoutRequest | null;
  onClose: () => void;
}

function buildDeterministicQrPattern(seedStr: string): boolean[] {
  const size = 21;
  const cells = new Array<boolean>(size * size).fill(false);

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[(oy + y) * size + (ox + x)] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(14, 0);
  drawFinder(0, 14);

  let s = 1337;
  for (let i = 0; i < seedStr.length; i++) {
    s = (s * 31 + seedStr.charCodeAt(i)) & 0x7fffffff;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inTopLeft = x < 8 && y < 8;
      const inTopRight = x >= 13 && y < 8;
      const inBottomLeft = x < 8 && y >= 13;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      cells[y * size + x] = (s % 10) > 4;
    }
  }
  return cells;
}

export const QrisModal: React.FC<QrisModalProps> = ({ request, onClose }) => {
  const [tx, setTx] = useState<TransactionRecord | null>(null);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState<string | null>(null);
  const [nmid, setNmid] = useState<string | null>(null);
  const [allowSandboxConfirm, setAllowSandboxConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [copied, setCopied] = useState(false);
  const [rrnInput, setRrnInput] = useState('');
  const [rrnMessage, setRrnMessage] = useState('');

  useEffect(() => {
    if (!request) {
      setTx(null);
      setQrImageUrl(null);
      setMerchantName(null);
      setNmid(null);
      setAllowSandboxConfirm(false);
      setError('');
      setRrnInput('');
      setRrnMessage('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setSecondsLeft(900);

    api.payments
      .createQris({
        type: request.type,
        slugs: request.slugs,
        promoCode: request.promoCode,
        orderId: request.orderId,
      })
      .then((res) => {
        if (cancelled) return;
        setTx(res.transaction);
        setQrImageUrl(res.qrImageUrl);
        setMerchantName(res.merchantName ?? null);
        setNmid(res.nmid ?? null);
        setAllowSandboxConfirm(Boolean(res.allowSandboxConfirm));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal membuat tagihan QRIS.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [request]);

  useEffect(() => {
    if (!tx) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [tx?.id]);

  // Live poll QRIS payment status every 4 seconds while PENDING (e.g. when admin approves RRN)
  useEffect(() => {
    if (!tx || tx.status !== 'PENDING' || !request) return;
    let cancelled = false;
    const intervalId = window.setInterval(async () => {
      try {
        const res = await api.payments.getQrisStatus(tx.id);
        if (cancelled) return;
        if (res.transaction.status === 'LUNAS') {
          setTx(res.transaction);
          request.onSettled();
          window.setTimeout(() => {
            if (!cancelled) onClose();
          }, 900);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [tx?.id, tx?.status, request, onClose]);

  const qrCells = useMemo(
    () => buildDeterministicQrPattern(tx?.qrString || tx?.code || 'NISHIRO STUDIO'),
    [tx?.qrString, tx?.code]
  );

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCopyNominal = () => {
    if (!tx) return;
    navigator.clipboard?.writeText(String(tx.totalPaid)).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleConfirmSandbox = async () => {
    if (!tx || !request) return;
    setLoading(true);
    setError('');
    try {
      await api.payments.confirmSandbox(tx.id);
      request.onSettled();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal konfirmasi pembayaran.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRrn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tx || !rrnInput.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.payments.claimRrn(tx.id, rrnInput.trim());
      setTx(res.transaction);
      setRrnMessage('Nomor referensi RRN tercatat! Admin dapat menyetujui dari panel #admin.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal kirim RRN.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={HARDWARE_SPRING}
            className="module-panel w-full max-w-lg overflow-hidden"
          >
        <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#DCDCD4] px-5 py-3">
          <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#18191B]">
            <QrCode className="h-4 w-4 text-[#FF4D00]" />
            <span>QRIS CHECKOUT // {BRAND_CONFIG.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#585A60] hover:bg-[#C6C6BE] hover:text-[#18191B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[85vh] overflow-y-auto">
          {loading && !tx ? (
            <div className="py-10 text-center space-y-2">
              <p className="font-mono-tech text-xs font-bold text-[#585A60]">
                MEMBUAT INVOICE QRIS DI SERVER...
              </p>
            </div>
          ) : error && !tx ? (
            <div className="space-y-4">
              <p className="rounded-xl border border-[#FF4D00]/40 bg-[#FF4D00]/10 p-3 text-xs font-semibold text-[#AD3200]">
                {error}
              </p>
              <button type="button" onClick={onClose} className="keycap w-full py-2 text-xs font-bold">
                Tutup
              </button>
            </div>
          ) : tx ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                    {tx.code} · {tx.provider?.toUpperCase()}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#18191B]">{request.title}</h3>
                  <p className="text-xs text-[#585A60]">
                    Scan QRIS pakai GoPay, OVO, DANA, ShopeePay, atau Mobile Banking.
                  </p>
                </div>
                <div className="lcd-screen flex items-center gap-1.5 px-2.5 py-1.5 font-mono-tech text-xs font-bold">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {mins}:{secs}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-12 items-center">
                <div className="sm:col-span-5 flex flex-col items-center rounded-xl border border-[#b4b4ab] bg-white p-3.5 shadow-[inset_0_1px_0_#fff]">
                  <div className="mb-2 flex w-full flex-col items-center text-center font-mono-tech">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#18191B]">
                      {merchantName || 'NISHIRO_STORE'}
                    </span>
                    <span className="text-[9.5px] font-semibold text-[#7E8087]">
                      NMID: {nmid || `NMID-${tx.uniqueCode}`}
                    </span>
                  </div>
                  <div className="relative">
                    {qrImageUrl ? (
                      <img src={qrImageUrl} alt={`QRIS ${merchantName || 'NISHIRO_STORE'}`} className="h-36 w-36 rounded border border-[#E8E8E3]" />
                    ) : (
                      <svg viewBox="0 0 21 21" className="h-36 w-36 rounded border border-[#E8E8E3] p-1 bg-white">
                        {qrCells.map((filled, idx) => {
                          if (!filled) return null;
                          const x = idx % 21;
                          const y = Math.floor(idx / 21);
                          return <rect key={idx} x={x} y={y} width="1" height="1" fill="#18191B" />;
                        })}
                      </svg>
                    )}
                    {tx.status === 'PENDING' && (
                      <div className="pointer-events-none absolute inset-x-1 h-0.5 bg-[#FF4D00]/80 shadow-[0_0_8px_#FF4D00] animate-qr-scan" />
                    )}
                  </div>
                  <div className="mt-2.5 flex w-full flex-col items-center gap-1.5 font-mono-tech text-[10px]">
                    <span className="text-[#7E8087]">STATUS: {tx.status}</span>
                    {qrImageUrl && (
                      <a
                        href={qrImageUrl}
                        download={`QRIS-${tx.code}.png`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#C6C6BE] bg-[#F5F5F0] px-2.5 py-1 font-bold text-[#18191B] hover:border-[#FF4D00] hover:text-[#FF4D00]"
                      >
                        <Download className="h-3 w-3 shrink-0" />
                        <span>Download QR (.png)</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-2.5">
                  <div className="module-well p-3 space-y-1.5 text-xs">
                    {tx.items.map((item, i) => (
                      <div key={`${item.slug}-${i}`} className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#18191B] truncate">{item.name}</span>
                        <span className="font-mono-tech text-[#585A60] shrink-0">
                          {formatRupiah(item.price)}
                        </span>
                      </div>
                    ))}
                    {tx.discount > 0 && (
                      <div className="flex items-center justify-between text-[#00A859] font-medium">
                        <span>Diskon Promo</span>
                        <span className="font-mono-tech">-{formatRupiah(tx.discount)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[#585A60]">
                      <span>Kode Unik</span>
                      <span className="font-mono-tech">+{formatRupiah(tx.uniqueCode)}</span>
                    </div>
                  </div>

                  <div className="lcd-screen p-3 flex items-center justify-between">
                    <div>
                      <span className="block font-mono-tech text-[10px] text-[#546656]">
                        TOTAL BAYAR TEPAT
                      </span>
                      <span className="font-mono-tech text-lg font-bold text-[#19241B]">
                        {formatRupiah(tx.totalPaid)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyNominal}
                      className="keycap px-2.5 py-1.5 font-mono-tech text-[11px] font-semibold"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copied ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Manual RRN Claim Form */}
              <form onSubmit={handleSubmitRrn} className="module-well p-3 space-y-2">
                <p className="font-mono-tech text-[10px] font-bold uppercase text-[#585A60]">
                  SUDAH BAYAR TAPI BELUM OTOMATIS? KLAIM NO. REFERENSI (RRN)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rrnInput}
                    onChange={(e) => setRrnInput(e.target.value)}
                    placeholder="Masukkan 12 digit RRN dari struk..."
                    className="flex-1 rounded-lg border border-[#b4b4ab] bg-white px-3 py-1.5 font-mono-tech text-xs focus:border-[#FF4D00] focus:outline-none"
                  />
                  <button type="submit" disabled={loading} className="keycap px-3 py-1.5 text-xs font-bold">
                    <Send className="h-3 w-3" />
                    <span>Kirim</span>
                  </button>
                </div>
                {rrnMessage && <p className="text-[11px] font-semibold text-[#007E43]">{rrnMessage}</p>}
              </form>

              {error && (
                <p className="rounded-lg border border-[#FF4D00]/40 bg-[#FF4D00]/10 px-3 py-2 text-xs text-[#AD3200]">
                  {error}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <a
                  href={getWhatsAppUrl(
                    `Halo Admin NISHIRO STUDIO, saya sudah bayar QRIS untuk invoice ${tx.code} (${formatRupiah(tx.totalPaid)})${rrnInput.trim() ? ` dengan RRN ${rrnInput.trim()}` : ''}. Mohon dibantu konfirmasi ya!`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="keycap-dark px-4 py-2.5 text-xs font-bold"
                >
                  <MessageCircle className="h-4 w-4 text-[#00A859]" />
                  <span>Konfirmasi via WA Admin</span>
                </a>
                <button type="button" onClick={onClose} className="keycap px-4 py-2.5 text-xs font-semibold">
                  Tutup
                </button>
                {(allowSandboxConfirm || tx.provider === 'sandbox') && tx.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleConfirmSandbox}
                    className="keycap-primary px-5 py-2.5 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{loading ? 'Memproses...' : 'Konfirmasi Lunas (Mode Dev) ✓'}</span>
                  </button>
                )}
              </div>
            </>
          ) : null}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
