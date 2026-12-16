import React from 'react';
import { Audio } from '@remotion/media';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import { resolveAsset, spring30, useFrame30 } from './her-paper/SharedPaperUI';
import {
  ArchivalPaperCanvas,
  ArchivalRubberStamp,
  CrumpledPaperScrap,
  EditorialCutoutLine,
  EditorialPolaroid,
  FrostedMaskingTape,
  getBoil,
  monoFont,
  PaperCutCloud,
  PaperEnvelopePocket,
  PaperOrigamiPlane,
  PaperRipCurtain,
  serifFont,
  TornPaperStrip,
  uiFont,
} from './her-paper/PaperEngine';
import {
  PaperChapter4HeartAlive,
  PaperChapter5BurnAndSearch,
} from './her-paper/Stage3Chapters';
import { PaperChapter6PopUpFinale } from './her-paper/Stage4Finale';

/* ============================================================================
 * 100% SELLABLE REMOTION PRESET SCHEMA (1-click customizable in Studio Props!)
 * ========================================================================== */
export const herPaperPresetSchema = z.object({
  accentColor: z.string(),
  headline: z.string(),
  recipientName: z.string(),
  dateStamp: z.string(),
  closingMessage: z.string(),
  photo01: z.string(),
  photo02: z.string(),
  photo03: z.string(),
  photo04: z.string(),
  photo05: z.string(),
  photo06: z.string(),
  photo07: z.string(),
  photo08: z.string(),
  photo09: z.string(),
  audioUrl: z.string().optional(),
});

export type HerPaperPresetProps = z.infer<typeof herPaperPresetSchema>;

/* Cubic Bezier helper so Origami Paper Plane follows the EXACT drawn ink route! */
function sampleCubic(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
) {
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * p1[0] +
    3 * u * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * p1[1] +
    3 * u * t * t * p2[1] +
    t * t * t * p3[1];
  const dx =
    3 * u * u * (p1[0] - p0[0]) +
    6 * u * t * (p2[0] - p1[0]) +
    3 * t * t * (p3[0] - p2[0]);
  const dy =
    3 * u * u * (p1[1] - p0[1]) +
    6 * u * t * (p2[1] - p1[1]) +
    3 * t * t * (p3[1] - p2[1]);
  return { x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/* ============================================================================
 * CHAPTER 1 (0:00.0 - 0:07.0 | 228*s frames):
 * "I've run for many miles, trying to find love from a woman who'd never leave my side"
 *
 * Literal Editorial Paper Storytelling:
 * 1) Dotted ink map route draws across off-white cotton paper through layered 3D paper clouds
 * 2) White-paper origami airplane glides tangentially along the route
 * 3) Plane lands on tactile white envelope -> 3D flap unfolds -> Polaroid slides out ->
 *    Frosted masking tape SLAPS down on corners -> Handwritten arrow + cutout lyrics!
 * 4) Jagged torn-paper curtain rips diagonally into Chapter 2!
 * ========================================================================== */
const PaperChapter1Opening: React.FC<{
  photo01: string;
  dateStamp: string;
  accentColor: string;
}> = ({ photo01, dateStamp, accentColor }) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // Gentle organic camera pan across the paper desk (60fps smooth!)
  const camX = interpolate(frame, [0, 110, 210], [18, -14, 0], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const camY = interpolate(frame, [0, 95, 190], [20, 0, -18], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const camScale = interpolate(frame, [0, 228], [0.99, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ---- PHASE 1A (0..108): Paper Plane Route over Layered White Clouds ----
  const flightT = interpolate(frame, [4, 102], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Sweeping S-curve route from lower-left through clouds down to the waiting envelope!
  const p0: [number, number] = [80, 1340];
  const p1: [number, number] = [240, 820];
  const p2: [number, number] = [940, 740];
  const p3: [number, number] = [565, 1175];
  const planePos = sampleCubic(flightT, p0, p1, p2, p3);
  const planeOp = interpolate(frame, [2, 10, 94, 105], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const routeFadeOut = interpolate(frame, [96, 122], [1, 0.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Cloud parallax drifts
  const cloudDriftA = interpolate(frame, [0, 228], [-25, 42]);
  const cloudDriftB = interpolate(frame, [0, 228], [32, -38]);
  const cloudDriftC = interpolate(frame, [0, 228], [-18, 28]);

  // ---- PHASE 1B (92..228): Envelope Unfolds -> Polaroid Slides Out -> Tape Slaps! ----
  const envEnter = spring30(frame - 86, fps, { damping: 16, stiffness: 96 });
  const envOpen = interpolate(frame, [104, 126], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Polaroid starts tucked inside pocket (y=+210) and slides cleanly UP & OUT to y=-185!
  const polaroidLift = spring30(frame - 114, fps, { damping: 15, stiffness: 86 });
  const polaroidY = interpolate(polaroidLift, [0, 1], [210, -185]);
  const polaroidScale = interpolate(polaroidLift, [0, 1], [0.86, 1.0]);
  const polaroidTilt = interpolate(polaroidLift, [0, 1], [0, -3.4]);

  // Envelope settles softly downward once Polaroid takes center stage
  const envSettleY = interpolate(polaroidLift, [0, 1], [0, 88]);
  const envOp = interpolate(frame, [84, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Hand-drawn crimson arrow & "finally..." doodle after tape slaps!
  const arrowDraw = interpolate(frame, [152, 178], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stampBoil = getBoil(frame, 19, 1.1, 0.5, 4);

  // ---- EXIT TRANSITION (186..210): Jagged Torn-Paper Rip completes BEFORE TransitionSeries fade! ----
  const ripOut = interpolate(frame, [186, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <ArchivalPaperCanvas
        tone="light"
        showGrid
        frame30={frame}
        accentColor={accentColor}
      />

      {/* Smooth 60 FPS Editorial Camera Layer */}
      <AbsoluteFill
        style={{
          transform: `translate(${camX}px, ${camY}px) scale(${camScale})`,
          transformOrigin: '50% 48%',
        }}
      >
        {/* Asymmetric Swiss Archival Masthead (Top Margin) */}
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
              NO. 01 / 06 — HER (JVKE)
            </span>
          </div>

          {/* Retro Film/Archive Date Stamp */}
          <div
            style={{
              padding: '6px 14px',
              border: `2px solid ${accentColor}`,
              borderRadius: 4,
              fontFamily: monoFont,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: accentColor,
              transform: `translate(${stampBoil.x}px, ${stampBoil.y}px) rotate(${-2 + stampBoil.rot}deg)`,
            }}
          >
            {dateStamp}
          </div>
        </div>

        {/* Hairline Editorial Margin Rule under Masthead */}
        <div
          style={{
            position: 'absolute',
            top: 152,
            left: 78,
            right: 78,
            height: 1.5,
            backgroundColor: 'rgba(24, 24, 26, 0.14)',
          }}
        />

        {/* Sculpted White-on-White 3D Paper Clouds drifting softly */}
        <PaperCutCloud
          width={290}
          frame30={frame}
          seed={1}
          style={{
            position: 'absolute',
            top: 660,
            left: 52 + cloudDriftA,
            opacity: 0.96,
          }}
        />
        <PaperCutCloud
          width={330}
          frame30={frame}
          seed={2}
          style={{
            position: 'absolute',
            top: 860,
            right: 46 + cloudDriftB,
            opacity: 0.96,
          }}
        />
        <PaperCutCloud
          width={230}
          frame30={frame}
          seed={3}
          style={{
            position: 'absolute',
            top: 1460,
            left: 110 + cloudDriftC,
            opacity: 0.88,
          }}
        />

        {/* Hand-Drawn Dotted Ink Travel Route ("I've run for many miles...") */}
        <svg
          width="1080"
          height="1920"
          viewBox="0 0 1080 1920"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: routeFadeOut,
          }}
        >
          <defs>
            {/* Solid reveal mask so dashed ink trail ONLY draws strictly behind the airplane! */}
            <mask id="routeRevealMask">
              <path
                d={`M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="16"
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="1000"
                strokeDashoffset={1000 * (1 - flightT)}
              />
            </mask>
          </defs>

          {/* Start pin circle */}
          <circle
            cx={p0[0]}
            cy={p0[1]}
            r="9"
            fill="none"
            stroke={accentColor}
            strokeWidth="3"
            opacity={interpolate(frame, [0, 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          />
          <circle cx={p0[0]} cy={p0[1]} r="3.5" fill={accentColor} />

          {/* Sweeping dashed ink path masked cleanly behind plane flightT */}
          <path
            d={`M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`}
            fill="none"
            stroke="#18181A"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="14 14"
            mask="url(#routeRevealMask)"
            opacity="0.74"
          />

          {/* Tiny ink milestone "X" markers along the miles */}
          {flightT > 0.34 && (
            <g transform="translate(390, 965)" opacity="0.65">
              <line x1="-8" y1="-8" x2="8" y2="8" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="8" y1="-8" x2="-8" y2="8" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
            </g>
          )}
          {flightT > 0.66 && (
            <g transform="translate(658, 926)" opacity="0.65">
              <line x1="-8" y1="-8" x2="8" y2="8" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="8" y1="-8" x2="-8" y2="8" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
            </g>
          )}
        </svg>

        {/* Flying White Origami Paper Airplane with Dynamic Ground Shadow! */}
        <PaperOrigamiPlane
          x={planePos.x}
          y={planePos.y}
          angleDeg={planePos.angleDeg}
          size={122}
          accentColor={accentColor}
          opacity={planeOp}
        />

        {/* PHASE 1A EDITORIAL CUTOUT LYRICS (Left-Aligned Asymmetric Magazine Spread!) */}
        {frame <= 112 && (
          <div
            style={{
              position: 'absolute',
              top: 235,
              left: 78,
              right: 78,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 24,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 5}
              duration30={98}
              fontSize={56}
              accentColor={accentColor}
              align="left"
              words={[
                { text: '“I’ve', delay: 0 },
                { text: 'run', delay: 5 },
                { text: 'for', delay: 10 },
                {
                  text: 'many miles,”',
                  delay: 15,
                  serif: true,
                  italic: true,
                  patch: 'white',
                  underline: true,
                  tiltDeg: -1.8,
                },
              ]}
            />

            <EditorialCutoutLine
              localFrame30={frame - 32}
              duration30={74}
              fontSize={46}
              accentColor={accentColor}
              align="left"
              words={[
                { text: 'trying', delay: 0 },
                { text: 'to', delay: 5 },
                { text: 'find', delay: 10 },
                {
                  text: 'love…',
                  delay: 16,
                  serif: true,
                  italic: true,
                  accentText: true,
                  circle: true,
                },
              ]}
            />
          </div>
        )}

        {/* PHASE 1B: TACTILE WHITE PAPER ENVELOPE + SLIDING POLAROID + TAPE SLAPS! */}
        {frame >= 84 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 1120,
              transform: `translate(-50%, ${interpolate(envEnter, [0, 1], [190, 0]) + envSettleY}px) rotate(-2deg) scale(${interpolate(envEnter, [0, 1], [0.86, 1])})`,
              opacity: envOp,
            }}
          >
            <PaperEnvelopePocket
              width={660}
              height={430}
              openProgress={envOpen}
              accentColor={accentColor}
            >
              {/* Polaroid Photo 01 sliding UP & OUT from inside the envelope pocket! */}
              <div
                style={{
                  transform: `translateY(${polaroidY}px) scale(${polaroidScale})`,
                  opacity: interpolate(frame, [110, 120], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                <EditorialPolaroid
                  src={photo01}
                  width={540}
                  photoHeight={550}
                  caption="finally found you"
                  indexLabel="FIG. 01"
                  frame30={frame}
                  duration30={140}
                  tiltDeg={polaroidTilt}
                  tapeLeftDelay={142}
                  tapeRightDelay={150}
                  accentColor={accentColor}
                  seed={11}
                />
              </div>
            </PaperEnvelopePocket>
          </div>
        )}

        {/* Hand-Drawn Crimson Scribble Arrow + "finally..." Note pointing to Polaroid */}
        {frame >= 150 && (
          <div
            style={{
              position: 'absolute',
              top: 670,
              right: 68,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              pointerEvents: 'none',
            }}
          >
            <TornPaperStrip
              variant="cream"
              frame30={frame}
              seed={44}
              tiltDeg={3.5}
              padding="6px 16px"
              style={{
                opacity: interpolate(frame, [158, 170], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              <span
                style={{
                  fontFamily: monoFont,
                  fontSize: 20,
                  fontWeight: 700,
                  color: accentColor,
                  letterSpacing: '0.08em',
                }}
              >
                KEEP THIS ♥
              </span>
            </TornPaperStrip>
            <svg
              width="120"
              height="100"
              viewBox="0 0 120 100"
              style={{ marginTop: 6, marginRight: 28, overflow: 'visible' }}
            >
              <path
                d="M 96 6 C 84 48, 52 74, 14 78"
                fill="none"
                stroke={accentColor}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="140"
                strokeDashoffset={140 * (1 - arrowDraw)}
              />
              {arrowDraw > 0.85 && (
                <path
                  d="M 28 66 L 12 78 L 28 89"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        )}

        {/* PHASE 1B EDITORIAL CUTOUT LYRICS (Upper Asymmetric Column!) */}
        {frame >= 100 && (
          <div
            style={{
              position: 'absolute',
              top: 215,
              left: 78,
              right: 78,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 20,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 104}
              duration30={118}
              fontSize={52}
              accentColor={accentColor}
              align="left"
              words={[
                { text: '“who’d', delay: 0 },
                {
                  text: 'NEVER LEAVE',
                  delay: 6,
                  patch: 'accent',
                  tiltDeg: -2.2,
                },
                { text: 'my', delay: 16 },
                { text: 'side”', delay: 21, serif: true, italic: true },
              ]}
            />

            <EditorialCutoutLine
              localFrame30={frame - 134}
              duration30={88}
              fontSize={38}
              accentColor={accentColor}
              align="left"
              words={[
                { text: '—', delay: 0 },
                { text: 'and', delay: 4 },
                { text: 'then', delay: 8 },
                { text: 'I', delay: 12 },
                {
                  text: 'found you ♥',
                  delay: 16,
                  serif: true,
                  italic: true,
                  accentText: true,
                  underline: true,
                },
              ]}
            />
          </div>
        )}

        {/* Subtle Bottom Archival Footer */}
        <div
          style={{
            position: 'absolute',
            bottom: 84,
            left: 78,
            right: 78,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: monoFont,
            fontSize: 18,
            letterSpacing: '0.16em',
            color: 'rgba(24, 24, 26, 0.45)',
          }}
        >
          <span>EDITORIAL PAPER PRESET</span>
          <span>60 FPS · 1080×1920</span>
        </div>
      </AbsoluteFill>

      {/* Authentic Jagged Torn-Paper Rip Curtain transitioning into Chapter 2 */}
      <PaperRipCurtain progress={ripOut} tone="dark" direction="from-right" />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CHAPTER 2 (0:07.0 - 0:13.2 | 204*s frames): CRUMPLED FEARS -> TORN SANCTUARY
 * "trying to get away from the things I'm afraid of and everything inside"
 *
 * Literal Paper Storytelling:
 * 1) Dark charcoal archival paper + trembling crumpled paper wads & anxious torn notes ("FEAR")
 * 2) Center dark paper literally RIPS OPEN vertically -> revealing warm sunlit white paper
 *    sanctuary inside with Polaroid [photo02] + hand-drawn protective marker circle!
 * 3) Jagged white torn-paper sheet rips up from bottom cleanly into Chapter 3!
 * ========================================================================== */
const PaperChapter2Sanctuary: React.FC<{
  photo02: string;
  dateStamp: string;
  accentColor: string;
}> = ({ photo02, dateStamp, accentColor }) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // Phase 2A (0..98): Anxious trembling crumpled papers that get swept outward as sanctuary rips open!
  const fearClear = interpolate(frame, [88, 118], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Phase 2B (88..184): Center torn-paper sanctuary opening outward!
  const splitOpen = spring30(frame - 92, fps, { damping: 16, stiffness: 86 });
  const splitGapHalf = interpolate(splitOpen, [0, 1], [0, 485]);
  const polaroidPop = spring30(frame - 102, fps, { damping: 15, stiffness: 92 });
  const protectLoop = interpolate(frame, [118, 156], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Exit Transition (164..186): COMPLETES BEFORE TransitionSeries fade at 186..204!
  const ripUp = interpolate(frame, [164, 186], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const camScale = interpolate(frame, [0, 186], [1.0, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const jitterNote1 = getBoil(frame, 201, 4.5, 2.4, 2);
  const jitterNote2 = getBoil(frame, 202, 5.2, 2.8, 2);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* INNER SANCTUARY LAYER: Warm sunlit off-white cotton paper revealed inside the vertical rip! */}
      <ArchivalPaperCanvas
        tone="light"
        showGrid
        frame30={frame + 210}
        accentColor={accentColor}
      />

      {/* Polaroid [photo02] + Protective Hand-Drawn Marker Circle inside the sunlit sanctuary */}
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 22,
          transform: `scale(${camScale})`,
        }}
      >
        <div
          style={{
            position: 'relative',
            transform: `translateY(${interpolate(polaroidPop, [0, 1], [68, 0])}px) scale(${interpolate(polaroidPop, [0, 1], [0.84, 1])})`,
            opacity: interpolate(frame, [96, 110], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {/* Protective Hand-Drawn Crimson Marker Halo circling the Polaroid ("everything inside") */}
          <svg
            width="760"
            height="860"
            viewBox="0 0 760 860"
            style={{
              position: 'absolute',
              left: -82,
              top: -66,
              overflow: 'visible',
              pointerEvents: 'none',
              zIndex: 8,
            }}
          >
            <path
              d="M 380 28 C 620 18, 738 190, 726 435 C 714 685, 585 836, 372 828 C 145 820, 26 655, 36 420 C 46 185, 195 36, 415 32"
              fill="none"
              stroke={accentColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray="2480"
              strokeDashoffset={2480 * (1 - protectLoop)}
              opacity="0.88"
            />
          </svg>

          <EditorialPolaroid
            src={photo02}
            width={596}
            photoHeight={610}
            caption="my calm sanctuary"
            indexLabel="FIG. 02"
            frame30={frame}
            duration30={160}
            tiltDeg={2.2}
            showClip
            accentColor={accentColor}
            seed={22}
          />
        </div>

        {/* Phase 2B Editorial Cutout Lyrics on sunlit sanctuary paper */}
        {frame >= 100 && (
          <div
            style={{
              marginTop: 58,
              width: 924,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 104}
              duration30={82}
              fontSize={52}
              accentColor={accentColor}
              align="center"
              words={[
                { text: '“and', delay: 0 },
                {
                  text: 'everything inside.”',
                  delay: 6,
                  serif: true,
                  italic: true,
                  patch: 'white',
                  underline: true,
                  tiltDeg: -1.4,
                },
              ]}
            />
            <EditorialCutoutLine
              localFrame30={frame - 126}
              duration30={60}
              fontSize={36}
              accentColor={accentColor}
              align="center"
              words={[
                { text: 'until', delay: 0 },
                { text: 'you', delay: 4 },
                { text: 'became', delay: 8 },
                { text: 'MY CALM ♥', delay: 13, patch: 'accent', tiltDeg: 1.8 },
              ]}
            />
          </div>
        )}
      </AbsoluteFill>

      {/* OUTER DARK CHARCOAL TORN HALVES: Seamless solid charcoal until f=88, then physically RIP OPEN! */}
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
        {splitOpen <= 0.01 && (
          <div style={{ position: 'absolute', inset: 0, backgroundColor: '#19191B' }} />
        )}
        {splitOpen > 0.01 && (
          <>
            {/* Left Charcoal Torn Sheet sliding left */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: -splitGapHalf,
                width: 590,
              }}
            >
              <svg width="590" height="1920" viewBox="0 0 590 1920">
                <path
                  d="M 0 0 L 548 0 L 576 150 L 538 310 L 580 470 L 540 630 L 578 800 L 534 960 L 576 1130 L 538 1300 L 582 1470 L 540 1640 L 574 1790 L 548 1920 L 0 1920 Z"
                  fill="#EAE6DC"
                />
                <path
                  d="M 0 0 L 532 0 L 560 150 L 522 310 L 564 470 L 524 630 L 562 800 L 518 960 L 560 1130 L 522 1300 L 566 1470 L 524 1640 L 558 1790 L 532 1920 L 0 1920 Z"
                  fill="#19191B"
                />
              </svg>
            </div>

            {/* Right Charcoal Torn Sheet sliding right */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: -splitGapHalf,
                width: 590,
              }}
            >
              <svg width="590" height="1920" viewBox="0 0 590 1920">
                <path
                  d="M 42 0 L 14 150 L 52 310 L 10 470 L 50 630 L 12 800 L 56 960 L 14 1130 L 52 1300 L 8 1470 L 50 1640 L 16 1790 L 42 1920 L 590 1920 L 590 0 Z"
                  fill="#EAE6DC"
                />
                <path
                  d="M 58 0 L 30 150 L 68 310 L 26 470 L 66 630 L 28 800 L 72 960 L 30 1130 L 68 1300 L 24 1470 L 66 1640 L 32 1790 L 58 1920 L 590 1920 L 590 0 Z"
                  fill="#19191B"
                />
              </svg>
            </div>
          </>
        )}
      </AbsoluteFill>

      {/* PHASE 2A OVERLAY: Trembling Crumpled Paper Wads & Anxious Cutout Notes (pushed away on split!) */}
      {fearClear < 0.99 && (
        <AbsoluteFill style={{ opacity: 1 - fearClear }}>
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
                NO. 02 / 06 — THE NOISE INSIDE
              </span>
            </div>
            <span
              style={{
                fontFamily: monoFont,
                fontSize: 20,
                color: 'rgba(246, 244, 238, 0.55)',
                letterSpacing: '0.14em',
              }}
            >
              {dateStamp}
            </span>
          </div>

          {/* Anxious trembling crumpled white paper scraps */}
          <CrumpledPaperScrap
            size={185}
            frame30={frame}
            seed={11}
            shakeAmp={5.5}
            style={{
              position: 'absolute',
              top: 660,
              left: 96 - fearClear * 240,
            }}
          />
          <CrumpledPaperScrap
            size={225}
            frame30={frame}
            seed={12}
            shakeAmp={6.2}
            style={{
              position: 'absolute',
              top: 860,
              right: 84 - fearClear * 260,
            }}
          />
          <CrumpledPaperScrap
            size={150}
            frame30={frame}
            seed={13}
            shakeAmp={4.8}
            style={{
              position: 'absolute',
              top: 1290,
              left: 240 - fearClear * 180,
            }}
          />

          {/* Shivering peripheral anxious cutout tags */}
          <div
            style={{
              position: 'absolute',
              top: 1090,
              left: 120 - fearClear * 220,
              transform: `translate(${jitterNote1.x}px, ${jitterNote1.y}px) rotate(${-5 + jitterNote1.rot}deg)`,
            }}
          >
            <TornPaperStrip variant="cream" frame30={frame} seed={81} padding="8px 20px">
              <span style={{ fontFamily: monoFont, fontSize: 24, fontWeight: 700, color: '#18181A' }}>
                OVERTHINKING
              </span>
            </TornPaperStrip>
          </div>
          <div
            style={{
              position: 'absolute',
              top: 1220,
              right: 110 - fearClear * 220,
              transform: `translate(${jitterNote2.x}px, ${jitterNote2.y}px) rotate(${4.5 + jitterNote2.rot}deg)`,
            }}
          >
            <TornPaperStrip variant="white" frame30={frame} seed={82} padding="8px 20px">
              <span style={{ fontFamily: monoFont, fontSize: 24, fontWeight: 700, color: accentColor }}>
                DOUBTS / FEARS
              </span>
            </TornPaperStrip>
          </div>

          {/* Phase 2A Asymmetric Editorial Cutout Lyrics */}
          <div
            style={{
              position: 'absolute',
              top: 280,
              left: 78,
              right: 78,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 24,
            }}
          >
            <EditorialCutoutLine
              localFrame30={frame - 4}
              duration30={94}
              fontSize={56}
              darkBg
              accentColor={accentColor}
              align="left"
              words={[
                { text: '“trying', delay: 0 },
                { text: 'to', delay: 5 },
                {
                  text: 'GET AWAY”',
                  delay: 10,
                  patch: 'white',
                  underline: true,
                  tiltDeg: -2.2,
                },
              ]}
            />
            <EditorialCutoutLine
              localFrame30={frame - 28}
              duration30={70}
              fontSize={44}
              darkBg
              accentColor={accentColor}
              align="left"
              words={[
                { text: 'from', delay: 0 },
                { text: 'the', delay: 4 },
                { text: 'things', delay: 8 },
                { text: 'I’m', delay: 13 },
                {
                  text: 'afraid of',
                  delay: 18,
                  serif: true,
                  italic: true,
                  patch: 'accent',
                  tiltDeg: 2.2,
                },
              ]}
            />
          </div>
        </AbsoluteFill>
      )}

      {/* Top Archival Masthead once sanctuary opens cleanly */}
      {splitOpen > 0.65 && (
        <div
          style={{
            position: 'absolute',
            top: 94,
            left: 78,
            right: 78,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: interpolate(splitOpen, [0.65, 1], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <span
            style={{
              fontFamily: monoFont,
              fontSize: 21,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#18181A',
            }}
          >
            NO. 02 / 06 — SAFE INSIDE
          </span>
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
      )}

      {/* White Torn-Paper Curtain ripping upward BEFORE TransitionSeries fade -> ZERO ghosting! */}
      <PaperRipCurtain progress={ripUp} tone="light" direction="from-bottom" />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CHAPTER 3 (0:13.2 - 0:26.8 | 426*s frames):
 * Phase 3A (0..92): "ALREADY DONE" Banner LITERALLY RIPS IN HALF + Crimson "???" Scribbles!
 * Phase 3B (84..206): TORN-PAPER EYELIDS Open -> Clouds + Polaroid [photo03] + Crossed-Out Stamp!
 * Phase 3C (196..426): WIDE FREE-PAN SCRAPBOOK DESK ([photo04] tugs away -> [photo05] X-TAPE LOCKED!)
 * ========================================================================== */
const PaperChapter3TornAndTape: React.FC<{
  photo03: string;
  photo04: string;
  photo05: string;
  dateStamp: string;
  accentColor: string;
}> = ({ photo03, photo04, photo05, dateStamp, accentColor }) => {
  const frame = useFrame30();
  const { fps } = useVideoConfig();

  // ---- PHASE 3A (0..92): LITERAL PAPER-TEAR SPLIT "ALREADY DONE" ----
  const bannerIn = spring30(frame - 12, fps, { damping: 14, stiffness: 165 });
  const ripSplit = spring30(frame - 34, fps, { damping: 14, stiffness: 115 });
  const qDraw = interpolate(frame, [42, 72], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const qBoil = getBoil(frame, 303, 2.2, 1.8, 3);

  // ---- PHASE 3B (84..206): TORN-PAPER EYELIDS SNAP SHUT -> PEEL OPEN! ----
  const lidClose = interpolate(frame, [82, 92], [0, 1], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lidOpen = interpolate(frame, [95, 126], [0, 1], {
    easing: Easing.out(Easing.exp),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Eyelid height: 0 -> 990 (snap shut at f=92) -> 0 (peel open by f=126!)
  const lidCoverage = frame < 94 ? lidClose : 1 - lidOpen;
  const lidHeight = lidCoverage * 1020;

  const p03Enter = spring30(frame - 98, fps, { damping: 15, stiffness: 95 });
  const phaseBExit = interpolate(frame, [186, 204], [0, 1], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ---- PHASE 3C (196..426): FREE-PAN WIDE SCRAPBOOK DESK (photo04 -> photo05) ----
  const deskFadeIn = interpolate(frame, [196, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Smooth 60 FPS camera pan across a 2160px wide desk from Station 1 (0) -> Station 2 (-1080)!
  const deskPanX = interpolate(frame, [292, 326], [0, -1080], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Station 1 [photo04]: Physically tugs nervously toward the right edge on "scared to death they'll leave"!
  const tugForce = interpolate(frame, [242, 266, 290], [0, 1, 0.8], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tugTremble = getBoil(frame, 355, tugForce * 5.2, tugForce * 2.4, 2);

  // Station 2 [photo05]: Cross-tape X SLAPS down right at f=338 & f=346 locking it firmly!
  const threadDraw = interpolate(frame, [202, 322], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Exit Transition (384..408): Jagged Dark Charcoal Paper Rip BEFORE TransitionSeries fade at 408..426!
  const ripOutDark = interpolate(frame, [384, 408], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <ArchivalPaperCanvas
        tone="light"
        showGrid
        frame30={frame + 396}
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
            {frame < 94
              ? 'NO. 03 / 06 — TEAR LINE'
              : frame < 204
                ? 'NO. 03 / 06 — OPEN MY EYES'
                : 'NO. 03 / 06 — STAY WITH ME'}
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

      {/* =====================================================================
       * PHASE 3A (0..94): "ALREADY DONE" BANNER LITERALLY RIPS IN HALF!
       * =================================================================== */}
      {frame <= 94 && (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 64px',
          }}
        >
          {/* Upper lead-in line */}
          <div style={{ marginBottom: 74 }}>
            <EditorialCutoutLine
              localFrame30={frame - 2}
              duration30={90}
              fontSize={48}
              accentColor={accentColor}
              align="center"
              words={[
                { text: '“You', delay: 0 },
                { text: 'say', delay: 4 },
                { text: 'that', delay: 8 },
                { text: 'we’re', delay: 12 },
              ]}
            />
          </div>

          {/* THE LITERALLY RIPPING-IN-HALF PAPER BANNER: "ALREADY" |<rip>| "DONE…" */}
          <div
            style={{
              position: 'relative',
              width: 880,
              height: 164,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${interpolate(bannerIn, [0, 1], [1.18, 1])})`,
              opacity: interpolate(frame, [10, 16], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {/* LEFT TORN HALF: "ALREADY" */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 472,
                height: 152,
                transform: `translate(${-ripSplit * 64}px, ${-ripSplit * 24}px) rotate(${-ripSplit * 7.5}deg)`,
              }}
            >
              {/* Shadow */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'translate(6px, 11px)',
                  backgroundColor: 'rgba(20,18,14,0.18)',
                  clipPath:
                    'polygon(0% 4%, 93% 0%, 100% 18%, 90% 37%, 99% 56%, 89% 76%, 98% 96%, 0% 100%)',
                }}
              />
              {/* White fibrous torn edge lip */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#EAE6DC',
                  clipPath:
                    'polygon(0% 4%, 93% 0%, 100% 18%, 90% 37%, 99% 56%, 89% 76%, 98% 96%, 0% 100%)',
                }}
              />
              {/* Matte charcoal paper face */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#18181A',
                  clipPath:
                    'polygon(0% 4%, 90% 0%, 96% 18%, 87% 37%, 95% 56%, 86% 76%, 94% 96%, 0% 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingRight: 48,
                }}
              >
                <span
                  style={{
                    fontFamily: serifFont,
                    fontStyle: 'italic',
                    fontSize: 72,
                    fontWeight: 700,
                    color: '#FDFCF9',
                    letterSpacing: '-0.02em',
                  }}
                >
                  already
                </span>
              </div>
            </div>

            {/* RIGHT TORN HALF: "DONE…" */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                width: 438,
                height: 152,
                transform: `translate(${ripSplit * 68}px, ${ripSplit * 28}px) rotate(${ripSplit * 8.2}deg)`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'translate(6px, 11px)',
                  backgroundColor: 'rgba(20,18,14,0.18)',
                  clipPath:
                    'polygon(7% 0%, 100% 3%, 100% 98%, 2% 100%, 11% 78%, 1% 58%, 10% 38%, 0% 18%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#EAE6DC',
                  clipPath:
                    'polygon(7% 0%, 100% 3%, 100% 98%, 2% 100%, 11% 78%, 1% 58%, 10% 38%, 0% 18%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#18181A',
                  clipPath:
                    'polygon(11% 0%, 100% 3%, 100% 98%, 6% 100%, 15% 78%, 5% 58%, 14% 38%, 4% 18%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  paddingLeft: 54,
                }}
              >
                <span
                  style={{
                    fontFamily: serifFont,
                    fontStyle: 'italic',
                    fontSize: 72,
                    fontWeight: 700,
                    color: '#FDFCF9',
                    letterSpacing: '-0.02em',
                  }}
                >
                  done…”
                </span>
              </div>
            </div>

            {/* Wild Hand-Drawn Crimson "???" Scribbles erupting right in the torn gap! */}
            {qDraw > 0.01 && (
              <svg
                width="260"
                height="240"
                viewBox="0 0 260 240"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  marginLeft: -130,
                  marginTop: -120,
                  overflow: 'visible',
                  pointerEvents: 'none',
                  transform: `translate(${qBoil.x}px, ${qBoil.y}px) rotate(${qBoil.rot}deg)`,
                }}
              >
                {/* Big center crimson "?" */}
                <path
                  d="M 104 68 C 106 36, 154 34, 156 66 C 158 92, 128 96, 128 124"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray="180"
                  strokeDashoffset={180 * (1 - qDraw)}
                />
                {qDraw > 0.55 && <circle cx="128" cy="146" r="6" fill={accentColor} />}
                {/* Smaller top-center accent "?" doodle above the gap */}
                <path
                  d="M 78 30 C 78 10, 102 10, 102 28 C 102 42, 90 45, 90 58"
                  fill="none"
                  stroke="#18181A"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray="110"
                  strokeDashoffset={110 * (1 - Math.max(0, (qDraw - 0.25) / 0.75))}
                />
                {qDraw > 0.75 && <circle cx="90" cy="70" r="3.6" fill="#18181A" />}
                {/* Smaller bottom-right accent "?" doodle inside the gap */}
                <path
                  d="M 160 116 C 162 96, 186 98, 184 116 C 182 132, 170 134, 170 148"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray="110"
                  strokeDashoffset={110 * (1 - Math.max(0, (qDraw - 0.35) / 0.65))}
                />
                {qDraw > 0.85 && <circle cx="170" cy="160" r="3.6" fill={accentColor} />}
              </svg>
            )}
          </div>

          {/* Lower Editorial Cutout Question */}
          <div style={{ marginTop: 94 }}>
            <EditorialCutoutLine
              localFrame30={frame - 40}
              duration30={54}
              fontSize={38}
              accentColor={accentColor}
              align="center"
              words={[
                { text: 'WELL,', delay: 0 },
                { text: 'WHAT', delay: 4 },
                { text: 'DOES', delay: 8 },
                { text: 'THAT', delay: 12 },
                {
                  text: 'EVEN MEAN?',
                  delay: 16,
                  patch: 'accent',
                  tiltDeg: -2.4,
                },
              ]}
            />
          </div>
        </AbsoluteFill>
      )}

      {/* =====================================================================
       * PHASE 3B (92..204): TORN-PAPER EYELIDS REVEAL + CROSSED-OUT STAMP!
       * =================================================================== */}
      {frame >= 92 && frame <= 206 && (
        <AbsoluteFill
          style={{
            opacity: 1 - phaseBExit,
            transform: `translateX(${-phaseBExit * 140}px)`,
          }}
        >
          {/* Sculpted White Paper Clouds parting in parallax as eyes open */}
          <PaperCutCloud
            width={300}
            frame30={frame}
            seed={31}
            style={{
              position: 'absolute',
              top: 320,
              left: 40 - lidOpen * 35,
            }}
          />
          <PaperCutCloud
            width={320}
            frame30={frame}
            seed={32}
            style={{
              position: 'absolute',
              top: 1120,
              right: 36 - lidOpen * 30,
            }}
          />

          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 44,
              paddingTop: 34,
            }}
          >
            {/* Polaroid [photo03] + Animated Crossed-Out "JUST A DREAM" Stamp! */}
            <div
              style={{
                position: 'relative',
                transform: `translateY(${interpolate(p03Enter, [0, 1], [60, 0])}px) scale(${interpolate(p03Enter, [0, 1], [0.88, 1])})`,
              }}
            >
              <EditorialPolaroid
                src={photo03}
                width={640}
                photoHeight={640}
                caption="waking up still here"
                indexLabel="FIG. 03"
                frame30={frame}
                duration30={130}
                tiltDeg={-2.2}
                showClip
                accentColor={accentColor}
                seed={33}
              />

              {/* Red Stamp "JUST A DREAM" strikes down -> gets crossed out by black marker! */}
              <ArchivalRubberStamp
                label="JUST A DREAM"
                slapFrame30={frame - 114}
                strikeFrame30={frame - 138}
                frame30={frame}
                accentColor={accentColor}
                tiltDeg={-8}
                style={{ position: 'absolute', top: 28, right: -56, zIndex: 8 }}
              />

              {/* Replacement Torn Note "STILL HERE ♥" slaps right below crossed stamp */}
              {frame >= 146 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 112,
                    right: -46,
                    zIndex: 9,
                    opacity: interpolate(frame, [146, 154], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                  }}
                >
                  <TornPaperStrip
                    variant="accent"
                    accentColor={accentColor}
                    frame30={frame}
                    seed={93}
                    tiltDeg={4.5}
                    padding="8px 20px"
                  >
                    <span
                      style={{
                        fontFamily: monoFont,
                        fontSize: 22,
                        fontWeight: 700,
                        color: '#FDFCF9',
                        letterSpacing: '0.1em',
                      }}
                    >
                      STILL HERE ♥
                    </span>
                  </TornPaperStrip>
                </div>
              )}
            </div>

            {/* Phase 3B Editorial Cutout Lyrics */}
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
                duration30={96}
                fontSize={50}
                accentColor={accentColor}
                align="center"
                words={[
                  {
                    text: '“Thank God',
                    delay: 0,
                    serif: true,
                    italic: true,
                    patch: 'white',
                    underline: true,
                    tiltDeg: -1.5,
                  },
                  { text: 'it', delay: 10 },
                  { text: 'was', delay: 14 },
                  { text: 'just', delay: 18 },
                  { text: 'a', delay: 22 },
                  {
                    text: 'dream.”',
                    delay: 26,
                    serif: true,
                    italic: true,
                    accentText: true,
                  },
                ]}
              />
              <EditorialCutoutLine
                localFrame30={frame - 140}
                duration30={64}
                fontSize={36}
                accentColor={accentColor}
                align="center"
                words={[
                  { text: 'waking', delay: 0 },
                  { text: 'up', delay: 4 },
                  { text: 'still', delay: 8 },
                  { text: 'HAVING YOU ♥', delay: 13, patch: 'ink', tiltDeg: 1.8 },
                ]}
              />
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      )}

      {/* TORN-PAPER EYELIDS CURTAINS (Snap shut at f=92, peel open top & bottom by f=126!) */}
      {lidHeight > 2 && (
        <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 30 }}>
          {/* Top Torn Charcoal Eyelid */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: lidHeight,
              overflow: 'visible',
            }}
          >
            <svg
              width="1080"
              height={Math.max(10, lidHeight + 48)}
              viewBox="0 0 1080 1040"
              preserveAspectRatio="none"
              style={{ width: '100%', height: '100%', display: 'block' }}
            >
              <path
                d="M 0 0 L 1080 0 L 1080 985 L 965 1030 L 845 976 L 720 1028 L 590 978 L 465 1032 L 335 974 L 210 1026 L 95 980 L 0 1018 Z"
                fill="#EAE6DC"
              />
              <path
                d="M 0 0 L 1080 0 L 1080 960 L 965 1005 L 845 952 L 720 1004 L 590 954 L 465 1006 L 335 950 L 210 1002 L 95 956 L 0 994 Z"
                fill="#18181A"
              />
            </svg>
          </div>
          {/* Bottom Torn Charcoal Eyelid */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: lidHeight,
              overflow: 'visible',
            }}
          >
            <svg
              width="1080"
              height={Math.max(10, lidHeight + 48)}
              viewBox="0 0 1080 1040"
              preserveAspectRatio="none"
              style={{ width: '100%', height: '100%', display: 'block' }}
            >
              <path
                d="M 0 55 L 115 10 L 235 64 L 360 12 L 490 62 L 615 8 L 745 66 L 870 14 L 985 60 L 1080 22 L 1080 1040 L 0 1040 Z"
                fill="#EAE6DC"
              />
              <path
                d="M 0 80 L 115 35 L 235 88 L 360 36 L 490 86 L 615 34 L 745 90 L 870 38 L 985 84 L 1080 46 L 1080 1040 L 0 1040 Z"
                fill="#18181A"
              />
            </svg>
          </div>
        </AbsoluteFill>
      )}

      {/* =====================================================================
       * PHASE 3C (196..426): WIDE FREE-PAN SCRAPBOOK DESK (photo04 -> photo05)
       * =================================================================== */}
      {frame >= 196 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: 2160,
            opacity: deskFadeIn,
            transform: `translateX(${deskPanX}px)`,
          }}
        >
          {/* Red Connecting Thread sweeping seamlessly across the 2160px desk between both clips! */}
          <svg
            width="2160"
            height="700"
            viewBox="0 0 2160 700"
            style={{
              position: 'absolute',
              top: 230,
              left: 0,
              pointerEvents: 'none',
            }}
          >
            <path
              d="M -40 165 Q 540 245, 1080 185 T 2200 175"
              fill="none"
              stroke={accentColor}
              strokeWidth="3.2"
              strokeDasharray="2400"
              strokeDashoffset={2400 * (1 - threadDraw)}
              opacity="0.72"
            />
          </svg>

          {/* ---- STATION 1 (0..1080px): [photo04] tugging nervously ("scared to death they'll leave") ---- */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 1080,
              height: 1920,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 48,
              paddingTop: 42,
            }}
          >
            <div
              style={{
                transform: `translate(${tugForce * 72 + tugTremble.x}px, ${tugTremble.y}px) rotate(${tugForce * 6.5 + tugTremble.rot}deg)`,
              }}
            >
              <EditorialPolaroid
                src={photo04}
                width={640}
                photoHeight={620}
                caption="don't slip away..."
                indexLabel="FIG. 04"
                frame30={Math.max(0, frame - 196)}
                duration30={130}
                tiltDeg={-2.5}
                showClip
                accentColor={accentColor}
                seed={41}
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
                localFrame30={frame - 202}
                duration30={108}
                fontSize={44}
                accentColor={accentColor}
                align="center"
                words={[
                  { text: '“I', delay: 0 },
                  { text: 'guess', delay: 4 },
                  { text: 'that’s', delay: 8 },
                  { text: 'how', delay: 12 },
                  { text: 'you', delay: 16 },
                  { text: 'know', delay: 20 },
                  {
                    text: 'it’s love”',
                    delay: 25,
                    serif: true,
                    italic: true,
                    patch: 'white',
                    underline: true,
                  },
                ]}
              />
              <EditorialCutoutLine
                localFrame30={frame - 238}
                duration30={72}
                fontSize={36}
                accentColor={accentColor}
                align="center"
                words={[
                  { text: 'when', delay: 0 },
                  { text: 'you’re', delay: 4 },
                  { text: 'SCARED TO DEATH', delay: 9, patch: 'ink', tiltDeg: -1.8 },
                  { text: 'they’ll', delay: 18 },
                  { text: 'leave', delay: 23, accentText: true },
                ]}
              />
            </div>
          </div>

          {/* ---- STATION 2 (1080..2160px): [photo05] LOCKED DOWN with CRISSCROSS X-TAPE ("never leave, baby") ---- */}
          <div
            style={{
              position: 'absolute',
              left: 1080,
              top: 0,
              width: 1080,
              height: 1920,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 48,
              paddingTop: 42,
            }}
          >
            <div style={{ position: 'relative' }}>
              <EditorialPolaroid
                src={photo05}
                width={640}
                photoHeight={620}
                caption="stay right here"
                indexLabel="FIG. 05"
                frame30={Math.max(0, frame - 300)}
                duration30={130}
                tiltDeg={1.6}
                tapeLeftDelay={34}
                tapeRightDelay={42}
                accentColor={accentColor}
                seed={42}
              />

              {/* BIG CRISSCROSSING X-TAPE LOCK slapping right over top-center on "never leave, baby"! */}
              <FrostedMaskingTape
                width={215}
                height={44}
                angleDeg={-28}
                slapFrame30={frame - 336}
                tint="accent"
                accentColor={accentColor}
                style={{ top: -22, left: '50%', marginLeft: -108, zIndex: 10 }}
              />
              <FrostedMaskingTape
                width={215}
                height={44}
                angleDeg={28}
                slapFrame30={frame - 344}
                tint="frosted"
                style={{ top: -22, left: '50%', marginLeft: -108, zIndex: 11 }}
              />

              {/* Crimson Archival Stamp "LOCKED IN ♥" */}
              <ArchivalRubberStamp
                label="LOCKED IN ♥"
                slapFrame30={frame - 354}
                frame30={frame}
                accentColor={accentColor}
                tiltDeg={6}
                style={{ position: 'absolute', bottom: 112, right: -52, zIndex: 12 }}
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
                localFrame30={frame - 306}
                duration30={96}
                fontSize={52}
                accentColor={accentColor}
                align="center"
                words={[
                  { text: '“Just', delay: 0 },
                  { text: 'say', delay: 5 },
                  { text: 'that', delay: 10 },
                  { text: 'you’ll', delay: 15 },
                  { text: 'NEVER LEAVE,”', delay: 20, patch: 'accent', tiltDeg: -2.0 },
                ]}
              />
              <EditorialCutoutLine
                localFrame30={frame - 340}
                duration30={66}
                fontSize={42}
                accentColor={accentColor}
                align="center"
                words={[
                  { text: 'never', delay: 0 },
                  { text: 'leave,', delay: 6 },
                  {
                    text: 'baby ♥',
                    delay: 13,
                    serif: true,
                    italic: true,
                    accentText: true,
                    underline: true,
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* Jagged Dark Charcoal Paper Rip Curtain into Chapter 4 BEFORE TransitionSeries overlap! */}
      <PaperRipCurtain progress={ripOutDark} tone="dark" direction="from-right" />
    </AbsoluteFill>
  );
};
/* ============================================================================
 * MAIN SELLABLE PRESET: HerPaperPreset (3900 frames = 65.00s @ 60fps, 1080x1920)
 * ========================================================================== */
export const HerPaperPreset: React.FC<HerPaperPresetProps> = ({
  accentColor,
  headline,
  recipientName,
  dateStamp,
  closingMessage,
  photo01,
  photo02,
  photo03,
  photo04,
  photo05,
  photo06,
  photo07,
  photo08,
  photo09,
  audioUrl,
}) => {
  const { fps } = useVideoConfig();
  const s = Math.round(fps / 30);
  const resolvedAudio = audioUrl ? resolveAsset(audioUrl) : staticFile('audio/her-paper-65s.mp3');

  return (
    <AbsoluteFill style={{ backgroundColor: '#F6F4EE' }}>
      <Audio src={resolvedAudio} />

      <TransitionSeries>
        {/* 1. STAGE 1 COMPLETE: Paper Map + Origami Plane + Unfolding Envelope + Polaroid (0:00 - 0:07.0) */}
        <TransitionSeries.Sequence durationInFrames={228 * s}>
          <PaperChapter1Opening
            photo01={photo01}
            dateStamp={dateStamp}
            accentColor={accentColor}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 18 * s })}
        />

        {/* 2. STAGE 2 COMPLETE: Crumpled Fears -> Vertical Torn Paper Sanctuary (0:07.0 - 0:13.2) */}
        <TransitionSeries.Sequence durationInFrames={204 * s}>
          <PaperChapter2Sanctuary
            photo02={photo02}
            dateStamp={dateStamp}
            accentColor={accentColor}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 18 * s })}
        />

        {/* 3. STAGE 2 COMPLETE: Torn "Already Done" + Torn Eyelids + Free-Pan X-Tape Lock (0:13.2 - 0:26.8) */}
        <TransitionSeries.Sequence durationInFrames={426 * s}>
          <PaperChapter3TornAndTape
            photo03={photo03}
            photo04={photo04}
            photo05={photo05}
            dateStamp={dateStamp}
            accentColor={accentColor}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 18 * s })}
        />

        {/* 4. STAGE 3 COMPLETE: Paper-Cut Heart Dead Inside -> Mends & Beats Alive! (0:26.8 - 0:39.8) */}
        <TransitionSeries.Sequence durationInFrames={410 * s}>
          <PaperChapter4HeartAlive
            photo06={photo06}
            dateStamp={dateStamp}
            accentColor={accentColor}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 20 * s })}
        />

        {/* 5. STAGE 3 COMPLETE: Lonely Space -> Scorched Paper Burn -> Magnetizing Puzzle (0:39.8 - 0:51.0) */}
        <TransitionSeries.Sequence durationInFrames={360 * s}>
          <PaperChapter5BurnAndSearch
            photo07={photo07}
            dateStamp={dateStamp}
            accentColor={accentColor}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 24 * s })}
        />

        {/* 6. STAGE 4 COMPLETE: Tear-Open -> Pressed Botanical -> Pop-Up Editorial Spread Finale (0:51.0 - 1:05.0) */}
        <TransitionSeries.Sequence durationInFrames={420 * s}>
          <PaperChapter6PopUpFinale
            headline={headline}
            recipientName={recipientName}
            dateStamp={dateStamp}
            closingMessage={closingMessage}
            accentColor={accentColor}
            photo01={photo01}
            photo02={photo02}
            photo03={photo03}
            photo04={photo04}
            photo08={photo08}
            photo09={photo09}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
