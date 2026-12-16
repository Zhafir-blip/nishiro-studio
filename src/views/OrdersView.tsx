import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ReceiptText } from 'lucide-react';
import { formatRupiah } from '../config/brand';
import type { TransactionRecord } from '../types/preset';

interface OrdersViewProps {
  transactions: TransactionRecord[];
  onNavigate: (hash: string) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ transactions, onNavigate }) => {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      <div className="module-panel p-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
            LEDGER // RIWAYAT TRANSAKSI QRIS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
            Riwayat Pesanan
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('#template-saya')}
          className="keycap px-4 py-2 text-xs font-bold"
        >
          Ke Template Saya →
        </button>
      </div>

      {transactions.length === 0 ? (
        <div className="module-panel p-10 text-center space-y-2">
          <ReceiptText className="mx-auto h-10 w-10 text-[#7E8087]" />
          <p className="font-display text-lg font-bold">Belum ada transaksi</p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((tx, idx) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, duration: 0.28 }}
              className="module-panel p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6C6BE] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tech text-xs font-bold text-[#18191B]">{tx.code}</span>
                  <span className="inline-flex items-center gap-1 rounded bg-[#00A859]/15 border border-[#00A859] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#007E43]">
                    <CheckCircle2 className="h-3 w-3" />
                    {tx.status}
                  </span>
                </div>
                <span className="font-mono-tech text-xs text-[#585A60]">
                  {new Date(tx.createdAt).toLocaleString('id-ID')}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                {tx.items.map((item, idx) => (
                  <div key={`${item.slug}-${idx}`} className="flex justify-between">
                    <span className="font-semibold text-[#18191B]">{item.name}</span>
                    <span className="font-mono-tech text-[#585A60]">
                      {formatRupiah(item.price)}
                    </span>
                  </div>
                ))}
                {tx.discount > 0 && (
                  <div className="flex justify-between text-[#00A859]">
                    <span>Diskon Promo</span>
                    <span className="font-mono-tech">-{formatRupiah(tx.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#7E8087]">
                  <span>Kode Unik QRIS</span>
                  <span className="font-mono-tech">+{formatRupiah(tx.uniqueCode)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#C6C6BE] pt-2.5">
                <span className="font-mono-tech text-[11px] text-[#585A60]">TOTAL DIBAYAR</span>
                <span className="font-display text-lg font-bold text-[#18191B]">
                  {formatRupiah(tx.totalPaid)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
