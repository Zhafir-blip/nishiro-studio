import React from 'react';
import { AbsoluteFill, Easing, interpolate, useVideoConfig } from 'remotion';
import { spring30, useFrame30 } from './SharedPaperUI';
import {
  ArchivalPaperCanvas,
  ArchivalRubberStamp,
  EditorialCutoutLine,
  EditorialPolaroid,
  FrostedMaskingTape,
  getBoil,
  monoFont,
  PaperBurnCorner,
  PaperCutCloud,
  PaperCutHeart,
  PaperRipCurtain,
  serifFont,
} from './PaperEngine';

/* ============================================================================
 * CHAPTER 4 (0:26.8 - 0:39.8 | 410*s frames): PAPER HEART — DEAD INSIDE -> ALIVE!
 * "Hold me close / Look me dead in my eyes / Dead inside / With you, I'm alive"
 * ========================================================================== */
export const PaperChapter4HeartAlive: React.FC<{
  photo06: string;
  dateStamp: string;
  accentColor: string;
}> = ({ photo06, dateStamp, accentColor }) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // 1) "Hold me close": Polaroid & handwritten slip physically slide close together (f=4..48)
  const holdClose = spring30(frame - 4, fps, { damping: 16, stiffness: 86 });
  const slipSlide = interpolate(holdClose, [0, 1], [115, 0]);

  // 2) "Look me dead in my eyes": Editorial viewfinder brackets snap in tightly (f=94..184)
  const cropLock = interpolate(frame, [94, 118, 178, 192], [0, 1, 1, 0], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eyeZoom = 1 + cropLock * 0.085;

  // 3) "Dead inside" -> "With you, I'm alive!": Paper Heart enters cracked at f=180, mends at f=268!
  const heartEnter = spring30(frame - 178, fps, { damping: 15, stiffness: 92 });
  const heartAlive = interpolate(frame, [268, 304], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Lub-dub heartbeat punches once alive!
  const aliveBeats = [282, 314, 344, 372];
  const beatPulse = aliveBeats.reduce((acc, bt) => {
    const dt = frame - bt;
    if (dt < 0 || dt > 22) return acc;
    const lub = Math.exp(-Math.pow((dt - 3.5) / 2.8, 2));
    const dub = 0.52 * Math.exp(-Math.pow((dt - 10) / 3.0, 2));
    return Math.max(acc, lub + dub);
  }, 0);

  // Hand-drawn chalk ECG path springing to life at f=268!
  const ecgDraw = interpolate(frame, [182, 368], [0.08, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ecgAmp = 0.12 + heartAlive * 0.95;
  const ecgPath = [
    'M 0 50',
    'L 140 50',
    'L 165 44',
    'L 182 54',
    `L 200 ${50 - 34 * ecgAmp}`,
    `L 218 ${50 + 26 * ecgAmp}`,
    'L 238 50',
    'L 420 50',
    'L 442 42',
    'L 460 56',
    `L 480 ${50 - 44 * ecgAmp}`,
    `L 500 ${50 + 32 * ecgAmp}`,
    'L 522 50',
    'L 710 50',
    `L 732 ${50 - 46 * ecgAmp}`,
    `L 752 ${50 + 34 * ecgAmp}`,
    'L 774 50',
    'L 920 50',
  ].join(' ');

  // Paper confetti scraps bursting softly around Polaroid when alive!
  const scraps = [
    { x: 118, y: 420, rot: -24, w: 32, h: 18, c: accentColor },
    { x: 932, y: 440, rot: 18, w: 28, h: 16, c: '#FDFCF9' },
    { x: 145, y: 980, rot: 34, w: 24, h: 24, c: '#FDFCF9' },
    { x: 912, y: 950, rot: -16, w: 34, h: 18, c: accentColor },
    { x: 210, y: 1210, rot: 12, w: 22, h: 14, c: accentColor },
    { x: 865, y: 1230, rot: -28, w: 26, h: 16, c: '#FDFCF9' },
  ];

  // Exit Transition (366..390): COMPLETES BEFORE TransitionSeries fade at 390..410!
  const ripOutLight = interpolate(frame, [366, 390], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const couplets = [
    {
      start: 6,
      end: 96,
      row1: [
        { text: '“Hold', delay: 0 },
        { text: 'me', delay: 5 },
        { text: 'close”', delay: 10, serif: true, italic: true, patch: 'white' as const, underline: true },
      ],
      row2: [
        { text: 'look', delay: 0 },
        { text: 'me', delay: 4 },
        { text: 'DEAD IN MY EYES', delay: 9, patch: 'accent' as const, tiltDeg: -1.8 },
      ],
      row2Delay: 24,
    },
    {
      start: 92,
      end: 184,
      row1: [
        { text: '“Dead', delay: 0 },
        { text: 'in', delay: 5 },
        { text: 'my eyes”', delay: 10, serif: true, italic: true, patch: 'white' as const, underline: true },
      ],
      row2: [
        { text: '’til', delay: 0 },
        { text: 'the', delay: 4 },
        { text: 'day', delay: 8 },
        { text: 'that', delay: 12 },
        { text: 'I', delay: 16 },
        { text: 'die', delay: 20, serif: true, italic: true, accentText: true },
      ],
      row2Delay: 24,
    },
    {
      start: 180,
      end: 272,
      row1: [
        { text: '“Dead', delay: 0 },
        { text: 'inside”', delay: 7, serif: true, italic: true, patch: 'cream' as const },
      ],
      row2: [
        { text: 'I', delay: 0 },
        { text: 'just', delay: 4 },
        { text: 'wanna', delay: 9 },
        { text: 'FEEL ALIVE', delay: 15, patch: 'white' as const, tiltDeg: 1.6 },
      ],
      row2Delay: 24,
    },
    {
      start: 268,
      end: 390,
      row1: [
        { text: '“With you,', delay: 0 },
        { text: 'I’m alive”', delay: 9, serif: true, italic: true, patch: 'accent' as const, tiltDeg: -2.0 },
      ],
      row2: [
        { text: 'with', delay: 0 },
        { text: 'you,', delay: 5 },
        { text: 'I’m', delay: 10 },
        { text: 'alive ♥', delay: 15, serif: true, italic: true, accentText: true, underline: true },
      ],
      row2Delay: 26,
    },
  ];

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <ArchivalPaperCanvas
        tone="dark"
        showGrid
        frame30={frame + 804}
        accentColor={accentColor}
      />

      {/* Warm crimson/paper pulse glow behind frame once heart awakens! */}
      {heartAlive > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '52%',
            width: 960,
            height: 960,
            borderRadius: 999,
            transform: `translate(-50%, -50%) scale(${0.75 + heartAlive * 0.25 + beatPulse * 0.12})`,
            background: `radial-gradient(circle, ${accentColor}38 0%, rgba(253, 252, 249, 0.06) 50%, transparent 72%)`,
            opacity: heartAlive,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Top Archival Dark Masthead */}
      <div
        style={{
          position: 'absolute',
          top: 94,
          left: 78,
          right: 78,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 5,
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
              color: '#F6F4EE',
            }}
          >
            {heartAlive > 0.45 ? 'NO. 04 / 06 — ALIVE AGAIN ♥' : 'NO. 04 / 06 — PULSE'}
          </span>
        </div>
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 20,
            color: 'rgba(246, 244, 238, 0.6)',
            letterSpacing: '0.14em',
          }}
        >
          {dateStamp}
        </span>
      </div>

      {/* Bursting Torn Paper Confetti Scraps on "With you, I'm alive!" */}
      {heartAlive > 0.05 &&
        scraps.map((sc, i) => {
          const boil = getBoil(frame, 440 + i, 2.4, 2.2, 3);
          const burst = spring30(frame - (270 + i * 3), fps, { damping: 14, stiffness: 120 });
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: sc.x + boil.x,
                top: sc.y + boil.y - (1 - burst) * -60,
                width: sc.w,
                height: sc.h,
                backgroundColor: sc.c,
                transform: `rotate(${sc.rot + boil.rot}deg) scale(${burst})`,
                opacity: heartAlive * 0.9,
                boxShadow: '3px 6px 12px rgba(0,0,0,0.35)',
                pointerEvents: 'none',
              }}
            />
          );
        })}

      {/* MAIN CENTER EDITORIAL STAGE */}
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          paddingTop: 58,
        }}
      >
        {/* Polaroid [photo06] + Overlapping "Hold me close" Note Slip + Viewfinder Crop Brackets */}
        <div
          style={{
            position: 'relative',
            transform: `scale(${eyeZoom + beatPulse * 0.025})`,
          }}
        >
          {/* Overlapping handwritten archival slip sliding close on "Hold me close"! */}
          <div
            style={{
              position: 'absolute',
              right: -76 - slipSlide,
              top: 46,
              width: 240,
              padding: '22px 20px',
              backgroundColor: '#F3EFE6',
              borderRadius: 3,
              boxShadow: '0 18px 36px rgba(0,0,0,0.45)',
              transform: 'rotate(7deg)',
              zIndex: 2,
              opacity: interpolate(frame, [2, 14, 174, 188], [0, 0.96, 0.96, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div style={{ fontFamily: monoFont, fontSize: 15, color: accentColor, fontWeight: 700 }}>
              NOTE / 04
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: serifFont,
                fontStyle: 'italic',
                fontSize: 23,
                color: '#18181A',
                lineHeight: 1.35,
              }}
            >
              “stay close to me tonight…”
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              zIndex: 4,
              transform: `translateX(${-slipSlide * 0.45}px)`,
            }}
          >
            <EditorialPolaroid
              src={photo06}
              width={600}
              photoHeight={560}
              caption={heartAlive > 0.45 ? 'with you, I’m alive' : 'hold me close'}
              indexLabel="FIG. 06"
              frame30={frame}
              duration30={390}
              tiltDeg={-1.8}
              tapeLeftDelay={12}
              tapeRightDelay={18}
              accentColor={accentColor}
              seed={61}
            />

            {/* Editorial Viewfinder Crop Brackets snapping tight on "Look me dead in my eyes"! */}
            {cropLock > 0.01 && (
              <svg
                width="680"
                height="640"
                viewBox="0 0 680 640"
                style={{
                  position: 'absolute',
                  left: -40,
                  top: -20,
                  overflow: 'visible',
                  pointerEvents: 'none',
                  opacity: cropLock,
                  zIndex: 9,
                }}
              >
                <path d="M 10 66 L 10 10 L 66 10" fill="none" stroke="#FDFCF9" strokeWidth="4" />
                <path d="M 614 10 L 670 10 L 670 66" fill="none" stroke="#FDFCF9" strokeWidth="4" />
                <path d="M 10 574 L 10 630 L 66 630" fill="none" stroke="#FDFCF9" strokeWidth="4" />
                <path d="M 614 630 L 670 630 L 670 574" fill="none" stroke="#FDFCF9" strokeWidth="4" />
                <text
                  x="340"
                  y="-6"
                  textAnchor="middle"
                  fontFamily={monoFont}
                  fontSize="18"
                  fontWeight="700"
                  fill={accentColor}
                  letterSpacing="4"
                >
                  ● FOCUS LOCK
                </text>
              </svg>
            )}

            {/* Crimson Stamp "ALIVE AGAIN ♥" slapping onto corner on awakening! */}
            <ArchivalRubberStamp
              label="ALIVE AGAIN ♥"
              slapFrame30={frame - 280}
              frame30={frame}
              accentColor={accentColor}
              tiltDeg={-7}
              style={{ position: 'absolute', top: 26, right: -54, zIndex: 11 }}
            />
          </div>
        </div>

        {/* SCULPTURAL PAPER-CUT HEART + HAND-DRAWN CHALK ECG MONITOR! */}
        <div
          style={{
            position: 'relative',
            width: 920,
            height: 205,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Sketchy Chalk ECG Waveform running right behind the Paper Heart */}
          <svg
            width="920"
            height="100"
            viewBox="0 0 920 100"
            style={{ position: 'absolute', overflow: 'visible', opacity: frame >= 178 ? 0.95 : 0.35 }}
          >
            <path d={ecgPath} fill="none" stroke="rgba(246,244,238,0.16)" strokeWidth="2" />
            <path
              d={ecgPath}
              fill="none"
              stroke={heartAlive > 0.35 ? accentColor : '#D6D3CB'}
              strokeWidth={heartAlive > 0.35 ? 3.8 : 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1350"
              strokeDashoffset={1350 * (1 - ecgDraw)}
            />
          </svg>

          {/* Sculptural Paper Heart entering cracked at "Dead inside" -> Mends & beats on "With you, I'm alive!" */}
          {frame >= 176 && (
            <div
              style={{
                transform: `scale(${interpolate(heartEnter, [0, 1], [0.4, 1])})`,
                opacity: interpolate(frame, [176, 186], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                zIndex: 5,
              }}
            >
              <PaperCutHeart
                size={195}
                aliveProgress={heartAlive}
                beatPulse={beatPulse}
                frame30={frame}
                accentColor={accentColor}
              />
            </div>
          )}
        </div>

        {/* Call-and-Response Editorial Cutout Lyrics */}
        <div
          style={{
            height: 158,
            width: 940,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {couplets.map((cp) => {
            if (frame < cp.start - 2 || frame > cp.end + 2) return null;
            const loc = frame - cp.start;
            const dur = cp.end - cp.start;
            return (
              <div
                key={cp.start}
                style={{
                  position: 'absolute',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <EditorialCutoutLine
                  localFrame30={loc}
                  duration30={dur}
                  fontSize={52}
                  darkBg
                  accentColor={accentColor}
                  align="center"
                  words={cp.row1}
                />
                <EditorialCutoutLine
                  localFrame30={loc - cp.row2Delay}
                  duration30={dur - cp.row2Delay}
                  fontSize={38}
                  darkBg
                  accentColor={accentColor}
                  align="center"
                  words={cp.row2}
                />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Light Off-White Torn-Paper Curtain ripping upward BEFORE TransitionSeries fade! */}
      <PaperRipCurtain progress={ripOutLight} tone="light" direction="from-bottom" />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CHAPTER 5 (0:39.8 - 0:51.0 | 360*s frames): LONELY -> SCORCHED BURN -> PUZZLE!
 * "Fell in love, left me lonely / Tried to trust, burned me slowly / I didn't know..."
 * ========================================================================== */
export const PaperChapter5BurnAndSearch: React.FC<{
  photo07: string;
  dateStamp: string;
  accentColor: string;
}> = ({ photo07, dateStamp, accentColor }) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // ---- PHASE 5A (0..112): Solitary Polaroid + Falling Ink Rain ----
  const p5AFade = interpolate(frame, [0, 12, 98, 112], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lonelyDriftY = interpolate(frame, [0, 112], [0, 22]);

  // ---- PHASE 5B (104..216): Vintage Diary Card + Slow Scorched Burn Corner! ----
  const p5BEnter = spring30(frame - 106, fps, { damping: 16, stiffness: 96 });
  const p5BFade = interpolate(frame, [104, 116, 200, 214], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const burnProg = interpolate(frame, [126, 204], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ---- PHASE 5C (204..340): 4 Scattered Torn-Paper Puzzle Quadrants Magnetizing Together! ----
  const puzzleMerge = spring30(frame - 224, fps, { damping: 14, stiffness: 58 });
  const puzzleSpread = interpolate(puzzleMerge, [0, 1], [1, 0]);
  const p5CFadeIn = interpolate(frame, [204, 218], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Exit Transition (314..336): Dark Charcoal Paper Rip BEFORE TransitionSeries fade (336..360)
  const ripToDark = interpolate(frame, [314, 336], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rainDrops = Array.from({ length: 14 }, (_, i) => ({
    x: 110 + ((i * 64) % 520),
    y0: (i * 47) % 360,
    len: 18 + (i % 3) * 9,
  }));

  const quads = [
    { id: 'tl', clip: 'inset(0% 50% 50% 0%)', dx: -130, dy: -115, rot: -11 },
    { id: 'tr', clip: 'inset(0% 0% 50% 50%)', dx: 135, dy: -95, rot: 12 },
    { id: 'bl', clip: 'inset(50% 50% 0% 0%)', dx: -120, dy: 115, rot: 9 },
    { id: 'br', clip: 'inset(50% 0% 0% 50%)', dx: 128, dy: 125, rot: -10 },
  ];

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <ArchivalPaperCanvas
        tone="light"
        showGrid
        frame30={frame + 1194}
        accentColor={accentColor}
      />

      {/* Top Archival Editorial Masthead */}
      <div
        style={{
          position: 'absolute',
          top: 94,
          left: 78,
          right: 78,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 5,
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
            {frame < 108
              ? 'NO. 05 / 06 — SOLITUDE'
              : frame < 208
                ? 'NO. 05 / 06 — SLOW BURN'
                : 'NO. 05 / 06 — MISSING PIECE'}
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

      {/* PHASE 5A (0..112): SOLITARY POLAROID IN VAST NEGATIVE SPACE + INK RAIN! */}
      {p5AFade > 0.01 && (
        <AbsoluteFill style={{ opacity: p5AFade }}>
          <div
            style={{
              position: 'absolute',
              top: 230,
              left: 78,
              right: 78,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 20,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 6}
              duration30={102}
              fontSize={56}
              accentColor={accentColor}
              align="left"
              words={[
                { text: '“Fell', delay: 0 },
                { text: 'in', delay: 5 },
                {
                  text: 'love,”',
                  delay: 10,
                  serif: true,
                  italic: true,
                  patch: 'white',
                  underline: true,
                },
              ]}
            />
            <EditorialCutoutLine
              localFrame30={frame - 32}
              duration30={78}
              fontSize={44}
              accentColor={accentColor}
              align="left"
              words={[
                { text: 'but', delay: 0 },
                { text: 'it', delay: 4 },
                { text: 'left', delay: 8 },
                { text: 'me', delay: 12 },
                { text: 'LONELY…', delay: 17, patch: 'ink', tiltDeg: 2.2 },
              ]}
            />
          </div>

          <PaperCutCloud
            width={250}
            frame30={frame}
            seed={51}
            style={{ position: 'absolute', top: 610, left: 215 }}
          />
          <svg
            width="650"
            height="420"
            viewBox="0 0 650 420"
            style={{ position: 'absolute', top: 730, left: 60, pointerEvents: 'none' }}
          >
            {rainDrops.map((rd, idx) => {
              const stepY = (rd.y0 + Math.floor(frame / 2) * 28) % 360;
              return (
                <line
                  key={idx}
                  x1={rd.x}
                  y1={stepY}
                  x2={rd.x - 5}
                  y2={stepY + rd.len}
                  stroke="rgba(24,24,26,0.34)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          <div
            style={{
              position: 'absolute',
              top: 930 + lonelyDriftY,
              left: 118,
            }}
          >
            <EditorialPolaroid
              src={photo07}
              width={440}
              photoHeight={440}
              caption="alone on the page"
              indexLabel="FIG. 07"
              frame30={frame}
              duration30={120}
              tiltDeg={-4.5}
              tapeLeftDelay={8}
              accentColor={accentColor}
              seed={71}
            />
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 5B (104..216): SCORCHED DIARY SHEET ("burned me slowly...")! */}
      {p5BFade > 0.01 && (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 50,
            opacity: p5BFade,
            paddingTop: 32,
          }}
        >
          <div
            style={{
              width: 720,
              height: 760,
              backgroundColor: '#F3EEE2',
              borderRadius: 6,
              border: '1px solid rgba(24,24,26,0.12)',
              boxShadow: '0 28px 58px rgba(24,20,14,0.18)',
              position: 'relative',
              overflow: 'hidden',
              padding: '44px 44px',
              transform: `scale(${interpolate(p5BEnter, [0, 1], [0.88, 1])}) rotate(-1.6deg)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent, transparent 47px, rgba(24,24,26,0.08) 48px)',
                pointerEvents: 'none',
              }}
            />

            <div
              style={{
                position: 'relative',
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: monoFont,
                fontSize: 18,
                fontWeight: 700,
                color: 'rgba(24,24,26,0.52)',
                marginBottom: 24,
              }}
            >
              <span>DIARY ENTRY / 05</span>
              <span>HANDLE WITH CARE</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <EditorialPolaroid
                src={photo07}
                width={520}
                photoHeight={480}
                caption="tried to trust..."
                indexLabel="05-B"
                frame30={Math.max(0, frame - 104)}
                duration30={120}
                tiltDeg={1.4}
                tapeLeftDelay={12}
                tapeRightDelay={18}
                accentColor={accentColor}
                seed={72}
              />
            </div>

            <PaperBurnCorner
              width={720}
              height={760}
              burnProgress={burnProg}
              frame30={frame}
            />
          </div>

          <div
            style={{
              width: 940,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 108}
              duration30={104}
              fontSize={54}
              accentColor={accentColor}
              align="center"
              words={[
                { text: '“Tried', delay: 0 },
                { text: 'to', delay: 5 },
                { text: 'trust,”', delay: 10, serif: true, italic: true, patch: 'white' },
              ]}
            />
            <EditorialCutoutLine
              localFrame30={frame - 134}
              duration30={78}
              fontSize={42}
              accentColor={accentColor}
              align="center"
              words={[
                { text: 'but', delay: 0 },
                { text: 'it', delay: 4 },
                {
                  text: 'BURNED ME SLOWLY…',
                  delay: 9,
                  patch: 'accent',
                  tiltDeg: -1.8,
                },
              ]}
            />
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 5C (204..340): 4 SCATTERED PUZZLE PIECES MAGNETIZING TOGETHER! */}
      {frame >= 204 && (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 54,
            opacity: p5CFadeIn,
            paddingTop: 34,
          }}
        >
          <div style={{ position: 'relative', width: 640, height: 700 }}>
            {quads.map((q) => (
              <div
                key={q.id}
                style={{
                  position: 'absolute',
                  inset: 0,
                  clipPath: q.clip,
                  transform: `translate(${q.dx * puzzleSpread}px, ${q.dy * puzzleSpread}px) rotate(${q.rot * puzzleSpread}deg)`,
                }}
              >
                <EditorialPolaroid
                  src={photo07}
                  width={640}
                  photoHeight={580}
                  caption="putting the pieces together"
                  indexLabel="FIG. 07"
                  frame30={Math.max(0, frame - 204)}
                  duration30={140}
                  tiltDeg={0}
                  accentColor={accentColor}
                  seed={75}
                />
              </div>
            ))}

            <FrostedMaskingTape
              width={210}
              height={42}
              angleDeg={-6}
              slapFrame30={frame - 274}
              tint="accent"
              accentColor={accentColor}
              style={{ top: -20, left: '50%', marginLeft: -105, zIndex: 10 }}
            />
          </div>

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
              localFrame30={frame - 210}
              duration30={128}
              fontSize={58}
              accentColor={accentColor}
              align="center"
              words={[
                { text: '“I', delay: 0 },
                { text: 'didn’t', delay: 6 },
                {
                  text: 'know”',
                  delay: 13,
                  serif: true,
                  italic: true,
                  patch: 'white',
                  underline: true,
                },
              ]}
            />
            <EditorialCutoutLine
              localFrame30={frame - 238}
              duration30={100}
              fontSize={44}
              accentColor={accentColor}
              align="center"
              words={[
                { text: 'what', delay: 0 },
                { text: 'I', delay: 5 },
                { text: 'was', delay: 10 },
                {
                  text: 'looking for…',
                  delay: 16,
                  serif: true,
                  italic: true,
                  accentText: true,
                  circle: true,
                },
              ]}
            />
          </div>
        </AbsoluteFill>
      )}

      {/* Dark Charcoal Rip Curtain closing Chapter 5 BEFORE TransitionSeries fade! */}
      <PaperRipCurtain progress={ripToDark} tone="dark" direction="from-right" />
    </AbsoluteFill>
  );
};
