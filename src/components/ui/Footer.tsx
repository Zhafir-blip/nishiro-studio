import React from 'react';
import { MessageCircle } from 'lucide-react';
import { BRAND_CONFIG, getWhatsAppUrl } from '../../config/brand';

interface FooterProps {
  onNavigate: (hash: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="mt-16 border-t border-[#C6C6BE] bg-[#E0E0D9]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="module-panel p-6 sm:p-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded bg-[#18191B]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#FF4D00]" />
                </span>
                <span className="font-display text-lg font-bold text-[#18191B]">
                  {BRAND_CONFIG.name}
                </span>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#7E8087]">
                  // {BRAND_CONFIG.systemLabel}
                </span>
              </div>
              <p className="text-sm text-[#585A60] leading-relaxed">
                Platform preset motion graphics berbasis browser untuk kreator TikTok, Reels, dan
                Shorts. Ganti foto, atur lirik, preview frame, dan export MP4 tanpa ribet install
                software berat.
              </p>
              <div className="speaker-grille h-4 w-44 rounded" />
            </div>

            <div className="md:col-span-4 grid grid-cols-2 gap-3 text-sm">
              <div className="space-y-2">
                <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                  NAVIGASI
                </p>
                <div className="flex flex-col gap-1.5 text-[#18191B] font-medium">
                  <button type="button" onClick={() => onNavigate('#studio')} className="text-left hover:text-[#FF4D00] cursor-pointer">
                    Beranda Deck
                  </button>
                  <button type="button" onClick={() => onNavigate('#katalog')} className="text-left hover:text-[#FF4D00] cursor-pointer">
                    Katalog Preset
                  </button>
                  <button type="button" onClick={() => onNavigate('#template-saya')} className="text-left hover:text-[#FF4D00] cursor-pointer">
                    Template Saya
                  </button>
                  <button type="button" onClick={() => onNavigate('#pesanan')} className="text-left hover:text-[#FF4D00] cursor-pointer">
                    Riwayat Pesanan
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                  SPESIFIKASI OUTPUT
                </p>
                <ul className="space-y-1 font-mono-tech text-xs text-[#585A60]">
                  <li>MP4 H.264 / AAC</li>
                  <li>1080p & 2K Master</li>
                  <li>Native 60 FPS</li>
                  <li>Bebas Watermark</li>
                </ul>
              </div>
            </div>

            <div className="md:col-span-3 flex flex-col items-start md:items-end justify-between gap-3">
              <div className="lcd-screen w-full md:w-auto px-3.5 py-2.5 font-mono-tech text-[11px]">
                <div className="flex items-center justify-between gap-4">
                  <span>ENGINE</span>
                  <span className="font-bold">REMOTION + FFMPEG</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-4 text-[#546656]">
                  <span>STORAGE</span>
                  <span>SUPABASE + CLOUD</span>
                </div>
              </div>

              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className="keycap-dark w-full md:w-auto px-4 py-2.5 text-xs font-semibold"
              >
                <MessageCircle className="h-4 w-4 text-[#00A859]" />
                <span>Hubungi Admin (WA)</span>
              </a>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t border-[#C6C6BE] pt-4 font-mono-tech text-[11px] text-[#7E8087]">
            <span>© {new Date().getFullYear()} {BRAND_CONFIG.name} — All Preset Modules</span>
            <div className="flex flex-wrap items-center gap-4">
              <a href="/privacy.html" className="hover:text-[#FF4D00]">
                Kebijakan Privasi
              </a>
              <a href="/terms.html" className="hover:text-[#FF4D00]">
                Syarat &amp; Ketentuan
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
