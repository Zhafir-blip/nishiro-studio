import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Film,
  FolderOpen,
  Play,
  ShoppingBag,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatRupiah } from '../config/brand';
import { getOfferBySlug } from '../data/catalog';
import { getSchemaOrFallback } from '../data/schemas';
import type { OwnedOrder, TemplateOffer } from '../types/preset';

interface PresetDetailViewProps {
  catalog?: TemplateOffer[];
  slug: string;
  cart: string[];
  ownedOrders: OwnedOrder[];
  soldCounts?: Record<string, number>;
  onNavigate: (hash: string) => void;
  onAddToCart: (slug: string) => void;
  onBuyNow: (slug: string) => void;
}

export const PresetDetailView: React.FC<PresetDetailViewProps> = ({
  catalog,
  slug,
  cart,
  ownedOrders,
  soldCounts,
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const offer = catalog?.find((o) => o.slug === slug) ?? getOfferBySlug(slug);
  const schema = offer ? getSchemaOrFallback(offer) : undefined;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  if (!offer || !schema) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-12">
        <div className="module-panel p-8 text-center space-y-3">
          <p className="font-display text-xl font-bold">Preset tidak ditemukan</p>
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

  const owned = ownedOrders.find((o) => o.slug === offer.slug);
  const inCart = cart.includes(offer.slug);

  const togglePlay = () => {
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

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
      videoRef.current.volume = next ? 0 : 1;
    }
  };

  const jumpToScene = (sec: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = sec;
    vid.muted = false;
    vid.volume = 1;
    setMuted(false);
    vid.play().then(() => setPlaying(true)).catch(() => {
      vid.muted = true;
      setMuted(true);
      vid.play().then(() => setPlaying(true)).catch(() => {});
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('#katalog')}
        className="keycap px-3.5 py-2 text-xs font-semibold"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Katalog</span>
      </button>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Video Monitor */}
        <div className="lg:col-span-5 module-panel p-5 space-y-4">
          <div className="flex items-center justify-between font-mono-tech text-[11px] font-bold text-[#585A60]">
            <span>{offer.code} // PREVIEW MONITOR</span>
            <span>{offer.aspectLabel}</span>
          </div>

          <div
            className={`mx-auto overflow-hidden rounded-xl border-2 border-[#262A24] bg-black ${
              offer.aspectRatio === '16:9'
                ? 'max-w-full'
                : offer.aspectRatio === '1:1'
                  ? 'max-w-[360px]'
                  : 'max-w-[300px]'
            }`}
          >
            <div
              className={`relative w-full ${
                offer.aspectRatio === '16:9'
                  ? 'aspect-video'
                  : offer.aspectRatio === '4:5'
                    ? 'aspect-[4/5]'
                    : offer.aspectRatio === '1:1'
                      ? 'aspect-square'
                      : 'aspect-[9/16]'
              }`}
            >
              <video
                ref={videoRef}
                src={offer.previewVideo}
                poster={offer.posterImage}
                muted={muted}
                playsInline
                preload="metadata"
                onEnded={() => setPlaying(false)}
                onClick={togglePlay}
                className="h-full w-full object-cover cursor-pointer"
              />
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
                className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
              LOMPAT KE ADEGAN ({schema.scenes.length} SCENE)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {schema.scenes.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => jumpToScene(scene.timeSec)}
                  className="keycap px-2.5 py-1.5 font-mono-tech text-[10px] font-bold"
                >
                  <Play className="h-2.5 w-2.5 text-[#FF4D00]" />
                  <span>
                    {scene.code} {scene.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
          {playing && (
            <p className="font-mono-tech text-[10px] text-[#00A859]">● PLAYING PREVIEW STREAM</p>
          )}
        </div>

        {/* Right Specs & Purchase Card */}
        <div className="lg:col-span-7 space-y-5">
          <div className="module-panel p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#18191B] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#C9D6C5]">
                    {offer.code}
                  </span>
                  {!offer.comingSoon && (
                    <span className="rounded border border-[#C6C6BE] bg-[#E2E2DA] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#585A60]">
                      {soldCounts?.[offer.slug] ?? offer.soldCount} TERJUAL
                    </span>
                  )}
                  {offer.hasStickerAI && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#2E6BE6] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                      <Sparkles className="h-3 w-3" />
                      STIKER AI + KUAS
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
                  {offer.name}
                </h1>
                <p className="mt-1 text-sm text-[#585A60]">{offer.tagline}</p>
              </div>

              <div className="text-left sm:text-right">
                {offer.originalPrice > offer.price && (
                  <span className="block font-mono-tech text-xs line-through text-[#7E8087]">
                    {formatRupiah(offer.originalPrice)}
                  </span>
                )}
                <span className="font-display text-3xl font-bold text-[#18191B]">
                  {formatRupiah(offer.price)}
                </span>
                <span className="block font-mono-tech text-[11px] font-bold text-[#00A859]">
                  {offer.productType === 'digital_file'
                    ? 'AKSES FILE / LINK INSTAN SETELAH LUNAS'
                    : `TERMASUK ${offer.defaultQuota}× KUOTA RENDER`}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="module-well p-3">
                <span className="block font-mono-tech text-[10px] text-[#7E8087]">DURASI</span>
                <span className="font-mono-tech text-xs font-bold">{offer.durationSec}s ({offer.totalFrames}f)</span>
              </div>
              <div className="module-well p-3">
                <span className="block font-mono-tech text-[10px] text-[#7E8087]">RESOLUSI</span>
                <span className="font-mono-tech text-xs font-bold">{offer.width}×{offer.height}</span>
              </div>
              <div className="module-well p-3">
                <span className="block font-mono-tech text-[10px] text-[#7E8087]">SLOT FOTO</span>
                <span className="font-mono-tech text-xs font-bold">{schema.mediaSlots.length} Slot</span>
              </div>
              <div className="module-well p-3">
                <span className="block font-mono-tech text-[10px] text-[#7E8087]">TEKS EDIT</span>
                <span className="font-mono-tech text-xs font-bold">{schema.textFields.length} Field</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {owned ? (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      offer.productType === 'digital_file'
                        ? '#template-saya'
                        : `#edit/${owned.orderId}/${offer.slug}`
                    )
                  }
                  className="keycap-primary px-6 py-3 text-sm font-bold"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>
                    {offer.productType === 'digital_file'
                      ? 'Unduh File di Template Saya ↗'
                      : `Buka Studio Editor (Sisa ${owned.remainingQuota} Kuota)`}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onBuyNow(offer.slug)}
                    className="keycap-primary px-6 py-3 text-sm font-bold"
                  >
                    <span>Beli Langsung via QRIS ↗</span>
                  </button>
                  {inCart ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('#keranjang')}
                      className="keycap-dark px-5 py-3 text-sm font-bold"
                    >
                      <Check className="h-4 w-4 text-[#00A859]" />
                      <span>Lihat di Keranjang</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddToCart(offer.slug)}
                      className="keycap px-5 py-3 text-sm font-bold"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>+ Keranjang</span>
                    </button>
                  )}
                </>
              )}

              {offer.productType !== 'digital_file' && (
                <button
                  type="button"
                  onClick={() => onNavigate(`#video/${offer.slug}/editor`)}
                  className="keycap px-5 py-3 text-sm font-bold"
                >
                  <span>Intip Studio Editor ↗</span>
                </button>
              )}
            </div>
          </div>

          {/* Schema Inventory Preview */}
          <div className="module-panel p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#18191B]">
              Yang bisa kamu kustomisasi di Studio Editor:
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="module-well p-4 space-y-2">
                <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#2E6BE6]">
                  <Film className="h-4 w-4" />
                  <span>SLOT FOTO ({schema.mediaSlots.length})</span>
                </div>
                <ul className="space-y-1 text-xs text-[#585A60]">
                  {schema.mediaSlots.slice(0, 6).map((slot) => (
                    <li key={slot.key}>• {slot.label}</li>
                  ))}
                  {schema.mediaSlots.length > 6 && (
                    <li className="font-mono-tech text-[11px] text-[#7E8087]">
                      +{schema.mediaSlots.length - 6} slot lainnya...
                    </li>
                  )}
                </ul>
              </div>

              <div className="module-well p-4 space-y-2">
                <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#D99B16]">
                  <Type className="h-4 w-4" />
                  <span>TEKS, LIRIK & MUSIK</span>
                </div>
                <ul className="space-y-1 text-xs text-[#585A60]">
                  {schema.textFields.map((tf) => (
                    <li key={tf.key}>• {tf.label}</li>
                  ))}
                  <li>• Upload Audio Sendiri + Trim Detik Awal</li>
                  <li>• Pilihan Export 1080p / 2K 60 FPS</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
