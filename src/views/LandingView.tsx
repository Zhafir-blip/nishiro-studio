import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING, RevealModule } from '../components/ui/MotionPrimitives';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Film,
  Layers,
  Pause,
  Play,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatRupiah } from '../config/brand';
import { TEMPLATE_CATALOG } from '../data/catalog';
import { getSchemaOrFallback } from '../data/schemas';
import type { TemplateOffer } from '../types/preset';

interface LandingViewProps {
  catalog?: TemplateOffer[];
  loading?: boolean;
  soldCounts?: Record<string, number>;
  onNavigate: (hash: string) => void;
}

const FAQ_ITEMS = [
  {
    q: 'Apakah perlu install After Effects atau aplikasi edit di laptop?',
    a: 'Tidak sama sekali. Semua preset dijalankan langsung dari browser — baik lewat HP maupun laptop. Kamu cukup pilih preset, ganti foto, edit teks atau lagu, lalu klik Render MP4.',
  },
  {
    q: 'Hasil videonya apakah bersih tanpa watermark?',
    a: 'Ya, 100% bebas watermark sejak render pertama. Kualitas default 1080p 60 FPS (atau 2K Master) dengan bitrate tinggi siap langsung upload ke TikTok, Reels, atau YouTube Shorts.',
  },
  {
    q: 'Kenapa ada sistem Kuota Render (3× / 5×)?',
    a: 'Karena proses merangkai ribuan frame motion graphics 60 FPS menjadi MP4 dikerjakan di server cloud (bukan memakan baterai HP kamu). Setiap pembelian preset sudah dapat 3×–5× kuota render gratis, dan kalau kurang tinggal top-up +5 kuota seharga Rp 5.000.',
  },
  {
    q: 'Bagaimana kalau render gagal atau saya batalkan di tengah jalan?',
    a: 'Kuota render TIDAK akan terpotong kalau proses gagal atau dibatalkan sebelum selesai. Kamu juga bisa cek preview Frame Asli berkali-kali secara gratis sebelum menekan tombol Render MP4.',
  },
  {
    q: 'Bisa pakai lagu sendiri dan potong foto jadi stiker otomatis?',
    a: 'Bisa! Setiap preset mendukung upload lagu MP3/WAV/M4A sendiri lengkap dengan slider trim detik awal. Untuk preset bertanda Stiker AI, tersedia kuas manual buat merapikan potongan stiker.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  catalog,
  loading = false,
  soldCounts,
  onNavigate,
}) => {
  const activeCatalog = catalog !== undefined ? catalog : TEMPLATE_CATALOG;
  const firstOffer =
    activeCatalog.find((o) => o.slug === 'retro-cassette-1x1' && !o.comingSoon) ??
    activeCatalog.find((o) => !o.comingSoon) ??
    activeCatalog[0] ??
    TEMPLATE_CATALOG[0];
  const deckMaxW =
    firstOffer.aspectRatio === '1:1'
      ? 'max-w-[320px]'
      : firstOffer.aspectRatio === '4:5'
        ? 'max-w-[280px]'
        : firstOffer.aspectRatio === '16:9'
          ? 'max-w-full'
          : 'max-w-[260px]';
  const deckAspect =
    firstOffer.aspectRatio === '1:1'
      ? 'aspect-square'
      : firstOffer.aspectRatio === '4:5'
        ? 'aspect-[4/5]'
        : firstOffer.aspectRatio === '16:9'
          ? 'aspect-video'
          : 'aspect-[9/16]';

  const firstSchema = getSchemaOrFallback(firstOffer);
  const pickedScenes = (() => {
    const sc = firstSchema.scenes;
    if (sc.length >= 3) {
      return [sc[0], sc[Math.floor(sc.length / 2)], sc[sc.length - 1]];
    }
    if (sc.length > 0) return sc;
    return [
      { id: 'c1', code: 'CH-01', label: 'OPENING', timeSec: 0, description: '' },
      {
        id: 'c2',
        code: 'CH-02',
        label: 'HIGHLIGHT',
        timeSec: Math.round(firstOffer.durationSec * 0.45),
        description: '',
      },
      {
        id: 'c3',
        code: 'CH-03',
        label: 'OUTRO',
        timeSec: Math.max(0, Math.round(firstOffer.durationSec * 0.78)),
        description: '',
      },
    ];
  })();

  const channels = pickedScenes.map((scene, idx) => {
    const shortWord =
      scene.label
        .replace(/[^a-zA-Z0-9 ]+/g, ' ')
        .trim()
        .split(/\s+/)[0]
        ?.slice(0, 9)
        .toUpperCase() || `PART ${idx + 1}`;
    return {
      code: `CH-0${idx + 1}`,
      short: shortWord,
      slug: firstOffer.slug,
      isDigital: firstOffer.productType === 'digital_file',
      video: firstOffer.previewVideo,
      poster: firstOffer.posterImage,
      duration: firstOffer.durationSec,
      totalFrames: firstOffer.totalFrames,
      startSec: Math.min(scene.timeSec, Math.max(0, firstOffer.durationSec - 2)),
    };
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [channelIdx, setChannelIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const channel = channels[channelIdx];
  const currentFrame = Math.min(
    channel.totalFrames,
    Math.round((currentTime / channel.duration) * channel.totalFrames)
  );

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(channel.startSec);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = channel.startSec;
    }
  }, [channelIdx, channel.startSec]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.muted = false;
      vid.volume = 1;
      setMuted(false);
      vid.play().then(() => setPlaying(true)).catch(() => {
        // Browser fallback if unmuted play blocked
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

  const handleScrub = (val: number) => {
    setCurrentTime(val);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
    }
  };

  const featuredOffers = activeCatalog.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 space-y-14">
      {/* MOD-01 // HERO WORKSTATION */}
      <section className="module-panel overflow-hidden p-5 sm:p-8 lg:p-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#C6C6BE] pb-4">
          <div className="flex items-center gap-2.5 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#585A60]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF4D00]" />
            <span>MOD-01 // BROWSER MOTION DECK</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[11px] text-[#7E8087]">60 FPS · MP4 EXPORT</span>
            <div className="speaker-grille h-3.5 w-24 rounded" />
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#b4b4ab] bg-[#DCDCD4] px-3 py-1.5 font-mono-tech text-[11px] font-bold text-[#18191B]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>TANPA AFTER EFFECTS · LANGSUNG DARI BROWSER</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.06] text-[#18191B]">
              Preset motion graphics TikTok. Tinggal ganti foto, render{' '}
              <span className="text-[#FF4D00]">60 FPS</span>.
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-[#585A60] leading-relaxed">
              Pilih template animasi siap pakai, ubah foto, lirik, dan musik di Studio Editor
              interaktif, lalu unduh video MP4 jernih bebas watermark dalam satu klik.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('#katalog')}
                className="keycap-primary px-6 py-3.5 text-sm font-bold"
              >
                <span>Lihat Katalog Preset</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate(`#video/${channel.slug}/editor`)}
                className="keycap px-5 py-3.5 text-sm font-semibold"
              >
                <span>Intip Studio Editor</span>
              </button>
            </div>

            {/* 4-cell Hardware Readout Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              {[
                { label: 'OUTPUT', val: '1080p / 2K' },
                { label: 'FRAME RATE', val: '60 FPS' },
                { label: 'PEMBAYARAN', val: 'QRIS INSTANT' },
                { label: 'WATERMARK', val: '0% BERSIH' },
              ].map((spec, idx) => (
                <motion.div
                  key={spec.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + idx * 0.05, duration: 0.28 }}
                  className="module-well px-3 py-2.5"
                >
                  <span className="block font-mono-tech text-[10px] font-bold text-[#7E8087]">
                    {spec.label}
                  </span>
                  <span className="font-mono-tech text-xs sm:text-sm font-bold text-[#18191B]">
                    {spec.val}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Interactive Pocket Video Deck */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border-2 border-[#9f9f96] bg-[#DCDCD4] p-4 shadow-[inset_0_2px_0_rgba(255,255,255,0.6),0_6px_0_#b5b5ac]">
              {/* Deck Top Bezel */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#FF4D00] led-pulse" />
                  <span className="font-mono-tech text-[11px] font-bold text-[#18191B]">
                    PREVIEW DECK // {channel.code}
                  </span>
                </div>
                <div className="speaker-grille h-3 w-20 rounded" />
              </div>

              {/* Channel Selector Switches */}
              <div className="mb-3 grid grid-cols-3 gap-1.5">
                {channels.map((ch, idx) => {
                  const isAct = idx === channelIdx;
                  return (
                    <button
                      key={ch.code}
                      type="button"
                      onClick={() => setChannelIdx(idx)}
                      className={`relative rounded-lg px-2 py-1.5 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                        isAct
                          ? 'text-[#C9D6C5]'
                          : 'bg-[#F4F4F0] text-[#585A60] border border-[#b4b4ab] hover:text-[#18191B]'
                      }`}
                    >
                      {isAct && (
                        <motion.span
                          layoutId="hero-channel-pill"
                          transition={HARDWARE_SPRING}
                          className="absolute inset-0 rounded-lg bg-[#18191B] shadow-[0_2px_0_#000]"
                        />
                      )}
                      <span className="relative z-10">
                        {ch.code} · {ch.short}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Monitor Frame */}
              <div className={`mx-auto ${deckMaxW} overflow-hidden rounded-xl border-2 border-[#262A24] bg-[#121316] shadow-inner`}>
                <div className={`relative ${deckAspect} w-full bg-black`}>
                  <video
                    ref={videoRef}
                    src={channel.video}
                    poster={channel.poster}
                    muted={muted}
                    playsInline
                    preload="metadata"
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onEnded={() => setPlaying(false)}
                    onClick={togglePlay}
                    className="h-full w-full object-cover cursor-pointer"
                  />

                  <button
                    type="button"
                    onClick={toggleMute}
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/65 text-white hover:bg-black cursor-pointer"
                    title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Sage LCD Telemetry + VU Equalizer + Scrubber */}
              <div className="mt-3 space-y-2.5">
                <div className="lcd-screen flex items-center justify-between gap-2 px-3 py-2 font-mono-tech text-[11px] font-bold">
                  <span>
                    FRM {String(currentFrame).padStart(4, '0')} / {channel.totalFrames}
                  </span>
                  <div className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                    {[0.1, 0.25, 0.05, 0.32, 0.18, 0.4, 0.12, 0.28].map((delay, barIdx) => (
                      <span
                        key={barIdx}
                        className={`w-1 rounded-t-xs bg-[#19241B] ${
                          playing ? 'h-3.5 vu-bar' : 'h-2 vu-bar-idle opacity-65'
                        }`}
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  </div>
                  <span>
                    {currentTime.toFixed(1)}s / {channel.duration}s
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={channel.duration}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  className="deck-slider"
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="keycap-dark flex-1 py-2 text-xs font-bold"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5 text-[#FF4D00]" /> : <Play className="h-3.5 w-3.5 text-[#00A859]" />}
                    <span>{playing ? 'Jeda Preview' : 'Putar Video'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        channel.isDigital ? `#video/${channel.slug}` : `#video/${channel.slug}/editor`
                      )
                    }
                    className="keycap px-3.5 py-2 text-xs font-bold"
                  >
                    <span>{channel.isDigital ? 'Lihat Detail ↗' : 'Coba Edit ↗'}</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* MOD-02 // PRESET PILIHAN */}
      <RevealModule className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
              MOD-02 // PRESET SIAP PAKAI
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
              Preset paling sering dipakai kreator.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('#katalog')}
            className="keycap px-4 py-2 text-xs font-bold"
          >
            <span>Buka Semua Katalog</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {loading && featuredOffers.length === 0
            ? [0, 1].map((idx) => (
                <div key={idx} className="module-panel p-4 space-y-3 animate-pulse">
                  <div className="aspect-[16/10] rounded-xl bg-[#DCDCD4]" />
                  <div className="h-5 w-2/3 rounded bg-[#DCDCD4]" />
                  <div className="h-3.5 w-full rounded bg-[#E6E6DF]" />
                </div>
              ))
            : featuredOffers.map((item, idx) => (
            <motion.div
              key={item.slug}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: idx * 0.08, duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className="group module-panel flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#E2E2DA] px-4 py-2 font-mono-tech text-[10px] font-bold text-[#585A60]">
                <span>{item.code} // {item.aspectLabel}</span>
                <span>{soldCounts?.[item.slug] ?? item.soldCount} TERJUAL</span>
              </div>

              <div className="p-4 flex flex-1 flex-col gap-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-[#262A24] bg-[#18191B]">
                  <img
                    src={item.posterImage}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded bg-[#18191B]/85 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#C9D6C5]">
                    {item.durationSec}s · {item.fps} FPS
                  </span>
                  {item.discountPercent > 0 && (
                    <span className="absolute right-2.5 top-2.5 rounded bg-[#FF4D00] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                      -{item.discountPercent}%
                    </span>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="font-display text-lg font-bold text-[#18191B]">{item.name}</h3>
                  <p className="mt-1 text-xs text-[#585A60] leading-relaxed">{item.tagline}</p>
                </div>

                <div className="flex items-center justify-between border-t border-[#C6C6BE] pt-3">
                  <div>
                    {item.originalPrice > item.price && (
                      <span className="block font-mono-tech text-[11px] line-through text-[#7E8087]">
                        {formatRupiah(item.originalPrice)}
                      </span>
                    )}
                    <span className="font-display text-lg font-bold text-[#18191B]">
                      {formatRupiah(item.price)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.productType !== 'digital_file' && (
                      <button
                        type="button"
                        onClick={() => onNavigate(`#video/${item.slug}/editor`)}
                        className="keycap px-3 py-2 text-xs font-bold"
                      >
                        Intip Editor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate(`#video/${item.slug}`)}
                      className="keycap-primary px-3 py-2 text-xs font-bold"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </RevealModule>

      {/* MOD-03 // ALUR KERJA 4 LANGKAH */}
      <RevealModule className="module-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
              MOD-03 // SIGNAL FLOW
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18191B]">
              Cara pakai dari awal sampai siap upload.
            </h2>
          </div>
          <span className="lcd-screen px-3 py-1 font-mono-tech text-[11px] font-bold">
            4 LANGKAH · OTOMATIS
          </span>
        </div>

        <div className="relative">
          <div className="signal-trace pointer-events-none absolute inset-x-10 top-7 hidden lg:block opacity-60" />
          <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              color: 'bg-[#FF4D00]',
              title: 'Pilih Preset & Bayar QRIS',
              desc: 'Cek dulu isi editor lewat mode Intip Editor, lalu checkout QRIS dari HP.',
            },
            {
              step: '02',
              color: 'bg-[#2E6BE6]',
              title: 'Masuk Template Saya',
              desc: 'Begitu lunas, preset otomatis terbuka di koleksimu lengkap dengan 3×–5× kuota render.',
            },
            {
              step: '03',
              color: 'bg-[#D99B16]',
              title: 'Ganti Foto, Lirik & Lagu',
              desc: 'Upload banyak foto sekaligus, rapikan potongan stiker pakai kuas, & cek Frame Asli.',
            },
            {
              step: '04',
              color: 'bg-[#00A859]',
              title: 'Render & Simpan MP4',
              desc: 'Klik Render MP4 60 FPS, tunggu progres selesai, lalu unduh video bersih tanpa watermark.',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, duration: 0.32 }}
              whileHover={{ y: -2 }}
              className="module-well p-4 space-y-2.5 bg-[#DCDCD4]/95"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono-tech text-xs font-bold text-white shadow ${item.color}`}
                >
                  {item.step}
                </span>
                <span className="font-mono-tech text-[10px] text-[#7E8087]">STEP // {item.step}</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#18191B]">{item.title}</h3>
              <p className="text-xs text-[#585A60] leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
          </div>
        </div>
      </RevealModule>

      {/* MOD-04 // KEUNGGULAN ENGINE */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Layers,
            accent: 'text-[#2E6BE6]',
            code: 'ENG-01',
            title: 'Editor Berbasis Schema',
            desc: 'Setiap slot foto, lirik, dan warna tersusun rapi sesuai kebutuhan presetnya.',
          },
          {
            icon: Scissors,
            accent: 'text-[#FF4D00]',
            code: 'ENG-02',
            title: 'Stiker AI + Kuas Rapihin',
            desc: 'Potong background foto otomatis & rapikan detail pinggiran langsung di kanvas browser.',
          },
          {
            icon: Film,
            accent: 'text-[#D99B16]',
            code: 'ENG-03',
            title: 'Jump Scene Per Babak',
            desc: 'Lompat ke adegan tertentu untuk mengecek hasil foto dan teks sebelum render.',
          },
          {
            icon: Cpu,
            accent: 'text-[#00A859]',
            code: 'ENG-04',
            title: 'Cloud Render 60 FPS',
            desc: 'HP gak bakal panas karena proses encoding H.264 60 FPS berjalan di worker server.',
          },
        ].map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <motion.div
              key={feat.code}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.06, duration: 0.3 }}
              whileHover={{ y: -3 }}
              className="module-panel p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <Icon className={`h-5 w-5 ${feat.accent}`} />
                <span className="font-mono-tech text-[10px] font-bold text-[#7E8087]">
                  {feat.code}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#18191B]">{feat.title}</h3>
              <p className="text-xs text-[#585A60] leading-relaxed">{feat.desc}</p>
            </motion.div>
          );
        })}
      </section>

      {/* MOD-05 // FAQ */}
      <RevealModule className="module-panel p-6 sm:p-8 space-y-5">
        <div>
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#7E8087]">
            MOD-05 // SEBELUM MULAI
          </p>
          <h2 className="font-display text-2xl font-bold text-[#18191B]">
            Pertanyaan yang paling sering ditanyakan.
          </h2>
        </div>

        <div className="space-y-2.5">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl border border-[#C6C6BE] bg-[#FAF9F5] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                >
                  <span className="text-sm font-bold text-[#18191B]">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#585A60] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#FF4D00]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#E2E2DA] px-4 py-3 text-xs sm:text-sm text-[#585A60] leading-relaxed">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </RevealModule>
    </div>
  );
};
