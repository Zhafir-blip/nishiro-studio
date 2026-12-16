export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  promoCode: string;
  promoDiscount: number;
  promoMinSpend: number;
  topUpQuotaAmount: number;
  topUpQuotaPrice: number;
}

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
  promoMinSpend: 15000,
  retentionHours: 48,
};

export function applyStoreSettings(settings: Partial<StoreSettings>): void {
  if (settings.storeName) BRAND_CONFIG.name = settings.storeName;
  if (settings.tagline) BRAND_CONFIG.tagline = settings.tagline;
  if (settings.whatsappNumber) BRAND_CONFIG.whatsappNumber = settings.whatsappNumber;
  if (settings.whatsappDefaultMessage) {
    BRAND_CONFIG.whatsappDefaultMessage = settings.whatsappDefaultMessage;
  }
  if (settings.promoCode !== undefined) BRAND_CONFIG.promoCode = settings.promoCode;
  if (typeof settings.promoDiscount === 'number') BRAND_CONFIG.promoDiscount = settings.promoDiscount;
  if (typeof settings.promoMinSpend === 'number') BRAND_CONFIG.promoMinSpend = settings.promoMinSpend;
  if (typeof settings.topUpQuotaAmount === 'number') {
    BRAND_CONFIG.topUpQuotaAmount = settings.topUpQuotaAmount;
  }
  if (typeof settings.topUpQuotaPrice === 'number') {
    BRAND_CONFIG.topUpQuotaPrice = settings.topUpQuotaPrice;
  }
}

export function getWhatsAppUrl(customText?: string): string {
  const msg = encodeURIComponent(customText ?? BRAND_CONFIG.whatsappDefaultMessage);
  return `https://wa.me/${BRAND_CONFIG.whatsappNumber}?text=${msg}`;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}
