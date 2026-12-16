import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useVideoConfig,
} from 'remotion';
import {
  resolveAsset,
  serifFont,
  serifRegularFont,
  spring30,
  uiFont,
} from './SharedPaperUI';

export const monoFont = "'Courier New', Courier, monospace";
export { serifFont, serifRegularFont, uiFont };

/* ============================================================================
 * HYBRID STOP-MOTION HELPERS (60 FPS smooth camera + 10-12 FPS tactile paper boil!)
 * ========================================================================== */
export const getStopStep = (frame30: number, stepFrames = 3): number =>
  Math.floor(Math.max(0, frame30) / stepFrames);

export const getBoil = (
  frame30: number,
  seed: number,
  ampPx = 1.6,
  ampDeg = 0.55,
  stepFrames = 3,
) => {
  const step = getStopStep(frame30, stepFrames);
  const h1 = Math.sin(step * 12.9898 + seed * 78.233) * 43758.5453;
  const h2 = Math.sin(step * 93.9898 + seed * 19.133) * 24634.6345;
  const h3 = Math.sin(step * 45.164 + seed * 53.711) * 19384.2913;
  const n1 = (h1 - Math.floor(h1)) * 2 - 1;
  const n2 = (h2 - Math.floor(h2)) * 2 - 1;
  const n3 = (h3 - Math.floor(h3)) * 2 - 1;
  return {
    x: n1 * ampPx,
    y: n2 * ampPx,
    rot: n3 * ampDeg,
  };
};

/* ============================================================================
 * 1. ARCHIVAL PAPER CANVAS (Real scanned cotton / matte charcoal paper + Swiss grid)
 * ========================================================================== */
export const ArchivalPaperCanvas: React.FC<{
  tone: 'light' | 'dark';
  showGrid?: boolean;
  frame30: number;
  accentColor?: string;
}> = ({ tone, showGrid = true, frame30, accentColor = '#D63329' }) => {
  const isLight = tone === 'light';
  const texFile = isLight
    ? 'images/paper-preset/offwhite-cotton-paper.jpg'
    : 'images/paper-preset/charcoal-matte-paper.jpg';

  // Subtle 10fps paper-grain drift so the paper surface feels like filmed stop-motion!
  const step = getStopStep(frame30, 4);
  const grainFlipX = step % 2 === 0 ? 1 : -1;
  const grainFlipY = step % 4 < 2 ? 1 : -1;

  const gridLineColor = isLight
    ? 'rgba(22, 22, 24, 0.055)'
    : 'rgba(246, 244, 238, 0.065)';
  const regColor = isLight
    ? 'rgba(22, 22, 24, 0.28)'
    : 'rgba(246, 244, 238, 0.30)';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isLight ? '#F6F4EE' : '#18181A',
        overflow: 'hidden',
      }}
    >
      {/* Real scanned paper fiber texture */}
      <Img
        src={staticFile(texFile)}
        style={{
          position: 'absolute',
          inset: '-4%',
          width: '108%',
          height: '108%',
          objectFit: 'cover',
          opacity: isLight ? 0.88 : 0.92,
          transform: `scale(${grainFlipX}, ${grainFlipY})`,
        }}
      />

      {/* Soft natural studio top-left directional sunlight wash */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isLight
            ? 'radial-gradient(circle at 22% 14%, rgba(255,255,255,0.45) 0%, transparent 55%), radial-gradient(circle at 86% 88%, rgba(168,158,142,0.16) 0%, transparent 58%)'
            : 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.06) 0%, transparent 58%), radial-gradient(circle at 50% 100%, rgba(0,0,0,0.45) 0%, transparent 65%)',
          pointerEvents: 'none',
        }}
      />

      {/* Crisp Editorial Swiss Architectural Grid */}
      {showGrid && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`,
            backgroundSize: '54px 54px',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Subtle Printmaker Corner Registration Marks (+) */}
      {[
        { top: 44, left: 44 },
        { top: 44, right: 44 },
        { bottom: 44, left: 44 },
        { bottom: 44, right: 44 },
      ].map((pos, i) => (
        <svg
          key={i}
          width="18"
          height="18"
          viewBox="0 0 18 18"
          style={{ position: 'absolute', ...pos, pointerEvents: 'none' }}
        >
          <line x1="9" y1="0" x2="9" y2="18" stroke={regColor} strokeWidth="1.2" />
          <line x1="0" y1="9" x2="18" y2="9" stroke={regColor} strokeWidth="1.2" />
          {i === 0 && <circle cx="9" cy="9" r="2.2" fill={accentColor} opacity="0.85" />}
        </svg>
      ))}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * 2. TORN PAPER STRIP (Hand-ripped deckled edge cutout + realistic offset shadow!)
 * ========================================================================== */
const TORN_POLYGONS = [
  'polygon(0% 8%, 4% 2%, 9% 7%, 15% 1%, 22% 6%, 29% 2%, 37% 7%, 44% 1%, 52% 6%, 60% 2%, 68% 7%, 75% 1%, 83% 6%, 91% 2%, 96% 6%, 100% 2%, 99% 92%, 94% 98%, 87% 93%, 80% 99%, 72% 94%, 64% 98%, 55% 93%, 47% 99%, 38% 93%, 30% 98%, 21% 93%, 13% 99%, 6% 94%, 1% 98%)',
  'polygon(1% 5%, 7% 1%, 14% 7%, 21% 2%, 28% 8%, 36% 1%, 45% 6%, 53% 2%, 62% 7%, 70% 1%, 79% 6%, 86% 2%, 94% 7%, 100% 3%, 99% 95%, 92% 99%, 84% 93%, 76% 98%, 67% 94%, 58% 99%, 49% 93%, 40% 98%, 31% 94%, 23% 99%, 15% 93%, 7% 98%, 0% 94%)',
  'polygon(0% 4%, 6% 8%, 13% 2%, 20% 7%, 27% 1%, 35% 6%, 43% 2%, 51% 8%, 59% 2%, 67% 6%, 74% 1%, 82% 7%, 90% 2%, 97% 6%, 100% 3%, 99% 94%, 93% 98%, 85% 92%, 77% 98%, 68% 93%, 60% 99%, 52% 93%, 43% 98%, 35% 92%, 26% 98%, 18% 93%, 10% 99%, 3% 94%, 0% 97%)',
];

export const TornPaperStrip: React.FC<{
  children: React.ReactNode;
  variant?: 'white' | 'cream' | 'ink' | 'accent';
  accentColor?: string;
  frame30: number;
  seed?: number;
  tiltDeg?: number;
  padding?: string;
  style?: React.CSSProperties;
}> = ({
  children,
  variant = 'white',
  accentColor = '#D63329',
  frame30,
  seed = 1,
  tiltDeg = 0,
  padding = '12px 26px',
  style,
}) => {
  const boil = getBoil(frame30, seed, 1.1, 0.45, 3);
  const poly = TORN_POLYGONS[Math.abs(seed) % TORN_POLYGONS.length];

  const bg =
    variant === 'accent'
      ? accentColor
      : variant === 'ink'
        ? '#18181A'
        : variant === 'cream'
          ? '#ECE8DF'
          : '#FDFCF9';

  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${tiltDeg + boil.rot}deg)`,
        ...style,
      }}
    >
      {/* Fast, realistic physical directional sunlight shadow underneath torn strip */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translate(5px, 9px)',
          backgroundColor: 'rgba(20, 18, 14, 0.13)',
          clipPath: poly,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'relative',
          backgroundColor: bg,
          clipPath: poly,
          padding,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. FROSTED PINTEREST MASKING TAPE (Slaps down onto Polaroid corners!)
 * ========================================================================== */
export const FrostedMaskingTape: React.FC<{
  width?: number;
  height?: number;
  angleDeg?: number;
  slapFrame30: number; // local frame since tape slaps down
  tint?: 'frosted' | 'accent';
  accentColor?: string;
  style?: React.CSSProperties;
}> = ({
  width = 160,
  height = 42,
  angleDeg = -18,
  slapFrame30,
  tint = 'frosted',
  accentColor = '#D63329',
  style,
}) => {
  const { fps } = useVideoConfig();
  if (slapFrame30 < 0) return null;

  const slap = spring30(slapFrame30, fps, { damping: 14, stiffness: 220 });
  const scale = interpolate(slap, [0, 1], [1.34, 1]);
  const op = interpolate(slapFrame30, [0, 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Jagged left/right serrated tape ends
  const tapeClip =
    'polygon(3% 0%, 97% 0%, 100% 18%, 96% 36%, 100% 54%, 97% 72%, 100% 88%, 97% 100%, 3% 100%, 0% 86%, 4% 68%, 0% 50%, 3% 32%, 0% 14%)';

  return (
    <div
      style={{
        width,
        height,
        position: 'absolute',
        pointerEvents: 'none',
        opacity: op,
        transform: `rotate(${angleDeg}deg) scale(${scale})`,
        ...style,
      }}
    >
      {/* Subtle tape drop shadow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translate(2px, 4px)',
          backgroundColor: 'rgba(20, 18, 14, 0.12)',
          clipPath: tapeClip,
        }}
      />
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          clipPath: tapeClip,
          background:
            tint === 'accent'
              ? `linear-gradient(105deg, ${accentColor}AA 0%, ${accentColor}CC 50%, ${accentColor}99 100%)`
              : 'linear-gradient(105deg, rgba(244, 240, 230, 0.74) 0%, rgba(255, 255, 255, 0.84) 48%, rgba(236, 231, 218, 0.72) 100%)',
          borderTop: '1px solid rgba(255, 255, 255, 0.7)',
          borderBottom: '1px solid rgba(20, 18, 14, 0.08)',
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 4. METALLIC ARCHIVAL PAPERCLIP SVG
 * ========================================================================== */
export const PaperclipSVG: React.FC<{
  size?: number;
  angleDeg?: number;
  style?: React.CSSProperties;
}> = ({ size = 76, angleDeg = 12, style }) => (
  <svg
    width={size}
    height={size * 1.6}
    viewBox="0 0 40 68"
    style={{
      position: 'absolute',
      pointerEvents: 'none',
      transform: `rotate(${angleDeg}deg)`,
      overflow: 'visible',
      ...style,
    }}
  >
    {/* Offset paperclip shadow */}
    <path
      d="M 14 22 L 14 48 C 14 55, 26 55, 26 48 L 26 14 C 26 5, 10 5, 10 14 L 10 50 C 10 61, 30 61, 30 50 L 30 22"
      fill="none"
      stroke="rgba(20,18,14,0.18)"
      strokeWidth="4"
      strokeLinecap="round"
      transform="translate(3, 5)"
    />
    <path
      d="M 14 22 L 14 48 C 14 55, 26 55, 26 48 L 26 14 C 26 5, 10 5, 10 14 L 10 50 C 10 61, 30 61, 30 50 L 30 22"
      fill="none"
      stroke="#6B7280"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M 14 22 L 14 48 C 14 55, 26 55, 26 48 L 26 14 C 26 5, 10 5, 10 14 L 10 50 C 10 61, 30 61, 30 50 L 30 22"
      fill="none"
      stroke="#E5E7EB"
      strokeWidth="1.2"
      strokeLinecap="round"
      transform="translate(-0.7, -0.7)"
    />
  </svg>
);

/* ============================================================================
 * 5. EDITORIAL POLAROID CARD (Archival heavy cardstock + soft sunlight shadow)
 * ========================================================================== */
export const EditorialPolaroid: React.FC<{
  src: string;
  width: number;
  photoHeight: number;
  caption?: string;
  indexLabel?: string;
  frame30: number;
  duration30?: number;
  objectPosition?: string;
  tiltDeg?: number;
  tapeLeftDelay?: number;
  tapeRightDelay?: number;
  showClip?: boolean;
  accentColor?: string;
  seed?: number;
  style?: React.CSSProperties;
}> = ({
  src,
  width,
  photoHeight,
  caption,
  indexLabel,
  frame30,
  duration30 = 180,
  objectPosition = '50% 45%',
  tiltDeg = 0,
  tapeLeftDelay,
  tapeRightDelay,
  showClip = false,
  accentColor = '#D63329',
  seed = 1,
  style,
}) => {
  const boil = getBoil(frame30, seed, 1.0, 0.38, 4);
  const imgScale = interpolate(frame30, [0, duration30], [1.02, 1.09], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pad = Math.round(width * 0.052);
  const bottomPad = caption || indexLabel ? Math.round(width * 0.145) : pad;

  return (
    <div
      style={{
        width,
        backgroundColor: '#FDFCF9',
        padding: `${pad}px ${pad}px ${bottomPad}px`,
        borderRadius: 4,
        border: '1px solid rgba(24, 24, 26, 0.08)',
        boxShadow:
          '0 28px 58px rgba(24, 20, 14, 0.17), 0 8px 18px rgba(24, 20, 14, 0.09)',
        position: 'relative',
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${tiltDeg + boil.rot}deg)`,
        ...style,
      }}
    >
      {/* Inner recessed film photo frame */}
      <div
        style={{
          width: '100%',
          height: photoHeight,
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: '#E5E1D8',
        }}
      >
        <Img
          src={resolveAsset(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition,
            transform: `scale(${imgScale})`,
          }}
        />
        {/* Subtle warm 35mm editorial edge frame */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 0 1px rgba(20, 18, 14, 0.08)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Archival Polaroid Footer: Editorial caption + monospace frame index */}
      {(caption || indexLabel) && (
        <div
          style={{
            position: 'absolute',
            left: pad,
            right: pad,
            bottom: Math.round(bottomPad * 0.28),
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: serifFont,
              fontStyle: 'italic',
              fontSize: Math.round(width * 0.044),
              color: '#1C1C1E',
              letterSpacing: '0.01em',
            }}
          >
            {caption}
          </span>
          {indexLabel && (
            <span
              style={{
                fontFamily: monoFont,
                fontSize: Math.round(width * 0.029),
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: accentColor,
              }}
            >
              {indexLabel}
            </span>
          )}
        </div>
      )}

      {/* Optional slap-down frosted masking tape strips */}
      {tapeLeftDelay !== undefined && (
        <FrostedMaskingTape
          width={Math.round(width * 0.28)}
          height={42}
          angleDeg={-34}
          slapFrame30={frame30 - tapeLeftDelay}
          style={{ top: -18, left: -34, zIndex: 5 }}
        />
      )}
      {tapeRightDelay !== undefined && (
        <FrostedMaskingTape
          width={Math.round(width * 0.28)}
          height={42}
          angleDeg={30}
          slapFrame30={frame30 - tapeRightDelay}
          style={{ top: -16, right: -34, zIndex: 5 }}
        />
      )}

      {/* Optional silver paperclip */}
      {showClip && (
        <PaperclipSVG
          size={58}
          angleDeg={8}
          style={{ top: -28, left: '50%', marginLeft: -29, zIndex: 6 }}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 6. SCULPTED WHITE-ON-WHITE PAPER CUTOUT CLOUD (Physical directional shadow!)
 * ========================================================================== */
export const PaperCutCloud: React.FC<{
  width: number;
  frame30: number;
  seed?: number;
  darkBg?: boolean;
  style?: React.CSSProperties;
}> = ({ width, frame30, seed = 1, darkBg = false, style }) => {
  const boil = getBoil(frame30, seed, 1.4, 0.5, 4);
  const height = Math.round(width * 0.52);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 240 125"
      style={{
        overflow: 'visible',
        pointerEvents: 'none',
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${boil.rot}deg)`,
        ...style,
      }}
    >
      {/* Physical offset shadow cast onto paper desk below */}
      <path
        d="M 38 104 C 14 104, 6 82, 22 68 C 20 44, 44 26, 70 34 C 84 12, 126 8, 146 30 C 174 22, 206 38, 206 66 C 226 70, 232 98, 204 104 Z"
        fill={darkBg ? 'rgba(0, 0, 0, 0.42)' : 'rgba(30, 26, 20, 0.11)'}
        transform="translate(8, 14)"
      />
      {/* Sculpted matte cardstock cloud */}
      <path
        d="M 38 104 C 14 104, 6 82, 22 68 C 20 44, 44 26, 70 34 C 84 12, 126 8, 146 30 C 174 22, 206 38, 206 66 C 226 70, 232 98, 204 104 Z"
        fill={darkBg ? '#F4F1EA' : '#FFFFFF'}
        stroke={darkBg ? 'rgba(255,255,255,0.2)' : 'rgba(24,24,26,0.08)'}
        strokeWidth="1.4"
      />
      {/* Subtle embossed fold highlight */}
      <path
        d="M 52 94 L 194 94"
        stroke="rgba(24,24,26,0.05)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

/* ============================================================================
 * 7. ORIGAMI PAPER AIRPLANE (Crisp geometric folds + separate floating ground shadow!)
 * ========================================================================== */
export const PaperOrigamiPlane: React.FC<{
  x: number;
  y: number;
  angleDeg: number;
  size?: number;
  accentColor?: string;
  opacity?: number;
}> = ({
  x,
  y,
  angleDeg,
  size = 112,
  accentColor = '#D63329',
  opacity = 1,
}) => {
  if (opacity <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        pointerEvents: 'none',
        opacity,
      }}
    >
      {/* Floating ground shadow cast onto the paper desk below */}
      <svg
        width={size}
        height={size}
        viewBox="-50 -50 100 100"
        style={{
          position: 'absolute',
          left: x - size / 2 + 22,
          top: y - size / 2 + 38,
          transform: `rotate(${angleDeg}deg) scale(0.92)`,
          overflow: 'visible',
        }}
      >
        <polygon
          points="44,0 -34,-28 -18,0 -34,28"
          fill="rgba(22, 18, 14, 0.13)"
        />
      </svg>

      {/* Crisp multi-facet white origami airplane */}
      <svg
        width={size}
        height={size}
        viewBox="-50 -50 100 100"
        style={{
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          transform: `rotate(${angleDeg}deg)`,
          overflow: 'visible',
        }}
      >
        {/* Top bright wing */}
        <polygon
          points="46,0 -36,-30 -16,-3"
          fill="#FFFFFF"
          stroke="#18181A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Inner shaded crease */}
        <polygon
          points="46,0 -16,-3 -22,12"
          fill="#E7E3DA"
          stroke="#18181A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Accent stripe fold */}
        <polygon
          points="46,0 -22,12 -14,2"
          fill={accentColor}
          opacity="0.92"
        />
        {/* Lower folded wing */}
        <polygon
          points="46,0 -16,3 -36,30"
          fill="#F6F3EC"
          stroke="#18181A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 8. TACTILE WHITE ARCHIVAL PAPER ENVELOPE (3D unfolding flap + wax seal!)
 * ========================================================================== */
export const PaperEnvelopePocket: React.FC<{
  width: number;
  height: number;
  openProgress: number; // 0 = closed, 1 = flap folded fully open!
  accentColor?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  width,
  height,
  openProgress,
  accentColor = '#D63329',
  children,
  style,
}) => {
  const flapRot = interpolate(openProgress, [0, 1], [0, -172], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const flapHeight = Math.round(height * 0.56);
  const sealScale = interpolate(openProgress, [0, 0.25], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        perspective: 1200,
        ...style,
      }}
    >
      {/* Back inner cardstock wall of envelope */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#EAE6DD',
          borderRadius: 6,
          border: '1px solid rgba(24,24,26,0.12)',
          boxShadow:
            '0 28px 60px rgba(24, 20, 14, 0.16), 0 8px 18px rgba(24, 20, 14, 0.08)',
        }}
      />

      {/* Animated 3D Top Flap (moves behind Polaroid once opened past 90deg!) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width,
          height: flapHeight,
          transformOrigin: '50% 0%',
          transform: `rotateX(${flapRot}deg)`,
          zIndex: openProgress > 0.5 ? 1 : 6,
        }}
      >
        <svg width={width} height={flapHeight} viewBox={`0 0 ${width} ${flapHeight}`}>
          <polygon
            points={`0,0 ${width},0 ${width / 2},${flapHeight}`}
            fill={openProgress > 0.5 ? '#E3DED4' : '#FAF8F3'}
            stroke="rgba(24,24,26,0.16)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>

        {/* Minimalist Crimson Wax Seal on flap tip */}
        {sealScale > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: width / 2 - 26,
              top: flapHeight - 30,
              width: 52,
              height: 52,
              borderRadius: 999,
              backgroundColor: accentColor,
              border: '3px solid rgba(255,255,255,0.4)',
              boxShadow: '0 6px 14px rgba(24, 16, 12, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontSize: 22,
              transform: `scale(${sealScale})`,
            }}
          >
            ♥
          </div>
        )}
      </div>

      {/* Sliding Polaroid / Letter Slot (physically clipped at the envelope bottom edge!) */}
      <div
        style={{
          position: 'absolute',
          top: -680,
          bottom: 4,
          left: -140,
          right: -140,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 24,
          zIndex: 3,
        }}
      >
        {children}
      </div>

      {/* Front folded side & bottom envelope pocket flaps */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        {/* Left side wing */}
        <polygon
          points={`0,0 ${width * 0.48},${height * 0.52} 0,${height}`}
          fill="#F6F3EC"
          stroke="rgba(24,24,26,0.12)"
          strokeWidth="1.4"
        />
        {/* Right side wing */}
        <polygon
          points={`${width},0 ${width * 0.52},${height * 0.52} ${width},${height}`}
          fill="#F3F0E8"
          stroke="rgba(24,24,26,0.12)"
          strokeWidth="1.4"
        />
        {/* Bottom overlapping front triangle */}
        <polygon
          points={`0,${height} ${width * 0.5},${height * 0.42} ${width},${height}`}
          fill="#FDFCF9"
          stroke="rgba(24,24,26,0.14)"
          strokeWidth="1.5"
        />
        {/* Tiny archival airmail corner stamp */}
        <rect
          x={width - 122}
          y={height - 54}
          width={96}
          height={30}
          rx={3}
          fill="none"
          stroke={accentColor}
          strokeWidth="1.5"
          opacity="0.72"
        />
        <text
          x={width - 74}
          y={height - 34}
          textAnchor="middle"
          fontFamily={monoFont}
          fontSize="13"
          fontWeight="700"
          fill={accentColor}
          letterSpacing="2"
          opacity="0.82"
        >
          FOR YOU
        </text>
      </svg>
    </div>
  );
};

/* ============================================================================
 * 9. EDITORIAL CUTOUT KINETIC LYRICS (Tactile stop-motion snap + torn patches + marker loop!)
 * ========================================================================== */
export interface EditorialWord {
  text: string;
  delay: number;
  serif?: boolean;
  italic?: boolean;
  patch?: 'white' | 'cream' | 'ink' | 'accent';
  accentText?: boolean;
  underline?: boolean;
  circle?: boolean;
  tiltDeg?: number;
}

export const EditorialCutoutLine: React.FC<{
  words: EditorialWord[];
  localFrame30: number;
  duration30: number;
  fontSize?: number;
  darkBg?: boolean;
  accentColor?: string;
  align?: 'left' | 'center' | 'right';
  style?: React.CSSProperties;
}> = ({
  words,
  localFrame30,
  duration30,
  fontSize = 54,
  darkBg = false,
  accentColor = '#D63329',
  align = 'left',
  style,
}) => {
  const { fps } = useVideoConfig();

  const exitP = interpolate(localFrame30, [duration30 - 12, duration30], [0, 1], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitOp = 1 - exitP;
  if (localFrame30 < -2 || exitOp <= 0.01) return null;

  const justifyContent =
    align === 'center'
      ? 'center'
      : align === 'right'
        ? 'flex-end'
        : 'flex-start';

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent,
        alignItems: 'center',
        columnGap: Math.round(fontSize * 0.28),
        rowGap: Math.round(fontSize * 0.22),
        opacity: exitOp,
        transform: `translateY(${-exitP * 24}px)`,
        ...style,
      }}
    >
      {words.map((w, idx) => {
        const wf = localFrame30 - w.delay;
        if (wf < -1) return null;

        const snap = spring30(wf, fps, {
          damping: w.patch ? 13 : 16,
          stiffness: w.patch ? 185 : 155,
        });
        const yOff = interpolate(snap, [0, 1], [38, 0]);
        const op = interpolate(wf, [0, 5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const sc = w.patch
          ? interpolate(wf, [0, 6, 14], [1.18, 0.97, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : 1;

        // Hand-drawn underline / pen loop draw progress
        const drawP = interpolate(wf, [5, 21], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        const textColor =
          w.patch === 'accent' || w.patch === 'ink'
            ? '#FDFCF9'
            : w.patch === 'white' || w.patch === 'cream'
              ? w.accentText
                ? accentColor
                : '#171718'
              : w.accentText
                ? accentColor
                : darkBg
                  ? '#F6F4EE'
                  : '#171718';

        const wordContent = (
          <span
            style={{
              position: 'relative',
              display: 'inline-block',
              fontFamily: w.serif ? serifFont : uiFont,
              fontSize: w.serif ? Math.round(fontSize * 1.12) : fontSize,
              fontWeight: w.serif ? 700 : 600,
              fontStyle: w.italic ? 'italic' : 'normal',
              letterSpacing: w.serif ? '-0.015em' : '-0.025em',
              lineHeight: 1.08,
              color: textColor,
              paddingRight: w.italic ? 8 : 0,
            }}
          >
            {w.text}

            {/* Hand-drawn sketchy marker underline */}
            {w.underline && (
              <svg
                width="100%"
                height="14"
                viewBox="0 0 180 14"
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
                  d="M 2 9 C 45 4, 118 12, 178 6"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray="200"
                  strokeDashoffset={200 * (1 - drawP)}
                />
              </svg>
            )}

            {/* Hand-drawn marker oval loop circling the keyword! */}
            {w.circle && (
              <svg
                width="142%"
                height="164%"
                viewBox="0 0 180 90"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  left: '-21%',
                  top: '-32%',
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
              >
                <path
                  d="M 18 46 C 14 14, 158 6, 166 44 C 172 78, 22 86, 14 48 C 12 34, 34 20, 62 16"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeDasharray="480"
                  strokeDashoffset={480 * (1 - drawP)}
                />
              </svg>
            )}
          </span>
        );

        return (
          <span
            key={`${w.text}-${idx}`}
            style={{
              display: 'inline-block',
              opacity: op,
              transform: `translateY(${yOff}px) scale(${sc})`,
            }}
          >
            {w.patch ? (
              <TornPaperStrip
                variant={w.patch}
                accentColor={accentColor}
                frame30={localFrame30}
                seed={idx * 7 + 3}
                tiltDeg={w.tiltDeg ?? (idx % 2 === 0 ? -1.8 : 1.6)}
                padding="10px 24px 12px"
              >
                {wordContent}
              </TornPaperStrip>
            ) : (
              wordContent
            )}
          </span>
        );
      })}
    </div>
  );
};

/* ============================================================================
 * 10. TORN-PAPER RIP CURTAIN TRANSITION (Jagged physical tear with fibrous white lip!)
 * ========================================================================== */
export const PaperRipCurtain: React.FC<{
  /** 0 = offscreen, 1 = completely covers screen */
  progress: number;
  tone?: 'dark' | 'light';
  direction?: 'from-right' | 'from-bottom';
}> = ({ progress, tone = 'dark', direction = 'from-right' }) => {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.005) return null;

  const fill = tone === 'dark' ? '#18181A' : '#F6F4EE';
  const lipColor = '#EAE6DC';

  if (direction === 'from-right') {
    const shiftX = interpolate(p, [0, 1], [1160, -145], {
      easing: Easing.inOut(Easing.cubic),
    });
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 40 }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: shiftX,
            width: 1260,
          }}
        >
          <svg
            width="1260"
            height="1920"
            viewBox="0 0 1260 1920"
            style={{ overflow: 'visible' }}
          >
            {/* Soft shadow under torn sheet */}
            <path
              d="M 92 0 L 66 120 L 98 250 L 58 390 L 96 530 L 62 680 L 102 820 L 54 960 L 94 1110 L 60 1260 L 98 1410 L 56 1560 L 94 1710 L 64 1830 L 90 1920 L 1260 1920 L 1260 0 Z"
              fill="rgba(0,0,0,0.28)"
              transform="translate(-18, 0)"
            />
            {/* Fibrous white torn paper lip */}
            <path
              d="M 92 0 L 66 120 L 98 250 L 58 390 L 96 530 L 62 680 L 102 820 L 54 960 L 94 1110 L 60 1260 L 98 1410 L 56 1560 L 94 1710 L 64 1830 L 90 1920 L 1260 1920 L 1260 0 Z"
              fill={lipColor}
            />
            {/* Inner colored paper face */}
            <path
              d="M 108 0 L 82 120 L 114 250 L 74 390 L 112 530 L 78 680 L 118 820 L 70 960 L 110 1110 L 76 1260 L 114 1410 L 72 1560 L 110 1710 L 80 1830 L 106 1920 L 1260 1920 L 1260 0 Z"
              fill={fill}
            />
          </svg>
        </div>
      </AbsoluteFill>
    );
  }

  const shiftY = interpolate(p, [0, 1], [2020, -100], {
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 40 }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: shiftY,
          height: 2120,
        }}
      >
        <svg width="1080" height="2120" viewBox="0 0 1080 2120">
          <path
            d="M 0 88 L 95 56 L 195 94 L 305 52 L 420 92 L 535 58 L 650 96 L 760 54 L 875 90 L 985 58 L 1080 86 L 1080 2120 L 0 2120 Z"
            fill="rgba(0,0,0,0.24)"
            transform="translate(0, -16)"
          />
          <path
            d="M 0 88 L 95 56 L 195 94 L 305 52 L 420 92 L 535 58 L 650 96 L 760 54 L 875 90 L 985 58 L 1080 86 L 1080 2120 L 0 2120 Z"
            fill={lipColor}
          />
          <path
            d="M 0 104 L 95 72 L 195 110 L 305 68 L 420 108 L 535 74 L 650 112 L 760 70 L 875 106 L 985 74 L 1080 102 L 1080 2120 L 0 2120 Z"
            fill={fill}
          />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * 11. SCULPTED CRUMPLED PAPER SCRAP (Multi-faceted wadded paper with stop-motion jitter!)
 * ========================================================================== */
export const CrumpledPaperScrap: React.FC<{
  size: number;
  frame30: number;
  seed?: number;
  shakeAmp?: number;
  style?: React.CSSProperties;
}> = ({ size, frame30, seed = 1, shakeAmp = 4.5, style }) => {
  const boil = getBoil(frame30, seed, shakeAmp, 3.6, 2);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      style={{
        overflow: 'visible',
        pointerEvents: 'none',
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${boil.rot}deg)`,
        ...style,
      }}
    >
      {/* Offset physical shadow */}
      <polygon
        points="24,18 68,8 104,32 110,74 80,108 32,102 10,66"
        fill="rgba(0,0,0,0.34)"
        transform="translate(8, 12)"
      />
      {/* Base crumpled cardstock silhouette */}
      <polygon
        points="24,18 68,8 104,32 110,74 80,108 32,102 10,66"
        fill="#F4F1EA"
        stroke="rgba(24,24,26,0.22)"
        strokeWidth="1.4"
      />
      {/* Origami crease facets for realistic tactile crinkle depth */}
      <polygon points="24,18 68,8 56,52 10,66" fill="#FFFFFF" opacity="0.85" />
      <polygon points="68,8 104,32 76,62 56,52" fill="#E4DFD4" opacity="0.9" />
      <polygon points="104,32 110,74 76,62" fill="#D5CFC2" opacity="0.88" />
      <polygon points="110,74 80,108 56,52 76,62" fill="#EBE7DE" opacity="0.9" />
      <polygon points="80,108 32,102 56,52" fill="#DDD7CB" opacity="0.9" />
      <polygon points="32,102 10,66 56,52" fill="#F8F6F0" opacity="0.88" />
      {/* Crisp inner crease lines */}
      <path
        d="M 24 18 L 56 52 L 68 8 M 56 52 L 76 62 L 104 32 M 56 52 L 32 102 M 76 62 L 80 108"
        fill="none"
        stroke="rgba(24,24,26,0.18)"
        strokeWidth="1.1"
      />
    </svg>
  );
};

/* ============================================================================
 * 12. ARCHIVAL RUBBER STAMP (Slaps down with optional live marker strike-through!)
 * ========================================================================== */
export const ArchivalRubberStamp: React.FC<{
  label: string;
  slapFrame30: number;
  strikeFrame30?: number;
  frame30: number;
  accentColor?: string;
  tiltDeg?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  slapFrame30,
  strikeFrame30,
  frame30,
  accentColor = '#D63329',
  tiltDeg = -6,
  style,
}) => {
  const { fps } = useVideoConfig();
  if (slapFrame30 < 0) return null;

  const slap = spring30(slapFrame30, fps, { damping: 12, stiffness: 240 });
  const scale = interpolate(slap, [0, 1], [1.65, 1]);
  const op = interpolate(slapFrame30, [0, 3], [0, 0.92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const boil = getBoil(frame30, 71, 0.9, 0.45, 4);

  const strikeDraw =
    strikeFrame30 !== undefined
      ? interpolate(strikeFrame30, [0, 14], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        padding: '10px 22px',
        border: `3.5px solid ${accentColor}`,
        borderRadius: 6,
        backgroundColor: 'rgba(253, 252, 249, 0.85)',
        fontFamily: monoFont,
        fontSize: 25,
        fontWeight: 700,
        letterSpacing: '0.16em',
        color: accentColor,
        opacity: op,
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${tiltDeg + boil.rot}deg) scale(${scale})`,
        boxShadow: '0 8px 20px rgba(24,20,14,0.12)',
        ...style,
      }}
    >
      {label}
      {strikeDraw > 0.01 && (
        <svg
          width="112%"
          height="120%"
          viewBox="0 0 220 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            left: '-6%',
            top: '-10%',
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <path
            d="M 4 36 C 65 26, 145 34, 216 22"
            fill="none"
            stroke="#18181A"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray="240"
            strokeDashoffset={240 * (1 - strikeDraw)}
          />
          <path
            d="M 10 24 C 78 34, 152 24, 212 36"
            fill="none"
            stroke="#18181A"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeDasharray="240"
            strokeDashoffset={240 * (1 - Math.max(0, (strikeDraw - 0.35) / 0.65))}
          />
        </svg>
      )}
    </div>
  );
};

/* ============================================================================
 * 13. SCULPTURAL PAPER-CUT HEART (Splits apart "Dead inside" -> Mends & Beats "Alive"!)
 * ========================================================================== */
export const PaperCutHeart: React.FC<{
  size?: number;
  /** 0 = cracked apart & lifeless gray, 1 = snapped together & flooded with accent ink! */
  aliveProgress: number;
  /** Extra lub-dub beat scale bump (0..1) */
  beatPulse?: number;
  frame30: number;
  accentColor?: string;
  style?: React.CSSProperties;
}> = ({
  size = 210,
  aliveProgress,
  beatPulse = 0,
  frame30,
  accentColor = '#D63329',
  style,
}) => {
  const p = Math.max(0, Math.min(1, aliveProgress));
  const boil = getBoil(frame30, 412, 1.3, 0.8, 3);

  // Split distance shrinks from 24px -> 0px as heart mends!
  const splitOffset = interpolate(p, [0, 0.55], [22, 0], {
    easing: Easing.out(Easing.back(1.4)),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const splitRot = interpolate(p, [0, 0.55], [10, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Crimson ink flood rising smoothly from bottom to top once halves touch!
  const fillLevel = interpolate(p, [0.32, 0.92], [180, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tapeOp = interpolate(p, [0.46, 0.62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tapeScale = interpolate(p, [0.46, 0.66], [1.35, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const leftHalfPath =
    'M 90 48 C 72 16, 18 18, 16 64 C 14 108, 62 136, 90 164 L 84 134 L 96 106 L 82 78 Z';
  const rightHalfPath =
    'M 90 48 L 82 78 L 96 106 L 84 134 L 90 164 C 118 136, 166 108, 164 64 C 162 18, 108 16, 90 48 Z';

  return (
    <div
      style={{
        width: size,
        height: size,
        position: 'relative',
        transform: `translate(${boil.x}px, ${boil.y}px) rotate(${boil.rot}deg) scale(${1 + beatPulse * 0.16})`,
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <clipPath id="heartFillClip">
            <rect x="-30" y={fillLevel} width="240" height={210 - fillLevel} />
          </clipPath>
        </defs>

        {/* LEFT HALF OF PAPER HEART */}
        <g
          transform={`translate(${-splitOffset}, ${splitOffset * 0.2}) rotate(${-splitRot}, 90, 105)`}
        >
          <path d={leftHalfPath} fill="rgba(0,0,0,0.38)" transform="translate(5, 9)" />
          <path
            d={leftHalfPath}
            fill="#6E6C68"
            stroke="#E5E1D8"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d={leftHalfPath}
            fill={accentColor}
            stroke="#FDFCF9"
            strokeWidth="2.4"
            strokeLinejoin="round"
            clipPath="url(#heartFillClip)"
          />
        </g>

        {/* RIGHT HALF OF PAPER HEART */}
        <g
          transform={`translate(${splitOffset}, ${splitOffset * 0.2}) rotate(${splitRot}, 90, 105)`}
        >
          <path d={rightHalfPath} fill="rgba(0,0,0,0.38)" transform="translate(5, 9)" />
          <path
            d={rightHalfPath}
            fill="#5E5C58"
            stroke="#E5E1D8"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d={rightHalfPath}
            fill={accentColor}
            stroke="#FDFCF9"
            strokeWidth="2.4"
            strokeLinejoin="round"
            clipPath="url(#heartFillClip)"
          />
        </g>

        {/* Slap-down translucent masking tape mending the jagged crack right down the center! */}
        {tapeOp > 0.01 && (
          <g
            transform={`translate(90, 102) rotate(-14) scale(${tapeScale})`}
            opacity={tapeOp}
          >
            <rect
              x="-34"
              y="-13"
              width="68"
              height="26"
              rx="2"
              fill="rgba(250, 247, 238, 0.84)"
              stroke="rgba(24,24,26,0.22)"
              strokeWidth="1.2"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 14. ANIMATED SCORCHED PAPER BURN EDGE ("burned me slowly...")
 * Realistic 3-layer paper burn: toasted sepia halo + charred black curl + flickering ember rim!
 * ========================================================================== */
export const PaperBurnCorner: React.FC<{
  width: number;
  height: number;
  /** 0 = untouched corner, 1 = deep scorched burn eating inward across corner! */
  burnProgress: number;
  frame30: number;
}> = ({ width, height, burnProgress, frame30 }) => {
  const p = Math.max(0, Math.min(1, burnProgress));
  if (p <= 0.01) return null;

  const step = getStopStep(frame30, 2);
  const emberFlicker = 0.72 + Math.abs(Math.sin(step * 1.9)) * 0.28;
  const reach = interpolate(p, [0, 1], [0.05, 0.68], {
    easing: Easing.inOut(Easing.quad),
  });

  // Organic jagged burn boundary creeping inward from bottom-right (width, height)
  const rx = width * reach;
  const ry = height * reach;
  const x0 = width - rx;
  const y0 = height - ry;

  const burnPath = (pad: number) =>
    [
      `M ${width + 4} ${Math.max(0, y0 - pad)}`,
      `Q ${width - rx * 0.28 - pad} ${y0 + ry * 0.12 - pad}, ${width - rx * 0.42 - pad} ${y0 + ry * 0.34 - pad}`,
      `Q ${width - rx * 0.68 - pad} ${y0 + ry * 0.44 - pad}, ${width - rx * 0.78 - pad} ${y0 + ry * 0.70 - pad}`,
      `Q ${x0 - pad} ${height - ry * 0.14 - pad}, ${Math.max(0, x0 - pad)} ${height + 4}`,
      `L ${width + 4} ${height + 4} Z`,
    ].join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 9,
      }}
    >
      {/* Layer 1: Warm toasted sepia heat stain spreading ahead of the flame */}
      <path d={burnPath(36)} fill="rgba(146, 64, 14, 0.26)" />
      <path d={burnPath(18)} fill="rgba(120, 53, 15, 0.48)" />
      {/* Layer 2: Luminous glowing ember rim flickering at 10-15fps */}
      <path
        d={burnPath(8)}
        fill="#EA580C"
        opacity={emberFlicker}
      />
      <path
        d={burnPath(4)}
        fill="#FDE047"
        opacity={emberFlicker * 0.85}
      />
      {/* Layer 3: Charred dark ash curl eating the corner */}
      <path d={burnPath(0)} fill="#1C1917" />
      <path d={burnPath(-10)} fill="#12100E" />
    </svg>
  );
};


