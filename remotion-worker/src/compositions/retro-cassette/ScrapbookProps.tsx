import React from 'react';
import { Easing, Img, interpolate, staticFile } from 'remotion';
import { CameraState, getHandheldDrift } from './CameraEngine';
import {
  cursiveFont,
  monoFont,
  RETRO_PALETTE,
  resolveMedia,
  serifBoldFont,
  serifItalicFont,
} from './RetroTheme';

/* ============================================================================
 * 1. VIEWPORT-LOCKED PARALLAX GRAPH PAPER (GPU-fast, 100% locked to world!)
 * Renders only a 1760x1760 layer instead of 14000x12000 (40x faster renders!)
 * while staying mathematically glued to world coordinates (0, 0).
 * ========================================================================== */
export const ParallaxGraphPaper: React.FC<{
  cam: CameraState;
  frame: number;
  paperBg?: string;
  cellPx?: number;
}> = ({ cam, frame, paperBg = RETRO_PALETTE.paperBg, cellPx = 64 }) => {
  const { dx, dy, dRot } = getHandheldDrift(frame);
  const size = 1760;
  const half = size / 2;
  const scaledCell = Math.max(8, cellPx * cam.zoom);

  const posMod = (val: number, mod: number) => ((val % mod) + mod) % mod;
  const offsetX = half - posMod(cam.x * cam.zoom, scaledCell);
  const offsetY = half - posMod(cam.y * cam.zoom, scaledCell);

  return (
    <div
      style={{
        position: 'absolute',
        left: 540 + dx - half,
        top: 540 + dy - half,
        width: size,
        height: size,
        transform: `rotate(${cam.rotateDeg + dRot}deg)`,
        backgroundColor: paperBg,
        backgroundImage: `
          linear-gradient(to right, ${RETRO_PALETTE.gridLine} 1.6px, transparent 1.6px),
          linear-gradient(to bottom, ${RETRO_PALETTE.gridLine} 1.6px, transparent 1.6px)
        `,
        backgroundSize: `${scaledCell}px ${scaledCell}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Subtle warm top-left daylight falloff */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 34% 26%, rgba(255, 250, 238, 0.42) 0%, transparent 54%), radial-gradient(circle at 72% 78%, rgba(186, 162, 128, 0.14) 0%, transparent 55%)',
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 2. BURGUNDY ALBUM SLEEVE (Physical deep-red cardboard jacket on the grid)
 * ========================================================================== */
export const BurgundySleeve: React.FC<{
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotateDeg?: number;
  trackNumber?: string;
  accentColor?: string;
}> = ({
  x,
  y,
  width = 1480,
  height = 1040,
  rotateDeg = -10.5,
  trackNumber = '01',
  accentColor = RETRO_PALETTE.burgundy,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        transform: `rotate(${rotateDeg}deg)`,
        background: `linear-gradient(155deg, ${accentColor} 0%, #7C1524 62%, #68101C 100%)`,
        boxShadow:
          '0 22px 48px rgba(38, 12, 16, 0.28), 0 4px 10px rgba(38, 12, 16, 0.18)',
        borderRadius: 4,
        overflow: 'hidden',
      }}
    >
      {/* Subtle cardstock grain / top-left sheen */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 25% 18%, rgba(255,235,220,0.08) 0%, transparent 58%)',
          pointerEvents: 'none',
        }}
      />

      {/* Vintage track index above the bottom cream stripes */}
      <div
        style={{
          position: 'absolute',
          left: '26%',
          bottom: 84,
          fontFamily: monoFont,
          fontSize: 22,
          letterSpacing: '0.16em',
          color: 'rgba(250, 244, 232, 0.72)',
        }}
      >
        {trackNumber}
      </div>

      {/* Twin vintage cream sleeve stripes near bottom edge */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 54,
          height: 5,
          backgroundColor: 'rgba(248, 241, 226, 0.85)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 34,
          height: 11,
          backgroundColor: 'rgba(248, 241, 226, 0.88)',
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 3. SPINNING VINYL LP RECORD (Concentric grooves + satin sheen + MONO label)
 * ========================================================================== */
export const SpinningVinyl: React.FC<{
  x: number;
  y: number;
  size?: number;
  frame: number;
  rpm?: number;
  labelColor?: string;
  zIndex?: number;
}> = ({
  x,
  y,
  size = 640,
  frame,
  rpm = 9,
  labelColor = '#9A1D2D',
  zIndex = 2,
}) => {
  // Smooth continuous spin at 60 FPS
  const spinDeg = (frame / 60) * rpm * 6;
  const grooves = Array.from({ length: 24 }, (_, idx) => {
    const r = 165 + idx * 13.5;
    const alpha = idx % 3 === 0 ? 0.16 : 0.08;
    return { r, alpha };
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: '50%',
        zIndex,
        boxShadow: '0 18px 30px rgba(18, 12, 10, 0.38)',
      }}
    >
      {/* Rotating vinyl body */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `rotate(${spinDeg}deg)`,
          borderRadius: '50%',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 1000 1000" width={size} height={size}>
          <defs>
            <radialGradient id="vinylBaseGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1B1A19" />
              <stop offset="68%" stopColor="#171615" />
              <stop offset="94%" stopColor="#232120" />
              <stop offset="100%" stopColor="#121110" />
            </radialGradient>
            <linearGradient id="vinylSheen" x1="12%" y1="8%" x2="88%" y2="92%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.13)" />
              <stop offset="28%" stopColor="rgba(255,255,255,0.0)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="72%" stopColor="rgba(255,255,255,0.0)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.11)" />
            </linearGradient>
          </defs>

          {/* Outer disc */}
          <circle cx="500" cy="500" r="494" fill="url(#vinylBaseGrad)" />
          <circle
            cx="500"
            cy="500"
            r="492"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="3"
          />

          {/* Fine concentric grooves */}
          {grooves.map((g, i) => (
            <circle
              key={i}
              cx="500"
              cy="500"
              r={g.r}
              fill="none"
              stroke={`rgba(255,248,238,${g.alpha})`}
              strokeWidth={i % 4 === 0 ? 1.8 : 1.1}
            />
          ))}

          {/* Satin reflection */}
          <circle cx="500" cy="500" r="490" fill="url(#vinylSheen)" />

          {/* Red center record label */}
          <circle cx="500" cy="500" r="168" fill={labelColor} />
          <circle
            cx="500"
            cy="500"
            r="152"
            fill="none"
            stroke="rgba(250,242,230,0.45)"
            strokeWidth="2.5"
          />
          <circle
            cx="500"
            cy="500"
            r="138"
            fill="none"
            stroke="rgba(250,242,230,0.22)"
            strokeWidth="1.2"
          />

          {/* Label typography: MONO + 33 1/3 */}
          <text
            x="500"
            y="418"
            textAnchor="middle"
            fill="#FAF3E6"
            fontSize="36"
            fontWeight="700"
            fontFamily={monoFont}
            letterSpacing="6"
          >
            MONO
          </text>
          <text
            x="500"
            y="602"
            textAnchor="middle"
            fill="rgba(250,243,230,0.82)"
            fontSize="24"
            fontWeight="700"
            fontFamily={monoFont}
            letterSpacing="3"
          >
            33 ⅓
          </text>

          {/* Center spindle hole */}
          <circle cx="500" cy="500" r="21" fill="#171514" />
          <circle
            cx="500"
            cy="500"
            r="23"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="2"
          />
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. MASKING TAPE (Translucent cream tape with serrated cut ends)
 * ========================================================================== */
export const MaskingTape: React.FC<{
  width?: number;
  height?: number;
  rotateDeg?: number;
  style?: React.CSSProperties;
}> = ({ width = 128, height = 38, rotateDeg = -32, style }) => {
  // Subtle serrated tape edges via clip-path polygon
  const serratedClip =
    'polygon(0% 4%, 3% 0%, 97% 0%, 100% 6%, 98% 22%, 100% 38%, 97% 55%, 100% 72%, 98% 92%, 96% 100%, 4% 100%, 1% 88%, 3% 68%, 0% 50%, 3% 30%, 0% 14%)';

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: 'rgba(222, 204, 168, 0.90)',
        backgroundImage:
          'linear-gradient(110deg, rgba(255,252,244,0.34) 0%, rgba(196,174,136,0.22) 55%, rgba(255,250,238,0.26) 100%)',
        clipPath: serratedClip,
        transform: `rotate(${rotateDeg}deg)`,
        filter: 'drop-shadow(0 3px 6px rgba(38, 24, 12, 0.22))',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
};

/* ============================================================================
 * 5. TORN PAPER STRIP (Deckle/jagged burgundy or off-white paper ribbon)
 * ========================================================================== */
export const TornPaperStrip: React.FC<{
  children: React.ReactNode;
  variant?: 'burgundy' | 'cream';
  bgColor?: string;
  padding?: string;
  rotateDeg?: number;
  minWidth?: number;
  showTapeTopLeft?: boolean;
  showTapeTopRight?: boolean;
  style?: React.CSSProperties;
}> = ({
  children,
  variant = 'burgundy',
  bgColor,
  padding = '22px 48px',
  rotateDeg = 0,
  minWidth = 220,
  showTapeTopLeft = false,
  showTapeTopRight = false,
  style,
}) => {
  const fill =
    bgColor ??
    (variant === 'burgundy'
      ? RETRO_PALETTE.burgundyStrip
      : RETRO_PALETTE.creamWhite);

  // Hand-torn jagged left/right & subtle top/bottom paper edge polygon
  const tornClip =
    'polygon(1.2% 3%, 8% 0.8%, 19% 2.6%, 32% 0.5%, 47% 2.2%, 63% 0.8%, 79% 2.5%, 92% 0.6%, 98.8% 2.4%, 99.6% 16%, 98.4% 31%, 99.8% 48%, 98.5% 66%, 99.7% 83%, 98.6% 97.5%, 88% 99.4%, 72% 97.4%, 56% 99.3%, 38% 97.6%, 22% 99.4%, 8% 97.5%, 1.4% 98.6%, 0.4% 82%, 1.7% 64%, 0.3% 47%, 1.6% 29%, 0.5% 14%)';

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        transform: `rotate(${rotateDeg}deg)`,
        filter: 'drop-shadow(0 10px 18px rgba(32, 16, 12, 0.22))',
        ...style,
      }}
    >
      <div
        style={{
          backgroundColor: fill,
          backgroundImage:
            variant === 'burgundy'
              ? 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.08) 100%)'
              : 'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(210,196,170,0.16) 100%)',
          clipPath: tornClip,
          padding,
          minWidth,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        {children}
      </div>

      {showTapeTopLeft && (
        <MaskingTape
          width={118}
          height={34}
          rotateDeg={-34}
          style={{ position: 'absolute', left: -24, top: -12, zIndex: 4 }}
        />
      )}
      {showTapeTopRight && (
        <MaskingTape
          width={118}
          height={34}
          rotateDeg={26}
          style={{ position: 'absolute', right: -22, top: -14, zIndex: 4 }}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 6. WIPE / WRITE-ON TEXT (Fast left-to-right feathered mask reveal)
 * ========================================================================== */
export const WipeText: React.FC<{
  text: string;
  frame: number;
  startFrame: number;
  durationFrames?: number;
  variant?: 'serifItalic' | 'serifBold' | 'cursive';
  color?: string;
  fontSize?: number;
  offsetShadow?: boolean;
  letterSpacing?: string;
  style?: React.CSSProperties;
}> = ({
  text,
  frame,
  startFrame,
  durationFrames = 22,
  variant = 'serifItalic',
  color = RETRO_PALETTE.inkBlack,
  fontSize = 86,
  offsetShadow = false,
  letterSpacing,
  style,
}) => {
  const progress = interpolate(
    frame,
    [startFrame, startFrame + Math.max(1, durationFrames)],
    [0, 1],
    {
      easing: Easing.out(Easing.quad),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  const fontFamily =
    variant === 'cursive'
      ? cursiveFont
      : variant === 'serifBold'
        ? serifBoldFont
        : serifItalicFont;

  const fontWeight =
    variant === 'cursive' ? 700 : variant === 'serifBold' ? 900 : 700;
  const fontStyle = variant === 'serifItalic' ? 'italic' : 'normal';

  // Soft right-edge mask reveal so stroke feels handwritten rather than hard-clipped
  const revealPct = progress * 112;
  const maskGrad =
    progress >= 0.999
      ? 'none'
      : `linear-gradient(90deg, #000 0%, #000 ${Math.max(0, revealPct - 10)}%, transparent ${revealPct}%)`;

  const subtleRise = interpolate(progress, [0, 0.35], [6, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily,
        fontWeight,
        fontStyle,
        fontSize,
        lineHeight: 1.08,
        color,
        letterSpacing:
          letterSpacing ?? (variant === 'cursive' ? '-0.01em' : '-0.02em'),
        whiteSpace: 'nowrap',
        paddingRight: variant === 'serifItalic' || variant === 'cursive' ? 14 : 4,
        paddingLeft: 4,
        opacity: progress > 0.005 ? 1 : 0,
        transform: `translateY(${subtleRise}px)`,
        WebkitMaskImage: maskGrad,
        maskImage: maskGrad,
        textShadow: offsetShadow
          ? '5px 5px 0px rgba(24, 22, 21, 0.16)'
          : undefined,
        ...style,
      }}
    >
      {text}
    </span>
  );
};

/* ============================================================================
 * 7. VINTAGE CASSETTE C-60 (Authentic 90s shell, spinning reels, custom label)
 * Supports Side A / Side B + optional embedded photo slot (for Stage 3 3D flip!)
 * ========================================================================== */
const CassetteReelGear: React.FC<{ spinDeg: number; size?: number }> = ({
  spinDeg,
  size = 76,
}) => {
  const teeth = [0, 60, 120, 180, 240, 300];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ transform: `rotate(${spinDeg}deg)` }}
    >
      {/* Outer white hub ring */}
      <circle
        cx="50"
        cy="50"
        r="43"
        fill="#F4EFE4"
        stroke="#2A2726"
        strokeWidth="3"
      />
      {/* Inner recessed dark core */}
      <circle cx="50" cy="50" r="29" fill="#171615" />
      {/* 6 authentic cassette sprocket teeth */}
      {teeth.map((deg) => (
        <rect
          key={deg}
          x="45.5"
          y="16"
          width="9"
          height="13"
          rx="1.5"
          fill="#F4EFE4"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle
        cx="50"
        cy="50"
        r="19"
        fill="#1E1C1B"
        stroke="#3A3634"
        strokeWidth="1.5"
      />
    </svg>
  );
};

const ScrewHead: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <div
    style={{
      position: 'absolute',
      width: 16,
      height: 16,
      borderRadius: '50%',
      background:
        'radial-gradient(circle at 35% 35%, #9B958D 0%, #58544F 65%, #2B2927 100%)',
      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), 0 1px 2px rgba(0,0,0,0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...style,
    }}
  >
    <div
      style={{
        width: 10,
        height: 2,
        backgroundColor: '#1E1D1C',
        transform: 'rotate(35deg)',
      }}
    />
  </div>
);

export const CassetteC60: React.FC<{
  side?: 'A' | 'B';
  frame: number;
  width?: number;
  height?: number;
  photoSrc?: string;
  photoPosition?: 'none' | 'right' | 'left';
  smoked?: boolean;
  glossShift?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  side = 'A',
  frame,
  width = 760,
  height = 480,
  photoSrc,
  photoPosition = 'none',
  smoked = false,
  glossShift = 0,
  children,
  style,
}) => {
  const reelSpin = -(frame / 60) * 52;
  const hasPhoto = photoPosition !== 'none' && Boolean(photoSrc);

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        borderRadius: 24,
        background: smoked
          ? 'linear-gradient(158deg, rgba(46,42,40,0.92) 0%, rgba(28,25,24,0.96) 52%, rgba(18,16,16,0.98) 100%)'
          : 'linear-gradient(168deg, #2C2A28 0%, #1D1C1B 48%, #151413 100%)',
        boxShadow:
          '0 28px 54px rgba(18, 9, 10, 0.48), inset 0 2px 4px rgba(255,255,255,0.22), inset 0 -4px 8px rgba(0,0,0,0.68)',
        border: smoked ? '2px solid rgba(135, 126, 118, 0.42)' : '2px solid #353230',
        overflow: 'hidden',
        userSelect: 'none',
        ...style,
      }}
    >
      {/* Smoked 90s TDK/Sony translucent shell internal guide rollers & molded ribs */}
      {smoked && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 26,
              bottom: 26,
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '3px solid rgba(255,245,230,0.13)',
              backgroundColor: 'rgba(14,12,11,0.55)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 26,
              bottom: 26,
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '3px solid rgba(255,245,230,0.13)',
              backgroundColor: 'rgba(14,12,11,0.55)',
              pointerEvents: 'none',
            }}
          />
          {/* Subtle smoked acrylic internal structural ribs */}
          <div
            style={{
              position: 'absolute',
              inset: 14,
              borderRadius: 14,
              border: '1.5px solid rgba(255,248,236,0.10)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 3px, transparent 3px, transparent 14px)',
              pointerEvents: 'none',
            }}
          />
          {/* Dynamic diagonal glossy reflection sweeping across translucent plastic */}
          <div
            style={{
              position: 'absolute',
              inset: -40,
              background:
                'linear-gradient(118deg, transparent 28%, rgba(255,250,240,0.16) 44%, rgba(255,255,255,0.05) 54%, transparent 68%)',
              transform: `translateX(${glossShift}px)`,
              pointerEvents: 'none',
              zIndex: 9,
            }}
          />
        </>
      )}

      {/* Subtle molded horizontal texture lines on plastic casing */}
      <div
        style={{
          position: 'absolute',
          inset: 10,
          borderRadius: 16,
          border: '1.5px solid rgba(255,255,255,0.06)',
          pointerEvents: 'none',
        }}
      />

      {/* 4 corner screws */}
      <ScrewHead style={{ left: 16, top: 16 }} />
      <ScrewHead style={{ right: 16, top: 16 }} />
      <ScrewHead style={{ left: 16, bottom: 16 }} />
      <ScrewHead style={{ right: 16, bottom: 16 }} />

      {/* Main cream vintage cassette paper label */}
      <div
        style={{
          position: 'absolute',
          left: 38,
          right: 38,
          top: 32,
          bottom: hasPhoto ? 94 : 106,
          borderRadius: 14,
          backgroundColor: '#F5EFE2',
          boxShadow: 'inset 0 0 0 1px rgba(60,48,36,0.12)',
          overflow: 'hidden',
        }}
      >
        {/* Top ruled handwriting section */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: hasPhoto ? 242 : 160,
            padding: hasPhoto ? '14px 20px 10px' : '16px 24px 8px',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 18,
          }}
        >
          {/* Faint ruled horizontal lines across label */}
          <div
            style={{
              position: 'absolute',
              left: 24,
              right: 24,
              top: hasPhoto ? 68 : 56,
              height: 1.5,
              backgroundColor: 'rgba(130, 114, 92, 0.22)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 24,
              right: 24,
              top: hasPhoto ? 128 : 104,
              height: 1.5,
              backgroundColor: 'rgba(130, 114, 92, 0.22)',
            }}
          />
          {hasPhoto && (
            <div
              style={{
                position: 'absolute',
                left: 24,
                right: 24,
                top: 188,
                height: 1.5,
                backgroundColor: 'rgba(130, 114, 92, 0.20)',
              }}
            />
          )}

          {/* Optional LEFT photo slot (Side B style) */}
          {photoPosition === 'left' && photoSrc && (
            <div
              style={{
                position: 'relative',
                zIndex: 3,
                width: 220,
                height: 206,
                borderRadius: 6,
                overflow: 'hidden',
                border: '5px solid #FAF7F0',
                boxShadow: '0 4px 14px rgba(20,14,10,0.24)',
                flexShrink: 0,
              }}
            >
              <Img
                src={resolveMedia(photoSrc)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          )}

          {/* Side A Badge (top-left) */}
          {side === 'A' && (
            <div
              style={{
                position: hasPhoto ? 'absolute' : 'relative',
                left: hasPhoto ? 20 : undefined,
                top: hasPhoto ? 16 : -6,
                zIndex: 4,
                width: hasPhoto ? 40 : 44,
                height: hasPhoto ? 40 : 44,
                borderRadius: 4,
                backgroundColor: '#1B1918',
                color: '#FAF5EA',
                fontFamily: monoFont,
                fontWeight: 700,
                fontSize: hasPhoto ? 25 : 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              A
            </div>
          )}

          {/* Lyric text content slot */}
          <div
            style={{
              position: 'relative',
              zIndex: 3,
              flex: 1,
              display: 'flex',
              flexDirection: hasPhoto ? 'column' : 'row',
              alignItems: hasPhoto ? 'center' : 'center',
              justifyContent: 'center',
              paddingLeft: hasPhoto && side === 'A' ? 42 : 6,
              paddingRight: hasPhoto && side === 'B' ? 42 : 6,
            }}
          >
            {children}
          </div>

          {/* Side B Badge (top-right) */}
          {side === 'B' && (
            <div
              style={{
                position: 'absolute',
                right: 20,
                top: 16,
                zIndex: 4,
                width: 40,
                height: 40,
                borderRadius: 4,
                backgroundColor: '#1B1918',
                color: '#FAF5EA',
                fontFamily: monoFont,
                fontWeight: 700,
                fontSize: 25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              B
            </div>
          )}

          {/* Optional RIGHT photo slot (Side A custom style) */}
          {photoPosition === 'right' && photoSrc && (
            <div
              style={{
                position: 'relative',
                zIndex: 3,
                width: 220,
                height: 206,
                borderRadius: 6,
                overflow: 'hidden',
                border: '5px solid #FAF7F0',
                boxShadow: '0 4px 14px rgba(20,14,10,0.24)',
                flexShrink: 0,
              }}
            >
              <Img
                src={resolveMedia(photoSrc)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          )}
        </div>

        {/* Iconic 3 Retro Sunset Stripes (Gold -> Orange -> Crimson) */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 38,
            height: hasPhoto ? 106 : 118,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ height: hasPhoto ? 10 : 14, backgroundColor: RETRO_PALETTE.cassetteGold }} />
          <div style={{ height: hasPhoto ? 11 : 15, backgroundColor: RETRO_PALETTE.cassetteOrange }} />
          <div style={{ height: hasPhoto ? 12 : 16, backgroundColor: RETRO_PALETTE.cassetteRed }} />
          <div style={{ flex: 1, backgroundColor: '#231F1E' }} />
        </div>

        {/* Center Dark Molded Tape Bridge + Two Spinning Gears + Window */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: hasPhoto ? 46 : 54,
            transform: 'translateX(-50%)',
            width: hasPhoto ? 496 : 486,
            height: hasPhoto ? 86 : 102,
            borderRadius: 52,
            backgroundColor: '#191817',
            border: '3px solid #353230',
            boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            zIndex: 5,
          }}
        >
          <CassetteReelGear spinDeg={reelSpin} size={hasPhoto ? 64 : 74} />

          {/* Translucent magnetic tape window with scale ticks */}
          <div
            style={{
              position: 'relative',
              width: hasPhoto ? 284 : 266,
              height: hasPhoto ? 56 : 66,
              borderRadius: 8,
              background:
                'linear-gradient(180deg, #27221E 0%, #3A322B 45%, #221D1A 100%)',
              border: '2px solid #4A443F',
              overflow: 'hidden',
              boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.75)',
            }}
          >
            {/* Dark brown magnetic tape reels visible through window */}
            <div
              style={{
                position: 'absolute',
                left: -58,
                top: -32,
                width: 130,
                height: 130,
                borderRadius: '50%',
                backgroundColor: '#3A2319',
                border: '10px solid #26160F',
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: -52,
                top: -28,
                width: 120,
                height: 120,
                borderRadius: '50%',
                backgroundColor: '#3A2319',
                border: '8px solid #26160F',
              }}
            />
            {/* Graduated tick marks */}
            <div
              style={{
                position: 'absolute',
                left: 24,
                right: 24,
                bottom: 8,
                height: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
              }}
            >
              {Array.from({ length: 15 }, (_, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 2,
                    height: idx % 7 === 0 ? 15 : idx % 2 === 0 ? 10 : 6,
                    backgroundColor: 'rgba(244, 236, 222, 0.55)',
                  }}
                />
              ))}
            </div>
            {/* Glass window gloss */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 45%, rgba(255,255,255,0.06) 100%)',
              }}
            />
          </div>

          <CassetteReelGear spinDeg={reelSpin} size={hasPhoto ? 64 : 74} />
        </div>

        {/* Bottom cream specification strip: STEREO / NORMAL POSITION / TYPE I / C 60 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 38,
            backgroundColor: '#F3ECE0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 22px',
            fontFamily: monoFont,
            fontSize: 15,
            fontWeight: 700,
            color: '#3A342F',
            letterSpacing: '0.08em',
          }}
        >
          <span>STEREO</span>
          <span style={{ opacity: 0.72 }}>/</span>
          <span>NORMAL POSITION</span>
          <span style={{ opacity: 0.72 }}>TYPE I</span>
          <span
            style={{
              color: '#B5212B',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            C 60
          </span>
        </div>
      </div>

      {/* Bottom molded trapezoid grip section with pin/capstan holes */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 0,
          transform: 'translateX(-50%)',
          width: 470,
          height: 82,
          background: 'linear-gradient(180deg, #272524 0%, #1C1B1A 100%)',
          clipPath: 'polygon(7% 0%, 93% 0%, 100% 100%, 0% 100%)',
          borderTop: '2px solid rgba(255,255,255,0.09)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 38,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: '#0D0C0C',
            border: '2px solid #3A3735',
          }}
        />
        <div
          style={{
            width: 22,
            height: 20,
            borderRadius: 3,
            backgroundColor: '#0D0C0C',
            border: '2px solid #3A3735',
          }}
        />
        <ScrewHead style={{ position: 'relative' }} />
        <div
          style={{
            width: 22,
            height: 20,
            borderRadius: 3,
            backgroundColor: '#0D0C0C',
            border: '2px solid #3A3735',
          }}
        />
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: '#0D0C0C',
            border: '2px solid #3A3735',
          }}
        />
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. MINI ACOUSTIC GUITAR PROP (Warm vintage honey wood illustration)
 * ========================================================================== */
export const MiniAcousticGuitar: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotateDeg?: number;
  frame?: number;
  swayAmp?: number;
  zIndex?: number;
}> = ({ x, y, scale = 1, rotateDeg = 28, frame = 0, swayAmp = 3.2, zIndex = 4 }) => {
  const sway = Math.sin(frame * 0.085) * swayAmp;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotateDeg + sway}deg)`,
        filter: 'drop-shadow(0 10px 14px rgba(32, 20, 12, 0.22))',
        pointerEvents: 'none',
      }}
    >
      <svg width="140" height="270" viewBox="0 0 140 270" fill="none">
        {/* Headstock */}
        <rect x="57" y="10" width="26" height="36" rx="4" fill="#3B2418" stroke="#1E130D" strokeWidth="3" />
        {/* Tuning pegs */}
        <circle cx="53" cy="18" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />
        <circle cx="53" cy="28" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />
        <circle cx="53" cy="38" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />
        <circle cx="87" cy="18" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />
        <circle cx="87" cy="28" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />
        <circle cx="87" cy="38" r="3.5" fill="#D9C5A0" stroke="#1E130D" strokeWidth="1.5" />

        {/* Fretboard / Neck */}
        <rect x="62" y="44" width="16" height="96" fill="#4E3121" stroke="#1E130D" strokeWidth="2.8" />
        {[60, 74, 88, 102, 116, 128].map((fy) => (
          <line key={fy} x1="63" y1={fy} x2="77" y2={fy} stroke="#C7B293" strokeWidth="1.4" />
        ))}

        {/* Acoustic Guitar Body (figure-8 warm honey/ochre) */}
        <path
          d="M 70 124 C 42 124 28 142 32 162 C 35 174 44 179 42 188 C 39 198 18 205 18 228 C 18 250 38 262 70 262 C 102 262 122 250 122 228 C 122 205 101 198 98 188 C 96 179 105 174 108 162 C 112 142 98 124 70 124 Z"
          fill="#DDA345"
          stroke="#2A1A10"
          strokeWidth="4"
        />
        {/* Inner cream binding */}
        <path
          d="M 70 130 C 46 130 35 145 38 162 C 41 174 49 180 47 189 C 44 198 25 206 25 227 C 25 245 42 255 70 255 C 98 255 115 245 115 227 C 115 206 96 198 93 189 C 91 180 99 174 102 162 C 105 145 94 130 70 130 Z"
          fill="none"
          stroke="#F4D288"
          strokeWidth="2.2"
        />
        {/* Teardrop pickguard */}
        <path
          d="M 84 166 C 95 170 98 186 92 197 C 87 205 79 201 79 191 C 79 180 80 171 84 166 Z"
          fill="#6B2B1C"
        />
        {/* Soundhole */}
        <circle cx="70" cy="176" r="16" fill="#2A1810" stroke="#F4D89C" strokeWidth="2.5" />
        {/* Bridge */}
        <rect x="52" y="216" width="36" height="9" rx="2" fill="#3B2216" stroke="#1E130D" strokeWidth="2" />
        {/* Strings */}
        {[65, 68.3, 71.6, 75].map((sx, idx) => (
          <line key={idx} x1={sx} y1="45" x2={sx} y2="217" stroke="rgba(255,248,230,0.75)" strokeWidth="0.9" />
        ))}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 9. MINI RETRO TRANSISTOR RADIO PROP (Burgundy + Cream speaker grille)
 * ========================================================================== */
export const MiniRetroRadio: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotateDeg?: number;
  frame?: number;
}> = ({ x, y, scale = 1, rotateDeg = 9, frame = 0 }) => {
  const bob = Math.sin(frame * 0.09 + 1.2) * 2.2;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotateDeg + bob}deg)`,
        filter: 'drop-shadow(0 12px 16px rgba(32, 16, 12, 0.24))',
        pointerEvents: 'none',
      }}
    >
      <svg width="240" height="160" viewBox="0 0 240 160" fill="none">
        {/* Antenna */}
        <line x1="186" y1="34" x2="222" y2="8" stroke="#5A5550" strokeWidth="4" strokeLinecap="round" />
        <circle cx="223" cy="8" r="4.5" fill="#9E978E" stroke="#2C2826" strokeWidth="1.5" />
        {/* Carry handle */}
        <path d="M 54 34 L 54 16 Q 54 10 62 10 L 178 10 Q 186 10 186 16 L 186 34" stroke="#4A4540" strokeWidth="5" fill="none" />
        {/* Main burgundy radio casing */}
        <rect x="20" y="34" width="200" height="114" rx="14" fill="#9A202D" stroke="#241514" strokeWidth="4" />
        {/* Inner cream faceplate */}
        <rect x="30" y="44" width="180" height="94" rx="8" fill="#F2EAD8" stroke="#4D191E" strokeWidth="2.5" />
        {/* Speaker grille stripes */}
        {[56, 66, 76, 86, 96, 106].map((gy) => (
          <line key={gy} x1="42" y1={gy} x2="128" y2={gy} stroke="#3B332D" strokeWidth="3.2" strokeLinecap="round" />
        ))}
        {/* Frequency tuning dial */}
        <rect x="140" y="54" width="58" height="22" rx="4" fill="#2A2421" />
        <line x1="146" y1="65" x2="192" y2="65" stroke="#E8DEC7" strokeWidth="1.8" />
        <line x1="168" y1="57" x2="168" y2="73" stroke="#D9363E" strokeWidth="2.6" />
        {/* Twin rotary knobs */}
        <circle cx="154" cy="106" r="14" fill="#D9CFC0" stroke="#2A2421" strokeWidth="3" />
        <circle cx="154" cy="106" r="6" fill="#2A2421" />
        <circle cx="186" cy="106" r="14" fill="#D9CFC0" stroke="#2A2421" strokeWidth="3" />
        <circle cx="186" cy="106" r="6" fill="#2A2421" />
        {/* Brand label bar */}
        <rect x="42" y="118" width="64" height="10" rx="2" fill="#9A202D" opacity="0.85" />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 10. FILM GRAIN + WARM ANALOG VIGNETTE OVERLAY (GPU-fast tiled PNG grain)
 * ========================================================================== */
export const FilmGrainVignette: React.FC<{ frame: number }> = ({ frame }) => {
  // Subtle organic 20 fps film grain shift (zero heavy SVG feTurbulence CPU lag!)
  const step = Math.floor(frame / 3);
  const offsetX = (step * 73) % 256;
  const offsetY = (step * 131) % 256;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 90,
      }}
    >
      {/* Fast repeating 256x256 analog film grain tile (no expensive full-screen mix-blend-mode) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${staticFile('images/retro-cassette/film-grain.png')})`,
          backgroundRepeat: 'repeat',
          backgroundSize: '256px 256px',
          backgroundPosition: `${offsetX}px ${offsetY}px`,
          opacity: 0.055,
        }}
      />

      {/* Warm analog lens vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, transparent 56%, rgba(56, 36, 18, 0.22) 86%, rgba(36, 18, 12, 0.42) 100%)',
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 11. RED THREAD PATH (Organic SVG stroke-dashoffset curve across the desk)
 * ========================================================================== */
export const RedThreadPath: React.FC<{
  d: string;
  pathLength?: number;
  frame: number;
  startFrame: number;
  durationFrames?: number;
  color?: string;
  strokeWidth?: number;
  x?: number;
  y?: number;
  zIndex?: number;
}> = ({
  d,
  pathLength = 1200,
  frame,
  startFrame,
  durationFrames = 42,
  color = RETRO_PALETTE.crimsonInk,
  strokeWidth = 4.5,
  x = 0,
  y = 0,
  zIndex = 2,
}) => {
  const progress = interpolate(
    frame,
    [startFrame, startFrame + Math.max(1, durationFrames)],
    [0, 1],
    {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  if (progress <= 0.002) return null;

  return (
    <svg
      width="10"
      height="10"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex,
      }}
    >
      <path
        d={d}
        pathLength={pathLength}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLength}
        strokeDashoffset={pathLength * (1 - progress)}
      />
    </svg>
  );
};

/* ============================================================================
 * 12. HAND-DRAWN OVAL LOOP (Red ink ring circling key lyric words)
 * ========================================================================== */
export const HandDrawnOval: React.FC<{
  width: number;
  height: number;
  frame: number;
  startFrame: number;
  durationFrames?: number;
  color?: string;
  strokeWidth?: number;
  rotateDeg?: number;
  style?: React.CSSProperties;
}> = ({
  width,
  height,
  frame,
  startFrame,
  durationFrames = 24,
  color = RETRO_PALETTE.crimsonInk,
  strokeWidth = 5.5,
  rotateDeg = -3,
  style,
}) => {
  const progress = interpolate(
    frame,
    [startFrame, startFrame + Math.max(1, durationFrames)],
    [0, 1],
    {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  if (progress <= 0.002) return null;

  // Slightly organic overlapping hand-drawn ink oval (viewBox 400x200)
  const d =
    'M 212 18 C 325 10 388 46 384 102 C 380 158 308 188 196 186 C 84 184 16 150 18 96 C 20 42 96 14 228 24';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 400 200"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: `translate(-50%, -50%) rotate(${rotateDeg}deg)`,
        overflow: 'visible',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <path
        d={d}
        pathLength={1000}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={1000}
        strokeDashoffset={1000 * (1 - progress)}
      />
    </svg>
  );
};

/* ============================================================================
 * 13. DOUBLE CRIMSON UNDERLINE (Two swift hand-drawn strokes beneath words)
 * ========================================================================== */
export const DoubleUnderline: React.FC<{
  width: number;
  frame: number;
  startFrame: number;
  durationFrames?: number;
  color?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}> = ({
  width,
  frame,
  startFrame,
  durationFrames = 20,
  color = RETRO_PALETTE.crimsonInk,
  strokeWidth = 5,
  style,
}) => {
  const p1 = interpolate(
    frame,
    [startFrame, startFrame + Math.max(1, durationFrames * 0.62)],
    [0, 1],
    {
      easing: Easing.out(Easing.quad),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
  const p2 = interpolate(
    frame,
    [
      startFrame + durationFrames * 0.28,
      startFrame + Math.max(2, durationFrames),
    ],
    [0, 1],
    {
      easing: Easing.out(Easing.quad),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  if (p1 <= 0.002) return null;

  return (
    <svg
      width={width}
      height={28}
      viewBox="0 0 300 28"
      preserveAspectRatio="none"
      style={{
        display: 'block',
        overflow: 'visible',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <path
        d="M 6 12 Q 145 3 294 9"
        pathLength={300}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={300}
        strokeDashoffset={300 * (1 - p1)}
      />
      <path
        d="M 28 22 Q 160 15 276 20"
        pathLength={300}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth * 0.78}
        strokeLinecap="round"
        strokeDasharray={300}
        strokeDashoffset={300 * (1 - p2)}
      />
    </svg>
  );
};

/* ============================================================================
 * 14. POLAROID 35MM CARD (Tactile photo print + tape + playhead or lyric bar)
 * ========================================================================== */
export const PolaroidCard: React.FC<{
  photoSrc: string;
  indexLabel: string;
  caption?: string;
  captionStartFrame?: number;
  frame: number;
  width?: number;
  showTapeTop?: boolean;
  showPlayhead?: boolean;
  playheadProgress?: number;
  rotateDeg?: number;
  accentColor?: string;
  style?: React.CSSProperties;
}> = ({
  photoSrc,
  indexLabel,
  caption,
  captionStartFrame = 0,
  frame,
  width = 430,
  showTapeTop = false,
  showPlayhead = false,
  playheadProgress = 0.45,
  rotateDeg = 0,
  accentColor = RETRO_PALETTE.crimsonInk,
  style,
}) => {
  const padSide = Math.round(width * 0.056);
  const padTop = Math.round(width * 0.06);
  const photoSize = width - padSide * 2;
  const bottomH = Math.round(width * 0.215);

  return (
    <div
      style={{
        position: 'relative',
        width,
        backgroundColor: '#FAF7F0',
        backgroundImage:
          'linear-gradient(155deg, rgba(255,255,255,0.6) 0%, rgba(232,222,204,0.22) 100%)',
        padding: `${padTop}px ${padSide}px 0 ${padSide}px`,
        borderRadius: 4,
        boxShadow:
          '0 22px 44px rgba(32, 18, 12, 0.28), 0 4px 10px rgba(32, 18, 12, 0.16), inset 0 0 0 1px rgba(120,104,84,0.14)',
        transform: `rotate(${rotateDeg}deg)`,
        userSelect: 'none',
        ...style,
      }}
    >
      {/* Optional center-top masking tape */}
      {showTapeTop && (
        <MaskingTape
          width={Math.round(width * 0.34)}
          height={36}
          rotateDeg={-3}
          style={{
            position: 'absolute',
            left: '50%',
            top: -16,
            transform: 'translateX(-50%) rotate(-3deg)',
            zIndex: 6,
          }}
        />
      )}

      {/* Recessed 1:1 35mm Film Photo Frame */}
      <div
        style={{
          width: photoSize,
          height: photoSize,
          overflow: 'hidden',
          backgroundColor: '#251E1B',
          boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.35)',
          position: 'relative',
        }}
      >
        <Img
          src={resolveMedia(photoSrc)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'contrast(1.03) saturate(0.96)',
          }}
        />
        {/* Subtle glossy print corner highlight */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 40%, rgba(30,18,10,0.08) 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Bottom Polaroid Margin: Index | Playhead OR Handwritten Lyric | 35 mm */}
      <div
        style={{
          height: bottomH,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '0 4px',
        }}
      >
        <div
          style={{
            fontFamily: monoFont,
            fontSize: Math.round(width * 0.042),
            color: 'rgba(62, 54, 46, 0.72)',
            letterSpacing: '0.06em',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {indexLabel} |
        </div>

        {showPlayhead && (
          <div
            style={{
              flex: 1,
              height: 3,
              backgroundColor: 'rgba(84, 72, 60, 0.22)',
              borderRadius: 2,
              position: 'relative',
              margin: '0 6px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${Math.max(4, Math.min(100, playheadProgress * 100))}%`,
                backgroundColor: accentColor,
                borderRadius: 2,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${Math.max(4, Math.min(100, playheadProgress * 100))}%`,
                top: '50%',
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: accentColor,
                transform: 'translate(-50%, -50%)',
              }}
            />
          </div>
        )}

        {caption && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'visible',
            }}
          >
            <WipeText
              text={caption}
              frame={frame}
              startFrame={captionStartFrame}
              durationFrames={14}
              variant="cursive"
              color={accentColor}
              fontSize={Math.round(width * 0.108)}
            />
          </div>
        )}

        <div
          style={{
            fontFamily: monoFont,
            fontSize: Math.round(width * 0.032),
            color: 'rgba(62, 54, 46, 0.56)',
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          35 mm
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 15. ORIGINAL NISHIRO PROPS: RETRO WALKMAN ORANGE-FOAM HEADPHONES
 * ========================================================================== */
export const MiniWalkmanHeadphones: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotateDeg?: number;
  frame?: number;
  swayAmp?: number;
  zIndex?: number;
}> = ({ x, y, scale = 1, rotateDeg = -18, frame = 0, swayAmp = 3.2, zIndex = 5 }) => {
  const sway = Math.sin(frame * 0.085) * swayAmp;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotateDeg + sway}deg)`,
        filter: 'drop-shadow(0 12px 16px rgba(32, 18, 12, 0.24))',
        pointerEvents: 'none',
      }}
    >
      <svg width="210" height="215" viewBox="0 0 210 215" fill="none">
        {/* Curling headphone cord */}
        <path
          d="M 52 156 C 46 184 72 198 102 190 C 122 184 128 202 152 206"
          stroke="#272422"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Brushed steel 90s thin headband */}
        <path
          d="M 42 126 C 36 52 66 18 105 18 C 144 18 174 52 168 126"
          stroke="#9EA2A6"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 42 126 C 36 52 66 18 105 18 C 144 18 174 52 168 126"
          stroke="#262321"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.22"
        />
        <path
          d="M 46 124 C 41 56 68 24 105 24 C 142 24 169 56 164 124"
          stroke="#E4E7EA"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Top black rubber head pad */}
        <path
          d="M 76 22 Q 105 14 134 22"
          stroke="#22201F"
          strokeWidth="11"
          strokeLinecap="round"
        />
        {/* Left plastic swivel yoke */}
        <rect x="28" y="108" width="16" height="44" rx="5" fill="#2A2726" stroke="#161413" strokeWidth="2.5" />
        {/* Right plastic swivel yoke */}
        <rect x="166" y="108" width="16" height="44" rx="5" fill="#2A2726" stroke="#161413" strokeWidth="2.5" />
        {/* Left iconic retro ORANGE foam earpad */}
        <rect x="38" y="102" width="26" height="58" rx="13" fill="#E36A2E" stroke="#241510" strokeWidth="3.5" />
        <line x1="48" y1="112" x2="48" y2="150" stroke="#F49D66" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        {/* Right iconic retro ORANGE foam earpad */}
        <rect x="146" y="102" width="26" height="58" rx="13" fill="#E36A2E" stroke="#241510" strokeWidth="3.5" />
        <line x1="162" y1="112" x2="162" y2="150" stroke="#F49D66" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 16. ORIGINAL NISHIRO PROPS: 35MM ANALOG FILM CANISTER ("400 / 36 EXP")
 * ========================================================================== */
export const MiniFilmCanister: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotateDeg?: number;
  frame?: number;
  zIndex?: number;
}> = ({ x, y, scale = 1, rotateDeg = 16, frame = 0, zIndex = 5 }) => {
  const bob = Math.sin(frame * 0.08 + 0.9) * 2.4;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotateDeg + bob}deg)`,
        filter: 'drop-shadow(0 12px 16px rgba(32, 18, 12, 0.24))',
        pointerEvents: 'none',
      }}
    >
      <svg width="215" height="168" viewBox="0 0 215 168" fill="none">
        {/* Brown sprocketed 35mm film tongue pulling out to the right */}
        <path
          d="M 108 42 L 198 42 C 204 42 204 56 196 66 L 178 96 C 174 106 168 118 158 118 L 108 118 Z"
          fill="#633D29"
          stroke="#23150E"
          strokeWidth="3.2"
        />
        {/* Film sprocket holes top & bottom */}
        {[120, 138, 156, 174].map((hx) => (
          <React.Fragment key={hx}>
            <rect x={hx} y="49" width="9" height="6" rx="1.2" fill="#EFE7D6" />
            {hx < 160 && (
              <rect x={hx} y="105" width="9" height="6" rx="1.2" fill="#EFE7D6" />
            )}
          </React.Fragment>
        ))}
        {/* Top spool spindle nub */}
        <rect x="44" y="8" width="28" height="16" rx="3" fill="#23201F" stroke="#141211" strokeWidth="3" />
        {/* Top metal cap */}
        <rect x="20" y="22" width="76" height="14" rx="4" fill="#2C2927" stroke="#141211" strokeWidth="3" />
        {/* Main vintage gold-ochre & black canister body */}
        <rect x="24" y="34" width="68" height="106" rx="4" fill="#E3A838" stroke="#1E1712" strokeWidth="3.5" />
        {/* Black brand band on right side of cylinder */}
        <rect x="64" y="36" width="26" height="102" fill="#1F1D1C" />
        {/* Crimson accent stripe */}
        <rect x="26" y="102" width="38" height="14" fill="#9A1F2D" />
        {/* Crisp typographic markings */}
        <text x="45" y="76" textAnchor="middle" fill="#1E1916" fontSize="22" fontWeight="700" fontFamily={monoFont}>
          400
        </text>
        <text x="45" y="94" textAnchor="middle" fill="#2D2622" fontSize="10" fontWeight="700" fontFamily={monoFont}>
          36 EXP
        </text>
        {/* Bottom metal cap */}
        <rect x="20" y="138" width="76" height="14" rx="4" fill="#2C2927" stroke="#141211" strokeWidth="3" />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 17. ORIGINAL NISHIRO PROPS: VINTAGE PERFORATED POSTAGE STAMP
 * ========================================================================== */
export const VintagePostageStamp: React.FC<{
  x: number;
  y: number;
  rotateDeg?: number;
  scale?: number;
  accentColor?: string;
  label?: string;
  zIndex?: number;
}> = ({
  x,
  y,
  rotateDeg = 8,
  scale = 1,
  accentColor = RETRO_PALETTE.burgundy,
  label = '35MM',
  zIndex = 4,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex,
        transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotateDeg}deg)`,
        filter: 'drop-shadow(0 8px 14px rgba(32, 18, 12, 0.18))',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: 112,
          height: 134,
          backgroundColor: '#FAF5EA',
          padding: 9,
          border: '3px dotted rgba(138, 121, 95, 0.45)',
          boxShadow: 'inset 0 0 0 1px rgba(138, 121, 95, 0.2)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: accentColor,
            borderRadius: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 6,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Decorative inner postage hairline */}
          <div
            style={{
              position: 'absolute',
              inset: 5,
              border: '1px solid rgba(250,245,234,0.45)',
            }}
          />
          <span
            style={{
              fontFamily: monoFont,
              fontSize: 11,
              color: 'rgba(250,245,234,0.82)',
              letterSpacing: '0.14em',
            }}
          >
            POST
          </span>
          <span
            style={{
              fontFamily: serifItalicFont,
              fontSize: 28,
              color: '#FAF5EA',
              lineHeight: 1.1,
              margin: '4px 0',
            }}
          >
            ♥
          </span>
          <span
            style={{
              fontFamily: monoFont,
              fontSize: 13,
              fontWeight: 700,
              color: '#FAF5EA',
              letterSpacing: '0.08em',
            }}
          >
            {label}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 18. ANALOG VU-METER + BLINKING REC LED (Signature Nishiro Intro Deck Detail)
 * ========================================================================== */
export const AnalogVuMeter: React.FC<{
  x: number;
  y: number;
  frame: number;
  zIndex?: number;
}> = ({ x, y, frame, zIndex = 5 }) => {
  // Needle bounces rhythmically like an audio VU needle!
  const needleDeg =
    -28 +
    Math.abs(Math.sin(frame * 0.14)) * 34 +
    Math.sin(frame * 0.37) * 10;
  const recBlink = Math.floor(frame / 18) % 2 === 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        pointerEvents: 'none',
      }}
    >
      {/* Blinking red REC LED indicator */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          backgroundColor: 'rgba(18, 14, 14, 0.55)',
          padding: '6px 14px',
          borderRadius: 6,
          border: '1px solid rgba(250, 240, 224, 0.18)',
        }}
      >
        <div
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: recBlink ? '#FF3B30' : '#6E1E1A',
            boxShadow: recBlink ? '0 0 12px rgba(255, 59, 48, 0.9)' : 'none',
          }}
        />
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: 'rgba(250, 244, 232, 0.88)',
          }}
        >
          REC
        </span>
      </div>

      {/* Backlit Warm Amber Analog VU Gauge */}
      <div
        style={{
          width: 118,
          height: 58,
          borderRadius: 6,
          background: 'linear-gradient(180deg, #F6E6BD 0%, #E7CE93 100%)',
          border: '3px solid #1E1A18',
          boxShadow:
            'inset 0 3px 8px rgba(60,40,12,0.28), 0 4px 12px rgba(18,8,8,0.32)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <svg width="112" height="52" viewBox="0 0 112 52">
          {/* Scale arc */}
          <path
            d="M 16 38 A 46 46 0 0 1 74 14"
            fill="none"
            stroke="#2B241E"
            strokeWidth="2"
          />
          <path
            d="M 75 14 A 46 46 0 0 1 96 36"
            fill="none"
            stroke="#C2272D"
            strokeWidth="3.2"
          />
          <text
            x="56"
            y="31"
            textAnchor="middle"
            fill="#4A3E32"
            fontSize="10"
            fontWeight="700"
            fontFamily={monoFont}
          >
            VU
          </text>
          {/* Animated VU Needle */}
          <g transform={`translate(56, 52) rotate(${needleDeg})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-40"
              stroke="#1C1917"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
          <circle cx="56" cy="52" r="5" fill="#1C1917" />
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
 * 19. DISTRESSED RUBBER STAMP BADGE ("10 / 10", "FULL WEEK" slam stamp!)
 * ========================================================================== */
export const RubberStampBadge: React.FC<{
  text: string;
  subtext?: string;
  frame: number;
  startFrame: number;
  fps: number;
  rotateDeg?: number;
  color?: string;
  scale?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  subtext,
  frame,
  startFrame,
  fps,
  rotateDeg = -14,
  color = '#A61B26',
  scale = 1,
  style,
}) => {
  if (frame < startFrame) return null;

  const progress = interpolate(frame, [startFrame, startFrame + 10], [0, 1], {
    easing: Easing.out(Easing.back(1.5)),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slamScale = interpolate(progress, [0, 1], [1.95, 1]) * scale;
  const opacity = interpolate(frame, [startFrame, startFrame + 4], [0, 0.9], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Slight stamp ink vibration right at impact
  const shakeX =
    frame >= startFrame + 7 && frame <= startFrame + 13
      ? Math.sin(frame * 2.8) * (fps > 0 ? 2.5 : 0)
      : 0;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px 24px',
        border: `4.5px solid ${color}`,
        borderRadius: 10,
        outline: `2px dashed ${color}`,
        outlineOffset: -8,
        backgroundColor: 'rgba(250, 245, 236, 0.78)',
        color,
        opacity,
        transform: `translateX(${shakeX}px) rotate(${rotateDeg}deg) scale(${slamScale})`,
        boxShadow: '0 6px 16px rgba(24, 12, 10, 0.16)',
        userSelect: 'none',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <span
        style={{
          fontFamily: monoFont,
          fontWeight: 700,
          fontSize: 38,
          lineHeight: 1.05,
          letterSpacing: '0.06em',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </span>
      {subtext && (
        <span
          style={{
            fontFamily: monoFont,
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: '0.2em',
            marginTop: 2,
            opacity: 0.85,
          }}
        >
          {subtext}
        </span>
      )}
    </div>
  );
};

/* ============================================================================
 * 20. 35MM FILM SLIDE MOUNT + METALLIC PAPERCLIP (Original Photo #1 Frame!)
 * ========================================================================== */
export const FilmSlideCard: React.FC<{
  photoSrc: string;
  indexLabel?: string;
  filmStock?: string;
  playheadProgress?: number;
  width?: number;
  rotateDeg?: number;
  accentColor?: string;
}> = ({
  photoSrc,
  indexLabel = '35A',
  filmStock = 'PORTRA 400',
  playheadProgress = 0.5,
  width = 450,
  rotateDeg = -5.5,
  accentColor = RETRO_PALETTE.crimsonInk,
}) => {
  const padSide = 30;
  const padTop = 36;
  const photoSize = width - padSide * 2;

  return (
    <div
      style={{
        position: 'relative',
        width,
        backgroundColor: '#F6F1E4',
        backgroundImage:
          'linear-gradient(150deg, rgba(255,255,255,0.55) 0%, rgba(214,200,174,0.28) 100%)',
        padding: `${padTop}px ${padSide}px 22px ${padSide}px`,
        borderRadius: 10,
        boxShadow:
          '0 22px 44px rgba(32, 18, 12, 0.28), 0 4px 10px rgba(32, 18, 12, 0.16), inset 0 0 0 2px rgba(130,114,92,0.22)',
        transform: `rotate(${rotateDeg}deg)`,
        userSelect: 'none',
      }}
    >
      {/* Sleek metallic silver wire paperclip holding top-left corner */}
      <svg
        width="44"
        height="88"
        viewBox="0 0 44 88"
        fill="none"
        style={{
          position: 'absolute',
          left: 34,
          top: -30,
          transform: 'rotate(-8deg)',
          filter: 'drop-shadow(0 4px 5px rgba(24,16,10,0.28))',
          zIndex: 8,
        }}
      >
        <path
          d="M 14 70 L 14 22 C 14 10 32 10 32 22 L 32 62 C 32 72 19 72 19 62 L 19 28 C 19 21 27 21 27 28 L 27 56"
          stroke="#8C9096"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M 14 70 L 14 22 C 14 10 32 10 32 22 L 32 62 C 32 72 19 72 19 62 L 19 28 C 19 21 27 21 27 28 L 27 56"
          stroke="#ECEEF0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Top slide mount stamped stock text */}
      <div
        style={{
          position: 'absolute',
          left: padSide,
          right: padSide,
          top: 11,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: monoFont,
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '0.14em',
          color: 'rgba(66, 56, 46, 0.62)',
        }}
      >
        <span>{indexLabel} • COLOR</span>
        <span style={{ color: accentColor }}>{filmStock}</span>
      </div>

      {/* Beveled recessed 35mm slide film aperture */}
      <div
        style={{
          width: photoSize,
          height: photoSize * 0.92,
          borderRadius: 6,
          overflow: 'hidden',
          backgroundColor: '#1E1815',
          border: '3px solid rgba(90, 76, 62, 0.28)',
          boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.4)',
          position: 'relative',
        }}
      >
        <Img
          src={resolveMedia(photoSrc)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'contrast(1.04) saturate(0.98)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, transparent 42%, rgba(28,16,8,0.1) 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Bottom tactile audio playhead & slide index */}
      <div
        style={{
          marginTop: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 16,
            fontWeight: 700,
            color: 'rgba(62, 54, 46, 0.72)',
          }}
        >
          01 |
        </span>

        <div
          style={{
            flex: 1,
            height: 3.5,
            backgroundColor: 'rgba(84, 72, 60, 0.22)',
            borderRadius: 2,
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.max(4, Math.min(100, playheadProgress * 100))}%`,
              backgroundColor: accentColor,
              borderRadius: 2,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: `${Math.max(4, Math.min(100, playheadProgress * 100))}%`,
              top: '50%',
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: accentColor,
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>

        <span
          style={{
            fontFamily: monoFont,
            fontSize: 13,
            color: 'rgba(62, 54, 46, 0.58)',
            letterSpacing: '0.08em',
          }}
        >
          SLIDE 35mm
        </span>
      </div>
    </div>
  );
};
