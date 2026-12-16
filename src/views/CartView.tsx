import React, { useState } from 'react';
import { ArrowRight, QrCode, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { BRAND_CONFIG, formatRupiah } from '../config/brand';
import { getOfferBySlug } from '../data/catalog';
import type { DemoUser, TemplateOffer } from '../types/preset';

interface CartViewProps {
  catalog?: TemplateOffer[];
  cart: string[];
  user: DemoUser | null;
  onNavigate: (hash: string) => void;
  onRemoveFromCart: (slug: string) => void;
  onCheckout: (slugs: string[], discount: number) => void;
  onOpenAuth: () => void;
}

export const CartView: React.FC<CartViewProps> = ({
  catalog,
  cart,
  user,
  onNavigate,
  onRemoveFromCart,
  onCheckout,
  onOpenAuth,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [promoError, setPromoError] = useState('');

  const items = cart
    .map((slug) => catalog?.find((o) => o.slug === slug) ?? getOfferBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const subtotal = items.reduce((acc, item) => acc + item.price, 0);
  const total = Math.max(0, subtotal - appliedDiscount);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      BRAND_CONFIG.promoCode &&
      promoInput.trim().toUpperCase() === BRAND_CONFIG.promoCode
    ) {
      if (subtotal < BRAND_CONFIG.promoMinSpend) {
        setAppliedDiscount(0);
        setPromoError(
          `Kode promo berlaku untuk minimum belanja ${formatRupiah(BRAND_CONFIG.promoMinSpend)}.`
        );
        return;
      }
      setAppliedDiscount(Math.min(subtotal, BRAND_CONFIG.promoDiscount));
      setPromoError('');
    } else {
      setAppliedDiscount(0);
      setPromoError('Kode promo tidak valid atau sudah berakhir.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-6">
      <div className="module-panel p-6">
        <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
          CHECKOUT MODULE // QRIS OTOMATIS
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
          Keranjang Belanja ({items.length})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="module-panel p-10 text-center space-y-4">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#7E8087]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#18191B]">Keranjang masih kosong</h2>
            <p className="mt-1 text-sm text-[#585A60]">
              Pilih preset motion graphics favoritmu dari katalog untuk mulai edit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('#katalog')}
            className="keycap-primary px-6 py-3 text-xs font-bold"
          >
            <span>Buka Katalog Preset</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Item List */}
          <div className="lg:col-span-7 space-y-3">
            {items.map((item) => (
              <div
                key={item.slug}
                className="module-panel p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={item.posterImage}
                    alt={item.name}
                    className="h-16 w-14 shrink-0 rounded-lg border border-[#262A24] object-cover"
                  />
                  <div className="min-w-0">
                    <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                      {item.code} · {item.aspectLabel}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#18191B] truncate">
                      {item.name}
                    </h3>
                    <p className="font-mono-tech text-[11px] font-bold text-[#00A859]">
                      Termasuk {item.defaultQuota}× Kuota Render 60 FPS
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="block font-mono-tech text-[11px] line-through text-[#7E8087]">
                      {formatRupiah(item.originalPrice)}
                    </span>
                    <span className="font-display text-base font-bold text-[#18191B]">
                      {formatRupiah(item.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveFromCart(item.slug)}
                    className="keycap p-2 text-[#FF4D00]"
                    title="Hapus dari keranjang"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Box */}
          <div className="lg:col-span-5 module-panel p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#18191B]">Ringkasan Tagihan</h2>

            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E8087]" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Masukkan kode promo (opsional)"
                    className="w-full rounded-lg border border-[#b4b4ab] bg-white pl-8 pr-3 py-2 font-mono-tech text-xs text-[#18191B] focus:border-[#FF4D00] focus:outline-none"
                  />
                </div>
                <button type="submit" className="keycap px-3.5 py-2 text-xs font-bold">
                  Pakai
                </button>
              </div>
              {promoError && <p className="text-[11px] text-[#FF4D00]">{promoError}</p>}
            </form>

            <div className="module-well p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#585A60]">Subtotal ({items.length} preset)</span>
                <span className="font-mono-tech font-bold">{formatRupiah(subtotal)}</span>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-[#00A859] font-semibold">
                  <span>Diskon Kode {BRAND_CONFIG.promoCode}</span>
                  <span className="font-mono-tech">-{formatRupiah(appliedDiscount)}</span>
                </div>
              )}
              <div className="border-t border-[#bcbcB2] pt-2 flex justify-between items-baseline">
                <span className="font-bold text-[#18191B]">Total Estimasi</span>
                <span className="font-display text-xl font-bold text-[#18191B]">
                  {formatRupiah(total)}
                </span>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => onCheckout(items.map((i) => i.slug), appliedDiscount)}
                className="keycap-primary w-full py-3 text-sm font-bold"
              >
                <QrCode className="h-4 w-4" />
                <span>Bayar via QRIS Otomatis ↗</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="keycap-dark w-full py-3 text-sm font-bold"
              >
                Masuk Akun untuk Checkout
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
