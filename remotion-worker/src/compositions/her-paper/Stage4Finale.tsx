import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, useVideoConfig } from 'remotion';
import { resolveAsset, spring30, useFrame30 } from './SharedPaperUI';
import {
  ArchivalPaperCanvas,
  ArchivalRubberStamp,
  EditorialCutoutLine,
  EditorialPolaroid,
  FrostedMaskingTape,
  getBoil,
  getStopStep,
  monoFont,
  PaperCutCloud,
  serifFont,
  serifRegularFont,
  TornPaperStrip,
  uiFont,
} from './PaperEngine';

/* ============================================================================
 * 1. SCULPTURAL FOLDED ORIGAMI PAPER BIRD (Flaps gently at 12fps stop-motion!)
 * ========================================================================== */
const PaperOrigamiBird: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotDeg?: number;
  frame30: number;
  seed?: number;
  accentColor?: string;
  opacity?: number;
}> = ({
  x,
  y,
  scale = 1,
  rotDeg = 0,
  frame30,
  seed = 1,
  accentColor = '#D63329',
  opacity = 1,
}) => {
  if (opacity <= 0.01) return null;
  const step = getStopStep(frame30, 3);
  const flap = Math.sin(step * 1.45 + seed * 2.1); // -1..1 stepped wing flap!
  const wingTipY = -28 - flap * 22;

  return (
    <svg
      width={110 * scale}
      height={110 * scale}
      viewBox="-55 -55 110 110"
      style={{
        position: 'absolute',
        left: x - 55 * scale,
        top: y - 55 * scale,
        transform: `rotate(${rotDeg}deg)`,
        opacity,
        overflow: 'visible',
        pointerEvents: 'none',
      }}
    >
      {/* Offset physical shadow */}
      <polygon
        points={`-36,4 0,-8 44,-6 6,16 -24,24`}
        fill="rgba(22,18,14,0.12)"
        transform="translate(10, 16)"
      />
      {/* Far flapping wing */}
      <polygon
        points={`-6,-4 10,-6 -4,${wingTipY - 6}`}
        fill="#E7E3DA"
        stroke="#18181A"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Body triangle */}
      <polygon
        points="-36,6 0,-8 44,-6 6,16"
        fill="#FFFFFF"
        stroke="#18181A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Accent chest fold */}
      <polygon points="0,-8 44,-6 10,8" fill={accentColor} opacity="0.88" />
      {/* Near flapping wing */}
      <polygon
        points={`-12,2 14,0 -16,${wingTipY}`}
        fill="#FDFCF9"
        stroke="#18181A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/* ============================================================================
 * 2. MINIMALIST PRESSED BOTANICAL SPRIG TAPED TO THE PAGE
 * ========================================================================== */
const PressedBotanicalSprig: React.FC<{
  drawProgress: number;
  frame30: number;
  accentColor: string;
  flipX?: boolean;
  style?: React.CSSProperties;
}> = ({ drawProgress, frame30, accentColor, flipX = false, style }) => {
  const p = Math.max(0, Math.min(1, drawProgress));
  const boil = getBoil(frame30, flipX ? 611 : 612, 0.8, 0.35, 4);

  return (
    <div
      style={{
        width: 240,
        height: 280,
        position: 'absolute',
        pointerEvents: 'none',
        transform: `${flipX ? 'scaleX(-1)' : ''} translate(${boil.x}px, ${boil.y}px) rotate(${boil.rot}deg)`,
        ...style,
      }}
    >
      <svg width="240" height="280" viewBox="0 0 240 280" style={{ overflow: 'visible' }}>
        {/* Main pressed dried stem */}
        <path
          d="M 28 265 C 58 195, 118 115, 198 34"
          fill="none"
          stroke="#27272A"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="340"
          strokeDashoffset={340 * (1 - p)}
        />
        {/* Delicate pressed botanical leaves */}
        {[
          { x: 74, y: 196, rot: -55, th: 0.25 },
          { x: 96, y: 174, rot: 22, th: 0.36 },
          { x: 122, y: 132, rot: -62, th: 0.50 },
          { x: 146, y: 108, rot: 18, th: 0.62 },
          { x: 170, y: 74, rot: -52, th: 0.74 },
        ].map((lf, i) => {
          const s = interpolate(p, [lf.th, lf.th + 0.22], [0, 1], {
            easing: Easing.out(Easing.back(1.4)),
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (s <= 0.01) return null;
          return (
            <g
              key={i}
              transform={`translate(${lf.x}, ${lf.y}) rotate(${lf.rot}) scale(${s})`}
            >
              <path
                d="M 0 0 C 12 -14, 34 -12, 48 0 C 34 12, 12 14, 0 0 Z"
                fill="#EAE6DC"
                stroke="#27272A"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
        {/* Tiny accent crimson dried flower buds at tip */}
        {p > 0.78 && (
          <g
            transform={`translate(198, 34) scale(${interpolate(p, [0.78, 1], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`}
          >
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-11"
                rx="6"
                ry="11"
                fill={accentColor}
                opacity="0.88"
                stroke="#FDFCF9"
                strokeWidth="1"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="4" fill="#FDFCF9" />
          </g>
        )}
      </svg>

      {/* Tiny frosted tape holding the pressed stem onto the paper! */}
      <FrostedMaskingTape
        width={96}
        height={28}
        angleDeg={36}
        slapFrame30={p > 0.35 ? 10 : -1}
        style={{ top: 176, left: 32 }}
      />
    </div>
  );
};

/* ============================================================================
 * 3. ANALOG 35MM FILM CONTACT STRIP (Showcases photo01..04 beside hero Polaroid!)
 * ========================================================================== */
const AnalogFilmStrip: React.FC<{
  photos: string[];
  accentColor: string;
  frame30: number;
  style?: React.CSSProperties;
}> = ({ photos, accentColor, frame30, style }) => {
  const boil = getBoil(frame30, 688, 0.9, 0.3, 4);
  return (
    <div
      style={{
        width: 248,
        backgroundColor: '#19191B',
        borderRadius: 4,
        padding: '18px 26px',
        boxShadow:
          '0 24px 48px rgba(24, 20, 14, 0.22), 0 6px 14px rgba(24, 20, 14, 0.12)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${4.2 + boil.rot}deg)`,
        ...style,
      }}
    >
      {/* Left & Right 35mm Sprocket Perforation Holes */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => (
        <React.Fragment key={idx}>
          <div
            style={{
              position: 'absolute',
              left: 7,
              top: 22 + idx * 54,
              width: 11,
              height: 18,
              borderRadius: 2,
              backgroundColor: '#F6F4EE',
              opacity: 0.85,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 7,
              top: 22 + idx * 54,
              width: 11,
              height: 18,
              borderRadius: 2,
              backgroundColor: '#F6F4EE',
              opacity: 0.85,
            }}
          />
        </React.Fragment>
      ))}

      {photos.map((src, idx) => (
        <div key={idx} style={{ position: 'relative' }}>
          <div
            style={{
              width: '100%',
              height: 144,
              overflow: 'hidden',
              borderRadius: 2,
              backgroundColor: '#2A2A2D',
            }}
          >
            <Img
              src={resolveAsset(src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </div>
          <div
            style={{
              marginTop: 4,
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: monoFont,
              fontSize: 11,
              fontWeight: 700,
              color: idx % 2 === 0 ? accentColor : 'rgba(246, 244, 238, 0.55)',
              letterSpacing: '0.12em',
            }}
          >
            <span>0{idx + 1}A</span>
            <span>KODAK 400</span>
          </div>
        </div>
      ))}
    </div>
  );
};

/* ============================================================================
 * CHAPTER 6 (0:51.0 - 1:05.0 | 420*s frames): GRAND POP-UP EDITORIAL FINALE
 * Phase 6A (0..258): Full-Page Tear-Open -> "'Til I found her..." + Pressed Botanical + [photo08]
 * Climax Drop (248..296): Origami Birds & Paper Confetti Explosion!
 * Phase 6B (254..420): Pop-Up Editorial Spread ([photo09] + 35mm Strip + Unfolding Letter Card!)
 * ========================================================================== */
export const PaperChapter6PopUpFinale: React.FC<{
  headline: string;
  recipientName: string;
  dateStamp: string;
  closingMessage: string;
  accentColor: string;
  photo01: string;
  photo02: string;
  photo03: string;
  photo04: string;
  photo08: string;
  photo09: string;
}> = ({
  headline,
  recipientName,
  dateStamp,
  closingMessage,
  accentColor,
  photo01,
  photo02,
  photo03,
  photo04,
  photo08,
  photo09,
}) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // ---- OPENING FULL-PAGE DARK TEAR-OPEN (f=16..46): Cleanly rips away dark sheet right after fade! ----
  const darkTearOpen = spring30(frame - 16, fps, { damping: 16, stiffness: 88 });
  const darkGap = interpolate(darkTearOpen, [0, 1], [0, 620]);

  // ---- PHASE 6A (10..258): Slow Push-In "'Til I found her..." ----
  const phase6AFade = interpolate(frame, [242, 260], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pushIn6A =
    interpolate(frame, [0, 232], [0.98, 1.055], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) +
    interpolate(frame, [232, 260], [0, 0.14], {
      easing: Easing.in(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  const p08Pop = spring30(frame - 22, fps, { damping: 16, stiffness: 90 });
  const sprigDraw = interpolate(frame, [18, 95], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ---- ORCHESTRAL EXPLOSION FLASH + ORIGAMI BIRDS (f=248..360) ----
  const climaxFlash = interpolate(frame, [246, 259, 282], [0, 0.88, 0], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ---- PHASE 6B (254..420): POP-UP EDITORIAL SPREAD + UNFOLDING LETTER CARD ----
  const spreadPop = spring30(frame - 256, fps, { damping: 15, stiffness: 94 });
  const stripPop = spring30(frame - 264, fps, { damping: 15, stiffness: 86 });
  const letterUnfold = spring30(frame - 268, fps, { damping: 16, stiffness: 82 });
  const nameSweep = interpolate(frame, [266, 294], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const origamiBirds = [
    { x0: 540, y0: 980, x1: 110, y1: 240, rot: -22, sc: 0.92, d: 0 },
    { x0: 540, y0: 980, x1: 950, y1: 270, rot: 16, sc: 0.86, d: 3 },
    { x0: 540, y0: 980, x1: 140, y1: 1290, rot: -14, sc: 0.78, d: 6 },
    { x0: 540, y0: 980, x1: 940, y1: 1320, rot: 20, sc: 0.84, d: 4 },
  ];

  const confettiScraps = Array.from({ length: 14 }, (_, i) => ({
    x: 68 + ((i * 77) % 940),
    yStart: 220 + ((i * 113) % 1350),
    w: 18 + (i % 3) * 10,
    h: 12 + (i % 2) * 8,
    rot: (i * 41) % 360,
    color: i % 3 === 0 ? accentColor : i % 3 === 1 ? '#18181A' : '#FFFFFF',
  }));

  // Split closingMessage cleanly by sentence for graceful staggered reveal inside letter card
  const sentences = closingMessage
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const noteSentences = sentences.length > 0 ? sentences : [closingMessage];

  // Clean fade-out synced to soft piano ending
  const endingFade = interpolate(frame, [390, 420], [1, 0], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#F6F4EE' }}>
      <AbsoluteFill style={{ opacity: endingFade }}>
        <ArchivalPaperCanvas
          tone="light"
          showGrid
          frame30={frame + 1530}
          accentColor={accentColor}
        />

        {/* ===================================================================
         * PHASE 6A (0..258): "'Til I found her..." + Pressed Botanical + [photo08]
         * ================================================================= */}
        {phase6AFade > 0.01 && (
          <AbsoluteFill
            style={{
              opacity: phase6AFade,
              transform: `scale(${pushIn6A})`,
              transformOrigin: '50% 48%',
            }}
          >
            {/* Top Archival Masthead */}
            <div
              style={{
                position: 'absolute',
                top: 94,
                left: 78,
                right: 78,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 999,
                    backgroundColor: accentColor,
                  }}
                />
                <span
                  style={{
                    fontFamily: monoFont,
                    fontSize: 21,
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    color: '#18181A',
                  }}
                >
                  NO. 06 / 06 — FINALLY
                </span>
              </div>
              <span
                style={{
                  fontFamily: monoFont,
                  fontSize: 20,
                  fontWeight: 700,
                  color: accentColor,
                  letterSpacing: '0.14em',
                }}
              >
                {dateStamp}
              </span>
            </div>

            {/* Minimalist Pressed Botanical Sprigs taped on opposite corners */}
            <PressedBotanicalSprig
              drawProgress={sprigDraw}
              frame30={frame}
              accentColor={accentColor}
              style={{ top: 148, left: 16 }}
            />
            <PressedBotanicalSprig
              drawProgress={sprigDraw}
              frame30={frame}
              accentColor={accentColor}
              flipX
              style={{ bottom: 132, right: 16 }}
            />

            {/* Soft Sculpted Paper Clouds */}
            <PaperCutCloud
              width={270}
              frame30={frame}
              seed={61}
              style={{ position: 'absolute', top: 590, right: 44 }}
            />
            <PaperCutCloud
              width={240}
              frame30={frame}
              seed={62}
              style={{ position: 'absolute', top: 1380, left: 54 }}
            />

            <AbsoluteFill
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 44,
                paddingTop: 32,
              }}
            >
              {/* Big Editorial Serif Cutout "'Til I found her…" */}
              <div
                style={{
                  width: 940,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                }}
              >
                <EditorialCutoutLine
                  localFrame30={frame - 18}
                  duration30={236}
                  fontSize={72}
                  accentColor={accentColor}
                  align="center"
                  words={[
                    { text: '’Til', delay: 0, serif: true },
                    { text: 'I', delay: 8, serif: true },
                    {
                      text: 'found',
                      delay: 16,
                      serif: true,
                      italic: true,
                      patch: 'white',
                      underline: true,
                      tiltDeg: -1.8,
                    },
                    {
                      text: 'her…',
                      delay: 26,
                      serif: true,
                      italic: true,
                      accentText: true,
                    },
                  ]}
                />
                <EditorialCutoutLine
                  localFrame30={frame - 68}
                  duration30={186}
                  fontSize={36}
                  accentColor={accentColor}
                  align="center"
                  words={[
                    { text: 'the', delay: 0 },
                    { text: 'one', delay: 5 },
                    { text: 'my', delay: 10 },
                    { text: 'heart', delay: 15 },
                    { text: 'was', delay: 20 },
                    {
                      text: 'WAITING FOR ♥',
                      delay: 26,
                      patch: 'accent',
                      tiltDeg: 1.6,
                    },
                  ]}
                />
              </div>

              {/* Clean Editorial Polaroid [photo08] pinned with metallic paperclip */}
              <div
                style={{
                  position: 'relative',
                  transform: `translateY(${interpolate(p08Pop, [0, 1], [85, 0])}px) scale(${interpolate(p08Pop, [0, 1], [0.88, 1])})`,
                }}
              >
                <EditorialPolaroid
                  src={photo08}
                  width={640}
                  photoHeight={620}
                  caption="every path led here"
                  indexLabel="FIG. 08"
                  frame30={frame}
                  duration30={250}
                  tiltDeg={-2.0}
                  showClip
                  accentColor={accentColor}
                  seed={81}
                />

                <ArchivalRubberStamp
                  label="FOUND YOU"
                  slapFrame30={frame - 74}
                  frame30={frame}
                  accentColor={accentColor}
                  tiltDeg={7}
                  style={{ position: 'absolute', bottom: 110, right: -56, zIndex: 10 }}
                />
              </div>
            </AbsoluteFill>
          </AbsoluteFill>
        )}

        {/* ===================================================================
         * PHASE 6B (254..420): POP-UP EDITORIAL SCRAPBOOK GRAND FINALE!
         * Hero [photo09] + 35mm Analog Film Strip (photo01..04) + Unfolding Letter Card!
         * ================================================================= */}
        {frame >= 254 && (
          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '74px 56px 64px',
            }}
          >
            {/* Festive Tactile Paper Confetti Scraps drifting at 10fps boil */}
            {confettiScraps.map((c, idx) => {
              const loc = Math.max(0, frame - 256);
              const pop = spring30(loc - (idx % 5) * 2, fps, { damping: 14, stiffness: 120 });
              const boil = getBoil(frame, 900 + idx, 2.0, 2.4, 3);
              const fall = loc * (0.45 + (idx % 3) * 0.22);
              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: c.x + boil.x,
                    top: c.yStart + fall + boil.y,
                    width: c.w,
                    height: c.h,
                    backgroundColor: c.color,
                    opacity: 0.78 * pop,
                    transform: `rotate(${c.rot + loc * 1.4 + boil.rot}deg) scale(${pop})`,
                    boxShadow: '2px 4px 8px rgba(24,20,14,0.14)',
                    pointerEvents: 'none',
                  }}
                />
              );
            })}

            {/* Sculpted Flapping Origami Paper Birds flying outward from climax! */}
            {origamiBirds.map((b, idx) => {
              const bp = interpolate(frame, [254 + b.d, 316 + b.d], [0, 1], {
                easing: Easing.out(Easing.cubic),
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const bx = interpolate(bp, [0, 1], [b.x0, b.x1]);
              const by = interpolate(bp, [0, 1], [b.y0, b.y1]);
              const bOp = interpolate(frame, [254 + b.d, 264 + b.d], [0, 0.94], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <PaperOrigamiBird
                  key={idx}
                  x={bx}
                  y={by}
                  scale={b.sc}
                  rotDeg={b.rot}
                  frame30={frame}
                  seed={idx + 1}
                  accentColor={accentColor}
                  opacity={bOp}
                />
              );
            })}

            {/* TOP CUSTOMIZABLE EDITORIAL HERO TITLE */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                zIndex: 5,
                transform: `translateY(${interpolate(spreadPop, [0, 1], [36, 0])}px)`,
                opacity: interpolate(frame, [255, 265], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              {/* Crimson Postage Stamp Eyebrow */}
              <TornPaperStrip
                variant="accent"
                accentColor={accentColor}
                frame30={frame}
                seed={95}
                tiltDeg={-1.4}
                padding="7px 22px"
              >
                <span
                  style={{
                    fontFamily: monoFont,
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: '0.18em',
                    color: '#FDFCF9',
                  }}
                >
                  I FOUND HER · {dateStamp}
                </span>
              </TornPaperStrip>

              {/* Customizable Headline ("Happy Birthday,") */}
              <div
                style={{
                  marginTop: 18,
                  fontFamily: uiFont,
                  fontSize: 42,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: '#18181A',
                  lineHeight: 1.08,
                }}
              >
                {headline}
              </div>

              {/* Customizable Recipient Name on Crisp White Torn Paper Strip */}
              <div style={{ marginTop: 6 }}>
                <TornPaperStrip
                  variant="white"
                  frame30={frame}
                  seed={96}
                  tiltDeg={1.1}
                  padding="8px 34px 16px"
                >
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    <span
                      style={{
                        fontFamily: serifFont,
                        fontStyle: 'italic',
                        fontSize: 78,
                        fontWeight: 700,
                        color: accentColor,
                        lineHeight: 1.05,
                        paddingRight: 10,
                      }}
                    >
                      {recipientName}
                    </span>
                    <svg
                      width="100%"
                      height="14"
                      viewBox="0 0 260 14"
                      preserveAspectRatio="none"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: -10,
                        overflow: 'visible',
                      }}
                    >
                      <path
                        d="M 4 8 C 72 3, 184 12, 256 6"
                        fill="none"
                        stroke="#18181A"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="280"
                        strokeDashoffset={280 * (1 - nameSweep)}
                      />
                    </svg>
                  </div>
                </TornPaperStrip>
              </div>
            </div>

            {/* POP-UP ASYMMETRIC EDITORIAL PHOTO SPREAD: Hero Polaroid [photo09] + 35mm Film Strip! */}
            <div
              style={{
                marginTop: 34,
                width: 940,
                height: 690,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 4,
              }}
            >
              {/* Left-Center Main Hero Polaroid [photo09] */}
              <div
                style={{
                  position: 'absolute',
                  left: 34,
                  top: 30,
                  transform: `translateY(${interpolate(spreadPop, [0, 1], [110, 0])}px) scale(${interpolate(spreadPop, [0, 1], [0.82, 1])})`,
                  zIndex: 6,
                }}
              >
                <EditorialPolaroid
                  src={photo09}
                  width={585}
                  photoHeight={500}
                  caption="my favorite chapter"
                  indexLabel="FIG. 09"
                  frame30={Math.max(0, frame - 256)}
                  duration30={165}
                  tiltDeg={-2.6}
                  tapeLeftDelay={10}
                  tapeRightDelay={16}
                  accentColor={accentColor}
                  seed={99}
                />

                <ArchivalRubberStamp
                  label="FOREVER ♥"
                  slapFrame30={frame - 278}
                  frame30={frame}
                  accentColor={accentColor}
                  tiltDeg={-6}
                  style={{ position: 'absolute', bottom: 96, left: -24, zIndex: 12 }}
                />
              </div>

              {/* Right Overlapping 35mm Analog Contact Strip (photo01..04!) */}
              <div
                style={{
                  position: 'absolute',
                  right: 26,
                  top: -12,
                  transform: `translateY(${interpolate(stripPop, [0, 1], [160, 0])}px) scale(${interpolate(stripPop, [0, 1], [0.85, 1])})`,
                  zIndex: 5,
                }}
              >
                <AnalogFilmStrip
                  photos={[photo01, photo02, photo03, photo04]}
                  accentColor={accentColor}
                  frame30={frame}
                />
              </div>
            </div>

            {/* UNFOLDING FOLDED WHITE LETTER CARD (100% Buyer-Editable Closing Message!) */}
            <div
              style={{
                marginTop: 26,
                width: 920,
                perspective: 1200,
                zIndex: 6,
              }}
            >
              <div
                style={{
                  backgroundColor: '#FDFCF9',
                  borderRadius: 6,
                  border: '1px solid rgba(24, 24, 26, 0.12)',
                  boxShadow:
                    '0 22px 48px rgba(24, 20, 14, 0.14), 0 6px 14px rgba(24, 20, 14, 0.08)',
                  padding: '30px 42px 32px',
                  position: 'relative',
                  textAlign: 'center',
                  transformOrigin: '50% 0%',
                  transform: `rotateX(${interpolate(letterUnfold, [0, 1], [-68, 0])}deg) translateY(${interpolate(letterUnfold, [0, 1], [44, 0])}px)`,
                  opacity: interpolate(frame, [266, 278], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                {/* Realistic horizontal paper-fold crease line across middle of stationery */}
                <div
                  style={{
                    position: 'absolute',
                    left: 24,
                    right: 24,
                    top: '50%',
                    height: 1,
                    backgroundColor: 'rgba(24, 24, 26, 0.06)',
                    pointerEvents: 'none',
                  }}
                />
                {/* Tiny crimson seal heart pinned at top center of letter */}
                <div
                  style={{
                    position: 'absolute',
                    top: -18,
                    left: '50%',
                    marginLeft: -18,
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    backgroundColor: accentColor,
                    color: '#FDFCF9',
                    fontSize: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(24,18,14,0.2)',
                  }}
                >
                  ♥
                </div>

                <div
                  style={{
                    fontFamily: serifRegularFont,
                    fontSize: 27,
                    lineHeight: 1.56,
                    color: '#18181A',
                    position: 'relative',
                  }}
                >
                  {noteSentences.map((sentence, idx) => {
                    const sStart = 278 + idx * 14;
                    const sIn = interpolate(frame, [sStart, sStart + 16], [0, 1], {
                      easing: Easing.out(Easing.cubic),
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    });
                    const isFirst = idx === 0;
                    const isLast = idx === noteSentences.length - 1;
                    return (
                      <span
                        key={idx}
                        style={{
                          opacity: sIn,
                          color: isLast ? '#111113' : '#2A2A2D',
                          fontWeight: isLast ? 600 : 400,
                        }}
                      >
                        {isFirst ? '“' : ' '}
                        {sentence}
                        {isLast ? '” ' : ''}
                        {isLast && <span style={{ color: accentColor }}>♥</span>}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </AbsoluteFill>
        )}

        {/* FULL-PAGE DARK CHARCOAL TEAR-OPEN CURTAINS AT START OF CHAPTER 6 (f=0..34)! */}
        {darkTearOpen < 0.995 && (
          <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 35 }}>
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: -darkGap,
                width: 600,
              }}
            >
              <svg width="600" height="1920" viewBox="0 0 600 1920">
                <path
                  d="M 0 0 L 555 0 L 585 160 L 545 330 L 588 510 L 548 690 L 586 870 L 542 1050 L 584 1230 L 546 1410 L 588 1590 L 548 1760 L 558 1920 L 0 1920 Z"
                  fill="#EAE6DC"
                />
                <path
                  d="M 0 0 L 538 0 L 568 160 L 528 330 L 571 510 L 531 690 L 569 870 L 525 1050 L 567 1230 L 529 1410 L 571 1590 L 531 1760 L 541 1920 L 0 1920 Z"
                  fill="#18181A"
                />
              </svg>
            </div>
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: -darkGap,
                width: 600,
              }}
            >
              <svg width="600" height="1920" viewBox="0 0 600 1920">
                <path
                  d="M 45 0 L 15 160 L 55 330 L 12 510 L 52 690 L 14 870 L 58 1050 L 16 1230 L 54 1410 L 12 1590 L 52 1760 L 42 1920 L 600 1920 L 600 0 Z"
                  fill="#EAE6DC"
                />
                <path
                  d="M 62 0 L 32 160 L 72 330 L 29 510 L 69 690 L 31 870 L 75 1050 L 33 1230 L 71 1410 L 29 1590 L 69 1760 L 59 1920 L 600 1920 L 600 0 Z"
                  fill="#18181A"
                />
              </svg>
            </div>
          </AbsoluteFill>
        )}

        {/* Sunlit Paper Climax Flash right on orchestral explosion ("I FOUND HEEER!!") */}
        {climaxFlash > 0.01 && (
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background:
                'radial-gradient(circle at 50% 48%, #FFFFFF 0%, #F6F4EE 60%, rgba(246,244,238,0) 100%)',
              opacity: climaxFlash,
              zIndex: 38,
            }}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
