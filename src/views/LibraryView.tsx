import React from 'react';
import { motion } from 'framer-motion';
import { CARD_SPRING } from '../components/ui/MotionPrimitives';
import { Download, FolderHeart, LogIn, Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import { BRAND_CONFIG, formatRupiah } from '../config/brand';
import { getOfferBySlug } from '../data/catalog';
import type { DemoUser, OwnedOrder, TemplateOffer } from '../types/preset';

interface LibraryViewProps {
  catalog?: TemplateOffer[];
  user: DemoUser | null;
  ownedOrders: OwnedOrder[];
  onNavigate: (hash: string) => void;
  onOpenAuth: () => void;
  onTopUpQuota: (orderId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  catalog,
  user,
  ownedOrders,
  onNavigate,
  onOpenAuth,
  onTopUpQuota,
}) => {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      <div className="module-panel p-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
            KOLEKSI PRESET KAMU // STUDIO LIBRARY
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#18191B]">
            Template Saya.
          </h1>
          <p className="mt-1 text-sm text-[#585A60]">
            Semua preset yang sudah kamu beli tersimpan di sini—bebas ganti foto, teks, lagu, dan
            render 60 FPS langsung dari browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('#pesanan')}
          className="keycap px-4 py-2 text-xs font-bold"
        >
          Riwayat Transaksi →
        </button>
      </div>

      {!user ? (
        <div className="module-panel p-10 text-center space-y-4">
          <FolderHeart className="mx-auto h-10 w-10 text-[#7E8087]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#18191B]">
              Masuk dulu untuk membuka Template Saya
            </h2>
            <p className="mt-1 text-sm text-[#585A60]">
              Masuk ke akun {BRAND_CONFIG.name} kamu untuk melihat koleksi preset dan kuota render.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="keycap-primary px-6 py-3 text-xs font-bold"
          >
            <LogIn className="h-4 w-4" />
            <span>Masuk ke Akun</span>
          </button>
        </div>
      ) : ownedOrders.length === 0 ? (
        <div className="module-panel p-10 text-center space-y-4">
          <Sparkles className="mx-auto h-10 w-10 text-[#FF4D00]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#18191B]">
              Belum ada preset di koleksimu
            </h2>
            <p className="mt-1 text-sm text-[#585A60]">
              Jelajahi katalog dan checkout via QRIS untuk membuka akses Studio Editor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('#katalog')}
            className="keycap-primary px-6 py-3 text-xs font-bold"
          >
            Lihat Katalog Preset
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {ownedOrders.map((order, idx) => {
            const offer = catalog?.find((o) => o.slug === order.slug) ?? getOfferBySlug(order.slug);
            if (!offer) return null;

            return (
              <motion.div
                key={order.orderId}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, ...CARD_SPRING }}
                whileHover={{ y: -3 }}
                className="module-panel flex flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#E2E2DA] px-4 py-2 font-mono-tech text-[10px] font-bold text-[#585A60]">
                  <span>{order.orderId}</span>
                  <span className="text-[#007E43]">TERBUKA ✓</span>
                </div>

                <div className="p-4 flex flex-1 flex-col gap-3.5">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={offer.posterImage}
                      alt={offer.name}
                      className="h-20 w-16 shrink-0 rounded-lg border border-[#262A24] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-mono-tech text-[10px] text-[#7E8087]">
                        {offer.code} · {offer.aspectLabel}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#18191B] truncate">
                        {offer.name}
                      </h3>
                      <p className="mt-1 font-mono-tech text-[10px] text-[#585A60]">
                        Terakhir edit: {new Date(order.updatedAt).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  </div>

                  {offer.productType === 'digital_file' ? (
                    <>
                      <div className="lcd-screen px-3 py-2 flex items-center justify-between font-mono-tech text-xs font-bold">
                        <span>TIPE PRESET</span>
                        <span>FILE DIGITAL ✓</span>
                      </div>

                      {(order.digitalInstructions || offer.downloadInstructions) && (
                        <div className="module-well p-3 text-[11px] text-[#585A60] leading-relaxed">
                          <span className="block font-mono-tech text-[9px] font-bold uppercase text-[#18191B] mb-1">
                            PANDUAN PEMAKAIAN
                          </span>
                          {order.digitalInstructions || offer.downloadInstructions}
                        </div>
                      )}

                      <div className="mt-auto grid grid-cols-1 gap-2 pt-1">
                        {order.digitalDownloadUrl ? (
                          <a
                            href={order.digitalDownloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="keycap-primary w-full py-2.5 text-xs font-bold"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Unduh / Buka File Preset ↗</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="keycap w-full py-2.5 text-xs font-bold opacity-70"
                          >
                            Link preset sedang disiapkan Admin
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="lcd-screen px-3 py-2 flex items-center justify-between font-mono-tech text-xs font-bold">
                        <span>KUOTA RENDER</span>
                        <span>
                          {order.remainingQuota} / {order.totalQuota}
                        </span>
                      </div>

                      <div className="mt-auto grid grid-cols-1 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(`#edit/${order.orderId}/${offer.slug}`)}
                          className="keycap-primary w-full py-2.5 text-xs font-bold"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>Buka Studio Editor ↗</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onTopUpQuota(order.orderId)}
                          className="keycap w-full py-2 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>
                            Tambah +{BRAND_CONFIG.topUpQuotaAmount} Kuota (
                            {formatRupiah(BRAND_CONFIG.topUpQuotaPrice)})
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
