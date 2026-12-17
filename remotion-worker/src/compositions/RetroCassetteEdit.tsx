import React from 'react';
import { Audio } from '@remotion/media';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import {
  CameraKeyframe,
  evaluateCamera,
  getWorldCameraTransform,
} from './retro-cassette/CameraEngine';
import {
  monoFont,
  RETRO_PALETTE,
  WORLD_ANCHORS,
} from './retro-cassette/RetroTheme';
import {
  AnalogVuMeter,
  BurgundySleeve,
  CassetteC60,
  FilmGrainVignette,
  ParallaxGraphPaper,
  SpinningVinyl,
  TornPaperStrip,
  WipeText,
} from './retro-cassette/ScrapbookProps';
import { Stage2GridJourney } from './retro-cassette/Stage2GridJourney';
import { Stage3SignatureScenes } from './retro-cassette/Stage3SignatureScenes';
import { Stage4Finale } from './retro-cassette/Stage4Finale';

/* ============================================================================
 * 1:1 RETRO CASSETTE SCRAPBOOK PRESET SCHEMA (1080x1080 • 60 FPS • 30.33s)
 * ========================================================================== */
export const retroCassetteSchema = z.object({
  photo1: z.string(),
  photo2: z.string(),
  photo3: z.string(),
  photo4: z.string(),
  photo5: z.string(),
  photo6: z.string(),
  photo7: z.string(),
  photo8: z.string(),
  accentColor: z.string(),
  paperBg: z.string(),
  watermarkTag: z.string(),
  audioUrl: z.string().optional(),
});

export type RetroCassetteProps = z.infer<typeof retroCassetteSchema>;

/* ============================================================================
 * VIRTUAL CAMERA TIMELINE (60 FPS)
 * Stage 1: frames 0 – 209 (00:00.0 – 00:03.48)
 * Stage 2: frames 209 – 970 (00:03.48 – 00:16.17)
 * Stages 3 & 4 keyframes will append cleanly from frame 970+
 * ========================================================================== */
const a1 = WORLD_ANCHORS.aduhEnggakMau;
const a2 = WORLD_ANCHORS.jauhCircle;
const a3 = WORLD_ANCHORS.jauhDari;
const a4 = WORLD_ANCHORS.vinylKamu1;
const a5 = WORLD_ANCHORS.aduhEnggakKuat;
const a6 = WORLD_ANCHORS.polaroid01Cluster;
const a7 = WORLD_ANCHORS.enggakMau2;
const a8 = WORLD_ANCHORS.kalauCircle;
const a9 = WORLD_ANCHORS.enggakAda;
const a10 = WORLD_ANCHORS.vinylKamu2;
const a11 = WORLD_ANCHORS.flipCassette;
const a12 = WORLD_ANCHORS.tetapRindu;
const a13 = WORLD_ANCHORS.walauTerus;
const a14 = WORLD_ANCHORS.wordplayBertemu;
const a15 = WORLD_ANCHORS.calendarFinale;

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  /* ---------- STAGE 1: INTRO BURGUNDY SLEEVE & CASSETTE SIDE A ---------- */
  { frame: 0, x: -175, y: -122, zoom: 2.38, rotateDeg: 9.2 },
  {
    frame: 18,
    x: -155,
    y: -116,
    zoom: 2.28,
    rotateDeg: 8.8,
    easing: Easing.out(Easing.quad),
  },
  {
    frame: 90,
    x: 15,
    y: -18,
    zoom: 1.0,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  {
    frame: 111,
    x: 24,
    y: -12,
    zoom: 0.96,
    rotateDeg: -0.6,
    easing: Easing.out(Easing.quad),
  },
  {
    frame: 137,
    x: 205,
    y: 356,
    zoom: 1.44,
    rotateDeg: 10.5,
    easing: Easing.inOut(Easing.cubic),
  },
  {
    frame: 183,
    x: 215,
    y: 362,
    zoom: 1.41,
    rotateDeg: 10.2,
    easing: Easing.inOut(Easing.quad),
  },

  /* ---------- STAGE 2: BEAT DROP & GRAPH PAPER JOURNEY (03.3s – 16.1s) ---------- */
  // 03.48s: Beat drop onto "Aduh"
  {
    frame: 209,
    x: a1.x,
    y: a1.y,
    zoom: 1.0,
    rotateDeg: -1.8,
    easing: Easing.inOut(Easing.exp),
  },
  // 04.05s: Nudge down + dynamic tilt onto "enggak"
  {
    frame: 243,
    x: a1.x + 15,
    y: a1.y + 88,
    zoom: 0.98,
    rotateDeg: 4.5,
    easing: Easing.inOut(Easing.cubic),
  },
  // 04.68s: Settle onto "mau" + double underline
  {
    frame: 281,
    x: a1.x + 60,
    y: a1.y + 150,
    zoom: 0.96,
    rotateDeg: -2.2,
    easing: Easing.inOut(Easing.cubic),
  },
  // 05.20s: Smooth horizontal pan right following loop thread to "jauh" (circled)
  {
    frame: 312,
    x: a2.x,
    y: a2.y,
    zoom: 1.04,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 05.62s: Brief hold on circled "jauh"
  {
    frame: 337,
    x: a2.x + 35,
    y: a2.y - 8,
    zoom: 0.98,
    rotateDeg: 1.0,
    easing: Easing.out(Easing.quad),
  },
  // 06.15s: Pull back & pan right-up showing "jauh" (left) + "Jauh dari" + guitar
  {
    frame: 369,
    x: a3.x - 190,
    y: a3.y + 35,
    zoom: 0.88,
    rotateDeg: 2.2,
    easing: Easing.inOut(Easing.cubic),
  },
  // 06.58s: Glide right onto "dari" with Vinyl #1 peeking from right
  {
    frame: 395,
    x: a3.x + 120,
    y: a3.y + 20,
    zoom: 1.04,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.quad),
  },
  // 06.95s: Snap cleanly onto VINYL #1 + torn white "kamu"
  {
    frame: 417,
    x: a4.x,
    y: a4.y,
    zoom: 1.03,
    rotateDeg: 1.8,
    easing: Easing.inOut(Easing.cubic),
  },
  // 07.52s: Playful zoom-out tilt before dropping down
  {
    frame: 451,
    x: a4.x + 10,
    y: a4.y + 18,
    zoom: 0.88,
    rotateDeg: -8.5,
    easing: Easing.inOut(Easing.quad),
  },
  // 08.08s: Pan straight down onto "Aduh" (burgundy strip)
  {
    frame: 485,
    x: a5.x,
    y: a5.y - 60,
    zoom: 1.04,
    rotateDeg: -1.5,
    easing: Easing.inOut(Easing.cubic),
  },
  // 08.62s: Tilt & descend slightly as "enggak" wipes in
  {
    frame: 517,
    x: a5.x + 24,
    y: a5.y + 22,
    zoom: 0.96,
    rotateDeg: 8.5,
    easing: Easing.inOut(Easing.cubic),
  },
  // 09.10s: Pull back & drift right revealing Polaroid 01 edge while "kuat" writes
  {
    frame: 546,
    x: a5.x + 320,
    y: a5.y + 28,
    zoom: 0.84,
    rotateDeg: 3.0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 09.68s: Frame POLAROID 01 + "Aku" cleanly
  {
    frame: 581,
    x: a6.x - 45,
    y: a6.y - 6,
    zoom: 0.98,
    rotateDeg: 2.2,
    easing: Easing.inOut(Easing.cubic),
  },
  // 10.65s: Dynamic Dutch tilt + gentle push-in as "dibebani rindu" writes
  {
    frame: 639,
    x: a6.x + 28,
    y: a6.y + 6,
    zoom: 1.02,
    rotateDeg: -4.2,
    easing: Easing.inOut(Easing.quad),
  },
  // 11.45s: Accent tilt holding Polaroid 01 + "rindu" complete
  {
    frame: 687,
    x: a6.x + 48,
    y: a6.y + 24,
    zoom: 1.06,
    rotateDeg: -7.5,
    easing: Easing.out(Easing.quad),
  },
  // 12.05s: Pan down to "Enggak" (burgundy strip)
  {
    frame: 723,
    x: a7.x,
    y: a7.y - 16,
    zoom: 1.04,
    rotateDeg: -1.0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 12.70s: Slide down-right onto "mau" + retro radio peeking bottom-right
  {
    frame: 762,
    x: a7.x + 68,
    y: a7.y + 92,
    zoom: 0.98,
    rotateDeg: 2.6,
    easing: Easing.inOut(Easing.cubic),
  },
  // 13.25s: Pan right-down to "kalau" (circled) + guitar
  {
    frame: 795,
    x: a8.x,
    y: a8.y,
    zoom: 1.02,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 13.72s: Hold on circled "kalau"
  {
    frame: 823,
    x: a8.x + 12,
    y: a8.y + 8,
    zoom: 0.96,
    rotateDeg: 1.5,
    easing: Easing.out(Easing.quad),
  },
  // 14.25s: Pan down onto "Enggak" (burgundy strip)
  {
    frame: 855,
    x: a9.x,
    y: a9.y - 24,
    zoom: 1.04,
    rotateDeg: -2.0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 14.80s: Tilt & nudge right onto "ada" with Vinyl #2 entering right
  {
    frame: 888,
    x: a9.x + 160,
    y: a9.y + 52,
    zoom: 0.98,
    rotateDeg: -10.5,
    easing: Easing.inOut(Easing.cubic),
  },
  // 15.22s: Glide cleanly onto VINYL #2 + torn white "kamu"
  {
    frame: 913,
    x: a10.x,
    y: a10.y,
    zoom: 1.02,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 16.05s: Slight pull-back tilt readying for Stage 3's 5-Polaroid Burst!
  {
    frame: 963,
    x: a10.x,
    y: a10.y,
    zoom: 0.89,
    rotateDeg: -6.5,
    easing: Easing.inOut(Easing.quad),
  },

  /* ---------- STAGE 3: POLAROID STACK BURST & 3D FLIP CASSETTE (16.1s – 23.8s) ---------- */
  // 16.65s: Punch slightly closer as Polaroid 02 & 03 drop onto Vinyl #2
  {
    frame: 999,
    x: a10.x,
    y: a10.y,
    zoom: 0.96,
    rotateDeg: -1.8,
    easing: Easing.out(Easing.cubic),
  },
  // 18.45s: Subtle energetic push-in through Polaroids 04, 05, 06 ("sepuluh")
  {
    frame: 1107,
    x: a10.x,
    y: a10.y,
    zoom: 1.03,
    rotateDeg: 1.5,
    easing: Easing.inOut(Easing.quad),
  },
  // 19.00s: Quick zoom-out reveal showing Burgundy Sleeve #2 peeking immediately LEFT!
  {
    frame: 1140,
    x: a10.x - 165,
    y: a10.y + 10,
    zoom: 0.78,
    rotateDeg: 2.2,
    easing: Easing.inOut(Easing.cubic),
  },
  // 19.42s: Whip-pan LEFT onto Custom Photo Cassette Side A ("Ka-kamu buat candu")
  {
    frame: 1165,
    x: a11.x,
    y: a11.y,
    zoom: 1.04,
    rotateDeg: -2.2,
    easing: Easing.inOut(Easing.exp),
  },
  // 21.12s: Subtle slow tilt & drift during Side A lyrics
  {
    frame: 1267,
    x: a11.x + 8,
    y: a11.y + 4,
    zoom: 1.01,
    rotateDeg: 1.8,
    easing: Easing.inOut(Easing.quad),
  },
  // 21.45s: Mid-flip camera accent (slight pull-back so full 3D cassette flip pops!)
  {
    frame: 1287,
    x: a11.x,
    y: a11.y + 14,
    zoom: 0.95,
    rotateDeg: -1.5,
    easing: Easing.inOut(Easing.quad),
  },
  // 21.85s: Settle onto Side B ("Kamu yang kutunggu") with Photo #8 left
  {
    frame: 1311,
    x: a11.x - 8,
    y: a11.y + 4,
    zoom: 1.03,
    rotateDeg: -3.2,
    easing: Easing.out(Easing.cubic),
  },
  // 23.15s: Gentle hold tilting playfully before panning down
  {
    frame: 1389,
    x: a11.x + 6,
    y: a11.y + 12,
    zoom: 0.98,
    rotateDeg: 4.0,
    easing: Easing.inOut(Easing.quad),
  },
  // 23.62s: Pan straight DOWN off Burgundy Sleeve #2 onto Cream Graph Paper ("Tetap")
  {
    frame: 1417,
    x: a12.x,
    y: a12.y - 30,
    zoom: 1.0,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.exp),
  },

  /* ---------- STAGE 4: WORDPLAY "BERTEMU" & 7-DAY CALENDAR FINALE (23.6s – 30.33s) ---------- */
  // 24.45s: Subtle tilt & gentle settle as "rindu" + double underline complete
  {
    frame: 1467,
    x: a12.x + 20,
    y: a12.y + 18,
    zoom: 1.02,
    rotateDeg: 4.2,
    easing: Easing.inOut(Easing.quad),
  },
  // 25.05s: Slide down-right along curling thread onto burgundy strip "walau"
  {
    frame: 1503,
    x: a13.x - 120,
    y: a13.y + 18,
    zoom: 1.03,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 25.60s: Pan right along horizontal thread onto "terus"
  {
    frame: 1536,
    x: a13.x + 430,
    y: a13.y + 8,
    zoom: 1.04,
    rotateDeg: -1.5,
    easing: Easing.inOut(Easing.cubic),
  },
  // 26.12s: Pan right onto split-merge "ber" + "temu" (leaving "rus" peeking top-left!)
  {
    frame: 1567,
    x: a14.x - 40,
    y: a14.y - 24,
    zoom: 1.02,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 26.85s: Subtle push-in punch as "bertemu" snaps shut & crimson oval circles it!
  {
    frame: 1611,
    x: a14.x,
    y: a14.y,
    zoom: 1.06,
    rotateDeg: 1.2,
    easing: Easing.out(Easing.quad),
  },
  // 27.45s: Glide down-right to "Tu-tujuh"
  {
    frame: 1647,
    x: a15.x - 85,
    y: a15.y - 115,
    zoom: 1.08,
    rotateDeg: -2.6,
    easing: Easing.inOut(Easing.cubic),
  },
  // 28.25s: Zoom out smoothly to frame full hero finale: "Tu-tujuh hari" + Calendar 1-7 + "seminggu"
  {
    frame: 1695,
    x: a15.x,
    y: a15.y + 8,
    zoom: 0.96,
    rotateDeg: 0,
    easing: Easing.inOut(Easing.cubic),
  },
  // 30.33s: Slow serene closing pull-back through day circles 1->7 & fade to black
  {
    frame: 1820,
    x: a15.x,
    y: a15.y + 8,
    zoom: 0.92,
    rotateDeg: 0.6,
    easing: Easing.out(Easing.quad),
  },
];

/* ============================================================================
 * STAGE 1 SCENE MODULE: INTRO BURGUNDY SLEEVE + CASSETTE SIDE A + "TERNYATA AKU"
 * ========================================================================== */
const IntroBurgundyZone: React.FC<{
  frame: number;
  accentColor: string;
}> = ({ frame, accentColor }) => {
  // Don't even render off-screen intro once camera is far into Stage 2 (render speed boost!)
  if (frame > 280) return null;

  const stripOpacity = interpolate(frame, [108, 122], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stripPop = interpolate(frame, [110, 130], [0.92, 1], {
    easing: Easing.out(Easing.back(1.4)),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: 'rotate(-10.5deg)',
        transformOrigin: '0 0',
      }}
    >
      <BurgundySleeve
        x={120}
        y={-270}
        width={1960}
        height={1640}
        rotateDeg={0}
        trackNumber="01"
        accentColor={accentColor}
      />

      {/* Original Nishiro Deck Detail: Blinking REC LED + Dancing Analog VU Meter */}
      <AnalogVuMeter x={-392} y={-402} frame={frame} zIndex={5} />

      <SpinningVinyl
        x={272}
        y={-292}
        size={670}
        frame={frame}
        rpm={10}
        labelColor={accentColor}
        zIndex={2}
      />

      <div
        style={{
          position: 'absolute',
          left: -25 - 760 / 2,
          top: -32 - 472 / 2,
          zIndex: 4,
        }}
      >
        <CassetteC60 side="A" frame={frame} width={760} height={472}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 14,
              marginTop: -12,
            }}
          >
            <WipeText
              text="Aku"
              frame={frame}
              startFrame={-8}
              durationFrames={8}
              variant="serifItalic"
              color={RETRO_PALETTE.inkBlack}
              fontSize={74}
            />
            <WipeText
              text="malu-malu"
              frame={frame}
              startFrame={16}
              durationFrames={64}
              variant="cursive"
              color={accentColor}
              fontSize={78}
            />
          </div>
        </CassetteC60>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 132,
          top: 332,
          opacity: stripOpacity,
          transform: `translate(-50%, -50%) scale(${stripPop})`,
          zIndex: 6,
        }}
      >
        <TornPaperStrip
          variant="burgundy"
          bgColor="#A12031"
          padding="20px 56px"
          rotateDeg={-0.8}
          minWidth={520}
          showTapeTopLeft
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <WipeText
              text="Ternyata"
              frame={frame}
              startFrame={126}
              durationFrames={24}
              variant="serifItalic"
              color={RETRO_PALETTE.creamWhite}
              fontSize={68}
            />
            <WipeText
              text="aku"
              frame={frame}
              startFrame={154}
              durationFrames={22}
              variant="cursive"
              color={RETRO_PALETTE.creamWhite}
              fontSize={74}
            />
          </div>
        </TornPaperStrip>
      </div>
    </div>
  );
};

/* ============================================================================
 * MAIN COMPOSITION: RetroCassetteEdit (1080x1080 Square, 60 FPS)
 * ========================================================================== */
export const RetroCassetteEdit: React.FC<RetroCassetteProps> = ({
  photo1,
  photo2,
  photo3,
  photo4,
  photo5,
  photo6,
  photo7,
  photo8,
  accentColor = RETRO_PALETTE.burgundy,
  paperBg = RETRO_PALETTE.paperBg,
  watermarkTag = '@nishiro.studio',
  audioUrl,
}) => {
  const rawFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Normalize timeline to 60 FPS so 60fps Master & 30fps Web Preview stay 100% audio-locked
  const frame = (rawFrame * 60) / fps;
  const masterFps = 60;

  const cam = evaluateCamera(frame, CAMERA_KEYFRAMES);
  const worldTransform = getWorldCameraTransform(cam, 1080, 1080, frame);

  const audioSrc = audioUrl
    ? audioUrl.startsWith('http') || audioUrl.startsWith('/')
      ? audioUrl
      : staticFile(audioUrl)
    : staticFile('audio/kok-masih-rindu-30s.mp3');

  return (
    <AbsoluteFill
      style={{
        backgroundColor: paperBg,
        overflow: 'hidden',
      }}
    >
      {/* Clean 30.35s extracted audio track */}
      <Audio src={audioSrc} />

      {/* GPU-FAST PARALLAX GRAPH PAPER (Mathematically locked 100% to world coords!) */}
      <ParallaxGraphPaper cam={cam} frame={frame} paperBg={paperBg} />

      {/* UNIFIED 2.5D SCRAPBOOK WORLD DRIVEN BY VIRTUAL CAMERA */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transformOrigin: '0 0',
          transform: worldTransform,
          willChange: 'transform',
          zIndex: 2,
        }}
      >
        {/* Stage 1: Intro Burgundy Sleeve + Cassette C-60 Side A + "Ternyata aku" */}
        <IntroBurgundyZone frame={frame} accentColor={accentColor} />

        {/* Stage 2: Cream Graph Paper Journey, Red Thread & Film Slide 01 (03.3s – 16.1s) */}
        {frame >= 180 && frame <= 1190 && (
          <Stage2GridJourney
            frame={frame}
            fps={masterFps}
            photo1={photo1}
            accentColor={accentColor}
          />
        )}

        {/* Stage 3: 5-Polaroid Rapid Stack Burst & 3D Flipping Cassette (16.1s – 23.7s) */}
        {frame >= 960 && frame <= 1520 && (
          <Stage3SignatureScenes
            frame={frame}
            fps={masterFps}
            photo2={photo2}
            photo3={photo3}
            photo4={photo4}
            photo5={photo5}
            photo6={photo6}
            photo7={photo7}
            photo8={photo8}
            accentColor={accentColor}
          />
        )}

        {/* Stage 4: Wordplay "bertemu" & 7-Day Calendar Finale (23.4s – 30.33s) */}
        {frame >= 1390 && (
          <Stage4Finale frame={frame} fps={masterFps} accentColor={accentColor} />
        )}
      </div>

      {/* Subtle watermark tag (bottom-right) */}
      {watermarkTag && (
        <div
          style={{
            position: 'absolute',
            right: 28,
            bottom: 24,
            fontFamily: monoFont,
            fontSize: 16,
            letterSpacing: '0.08em',
            color:
              frame < 195 || (frame >= 1152 && frame <= 1404)
                ? 'rgba(250, 245, 236, 0.45)'
                : 'rgba(42, 34, 28, 0.36)',
            zIndex: 85,
            pointerEvents: 'none',
          }}
        >
          {watermarkTag}
        </div>
      )}

      {/* Global organic 35mm film grain + warm analog vignette */}
      <FilmGrainVignette frame={frame} />

      {/* Silky cinema Fade-to-Black closing curtain (29.75s -> 30.30s) */}
      {frame >= 1785 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#0B0908',
            opacity: interpolate(frame, [1785, 1816], [0, 1], {
              easing: Easing.inOut(Easing.quad),
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            zIndex: 100,
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
};
