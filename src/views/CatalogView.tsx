import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CARD_SPRING, HARDWARE_SPRING } from '../components/ui/MotionPrimitives';
import {
  Check,
  Clock,
  FolderOpen,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatRupiah } from '../config/brand';
import { TEMPLATE_CATALOG } from '../data/catalog';
import type { OwnedOrder, TemplateOffer } from '../types/preset';

interface CatalogViewProps {
  catalog?: TemplateOffer[];
  loading?: boolean;
  cart: string[];
  ownedOrders: OwnedOrder[];
  soldCounts?: Record<string, number>;
  onNavigate: (hash: string) => void;
  onAddToCart: (slug: string) => void;
}

type FilterKey = 'all' | '9:16' | '1:1' | '4:5' | 'dual' | 'sticker';

const CatalogCard: React.FC<{
  offer: TemplateOffer;
  soldCountOverride?: number;
  inCart: boolean;
  ownedOrder?: OwnedOrder;
  onNavigate: (hash: string) => void;
  onAddToCart: (slug: string) => void;
}> = ({ offer, soldCountOverride, inCart, ownedOrder, onNavigate, onAddToCart }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  const toggleVideo = () => {
    if (offer.comingSoon || !videoRef.current) return;
    const vid = videoRef.current;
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

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
      videoRef.current.volume = next ? 0 : 1;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={CARD_SPRING}
      whileHover={{ y: -4 }}
      className="module-panel flex flex-col overflow-hidden"
    >
      {/* Module Top Header */}
      <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#E2E2DA] px-4 py-2 font-mono-tech text-[10px] font-bold text-[#585A60]">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              offer.comingSoon ? 'bg-[#D99B16]' : ownedOrder ? 'bg-[#00A859]' : 'bg-[#FF4D00]'
            }`}
          />
          <span>
            {offer.code} // {offer.aspectLabel}
          </span>
        </div>
        <span>{offer.comingSoon ? 'COMING SOON' : `${soldCountOverride ?? offer.soldCount} TERJUAL`}</span>
      </div>

      {/* Preview Video / Poster */}
      <div className="p-4 flex flex-1 flex-col gap-3.5">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl border-2 border-[#262A24] bg-[#141518]">
          {offer.comingSoon ? (
            <>
              <img
                src={offer.posterImage}
                alt={offer.name}
                className="h-full w-full object-cover opacity-45 grayscale"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                <span className="lcd-screen px-3 py-1.5 font-mono-tech text-xs font-bold">
                  IN DEVELOPMENT // Q1
                </span>
                <p className="mt-2 text-xs text-white/80">Sedang disiapkan di dapur render</p>
              </div>
            </>
          ) : (
            <>
              <video
                ref={videoRef}
                src={offer.previewVideo}
                poster={offer.posterImage}
                muted={muted}
                playsInline
                preload="metadata"
                onEnded={() => setPlaying(false)}
                onClick={toggleVideo}
                className="h-full w-full object-cover cursor-pointer"
              />

              <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                <span className="rounded bg-[#18191B]/85 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#C9D6C5]">
                  {offer.durationSec}s · {offer.fps} FPS
                </span>
                {offer.hasStickerAI && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#2E6BE6] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                    <Sparkles className="h-2.5 w-2.5" />
                    STIKER AI
                  </span>
                )}
              </div>

              {offer.discountPercent > 0 && (
                <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-[#FF4D00] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                  -{offer.discountPercent}%
                </span>
              )}

              {/* Bottom Video Controls */}
              <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={toggleVideo}
                  className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-2.5 py-1.5 font-mono-tech text-[10px] font-bold text-white hover:bg-black cursor-pointer"
                >
                  <Play className="h-3 w-3 text-[#FF4D00]" />
                  <span>{playing ? 'Jeda' : 'Putar Preview'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white hover:bg-black cursor-pointer"
                  title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[#18191B]">{offer.name}</h3>
            {ownedOrder && (
              <span className="shrink-0 rounded bg-[#00A859]/15 border border-[#00A859] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#007E43]">
                DIMILIKI
              </span>
            )}
          </div>
          <p className="text-xs text-[#585A60] leading-relaxed">{offer.tagline}</p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {offer.pills.map((pill) => (
              <span
                key={pill}
                className="rounded-md border border-[#C6C6BE] bg-[#E8E8E3] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[#585A60]"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Pricing + Action Footer */}
        <div className="border-t border-[#C6C6BE] pt-3 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div>
              {offer.originalPrice > offer.price && (
                <span className="mr-2 font-mono-tech text-xs line-through text-[#7E8087]">
                  {formatRupiah(offer.originalPrice)}
                </span>
              )}
              <span className="font-display text-xl font-bold text-[#18191B]">
                {formatRupiah(offer.price)}
              </span>
            </div>
            <span className="font-mono-tech text-[10px] font-bold text-[#585A60]">
              {offer.productType === 'digital_file' ? 'FILE PRESET' : `+${offer.defaultQuota}× RENDER`}
            </span>
          </div>

          {offer.comingSoon ? (
            <button type="button" disabled className="keycap w-full py-2.5 text-xs font-bold">
              <Clock className="h-3.5 w-3.5" />
              <span>Segera Hadir</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    offer.productType === 'digital_file'
                      ? `#video/${offer.slug}`
                      : `#video/${offer.slug}/editor`
                  )
                }
                className="keycap py-2.5 text-xs font-bold"
              >
                {offer.productType === 'digital_file' ? 'Lihat Detail ↗' : 'Intip Editor ↗'}
              </button>

              {ownedOrder ? (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      offer.productType === 'digital_file'
                        ? '#template-saya'
                        : `#edit/${ownedOrder.orderId}/${offer.slug}`
                    )
                  }
                  className="keycap-dark py-2.5 text-xs font-bold"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-[#00A859]" />
                  <span>{offer.productType === 'digital_file' ? 'Akses File' : 'Buka Studio'}</span>
                </button>
              ) : inCart ? (
                <button
                  type="button"
                  onClick={() => onNavigate('#keranjang')}
                  className="keycap-dark py-2.5 text-xs font-bold"
                >
                  <Check className="h-3.5 w-3.5 text-[#00A859]" />
                  <span>Di Keranjang</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddToCart(offer.slug)}
                  className="keycap-primary py-2.5 text-xs font-bold"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>+ Keranjang</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const CatalogView: React.FC<CatalogViewProps> = ({
  catalog,
  loading = false,
  cart,
  ownedOrders,
  soldCounts,
  onNavigate,
  onAddToCart,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const activeCatalog = catalog !== undefined ? catalog : TEMPLATE_CATALOG;

  const filtered = useMemo(() => {
    return activeCatalog.filter((item) => {
      if (filter === '9:16' && item.aspectRatio !== '9:16') return false;
      if (filter === '1:1' && item.aspectRatio !== '1:1') return false;
      if (filter === '4:5' && item.aspectRatio !== '4:5') return false;
      if (filter === 'dual' && !item.dualAspect) return false;
      if (filter === 'sticker' && !item.hasStickerAI) return false;

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${item.name} ${item.tagline} ${item.pills.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [activeCatalog, filter, query]);

  const filterTabs: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'Semua Preset' },
    { key: '9:16', label: '9:16 TikTok' },
    { key: '1:1', label: '1:1 Square' },
    { key: '4:5', label: '4:5 Feed' },
    { key: 'dual', label: 'Dual 9:16 & 16:9' },
    { key: 'sticker', label: 'Stiker AI' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      {/* Header Module */}
      <div className="module-panel p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
              CATALOG BANK // PILIH PRESET KAMU
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#18191B]">
              Katalog Preset Motion Graphics
            </h1>
            <p className="mt-1 text-sm text-[#585A60]">
              Klik <strong>Intip Editor ↗</strong> untuk melihat semua slot foto, lirik, dan audio
              sebelum membeli.
            </p>
          </div>
          <div className="lcd-screen px-3.5 py-2 font-mono-tech text-xs font-bold">
            {loading && activeCatalog.length === 0 ? 'MEMUAT KATALOG...' : `${filtered.length} MODUL TERSEDIA`}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-t border-[#C6C6BE] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'text-[#C9D6C5]'
                      : 'bg-[#DCDCD4] text-[#585A60] border border-[#b4b4ab] hover:text-[#18191B]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-filter-pill"
                      transition={HARDWARE_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#18191B] shadow-[0_2px_0_#000]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8087]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama preset atau fitur..."
              className="w-full rounded-lg border border-[#b4b4ab] bg-white pl-9 pr-3 py-2 text-xs text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading && activeCatalog.length === 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1].map((idx) => (
            <div key={idx} className="module-panel p-4 space-y-3.5 animate-pulse">
              <div className="aspect-[4/5] rounded-xl bg-[#DCDCD4]" />
              <div className="h-5 w-2/3 rounded bg-[#DCDCD4]" />
              <div className="h-3.5 w-full rounded bg-[#E6E6DF]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="module-panel p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#18191B]">Preset tidak ditemukan</p>
          <p className="text-xs text-[#585A60]">Coba ganti filter atau kata kunci pencarian.</p>
        </div>
      ) : (
        <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((offer) => (
              <CatalogCard
                key={offer.slug}
                offer={offer}
                soldCountOverride={soldCounts?.[offer.slug]}
                inCart={cart.includes(offer.slug)}
                ownedOrder={ownedOrders.find((o) => o.slug === offer.slug)}
                onNavigate={onNavigate}
                onAddToCart={onAddToCart}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
};
