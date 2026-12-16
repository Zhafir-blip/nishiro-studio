export const BRAND_CONFIG = {
  name: 'NISHIRO STUDIO',
  systemLabel: 'STUDIO OS 1.0',
  tagline: 'Toko Preset Motion Graphics TikTok & Browser Studio Editor',
  whatsappNumber: '6285188794067',
  whatsappDefaultMessage:
    'Halo Admin NISHIRO STUDIO, saya mau tanya soal preset motion graphics & render MP4.',
  defaultRenderQuota: 3,
  topUpQuotaAmount: 5,
  topUpQuotaPrice: 5000,
  promoCode: 'NISHIRO5K',
  promoDiscount: 5000,
  retentionHours: 48,
} as const;

export function getWhatsAppUrl(customText?: string): string {
  const msg = encodeURIComponent(customText ?? BRAND_CONFIG.whatsappDefaultMessage);
  return `https://wa.me/${BRAND_CONFIG.whatsappNumber}?text=${msg}`;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}
