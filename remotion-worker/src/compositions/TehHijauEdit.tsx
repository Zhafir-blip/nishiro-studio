import React from 'react';
import { Audio } from '@remotion/media';
import { loadFont as loadArchivoBlack } from '@remotion/google-fonts/ArchivoBlack';
import { loadFont as loadPlusJakarta } from '@remotion/google-fonts/PlusJakartaSans';
import { loadFont as loadSpaceMono } from '@remotion/google-fonts/SpaceMono';
import {
  linearTiming,
  springTiming,
  TransitionSeries,
} from '@remotion/transitions';
import { clockWipe } from '@remotion/transitions/clock-wipe';
import { cube } from '@remotion/transitions/cube';
import { flip } from '@remotion/transitions/flip';
import { iris } from '@remotion/transitions/iris';
import { slide } from '@remotion/transitions/slide';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import {
  CycleClockWheel,
  GridPaperBg,
  HeartPadlockBadge,
  MatchaCupAndMagnifier,
  PolaroidCard,
  resolveMediaSrc,
  RetroDigicamFrame,
  SparkleStar,
  SunburstBg,
  TeaLeafSticker,
} from './teh-hijau/Illustrations';

const { fontFamily: displayFont } = loadArchivoBlack('normal', {
  weights: ['400'],
  subsets: ['latin'],
});
const { fontFamily: bodyFont } = loadPlusJakarta('normal', {
  weights: ['700', '800'],
  subsets: ['latin'],
});
const { fontFamily: monoFont } = loadSpaceMono('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

export const tehHijauSchema = z.object({
  photo1: z.string(),
  photo2: z.string(),
  photo3: z.string(),
  songTitle: z.string(),
  watermarkTag: z.string(),
  matchaColor: z.string(),
  creamBg: z.string(),
  stampColor: z.string(),
  audioUrl: z.string().optional(),
});

export type TehHijauProps = z.infer<typeof tehHijauSchema>;

const CutoutWord: React.FC<{
  text: string;
  size?: number;
  fill?: string;
  strokeColor?: string;
  progress: number;
  rotateDeg?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  size = 108,
  fill = '#171717',
  strokeColor = '#FFFFFF',
  progress,
  rotateDeg = 0,
  style,
}) => {
  const clamped = Math.max(0, progress);
  const y = interpolate(Math.min(1, clamped), [0, 1], [42, 0]);
  return (
    <div
      style={{
        display: 'inline-block',
        fontFamily: displayFont,
        fontSize: size,
        lineHeight: 1.04,
        color: fill,
        WebkitTextStroke: `16px ${strokeColor}`,
        paintOrder: 'stroke fill',
        filter: 'drop-shadow(10px 10px 0px #171717)',
        transform: `translateY(${y}px) rotate(${rotateDeg}deg) scale(${clamped})`,
        opacity: Math.min(1, clamped * 2.2),
        letterSpacing: '-0.02em',
        userSelect: 'none',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

const StickerPill: React.FC<{
  text: string;
  bg: string;
  textColor?: string;
  size?: number;
  progress: number;
  rotateDeg?: number;
  roundedFull?: boolean;
  style?: React.CSSProperties;
}> = ({
  text,
  bg,
  textColor = '#171717',
  size = 56,
  progress,
  rotateDeg = 0,
  roundedFull = false,
  style,
}) => {
  const s = Math.max(0, progress);
  return (
    <div
      style={{
        display: 'inline-block',
        backgroundColor: bg,
        color: textColor,
        fontFamily: displayFont,
        fontSize: size,
        lineHeight: 1.1,
        padding: roundedFull ? '18px 48px' : '14px 36px',
        border: '7px solid #171717',
        borderRadius: roundedFull ? 999 : 20,
        boxShadow: '10px 10px 0px #171717',
        transform: `rotate(${rotateDeg}deg) scale(${s})`,
        opacity: Math.min(1, s * 2.5),
        letterSpacing: '0.01em',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/* ============================================================================
 * CUSTOM OVERLAY TRANSITIONS (Matcha Wave Ribbon, Impact Flash, Camera Shutter)
 * ========================================================================== */
const MatchaWaveTransitionOverlay: React.FC<{ matchaColor: string }> = ({
  matchaColor,
}) => {
  const frame = useCurrentFrame();
  // Sweeps from bottom (y=2150) across screen and off the top (y=-750) in 28 frames
  const y = interpolate(frame, [0, 28], [2100, -760], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const waveShift = Math.sin(frame * 0.45) * 45;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg
        width="1200"
        height="720"
        viewBox="0 0 1200 720"
        style={{
          position: 'absolute',
          left: -60,
          top: y,
        }}
      >
        <path
          d={`M 0 120 Q ${260 + waveShift} 20, 560 110 T 1200 100 L 1200 600 Q ${900 - waveShift} 690, 580 590 T 0 610 Z`}
          fill={matchaColor}
          stroke="#171717"
          strokeWidth="14"
        />
        <path
          d={`M 0 190 Q ${310 - waveShift} 105, 620 185 T 1200 175`}
          fill="none"
          stroke="#D9F99D"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <circle cx="240" cy="340" r="32" fill="#FFFDF7" stroke="#171717" strokeWidth="8" />
        <circle cx="860" cy="290" r="44" fill="#FDE047" stroke="#171717" strokeWidth="8" />
        <circle cx="590" cy="430" r="24" fill="#FFFDF7" stroke="#171717" strokeWidth="7" />
      </svg>
    </AbsoluteFill>
  );
};

const ImpactFlashOverlay: React.FC<{ color?: string }> = ({
  color = '#FEF9C3',
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 5, 18], [0, 0.88, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill
      style={{
        backgroundColor: color,
        opacity,
        pointerEvents: 'none',
      }}
    />
  );
};

const CameraShutterFlashOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const flashOpacity = interpolate(frame, [0, 4, 16], [0, 0.94, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const barHeight = interpolate(frame, [0, 5, 11], [0, 260, 0], {
    easing: Easing.out(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{ backgroundColor: '#FFFFFF', opacity: flashOpacity }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: '#171717',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: '#171717',
        }}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 1 (0 -> 276 frames): "Sedang kucari yang jadi pencetusnya"
 * ========================================================================== */
const Scene1Searching: React.FC<{
  matchaColor: string;
  creamBg: string;
}> = ({ matchaColor, creamBg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cupPop = spring({
    frame,
    fps,
    config: { damping: 13, stiffness: 150 },
  });
  const sedangPop = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, stiffness: 180 },
  });
  const kucariPop = spring({
    frame: frame - 54,
    fps,
    config: { damping: 11, stiffness: 175 },
  });
  const yangJadiPop = spring({
    frame: frame - 134,
    fps,
    config: { damping: 12, stiffness: 175 },
  });
  const pencetusPop = spring({
    frame: frame - 172,
    fps,
    config: { damping: 11, stiffness: 170 },
  });

  const underlineProgress = interpolate(frame, [182, 212], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const beatBob = Math.sin((frame / 36) * Math.PI * 2) * 8;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <GridPaperBg bgColor={creamBg} />

      <TeaLeafSticker
        size={96}
        color={matchaColor}
        style={{
          position: 'absolute',
          top: 140 + Math.sin(frame * 0.05) * 14,
          left: 74,
          transform: `rotate(${-18 + Math.sin(frame * 0.04) * 8}deg)`,
        }}
      />
      <TeaLeafSticker
        size={82}
        color="#A3E635"
        style={{
          position: 'absolute',
          top: 300 + Math.cos(frame * 0.05) * 16,
          right: 78,
          transform: `rotate(${42 + Math.cos(frame * 0.04) * 10}deg)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 230,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <StickerPill
          text="SEDANG"
          bg="#FDE047"
          size={58}
          progress={sedangPop}
          rotateDeg={-4}
        />
        <CutoutWord
          text="KUCARI"
          size={134}
          fill="#14532D"
          strokeColor="#FFFFFF"
          progress={kucariPop}
          rotateDeg={2}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 635 + beatBob,
          left: '50%',
          transform: `translateX(-50%) scale(${cupPop})`,
        }}
      >
        <MatchaCupAndMagnifier frame={frame} accentColor={matchaColor} />
      </div>

      <StickerPill
        text="?"
        bg="#FCA5A5"
        size={60}
        progress={spring({
          frame: frame - 78,
          fps,
          config: { damping: 10, stiffness: 200 },
        })}
        rotateDeg={-14}
        roundedFull
        style={{ position: 'absolute', top: 690, left: 118 }}
      />
      <StickerPill
        text="?"
        bg="#A3E635"
        size={54}
        progress={spring({
          frame: frame - 104,
          fps,
          config: { damping: 10, stiffness: 200 },
        })}
        rotateDeg={16}
        roundedFull
        style={{ position: 'absolute', top: 640, right: 116 }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: 230,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <CutoutWord
          text="YANG JADI"
          size={82}
          fill="#171717"
          strokeColor="#FFFFFF"
          progress={yangJadiPop}
          rotateDeg={-2}
        />
        <div style={{ position: 'relative' }}>
          <StickerPill
            text="PENCETUSNYA?"
            bg={matchaColor}
            textColor="#FFFDF7"
            size={84}
            progress={pencetusPop}
            rotateDeg={2}
          />
          <svg
            width="680"
            height="42"
            viewBox="0 0 680 42"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: -36,
              transform: 'translateX(-50%)',
            }}
          >
            <path
              d="M 24 26 Q 340 6, 656 24"
              fill="none"
              stroke="#E04F3E"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="660"
              strokeDashoffset={660 * (1 - underlineProgress)}
            />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 2 (starts globally at 254 | 306 frames): "Mungkin hilangnya, atau siklus hidupku"
 * ========================================================================== */
const Scene2CycleBuild: React.FC<{ matchaColor: string }> = ({
  matchaColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Shifted +10f so lyrics align dead-on after the 22f overlap
  const mungkinPop = spring({
    frame: frame - 12,
    fps,
    config: { damping: 12, stiffness: 180 },
  });
  const hilangPop = spring({
    frame: frame - 46,
    fps,
    config: { damping: 11, stiffness: 170 },
  });

  // Smooth whip-out of first lyric group right before "ATAU SIKLUS" enters
  const firstGroupExit = interpolate(frame, [138, 154], [0, 1], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const siklusPop = spring({
    frame: frame - 154,
    fps,
    config: { damping: 12, stiffness: 180 },
  });
  const hidupkuPop = spring({
    frame: frame - 204,
    fps,
    config: { damping: 11, stiffness: 175 },
  });

  const clockBounce = spring({
    frame: frame - 6,
    fps,
    config: { damping: 12, stiffness: 145 },
  });
  const midSwitchPunch = spring({
    frame: frame - 154,
    fps,
    config: { damping: 10, stiffness: 200 },
  });

  const baseRotation = frame * 3.4;
  const riserBoost =
    frame > 246 ? Math.pow((frame - 246) / 10, 2.35) * 30 : 0;
  const handAngle = baseRotation + riserBoost;

  const riserZoom = interpolate(frame, [254, 298], [1, 1.32], {
    easing: Easing.in(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        transform: `scale(${riserZoom})`,
      }}
    >
      <SunburstBg
        bg="#102419"
        rayColor="#183526"
        rotationDeg={frame * 0.28}
      />

      {/* First Lyric Group: MUNGKIN / HILANGNYA... (exits cleanly upward) */}
      <div
        style={{
          position: 'absolute',
          top: 235,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          transform: `translateY(${-firstGroupExit * 180}px) scale(${1 - firstGroupExit * 0.2})`,
          opacity: 1 - firstGroupExit,
        }}
      >
        <StickerPill
          text="MUNGKIN"
          bg="#FDE047"
          size={64}
          progress={mungkinPop}
          rotateDeg={-3}
        />
        <CutoutWord
          text="HILANGNYA..."
          size={110}
          fill="#FAF6EE"
          strokeColor="#171717"
          progress={hilangPop}
          rotateDeg={2}
        />
      </div>

      {/* Second Lyric Group: ATAU SIKLUS / HIDUPKU (springs in smoothly) */}
      {frame >= 150 && (
        <div
          style={{
            position: 'absolute',
            top: 235,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <StickerPill
            text="ATAU SIKLUS"
            bg="#A3E635"
            size={64}
            progress={siklusPop}
            rotateDeg={3}
          />
          <CutoutWord
            text="HIDUPKU"
            size={128}
            fill="#FDE047"
            strokeColor="#171717"
            progress={hidupkuPop}
            rotateDeg={-2}
          />
        </div>
      )}

      {/* Center Spinning Stopwatch / Cycle Dial */}
      <div
        style={{
          position: 'absolute',
          top: 670,
          left: '50%',
          transform: `translateX(-50%) scale(${clockBounce * (1 + (frame >= 154 && frame < 190 ? (1 - midSwitchPunch) * 0.14 : 0))})`,
        }}
      >
        <CycleClockWheel
          handAngleDeg={handAngle}
          accentColor={matchaColor}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 250,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: monoFont,
            fontSize: 34,
            fontWeight: 700,
            color: '#DCFCE7',
            backgroundColor: 'rgba(15, 30, 22, 0.85)',
            border: '4px solid #86EFAC',
            borderRadius: 999,
            padding: '12px 36px',
            letterSpacing: '0.08em',
          }}
        >
          {frame < 248 ? '🍵 REHAT SEJENAK...' : '⚡ DROP IN 3.. 2.. 1..'}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 3A (starts globally at 540 | 102 frames): CHORUS DROP "MUNGKIN!"
 * ========================================================================== */
const Scene3AChorusHero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const heroPop = spring({
    frame: frame - 4,
    fps,
    config: { damping: 10, stiffness: 195 },
  });
  // Exact downbeat punch at global frame 583 -> local frame 43
  const downbeatPunch = spring({
    frame: frame - 42,
    fps,
    config: { damping: 9, stiffness: 225 },
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <SunburstBg
        bg="#FEF9C3"
        rayColor="#BEF264"
        rotationDeg={frame * 0.7}
      />

      <SparkleStar
        size={116}
        style={{
          position: 'absolute',
          top: 460,
          left: 115,
          transform: `scale(${heroPop}) rotate(${frame * 2.2}deg)`,
        }}
      />
      <SparkleStar
        size={98}
        fill="#86EFAC"
        style={{
          position: 'absolute',
          bottom: 500,
          right: 120,
          transform: `scale(${heroPop}) rotate(${-frame * 2.2}deg)`,
        }}
      />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${1 + downbeatPunch * 0.14})`,
        }}
      >
        <StickerPill
          text="CHORUS"
          bg="#171717"
          textColor="#A3E635"
          size={42}
          progress={heroPop}
          rotateDeg={-4}
          roundedFull
          style={{ marginBottom: 28 }}
        />
        <CutoutWord
          text="MUNGKIN"
          size={168}
          fill="#15803D"
          strokeColor="#FFFFFF"
          progress={heroPop}
          rotateDeg={-3}
        />
        {frame >= 40 && (
          <StickerPill
            text="TEH HIJAU MODE 🍵"
            bg="#FFFDF7"
            size={48}
            progress={downbeatPunch}
            rotateDeg={3}
            style={{ marginTop: 36 }}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 3B (starts globally at 624 | 162 frames): Dual Stamped Polaroids "AKU SEDANG / TAK BISA"
 * ========================================================================== */
const Scene3BDualPolaroids: React.FC<{
  photo1: string;
  photo2: string;
  stampColor: string;
}> = ({ photo1, photo2, stampColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const akuSedangPop = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, stiffness: 185 },
  });
  const card1Pop = spring({
    frame: frame - 12,
    fps,
    config: { damping: 13, stiffness: 165 },
  });
  const card2Pop = spring({
    frame: frame - 22,
    fps,
    config: { damping: 13, stiffness: 165 },
  });
  // Stamps slam right on "tak bisa" (global ~690 -> local 66)
  const stamp1 = spring({
    frame: frame - 64,
    fps,
    config: { damping: 10, stiffness: 235 },
  });
  const stamp2 = spring({
    frame: frame - 74,
    fps,
    config: { damping: 10, stiffness: 235 },
  });

  const beatTilt = Math.sin((frame / 36) * Math.PI * 2) * 2.6;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <GridPaperBg bgColor="#ECF4E7" />

      <div
        style={{
          position: 'absolute',
          top: 230,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <CutoutWord
          text="AKU SEDANG"
          size={116}
          fill="#171717"
          strokeColor="#FFFFFF"
          progress={akuSedangPop}
          rotateDeg={-2}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 600,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 34,
        }}
      >
        <PolaroidCard
          src={photo1}
          code="TEH_0001"
          width={455}
          stampText="TAK BISA"
          stampProgress={stamp1}
          stampColor={stampColor}
          monoFont={monoFont}
          displayFont={displayFont}
          style={{
            transform: `scale(${card1Pop}) rotate(${-6 + beatTilt}deg)`,
          }}
        />
        <PolaroidCard
          src={photo2}
          code="TEH_0002"
          width={455}
          stampText="TAK BISA"
          stampProgress={stamp2}
          stampColor={stampColor}
          monoFont={monoFont}
          displayFont={displayFont}
          style={{
            transform: `translateY(44px) scale(${card2Pop}) rotate(${5 - beatTilt}deg)`,
          }}
        />
      </div>

      {frame >= 66 && (
        <div
          style={{
            position: 'absolute',
            bottom: 245,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <StickerPill
            text="BELUM SIAP..."
            bg="#FDE047"
            size={64}
            progress={stamp1}
            rotateDeg={-2}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 4 (starts globally at 766 | 166 frames): "Tak bisa jatuh cinta" (Printer Slot!)
 * ========================================================================== */
const Scene4PrinterPolaroid: React.FC<{
  photo3: string;
  matchaColor: string;
  stampColor: string;
}> = ({ photo3, matchaColor, stampColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const takBisaPop = spring({
    frame: frame - 10,
    fps,
    config: { damping: 12, stiffness: 185 },
  });
  const printSlide = spring({
    frame: frame - 18,
    fps,
    config: { damping: 15, stiffness: 95 },
  });
  // "Jatuh cinta" hits at global ~834 -> local 68
  const jatuhCintaPop = spring({
    frame: frame - 66,
    fps,
    config: { damping: 11, stiffness: 185 },
  });

  const slideY = interpolate(printSlide, [0, 1], [-560, 26]);
  const gentleSway = Math.sin(frame * 0.08) * 2.5;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <GridPaperBg bgColor="#DCEAD7" />

      <div
        style={{
          position: 'absolute',
          top: 215,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <StickerPill
          text="TAK BISA"
          bg="#171717"
          textColor="#FFFDF7"
          size={74}
          progress={takBisaPop}
          rotateDeg={-2}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 410,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 760,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: 720,
            height: 64,
            backgroundColor: '#FFFDF7',
            border: '7px solid #171717',
            borderRadius: 999,
            boxShadow: '10px 10px 0px #171717',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: 630,
              height: 22,
              backgroundColor: '#171717',
              borderRadius: 999,
            }}
          />
        </div>

        <div
          style={{
            width: 740,
            height: 980,
            overflow: 'hidden',
            marginTop: -22,
            display: 'flex',
            justifyContent: 'center',
            paddingTop: 12,
          }}
        >
          <div
            style={{
              transform: `translateY(${slideY}px) rotate(${gentleSway}deg)`,
            }}
          >
            <PolaroidCard
              src={photo3}
              code="TEH_0003"
              width={590}
              monoFont={monoFont}
              displayFont={displayFont}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 225,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <CutoutWord
          text="JATUH CINTA"
          size={122}
          fill={stampColor}
          strokeColor="#FFFFFF"
          progress={jatuhCintaPop}
          rotateDeg={-3}
        />
        <StickerPill
          text="HATI MODE ISTIRAHAT 🍃"
          bg={matchaColor}
          textColor="#FFFDF7"
          size={40}
          progress={jatuhCintaPop}
          rotateDeg={2}
          roundedFull
        />
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 5 (starts globally at 912 | 212 frames): "Membuka hati 'tuk apapun, siapapun"
 * ========================================================================== */
const Scene5Collage: React.FC<{
  photo1: string;
  photo2: string;
  photo3: string;
  matchaColor: string;
  creamBg: string;
}> = ({ photo1, photo2, photo3, matchaColor, creamBg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const membukaPop = spring({
    frame: frame - 12,
    fps,
    config: { damping: 12, stiffness: 175 },
  });
  const tukApapunPop = spring({
    frame: frame - 84,
    fps,
    config: { damping: 12, stiffness: 180 },
  });
  const siapapunPop = spring({
    frame: frame - 136,
    fps,
    config: { damping: 10, stiffness: 190 },
  });

  const beatWave = Math.sin((frame / 36) * Math.PI * 2);
  const beatPulse = 1 + Math.max(0, beatWave) * 0.035;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <GridPaperBg bgColor={creamBg} />

      <SparkleStar
        size={78}
        style={{
          position: 'absolute',
          top: 520,
          left: 88,
          transform: `scale(${0.85 + beatWave * 0.2}) rotate(${frame * 1.5}deg)`,
        }}
      />
      <SparkleStar
        size={86}
        fill="#A3E635"
        style={{
          position: 'absolute',
          top: 500,
          right: 82,
          transform: `scale(${0.85 - beatWave * 0.2}) rotate(${-frame * 1.5}deg)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 180,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <HeartPadlockBadge swingDeg={beatWave * 11} />
        <CutoutWord
          text="MEMBUKA HATI"
          size={112}
          fill="#1F2937"
          strokeColor="#FFFFFF"
          progress={membukaPop}
          rotateDeg={-1}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 645,
          left: '50%',
          transform: `translateX(-50%) scale(${beatPulse})`,
          width: 980,
          height: 580,
        }}
      >
        <PolaroidCard
          src={photo1}
          code="TEH_0001"
          width={360}
          monoFont={monoFont}
          displayFont={displayFont}
          style={{
            position: 'absolute',
            left: 16,
            top: 44,
            transform: `rotate(${-11 + beatWave * 2.5}deg)`,
          }}
        />
        <PolaroidCard
          src={photo3}
          code="TEH_0003"
          width={360}
          monoFont={monoFont}
          displayFont={displayFont}
          style={{
            position: 'absolute',
            right: 16,
            top: 52,
            transform: `rotate(${10 - beatWave * 2.5}deg)`,
          }}
        />
        <PolaroidCard
          src={photo2}
          code="TEH_0002"
          width={410}
          monoFont={monoFont}
          displayFont={displayFont}
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            transform: `translateX(-50%) rotate(${beatWave * 1.8}deg)`,
            zIndex: 5,
          }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 205,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <StickerPill
          text="'TUK APAPUN,"
          bg={matchaColor}
          textColor="#FFFDF7"
          size={60}
          progress={tukApapunPop}
          rotateDeg={2}
        />
        <StickerPill
          text="SIAPAPUN."
          bg="#FACC15"
          textColor="#171717"
          size={82}
          progress={siapapunPop}
          rotateDeg={-4}
          roundedFull
        />
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 6 (starts globally at 1106 | 94 frames): Retro Silver Digicam Closing Frame
 * ========================================================================== */
const Scene6DigicamOutro: React.FC<{
  photo1: string;
  songTitle: string;
  watermarkTag: string;
}> = ({ photo1, songTitle, watermarkTag }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const camEnter = spring({
    frame: frame - 4,
    fps,
    config: { damping: 14, stiffness: 140 },
  });
  const camScale = interpolate(camEnter, [0, 1], [1.22, 1]);

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <GridPaperBg bgColor="#DCEAD7" />

      <div
        style={{
          marginBottom: 44,
          fontFamily: bodyFont,
          fontWeight: 800,
          fontSize: 42,
          color: '#14532D',
          backgroundColor: '#FFFDF7',
          border: '5px solid #171717',
          borderRadius: 999,
          padding: '12px 38px',
          boxShadow: '8px 8px 0px #171717',
          transform: `scale(${camEnter}) rotate(-2deg)`,
        }}
      >
        🍵 Hijau Kembali Jiwa Gersangku
      </div>

      <div
        style={{
          transform: `scale(${camScale}) rotate(-1.5deg)`,
        }}
      >
        <RetroDigicamFrame
          photoSrc={photo1}
          songTitle={songTitle}
          watermarkTag={watermarkTag}
          monoFont={monoFont}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * MAIN COMPOSITION: TehHijauEdit (1200 frames = 20.00s @ 60fps, 1080x1920)
 * Total = 276+306+102+162+166+212+94 - (22+20+18+20+20+18) = 1318 - 118 = 1200
 * ========================================================================== */
export const TehHijauEdit: React.FC<TehHijauProps> = ({
  photo1,
  photo2,
  photo3,
  songTitle,
  watermarkTag,
  matchaColor,
  creamBg,
  stampColor,
  audioUrl,
}) => {
  const { width, height } = useVideoConfig();
  const resolvedAudio = audioUrl ? resolveMediaSrc(audioUrl) : staticFile('audio/teh-hijau-20s.mp3');

  return (
    <AbsoluteFill style={{ backgroundColor: creamBg }}>
      <Audio src={resolvedAudio} />

      <TransitionSeries>
        {/* 1. Sedang Kucari */}
        <TransitionSeries.Sequence durationInFrames={276}>
          <Scene1Searching matchaColor={matchaColor} creamBg={creamBg} />
        </TransitionSeries.Sequence>

        {/* T1: Slide Up + Matcha Wave Curtain (22f) */}
        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-bottom' })}
          timing={springTiming({
            config: { damping: 16, stiffness: 140 },
            durationInFrames: 22,
          })}
        />

        {/* 2. Siklus Hidupku */}
        <TransitionSeries.Sequence durationInFrames={306}>
          <Scene2CycleBuild matchaColor={matchaColor} />
        </TransitionSeries.Sequence>

        {/* T2: Radial Iris Explosion into Chorus Drop (20f) */}
        <TransitionSeries.Transition
          presentation={iris({ width, height })}
          timing={springTiming({
            config: { damping: 15, stiffness: 160 },
            durationInFrames: 20,
          })}
        />

        {/* 3A. Chorus Drop Hero "MUNGKIN" */}
        <TransitionSeries.Sequence durationInFrames={102}>
          <Scene3AChorusHero />
        </TransitionSeries.Sequence>

        {/* T3: 3D Cube Rotate into Dual Polaroids (18f) */}
        <TransitionSeries.Transition
          presentation={cube({ direction: 'from-right', perspective: 1400 })}
          timing={springTiming({
            config: { damping: 16, stiffness: 165 },
            durationInFrames: 18,
          })}
        />

        {/* 3B. Dual Stamped Polaroids "AKU SEDANG / TAK BISA" */}
        <TransitionSeries.Sequence durationInFrames={162}>
          <Scene3BDualPolaroids
            photo1={photo1}
            photo2={photo2}
            stampColor={stampColor}
          />
        </TransitionSeries.Sequence>

        {/* T4: Snappy Slide-Up into Photo Printer Slot (20f) */}
        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-bottom' })}
          timing={springTiming({
            config: { damping: 15, stiffness: 155 },
            durationInFrames: 20,
          })}
        />

        {/* 4. Printer Polaroid "TAK BISA / JATUH CINTA" */}
        <TransitionSeries.Sequence durationInFrames={166}>
          <Scene4PrinterPolaroid
            photo3={photo3}
            matchaColor={matchaColor}
            stampColor={stampColor}
          />
        </TransitionSeries.Sequence>

        {/* T5: Clock Wipe Sweep into 3-Photo Collage (20f) */}
        <TransitionSeries.Transition
          presentation={clockWipe({ width, height })}
          timing={linearTiming({
            durationInFrames: 20,
            easing: Easing.inOut(Easing.cubic),
          })}
        />

        {/* 5. 3-Photo Fan Collage "MEMBUKA HATI" */}
        <TransitionSeries.Sequence durationInFrames={212}>
          <Scene5Collage
            photo1={photo1}
            photo2={photo2}
            photo3={photo3}
            matchaColor={matchaColor}
            creamBg={creamBg}
          />
        </TransitionSeries.Sequence>

        {/* T6: 3D Flip + Camera Shutter Flash into Digicam (18f) */}
        <TransitionSeries.Transition
          presentation={flip({ direction: 'from-left', perspective: 1400 })}
          timing={springTiming({
            config: { damping: 16, stiffness: 165 },
            durationInFrames: 18,
          })}
        />

        {/* 6. Retro Silver Digicam Closing Frame */}
        <TransitionSeries.Sequence durationInFrames={94}>
          <Scene6DigicamOutro
            photo1={photo1}
            songTitle={songTitle}
            watermarkTag={watermarkTag}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Signature Graphic Overlays Synced to Key Transitions */}
      <Sequence name="FX: Matcha Wave Wipe" from={250} durationInFrames={28}>
        <MatchaWaveTransitionOverlay matchaColor={matchaColor} />
      </Sequence>

      <Sequence name="FX: Chorus Drop Flash" from={538} durationInFrames={18}>
        <ImpactFlashOverlay color="#FEF9C3" />
      </Sequence>

      <Sequence name="FX: Digicam Shutter Flash" from={1106} durationInFrames={18}>
        <CameraShutterFlashOverlay />
      </Sequence>
    </AbsoluteFill>
  );
};
