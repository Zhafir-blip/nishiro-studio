import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Megaphone, MessageCircle, X } from 'lucide-react';
import {
  getWhatsAppUrl,
  type AnnouncementTone,
  type StoreSettings,
} from '../../config/brand';
import { HARDWARE_SPRING } from './MotionPrimitives';

const TONE_STYLES: Record<
  AnnouncementTone,
  {
    bannerBg: string;
    bannerText: string;
    chipBg: string;
    dotBg: string;
    accentHex: string;
    headerBadge: string;
  }
> = {
  orange: {
    bannerBg: 'bg-[#18191B] border-b border-[#FF4D00]/50',
    bannerText: 'text-[#F4F4F0]',
    chipBg: 'bg-[#FF4D00] text-white',
    dotBg: 'bg-[#FF4D00]',
    accentHex: '#FF4D00',
    headerBadge: 'text-[#FF4D00]',
  },
  blue: {
    bannerBg: 'bg-[#13223D] border-b border-[#2E6BE6]/50',
    bannerText: 'text-[#F4F7FF]',
    chipBg: 'bg-[#2E6BE6] text-white',
    dotBg: 'bg-[#60A5FA]',
    accentHex: '#2E6BE6',
    headerBadge: 'text-[#2E6BE6]',
  },
  green: {
    bannerBg: 'bg-[#11261B] border-b border-[#00A859]/50',
    bannerText: 'text-[#ECFDF3]',
    chipBg: 'bg-[#00A859] text-white',
    dotBg: 'bg-[#34D399]',
    accentHex: '#00A859',
    headerBadge: 'text-[#007E43]',
  },
  red: {
    bannerBg: 'bg-[#2A1214] border-b border-[#D63329]/60',
    bannerText: 'text-[#FFF5F5]',
    chipBg: 'bg-[#D63329] text-white',
    dotBg: 'bg-[#F87171]',
    accentHex: '#D63329',
    headerBadge: 'text-[#D63329]',
  },
};

export function getAnnouncementSignature(settings: StoreSettings): string {
  const raw = [
    settings.announcementMode,
    settings.announcementTone,
    settings.announcementBannerText,
    settings.announcementPopupTitle,
    settings.announcementPopupBody,
    settings.announcementCtaLabel,
    settings.announcementCtaHref,
  ].join('|');
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `v1_${(h >>> 0).toString(36)}`;
}

interface AnnouncementBannerProps {
  settings: StoreSettings;
  visible: boolean;
  onClickBanner: () => void;
  onDismiss: () => void;
}

export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  settings,
  visible,
  onClickBanner,
  onDismiss,
}) => {
  if (!visible || !settings.announcementBannerText.trim()) return null;
  const tone = TONE_STYLES[settings.announcementTone] ?? TONE_STYLES.orange;

  return (
    <div className={`${tone.bannerBg} ${tone.bannerText} relative z-50`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-6">
        <button
          type="button"
          onClick={onClickBanner}
          className="group flex min-w-0 flex-1 items-center justify-center gap-2 text-left text-[11px] sm:text-xs font-medium cursor-pointer"
        >
          <span className={`hidden sm:inline-flex h-2 w-2 shrink-0 rounded-full ${tone.dotBg} led-pulse`} />
          <span className="truncate sm:whitespace-normal leading-snug group-hover:underline">
            {settings.announcementBannerText}
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-wider ${tone.chipBg}`}
          >
            <span>Info</span>
            <ArrowUpRight className="h-2.5 w-2.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          title="Tutup banner"
          className="shrink-0 rounded p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface AnnouncementPopupProps {
  settings: StoreSettings;
  open: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
}

export const AnnouncementPopup: React.FC<AnnouncementPopupProps> = ({
  settings,
  open,
  onClose,
  onNavigate,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const tone = TONE_STYLES[settings.announcementTone] ?? TONE_STYLES.orange;
  const paragraphs = settings.announcementPopupBody
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const handleCtaClick = () => {
    const href = settings.announcementCtaHref.trim();
    onClose();
    if (!href) return;
    if (href.startsWith('#')) {
      onNavigate(href);
    } else if (/^https?:\/\//i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = href;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={HARDWARE_SPRING}
            className="module-panel w-full max-w-lg overflow-hidden"
          >
            {/* Header Strip */}
            <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#DCDCD4] px-5 py-3">
              <div className={`flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-wider ${tone.headerBadge}`}>
                <Megaphone className="h-3.5 w-3.5" />
                <span>PEMBERITAHUAN // {settings.storeName}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                title="Tutup"
                className="rounded-lg p-1 text-[#585A60] hover:bg-[#C6C6BE] hover:text-[#18191B] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 sm:p-6 space-y-4">
              <div
                className="border-l-4 pl-3.5"
                style={{ borderColor: tone.accentHex }}
              >
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#18191B] leading-snug">
                  {settings.announcementPopupTitle || 'Informasi Penting'}
                </h2>
              </div>

              <div className="module-well p-4 space-y-2.5 text-xs sm:text-[13px] text-[#33353A] leading-relaxed">
                {paragraphs.length > 0 ? (
                  paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
                ) : (
                  <p>{settings.announcementBannerText}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2 pt-1">
                <a
                  href={getWhatsAppUrl(
                    'Halo Admin NISHIRO STUDIO, saya butuh bantuan / mau tanya soal preset.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="keycap px-3.5 py-2.5 text-xs font-bold"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#00A859]" />
                  <span>Chat WA Admin</span>
                </a>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="keycap px-4 py-2.5 text-xs font-bold"
                  >
                    Siap, Mengerti
                  </button>
                  {settings.announcementCtaLabel.trim() && (
                    <button
                      type="button"
                      onClick={handleCtaClick}
                      className="keycap-primary px-5 py-2.5 text-xs font-bold"
                    >
                      <span>{settings.announcementCtaLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
