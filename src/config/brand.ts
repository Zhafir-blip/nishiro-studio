export type AnnouncementMode = 'both' | 'banner' | 'popup';
export type AnnouncementTone = 'orange' | 'blue' | 'green' | 'red';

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
  announcementEnabled: boolean;
  announcementMode: AnnouncementMode;
  announcementTone: AnnouncementTone;
  announcementBannerText: string;
  announcementPopupTitle: string;
  announcementPopupBody: string;
  announcementCtaLabel: string;
  announcementCtaHref: string;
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

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: BRAND_CONFIG.name,
  tagline: BRAND_CONFIG.tagline,
  whatsappNumber: BRAND_CONFIG.whatsappNumber,
  whatsappDefaultMessage: BRAND_CONFIG.whatsappDefaultMessage,
  promoCode: BRAND_CONFIG.promoCode,
  promoDiscount: BRAND_CONFIG.promoDiscount,
  promoMinSpend: BRAND_CONFIG.promoMinSpend,
  topUpQuotaAmount: BRAND_CONFIG.topUpQuotaAmount,
  topUpQuotaPrice: BRAND_CONFIG.topUpQuotaPrice,
  announcementEnabled: true,
  announcementMode: 'both',
  announcementTone: 'orange',
  announcementBannerText:
    '🧡 Full server gratis! Maaf kalau render kadang antre — dukungan kamu beli preset bantu kami upgrade server!',
  announcementPopupTitle: 'Catatan Kecil Sebelum Mulai 🎬',
  announcementPopupBody:
    'Halo! Website ini masih berjalan sepenuhnya di hosting & domain gratis. Mohon maaf ya kalau suatu saat proses render video mengalami kendala atau agak lambat — kalau ada error, langsung hubungi WA Admin ya, pasti dibantu!\n\nMembeli preset di sini sangat membantu saya mengembangkan NISHIRO STUDIO biar ke depannya bisa pindah ke server yang lebih cepat. Makasih banyak sudah mampir & support! 🙌',
  announcementCtaLabel: 'Lihat Katalog Preset ↗',
  announcementCtaHref: '#katalog',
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
