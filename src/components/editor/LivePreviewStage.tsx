import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { AspectRatioKey, EditorConfigState, TemplateOffer, TemplateSchema } from '../../types/preset';

interface LivePreviewStageProps {
  offer: TemplateOffer;
  schema: TemplateSchema;
  config: EditorConfigState;
  currentTimeSec: number;
  aspectOverride?: AspectRatioKey;
  updatingStill: boolean;
}

function getStickerClass(mode: EditorConfigState['stickerMode']): string {
  if (mode === 'circle') return 'rounded-full border-4 border-white shadow-lg';
  if (mode === 'rounded') return 'rounded-2xl border-4 border-white shadow-lg';
  return 'rounded-xl drop-shadow-[0_0_6px_#ffffff] drop-shadow-[0_8px_12px_rgba(0,0,0,0.28)]';
}

export const LivePreviewStage: React.FC<LivePreviewStageProps> = ({
  offer,
  schema,
  config,
  currentTimeSec,
  aspectOverride,
  updatingStill,
}) => {
  const aspect = aspectOverride ?? offer.aspectRatio;
  const activeScene = useMemo(() => {
    let found = schema.scenes[0];
    for (const s of schema.scenes) {
      if (currentTimeSec >= s.timeSec) found = s;
    }
    return found;
  }, [schema.scenes, currentTimeSec]);

  const mediaValues = Object.values(config.media).filter(Boolean);
  const firstImg = mediaValues[0] ?? offer.posterImage;
  const secondImg = mediaValues[1] ?? firstImg;
  const thirdImg = mediaValues[2] ?? firstImg;

  const getSlotSrc = (key: string, fallback: string) =>
    config.stickerMasks[key] || config.media[key] || fallback;

  const stickerBorderCls = getStickerClass(config.stickerMode);

  // Render tailored composition preview per preset family
  const renderComposition = () => {
    if (offer.slug === 'her-paper-editorial') {
      const accent = config.colors.accentColor || '#D63329';
      const headline = config.texts.headline || 'Happy Birthday,';
      const recipient = config.texts.recipientName || 'Someone Special';
      const dateStamp = config.texts.dateStamp || '12 · 17 · 26';
      const msg = config.texts.closingMessage || '';
      const code = activeScene?.code ?? 'CH-01';
      const isDark = code === 'CH-04' || code === 'CH-05';
      const isGallery = code === 'CH-03';
      const isFinale = code === 'CH-06';

      const mainPhotoKey =
        code === 'CH-01'
          ? 'photo01'
          : code === 'CH-02'
            ? 'photo02'
            : code === 'CH-04'
              ? 'photo06'
              : code === 'CH-05'
                ? 'photo07'
                : 'photo09';

      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 transition-colors duration-300"
          style={{
            backgroundColor: isDark ? '#18181A' : '#F6F4EE',
            backgroundImage: isDark
              ? 'linear-gradient(to right, rgba(246,244,238,0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(246,244,238,0.065) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(22,22,24,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,22,24,0.055) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            color: isDark ? '#F6F4EE' : '#18191B',
          }}
        >
          <div className="flex items-center justify-between font-mono-tech text-[9px] font-bold tracking-widest uppercase">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
              <span>{code} — {activeScene?.label}</span>
            </span>
            <span style={{ color: accent }}>{dateStamp}</span>
          </div>

          <div className="my-auto flex flex-col items-center gap-2.5">
            {isGallery ? (
              <div className="grid w-full grid-cols-3 gap-1.5">
                {(['photo03', 'photo04', 'photo05'] as const).map((k, idx) => (
                  <div
                    key={k}
                    className={`bg-white p-1 pb-2.5 shadow-md ${
                      idx === 1 ? '-rotate-2 scale-105' : idx === 0 ? 'rotate-2' : '-rotate-1'
                    }`}
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-[#18191B]">
                      <img src={getSlotSrc(k, firstImg)} alt={k} className="h-full w-full object-cover" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isFinale ? (
              <>
                <div className="text-center leading-tight">
                  <p className="font-serif text-sm italic opacity-85">{headline}</p>
                  <p className="font-display text-lg font-bold tracking-tight" style={{ color: accent }}>
                    {recipient}
                  </p>
                </div>
                <div className="relative w-32 -rotate-2 bg-white p-1.5 pb-4 shadow-lg">
                  <div className="aspect-square overflow-hidden bg-[#18191B]">
                    <img
                      src={getSlotSrc('photo09', firstImg)}
                      alt={recipient}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span
                    className="absolute -right-2 bottom-1.5 rotate-3 rounded border px-1.5 py-0.5 font-mono-tech text-[7px] font-bold bg-white/95"
                    style={{ borderColor: accent, color: accent }}
                  >
                    FOUND YOU
                  </span>
                </div>
                {msg && (
                  <p className="max-w-[215px] rounded border border-current/15 bg-white/80 px-2.5 py-1.5 text-center text-[9px] leading-snug text-[#18191B]">
                    “{msg.slice(0, 110)}{msg.length > 110 ? '...' : ''}”
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="relative w-40 -rotate-1 bg-white p-2 pb-5 shadow-xl">
                  <div className="aspect-square overflow-hidden bg-[#18191B]">
                    <img
                      src={getSlotSrc(mainPhotoKey, firstImg)}
                      alt={mainPhotoKey}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono-tech text-[8px] text-[#585A60]">
                    <span className="italic font-serif text-[#18191B]">{activeScene?.label}</span>
                    <span style={{ color: accent }}>{mainPhotoKey.toUpperCase()}</span>
                  </div>
                </div>
                <span
                  className="rounded px-2 py-0.5 font-mono-tech text-[9px] font-bold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {recipient}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-current/15 pt-2 font-mono-tech text-[9px] opacity-75">
            <span className="truncate max-w-[140px]">{config.audioFileName}</span>
            <span>65s · 60 FPS</span>
          </div>
        </div>
      );
    }

    if (offer.slug === 'her-minimalist-sky') {
      const name = config.texts.recipientName || 'Nama Pasangan';
      const dateStr = config.texts.birthdayDate || '01 JANUARI 2027';
      const msg = config.texts.closingMessage || '';
      const isNight = activeScene?.code === '04' || activeScene?.code === '05';
      const isFinale = activeScene?.code === '06';

      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 transition-colors duration-300"
          style={{
            background: isNight
              ? 'linear-gradient(180deg, #0A1026 0%, #162447 65%, #1F3B6E 100%)'
              : 'linear-gradient(180deg, #CFE8FF 0%, #EAF5FF 52%, #FFF9F0 100%)',
            color: isNight ? '#F4F7FF' : '#16233B',
          }}
        >
          {/* Decorative sky rings */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-current/15" />
          <div className="pointer-events-none absolute -left-8 bottom-14 h-28 w-28 rounded-full border border-current/15" />

          <div className="relative z-10 flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-widest opacity-80">
            <span>CH-{activeScene?.code ?? '01'} // {activeScene?.label}</span>
            <span>{dateStr}</span>
          </div>

          <div className="relative z-10 my-auto flex flex-col items-center gap-3 text-center">
            {isFinale ? (
              <>
                <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-xl">
                  <img
                    src={getSlotSrc('p09', firstImg)}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="font-display text-2xl font-bold italic tracking-tight">{name}</p>
                <div className="rounded-xl bg-white/85 px-3 py-2.5 text-[11px] leading-relaxed text-[#182235] shadow-md backdrop-blur-sm">
                  “{msg.slice(0, 120)}{msg.length > 120 ? '...' : ''}”
                </div>
              </>
            ) : (
              <>
                <div className="grid w-full grid-cols-3 gap-1.5">
                  {[
                    getSlotSrc('blossomCover', firstImg),
                    getSlotSrc('p07', secondImg),
                    getSlotSrc('p08', thirdImg),
                  ].map((src, i) => (
                    <div
                      key={i}
                      className={`overflow-hidden rounded-lg border-2 border-white shadow-md ${
                        i === 1 ? 'aspect-[3/4] -translate-y-1.5 scale-105' : 'aspect-[3/4] opacity-90'
                      }`}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
                <div className="mt-1">
                  <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase opacity-75">
                    DEDICATED TO
                  </p>
                  <p className="font-display text-2xl font-bold tracking-tight">{name}</p>
                </div>
              </>
            )}
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-current/15 pt-2 font-mono-tech text-[10px] opacity-75">
            <span>{config.audioFileName.slice(0, 22)}</span>
            <span>60 FPS</span>
          </div>
        </div>
      );
    }

    if (offer.slug === 'her-wrapped-birthday') {
      const name = config.texts.recipientName || 'Nama Pasangan';
      const dateStr = config.texts.birthdayDate || '01 JANUARI 2027';
      const msg = config.texts.closingMessage || '';
      return (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0E101A] p-4 text-[#F4F4F0]">
          {/* Story Progress Bars */}
          <div className="grid grid-cols-5 gap-1">
            {schema.scenes.map((s) => (
              <div
                key={s.id}
                className={`h-1 rounded-full ${
                  currentTimeSec >= s.timeSec ? 'bg-[#1DB954]' : 'bg-white/20'
                }`}
              />
            ))}
          </div>

          <div className="my-auto space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#1DB954] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#0E101A]">
                WRAPPED // {dateStr}
              </span>
              <span className="font-mono-tech text-[10px] text-white/60">
                {activeScene?.label}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                getSlotSrc('photo01', firstImg),
                getSlotSrc('photo02', secondImg),
                getSlotSrc('photo06', thirdImg),
              ].map((src, i) => (
                <div key={i} className="aspect-square overflow-hidden rounded-lg border border-white/15">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="font-mono-tech text-[10px] text-[#1DB954] uppercase">TOP STORY 2026</p>
              <p className="font-display text-xl font-bold text-white">{name}</p>
              <p className="mt-1 text-[11px] leading-snug text-white/75 line-clamp-3">{msg}</p>
            </div>
          </div>

          <div className="flex items-center justify-between font-mono-tech text-[10px] text-white/50">
            <span>NOW PLAYING</span>
            <span>{config.audioFileName.slice(0, 20)}</span>
          </div>
        </div>
      );
    }

    if (offer.slug === 'teh-hijau-edit') {
      const cream = config.colors.creamBg || '#FAF6EE';
      const matcha = config.colors.matchaColor || '#6A9E5B';
      const stamp = config.colors.stampColor || '#E04F3E';
      const songTitle = config.texts.songTitle || 'TEH HIJAU — TULUS';
      const tag = config.texts.watermarkTag || '@nishiro.studio';
      const hook = config.texts.lyricHook || 'MUNGKIN!';

      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 text-[#171717]"
          style={{
            backgroundColor: cream,
            backgroundImage:
              'linear-gradient(rgba(23,23,23,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(23,23,23,0.06) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="rounded-full border-2 border-[#171717] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-white shadow-[2px_2px_0_#171717]"
              style={{ backgroundColor: matcha }}
            >
              {songTitle}
            </span>
            <span className="font-mono-tech text-[10px] font-bold">{activeScene?.code}</span>
          </div>

          <div className="my-auto flex flex-col items-center gap-3">
            <div className="relative flex items-center justify-center gap-2">
              <div className="live-polaroid-float w-24 bg-white p-1.5 pb-4 border-2 border-[#171717] shadow-[4px_4px_0_#171717]">
                <img
                  src={getSlotSrc('photo1', firstImg)}
                  alt=""
                  className={`aspect-square w-full object-cover ${config.stickerMasks.photo1 ? stickerBorderCls : ''}`}
                />
                <span className="mt-1 block text-center font-mono-tech text-[9px] font-bold">
                  01 // MATCHA
                </span>
              </div>
              <div className="live-polaroid-float-alt w-28 bg-white p-1.5 pb-4 border-2 border-[#171717] shadow-[4px_4px_0_#171717]">
                <img
                  src={getSlotSrc('photo2', secondImg)}
                  alt=""
                  className={`aspect-square w-full object-cover ${config.stickerMasks.photo2 ? stickerBorderCls : ''}`}
                />
                <span className="mt-1 block text-center font-mono-tech text-[9px] font-bold">
                  02 // PRINTER
                </span>
              </div>
            </div>

            <div
              className="rotate-[-2deg] rounded-xl border-2 border-[#171717] px-4 py-1.5 font-display text-2xl font-extrabold text-white shadow-[4px_4px_0_#171717]"
              style={{ backgroundColor: stamp }}
            >
              {hook}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border-2 border-[#171717] bg-white px-2.5 py-1.5 font-mono-tech text-[10px] font-bold">
            <span>REC ● DIGICAM</span>
            <span>{tag}</span>
          </div>
        </div>
      );
    }

    if (offer.slug === 'sticker-beat-drop') {
      const sun = config.colors.sunburstColor || '#FFD426';
      const month = config.texts.monthLabel || 'DESEMBER';
      const hook = config.texts.hookText || 'DATANG!';
      const stamp = config.texts.stampText || 'LAGI';
      const camTag = config.texts.cameraTag || 'DSC_0026';

      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 text-[#171717]"
          style={{
            background: `repeating-conic-gradient(from 0deg, ${sun} 0deg 15deg, #FFF7DC 15deg 30deg)`,
          }}
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg border-2 border-[#171717] bg-white px-2.5 py-1 font-mono-tech text-[10px] font-bold shadow-[2px_2px_0_#171717]">
              {month} · TGL {config.calendarDay}
            </span>
            <span className="rounded-lg border-2 border-[#171717] bg-[#FF4D00] px-2 py-1 font-mono-tech text-[10px] font-bold text-white">
              {stamp}
            </span>
          </div>

          <div className="my-auto flex flex-col items-center gap-3">
            <div className="grid grid-cols-3 gap-2 items-end">
              {['sticker1', 'sticker2', 'sticker3'].map((k, idx) => (
                <div
                  key={k}
                  className={`overflow-hidden bg-white/20 p-1 ${idx === 1 ? '-translate-y-2 scale-110' : ''}`}
                >
                  <img
                    src={getSlotSrc(k, mediaValues[idx] ?? firstImg)}
                    alt=""
                    className={`aspect-square w-20 object-cover ${stickerBorderCls}`}
                  />
                </div>
              ))}
            </div>

            <div className="rounded-xl border-2 border-[#171717] bg-white px-4 py-1.5 font-display text-2xl font-extrabold tracking-tight shadow-[4px_4px_0_#171717]">
              {hook}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border-2 border-[#171717] bg-[#18191B] px-3 py-1.5 font-mono-tech text-[10px] text-[#C9D6C5]">
            <span>MODE: {config.stickerMode.toUpperCase()}</span>
            <span>{camTag}</span>
          </div>
        </div>
      );
    }

    // Default / Rekap 2026 Dual Deck
    if (offer.slug === 'retro-cassette-1x1') {
      const accent = config.colors.accentColor || '#8E1A2A';
      const paper = config.colors.paperBg || '#EFE7D6';
      const watermark = config.texts.watermarkTag || '@nishiro.studio';
      const code = activeScene?.code ?? 'CH-01';

      const sceneBadge =
        code === 'CH-01'
          ? 'VINYL + VU METER'
          : code === 'CH-02'
            ? '35MM SLIDE FILM'
            : code === 'CH-03'
              ? 'C-60 FLIP · 10/10 RATED'
              : code === 'CH-04'
                ? 'RED THREAD PATH'
                : code === 'CH-05'
                  ? 'POLAROID BURST'
                  : code === 'CH-06'
                    ? 'TAPE · BERTEMU'
                    : code === 'CH-07'
                      ? 'FULL WEEK CALENDAR'
                      : 'OUTRO VINYL ARCHIVE';

      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 text-[#23201E]"
          style={{
            backgroundColor: paper,
            backgroundImage:
              'linear-gradient(to right, rgba(142,26,42,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(142,26,42,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Header strip */}
          <div className="flex items-center justify-between font-mono-tech text-[10px]">
            <span
              className="rounded px-2 py-0.5 font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              {code} · {sceneBadge}
            </span>
            <span className="font-bold text-[#23201E]/75">{watermark}</span>
          </div>

          {/* Scene-aware center */}
          {code === 'CH-01' && (
            <div className="my-auto flex items-center justify-center gap-3">
              <div
                className="relative flex h-32 w-32 items-center justify-center rounded-lg border-2 border-[#23201E]/20 p-3 shadow-lg"
                style={{ backgroundColor: accent }}
              >
                <div className="text-center text-[#F6EFE2]">
                  <p className="font-mono-tech text-[8px] tracking-widest opacity-80">SIDE A · 60 FPS</p>
                  <p className="font-display text-sm italic font-bold leading-tight mt-1">
                    Kok Masih Rindu?
                  </p>
                </div>
              </div>
              <div className="relative h-28 w-28 rounded-full bg-[#181716] border-4 border-[#2b2927] shadow-xl flex items-center justify-center">
                <div
                  className="h-10 w-10 rounded-full border-2 border-white/40 flex items-center justify-center"
                  style={{ backgroundColor: accent }}
                >
                  <div className="h-2.5 w-2.5 rounded-full bg-[#EFE7D6]" />
                </div>
              </div>
            </div>
          )}

          {code === 'CH-02' && (
            <div className="my-auto flex flex-col items-center gap-2.5">
              <div className="relative rounded-md border-2 border-[#23201E]/20 bg-[#FAF6EE] p-2 pb-4 shadow-md -rotate-2">
                <div className="mb-1 flex items-center justify-between font-mono-tech text-[8px] text-[#666]">
                  <span>35MM SLIDE FILM</span>
                  <span>01A</span>
                </div>
                <img
                  src={getSlotSrc('photo1', firstImg)}
                  alt=""
                  className="h-28 w-28 rounded-sm object-cover"
                />
              </div>
              <p className="font-display text-lg italic font-bold" style={{ color: accent }}>
                “Kok masih...”
              </p>
            </div>
          )}

          {code === 'CH-03' && (
            <div className="my-auto flex items-center justify-center gap-3">
              <div
                className="relative w-32 rounded-lg border-2 border-[#23201E] p-2.5 text-[#F6EFE2] shadow-md -rotate-3"
                style={{ backgroundColor: accent }}
              >
                <div className="rounded bg-[#FAF6EE] px-2 py-1 text-[#23201E] font-mono-tech text-[9px] font-bold flex justify-between">
                  <span>C-60</span>
                  <span>NR</span>
                </div>
                <div className="mt-2 flex justify-center gap-4">
                  <span className="h-4 w-4 rounded-full bg-[#181716] border-2 border-[#EFE7D6]" />
                  <span className="h-4 w-4 rounded-full bg-[#181716] border-2 border-[#EFE7D6]" />
                </div>
              </div>
              <div className="relative rounded bg-white p-1.5 pb-4 shadow-lg rotate-3">
                <img
                  src={getSlotSrc('photo2', secondImg)}
                  alt=""
                  className="h-24 w-24 object-cover"
                />
                <span
                  className="absolute -right-2 -top-2 rounded border-2 px-1.5 py-0.5 font-mono-tech text-[9px] font-extrabold bg-white/90"
                  style={{ borderColor: accent, color: accent }}
                >
                  10/10 RATED
                </span>
              </div>
            </div>
          )}

          {code === 'CH-04' && (
            <div className="my-auto flex flex-col items-center justify-center gap-2 text-center">
              <p className="font-display text-xl italic font-bold leading-snug text-[#23201E]">
                “...setiap sudut kota
                <br />
                masih menyimpan <span style={{ color: accent, textDecoration: 'underline' }}>jejakmu</span>”
              </p>
              <div className="h-0.5 w-36 rounded-full" style={{ backgroundColor: accent }} />
              <p className="font-mono-tech text-[10px] text-[#585A60]">RED THREAD LYRIC TRACK</p>
            </div>
          )}

          {code === 'CH-05' && (
            <div className="my-auto grid grid-cols-3 gap-2">
              {(['photo3', 'photo4', 'photo5'] as const).map((k, idx) => (
                <div
                  key={k}
                  className={`rounded bg-white p-1 pb-3 shadow-md ${
                    idx === 0 ? '-rotate-3' : idx === 1 ? 'rotate-2 translate-y-1' : '-rotate-1'
                  }`}
                >
                  <img
                    src={getSlotSrc(k, mediaValues[(idx + 2) % Math.max(1, mediaValues.length)] ?? firstImg)}
                    alt=""
                    className="aspect-square w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {code === 'CH-06' && (
            <div className="my-auto flex flex-col items-center gap-2">
              <div className="relative flex items-center gap-2">
                <div className="rounded bg-white p-1 pb-3 shadow-md -rotate-3">
                  <img src={getSlotSrc('photo6', secondImg)} alt="" className="h-24 w-24 object-cover" />
                </div>
                <div className="rounded bg-white p-1 pb-3 shadow-md rotate-3">
                  <img src={getSlotSrc('photo7', thirdImg)} alt="" className="h-24 w-24 object-cover" />
                </div>
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-[#E6D4AA]/90 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#23201E] shadow -rotate-6">
                  ber + temu
                </span>
              </div>
            </div>
          )}

          {(code === 'CH-07' || code === 'CH-08') && (
            <div className="my-auto flex items-center justify-center gap-3">
              <div className="rounded-lg border border-[#23201E]/25 bg-white p-2.5 shadow-md">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono-tech text-[9px] font-bold">WEEK 01</span>
                  <span
                    className="rounded border px-1 font-mono-tech text-[8px] font-bold"
                    style={{ borderColor: accent, color: accent }}
                  >
                    FULL WEEK
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 font-mono-tech text-[9px]">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <span
                      key={d}
                      className={`flex h-5 w-5 items-center justify-center rounded-full ${
                        d === 7 ? 'font-bold text-white' : 'text-[#23201E]'
                      }`}
                      style={d === 7 ? { backgroundColor: accent } : undefined}
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded bg-white p-1.5 pb-4 shadow-md rotate-2">
                <img
                  src={getSlotSrc('photo8', thirdImg)}
                  alt=""
                  className="h-20 w-20 object-cover"
                />
              </div>
            </div>
          )}

          {/* Footer strip */}
          <div className="flex items-center justify-between font-mono-tech text-[9px] text-[#23201E]/70">
            <span>1:1 SQUARE · 1080×1080</span>
            <span>60 FPS · 8 FOTO</span>
          </div>
        </div>
      );
    }

    // Default / Rekap 2026 Dual Deck
    const accent = config.colors.accentColor || '#FF4D00';
    const title = config.texts.recapTitle || 'REKAP 2026';
    const sub = config.texts.recapSub || 'DIRANGKUM OLEH STUDIO KAMU';
    const msg = config.texts.closingMessage || '';
    const isLandscape = aspect === '16:9';

    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#141518] p-4 text-[#F4F4F0]">
        <div className="flex items-center justify-between font-mono-tech text-[10px] text-white/70">
          <span>ASPECT {aspect} // 60 FPS</span>
          <span style={{ color: accent }}>{activeScene?.label}</span>
        </div>

        <div className={`my-auto flex ${isLandscape ? 'flex-row items-center gap-4' : 'flex-col gap-3'}`}>
          <div className={isLandscape ? 'w-1/2 space-y-1.5' : 'text-center space-y-1'}>
            <p className="font-mono-tech text-[10px] tracking-widest uppercase" style={{ color: accent }}>
              {sub}
            </p>
            <h4 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {title}
            </h4>
            <p className="text-[11px] text-white/70 line-clamp-2">{msg}</p>
          </div>

          <div className={`grid grid-cols-3 gap-1.5 ${isLandscape ? 'w-1/2' : 'w-full'}`}>
            {['recap1', 'recap2', 'recap3', 'recap4', 'recap5', 'recap6'].map((k, idx) => (
              <div key={k} className="aspect-square overflow-hidden rounded-md border border-white/15">
                <img
                  src={getSlotSrc(k, mediaValues[idx % Math.max(1, mediaValues.length)] ?? firstImg)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between font-mono-tech text-[10px] text-white/50">
          <span>6 MOMEN TERPILIH</span>
          <span>AUTO LOOP</span>
        </div>
      </div>
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <motion.div
        key={activeScene?.id ?? 'scene'}
        initial={{ opacity: 0.72, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="h-full w-full"
      >
        {renderComposition()}
      </motion.div>

      {updatingStill && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-none absolute right-2.5 top-2.5 z-20 rounded border border-[#262A24] bg-[#C9D6C5]/95 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#19241B] shadow"
        >
          SYNC FRAME...
        </motion.div>
      )}
    </div>
  );
};
