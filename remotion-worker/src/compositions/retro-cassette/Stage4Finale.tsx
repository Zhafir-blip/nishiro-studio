import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import {
  monoFont,
  RETRO_PALETTE,
  serifBoldFont,
  WORLD_ANCHORS,
} from './RetroTheme';
import {
  DoubleUnderline,
  HandDrawnOval,
  MaskingTape,
  MiniFilmCanister,
  MiniWalkmanHeadphones,
  RedThreadPath,
  RubberStampBadge,
  SpinningVinyl,
  TornPaperStrip,
  VintagePostageStamp,
  WipeText,
} from './ScrapbookProps';

interface Stage4Props {
  frame: number;
  fps: number;
  accentColor: string;
}

const WEEK_DAYS = [
  { label: 'SEN', num: '1', isSunday: false },
  { label: 'SEL', num: '2', isSunday: false },
  { label: 'RAB', num: '3', isSunday: false },
  { label: 'KAM', num: '4', isSunday: false },
  { label: 'JUM', num: '5', isSunday: false },
  { label: 'SAB', num: '6', isSunday: false },
  { label: 'MIN', num: '7', isSunday: true },
] as const;

/** Small organic hand-drawn circle drawn swiftly around each calendar day number */
const CalendarDayCircle: React.FC<{
  frame: number;
  startFrame: number;
  color: string;
  seedOffset: number;
}> = ({ frame, startFrame, color, seedOffset }) => {
  const progress = interpolate(frame, [startFrame, startFrame + 12], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (progress <= 0.002) return null;

  const rot = ((seedOffset * 19) % 16) - 8;
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 100 100"
      style={{
        position: 'absolute',
        left: '50%',
        top: '56%',
        transform: `translate(-50%, -50%) rotate(${rot}deg)`,
        overflow: 'visible',
        pointerEvents: 'none',
      }}
    >
      <path
        d="M 54 11 C 79 12 91 29 89 52 C 87 76 68 90 46 88 C 22 86 10 68 12 45 C 14 21 35 11 60 15"
        pathLength={300}
        fill="none"
        stroke={color}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray={300}
        strokeDashoffset={300 * (1 - progress)}
      />
    </svg>
  );
};

/**
 * STAGE 4 (00:23.4 – 00:30.33 | frames 1404 – 1820):
 * 1. "Tetap rindu" + long looping red thread -> "walau" (burgundy strip + vinyl rim) -> "terus"
 * 2. Signature #3 (Visual Wordplay): Two separate paper slips ("ber" & "temu") slide inward
 *    and snap seamlessly together into "bertemu", immediately circled in crimson ink!
 * 3. Signature #4 (7-Day Calendar Finale): "Tu-tujuh hari" + torn-edge calendar strip
 *    (SEN 1 .. MIN 7) where numbers 1 -> 7 get hand-circled in rapid rhythmic succession,
 *    closed by "seminggu", retro radio, and acoustic guitar!
 */
export const Stage4Finale: React.FC<Stage4Props> = ({
  frame,
  fps,
  accentColor,
}) => {
  const pTetap = WORLD_ANCHORS.tetapRindu;
  const pWalau = WORLD_ANCHORS.walauTerus;
  const pBertemu = WORLD_ANCHORS.wordplayBertemu;
  const pCal = WORLD_ANCHORS.calendarFinale;

  const paperPop = (startFrame: number) =>
    spring({
      frame: Math.max(0, frame - startFrame),
      fps,
      config: { damping: 14, stiffness: 220, mass: 0.68 },
    });

  /* ---- WORDPLAY "ber" + "temu" -> "bertemu" SPLIT-MERGE MOTION ---- */
  const berEnter = paperPop(1554);
  const temuEnter = paperPop(1562);

  // Merge progress: frames 1572 -> 1592 (26.20s -> 26.53s)
  const mergeT = interpolate(frame, [1572, 1592], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const berOffsetX = interpolate(mergeT, [0, 1], [-96, 0]);
  const berRot = interpolate(mergeT, [0, 1], [-8.5, 0]);
  const temuOffsetX = interpolate(mergeT, [0, 1], [108, 0]);
  const temuRot = interpolate(mergeT, [0, 1], [5.5, 0]);

  // Tactile impact micro-bounce right when "ber" & "temu" collide at frame 1590!
  const snapPulse =
    frame >= 1588
      ? 1 +
        Math.sin(
          interpolate(frame, [1588, 1604], [0, Math.PI], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        ) *
          0.048
      : 1;

  // Center split seam softens once joined
  const seamOpacity = interpolate(mergeT, [0.85, 1], [0.22, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Original Nishiro Innovation: Masking Tape SLAPS down across the "ber|temu" seam right on impact!
  const tapeSlapSpring = spring({
    frame: Math.max(0, frame - 1588),
    fps,
    config: { damping: 12, stiffness: 280, mass: 0.55 },
  });
  const tapeSlapScale = interpolate(tapeSlapSpring, [0, 1], [1.75, 1]);
  const tapeSlapOpacity = interpolate(frame, [1588, 1592], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Hand-drawn crimson heart doodle popping beside Sunday "7"
  const heartDraw = interpolate(frame, [1766, 1782], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  /* ---- 7-DAY CALENDAR STRIP ENTRANCE (frames 1666 -> 1694) ---- */
  const calSpring = spring({
    frame: Math.max(0, frame - 1666),
    fps,
    config: { damping: 14, stiffness: 185, mass: 0.78 },
  });
  const calY = interpolate(calSpring, [0, 1], [115, 0]);
  const calOpacity = interpolate(frame, [1666, 1676], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tornCalendarClip =
    'polygon(0.5% 4%, 7% 1.2%, 17% 3%, 29% 0.8%, 43% 2.6%, 58% 0.9%, 73% 2.8%, 87% 1%, 99.4% 3%, 99.8% 18%, 99.1% 38%, 99.9% 58%, 99.2% 79%, 99.6% 97%, 90% 99.2%, 75% 97.2%, 60% 99.3%, 44% 97.4%, 28% 99.2%, 14% 97.3%, 0.8% 98.8%, 0.2% 80%, 0.9% 60%, 0.1% 40%, 0.8% 20%)';

  return (
    <>
      {/* ====================================================================
       * CONTINUOUS RED THREADS (Stage 4: Tetap rindu -> walau -> terus -> Tu-tujuh)
       * ================================================================== */}
      {/* Thread S4-1: Long curling ribbon under "rindu" gliding down-right into "walau" */}
      <RedThreadPath
        x={pTetap.x - 190}
        y={pTetap.y + 112}
        d="M 0 10 C 125 -35 280 -10 385 62 C 490 134 550 220 675 215 C 742 212 758 164 720 158 C 688 153 684 202 748 228 C 845 268 955 260 1070 250"
        pathLength={1450}
        frame={frame}
        startFrame={1445}
        durationFrames={72}
        color={accentColor}
      />

      {/* Thread S4-2: Horizontal flowing thread from "walau" across over "terus" */}
      <RedThreadPath
        x={pWalau.x + 115}
        y={pWalau.y - 36}
        d="M 0 36 C 125 4 235 -42 365 -28 C 495 -14 605 -70 760 -42 C 840 -26 910 -12 970 10"
        pathLength={1100}
        frame={frame}
        startFrame={1506}
        durationFrames={54}
        color={accentColor}
      />

      {/* Thread S4-3: Graceful swoop guiding from "bertemu" down-right into "Tu-tujuh hari" */}
      <RedThreadPath
        x={pBertemu.x + 150}
        y={pBertemu.y + 165}
        d="M 0 0 C 120 115 170 255 310 330 C 425 390 545 315 655 375 C 725 412 770 465 732 495 C 702 518 672 478 708 452 C 755 418 855 452 930 495"
        pathLength={1350}
        frame={frame}
        startFrame={1612}
        durationFrames={68}
        color={accentColor}
      />

      {/* ====================================================================
       * BEAT 1 (23.40s – 24.85s): "Tetap rindu" + 90s Orange-Foam Headphones
       * ================================================================== */}
      <div style={{ position: 'absolute', left: pTetap.x, top: pTetap.y, zIndex: 6 }}>
        <MiniWalkmanHeadphones
          x={-395}
          y={95}
          scale={1.08}
          rotateDeg={-18}
          frame={frame}
          swayAmp={3.8}
          zIndex={5}
        />

        <div
          style={{
            position: 'absolute',
            left: 0,
            top: -84,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <WipeText
            text="Tetap"
            frame={frame}
            startFrame={1404}
            durationFrames={22}
            variant="serifItalic"
            color={RETRO_PALETTE.inkBlack}
            fontSize={126}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: 16,
            top: 90,
            transform: 'translate(-50%, -50%) rotate(-3deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <WipeText
            text="rindu"
            frame={frame}
            startFrame={1428}
            durationFrames={26}
            variant="cursive"
            color={accentColor}
            fontSize={174}
          />
          <DoubleUnderline
            width={385}
            frame={frame}
            startFrame={1446}
            durationFrames={20}
            color={accentColor}
            style={{ marginTop: -16 }}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 2 (24.80s – 25.95s): "walau" (Burgundy Strip + Vinyl) -> "terus"
       * ================================================================== */}
      <div style={{ position: 'absolute', left: pWalau.x, top: pWalau.y, zIndex: 6 }}>
        {/* Vinyl rim peeking strongly from below "walau" */}
        <SpinningVinyl
          x={-110}
          y={455}
          size={650}
          frame={frame}
          rpm={9}
          labelColor={accentColor}
          zIndex={1}
        />

        {/* Torn Burgundy Strip: "walau" */}
        {frame >= 1480 && (
          <div
            style={{
              position: 'absolute',
              left: -135,
              top: -8,
              transform: `translate(-50%, -50%) scale(${paperPop(1482)})`,
              zIndex: 5,
            }}
          >
            <TornPaperStrip
              variant="burgundy"
              bgColor={accentColor}
              padding="20px 62px"
              rotateDeg={-1.5}
              minWidth={390}
            >
              <WipeText
                text="walau"
                frame={frame}
                startFrame={1486}
                durationFrames={22}
                variant="cursive"
                color={RETRO_PALETTE.creamWhite}
                fontSize={114}
              />
            </TornPaperStrip>
          </div>
        )}

        {/* "terus" positioned right of "walau" so camera pans smoothly across */}
        <div
          style={{
            position: 'absolute',
            left: 465,
            top: 8,
            transform: 'translate(-50%, -50%) rotate(-1.5deg)',
            zIndex: 5,
          }}
        >
          <WipeText
            text="terus"
            frame={frame}
            startFrame={1520}
            durationFrames={26}
            variant="serifItalic"
            color={RETRO_PALETTE.inkBlack}
            fontSize={158}
          />
        </div>

        {/* Original Nishiro Prop: 35mm Film Canister peeking top-right between "terus" & "bertemu" */}
        <MiniFilmCanister
          x={820}
          y={-355}
          scale={1.02}
          rotateDeg={12}
          frame={frame}
          zIndex={5}
        />
      </div>

      {/* ====================================================================
       * BEAT 3 (25.95s – 27.15s): SIGNATURE #3 — WORDPLAY "ber" + "temu" + TAPE SLAP!
       * Two torn paper halves slide inward, SNAP shut, and get TAPED together!
       * ================================================================== */}
      <div
        style={{
          position: 'absolute',
          left: pBertemu.x,
          top: pBertemu.y,
          zIndex: 8,
        }}
      >
        {frame >= 1552 && (
          <div
            style={{
              position: 'relative',
              transform: `translate(-50%, -50%) scale(${snapPulse})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* LEFT PAPER SLIP: "ber" (serrated right torn edge!) */}
            <div
              style={{
                backgroundColor: RETRO_PALETTE.creamWhite,
                backgroundImage:
                  'linear-gradient(145deg, rgba(255,255,255,0.6) 0%, rgba(224,212,188,0.22) 100%)',
                padding: '32px 4px 32px 58px',
                borderRadius: '4px 0 0 4px',
                boxShadow:
                  '0 14px 28px rgba(32, 18, 12, 0.20), inset 0 0 0 1px rgba(130,114,92,0.12)',
                transform: `translateX(${berOffsetX}px) rotate(${berRot}deg) scale(${berEnter})`,
                transformOrigin: 'right center',
                borderRight: `2px dashed rgba(110, 95, 76, ${seamOpacity})`,
              }}
            >
              <span
                style={{
                  fontFamily: serifBoldFont,
                  fontWeight: 900,
                  fontSize: 98,
                  lineHeight: 1,
                  color: accentColor,
                  letterSpacing: '-0.02em',
                  display: 'inline-block',
                  paddingRight: 2,
                }}
              >
                ber
              </span>
            </div>

            {/* RIGHT PAPER SLIP: "temu" */}
            {frame >= 1560 && (
              <div
                style={{
                  backgroundColor: RETRO_PALETTE.creamWhite,
                  backgroundImage:
                    'linear-gradient(145deg, rgba(255,255,255,0.5) 0%, rgba(224,212,188,0.24) 100%)',
                  padding: '32px 58px 32px 2px',
                  borderRadius: '0 4px 4px 0',
                  boxShadow:
                    '0 14px 28px rgba(32, 18, 12, 0.20), inset 0 0 0 1px rgba(130,114,92,0.12)',
                  transform: `translateX(${temuOffsetX}px) rotate(${temuRot}deg) scale(${temuEnter})`,
                  transformOrigin: 'left center',
                }}
              >
                <span
                  style={{
                    fontFamily: serifBoldFont,
                    fontWeight: 900,
                    fontSize: 98,
                    lineHeight: 1,
                    color: accentColor,
                    letterSpacing: '-0.02em',
                    display: 'inline-block',
                    paddingLeft: 1,
                  }}
                >
                  temu
                </span>
              </div>
            )}

            {/* ORIGINAL NISHIRO INNOVATION: Masking tape SLAPS down across the "ber|temu" seam! */}
            {frame >= 1588 && (
              <div
                style={{
                  position: 'absolute',
                  left: '43.5%',
                  top: 12,
                  opacity: tapeSlapOpacity * 0.86,
                  transform: `translate(-50%, 0) scale(${tapeSlapScale})`,
                  zIndex: 12,
                }}
              >
                <MaskingTape width={116} height={36} rotateDeg={-82} />
              </div>
            )}

            {/* Crimson Hand-Drawn Oval snaps around the taped-together word "bertemu"! */}
            <HandDrawnOval
              width={570}
              height={196}
              frame={frame}
              startFrame={1594}
              durationFrames={20}
              color={accentColor}
              strokeWidth={5.5}
              rotateDeg={-1.8}
            />
          </div>
        )}
      </div>

      {/* ====================================================================
       * BEAT 4 (27.15s – 30.33s): SIGNATURE #4 — 7-DAY CALENDAR STRIP FINALE
       * "Tu-tujuh hari" + SEN 1..MIN 7 rapid circling + Red Heart + "FULL WEEK" Stamp
       * ================================================================== */}
      <div style={{ position: 'absolute', left: pCal.x, top: pCal.y, zIndex: 8 }}>
        {/* Original Finale Framing Props: 35mm Film Canister Top-Right + Walkman Headphones Bottom-Left + Stamp */}
        <MiniFilmCanister
          x={322}
          y={-315}
          scale={1.0}
          rotateDeg={10}
          frame={frame}
          zIndex={6}
        />

        <MiniWalkmanHeadphones
          x={-312}
          y={254}
          scale={1.06}
          rotateDeg={-20}
          frame={frame}
          swayAmp={3.2}
          zIndex={6}
        />

        <VintagePostageStamp
          x={-392}
          y={-278}
          rotateDeg={-12}
          scale={0.86}
          accentColor={accentColor}
          label="7/7"
          zIndex={5}
        />

        {/* Delicate left ink swirl beside calendar */}
        <RedThreadPath
          x={-515}
          y={-28}
          d="M 0 115 C 32 45 78 18 112 28"
          pathLength={160}
          frame={frame}
          startFrame={1680}
          durationFrames={24}
          color={accentColor}
          strokeWidth={4}
        />

        {/* Top Headline: "Tu-tujuh hari" */}
        <div
          style={{
            position: 'absolute',
            left: -68,
            top: -178,
            transform: 'translate(-50%, -50%) rotate(-3.5deg)',
            display: 'flex',
            alignItems: 'baseline',
            whiteSpace: 'nowrap',
          }}
        >
          <WipeText
            text="Tu-"
            frame={frame}
            startFrame={1630}
            durationFrames={14}
            variant="serifItalic"
            color={RETRO_PALETTE.inkBlack}
            fontSize={94}
            style={{ paddingRight: 1 }}
          />
          <WipeText
            text="tujuh"
            frame={frame}
            startFrame={1644}
            durationFrames={20}
            variant="cursive"
            color={accentColor}
            fontSize={106}
            style={{ paddingLeft: 0, paddingRight: 18 }}
          />
          <WipeText
            text="hari"
            frame={frame}
            startFrame={1666}
            durationFrames={18}
            variant="serifItalic"
            color={RETRO_PALETTE.inkBlack}
            fontSize={94}
          />
        </div>

        {/* HERO TORN PAPER CALENDAR STRIP: SEN 1 .. MIN 7 */}
        {frame >= 1664 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 6,
              opacity: calOpacity,
              transform: `translate(-50%, -50%) translateY(${calY}px) rotate(-1.2deg)`,
              filter: 'drop-shadow(0 18px 34px rgba(32, 18, 12, 0.24))',
              zIndex: 7,
            }}
          >
            <div
              style={{
                width: 830,
                height: 162,
                backgroundColor: RETRO_PALETTE.creamWhite,
                backgroundImage:
                  'linear-gradient(160deg, rgba(255,255,255,0.65) 0%, rgba(226,214,192,0.22) 100%)',
                clipPath: tornCalendarClip,
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                padding: '18px 22px',
                alignItems: 'center',
              }}
            >
              {WEEK_DAYS.map((day, idx) => (
                <div
                  key={day.label}
                  style={{
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRight:
                      idx < 6 ? '1.5px solid rgba(138, 121, 95, 0.18)' : 'none',
                  }}
                >
                  {/* Day name: SEN / SEL / RAB / KAM / JUM / SAB / MIN */}
                  <span
                    style={{
                      fontFamily: monoFont,
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      color: day.isSunday
                        ? accentColor
                        : 'rgba(62, 54, 46, 0.56)',
                      marginBottom: 8,
                    }}
                  >
                    {day.label}
                  </span>

                  {/* Day number: 1..7 */}
                  <span
                    style={{
                      fontFamily: serifBoldFont,
                      fontWeight: 900,
                      fontSize: 56,
                      lineHeight: 1,
                      color: day.isSunday ? accentColor : RETRO_PALETTE.inkBlack,
                    }}
                  >
                    {day.num}
                  </span>

                  {/* Sequential rapid hand-drawn circle (1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7) */}
                  <CalendarDayCircle
                    frame={frame}
                    startFrame={1686 + idx * 12}
                    color={day.isSunday ? accentColor : '#2B2623'}
                    seedOffset={idx + 1}
                  />

                  {/* Tiny hand-drawn crimson heart popping beside Sunday 7! */}
                  {day.isSunday && heartDraw > 0.01 && (
                    <svg
                      width="34"
                      height="32"
                      viewBox="0 0 34 32"
                      style={{
                        position: 'absolute',
                        right: -12,
                        top: -6,
                        transform: 'rotate(16deg)',
                        overflow: 'visible',
                      }}
                    >
                      <path
                        d="M 17 27 C 10 21 3 15 4 9 C 5 4 11 3 17 9 C 23 3 29 4 30 9 C 31 15 24 21 17 27 Z"
                        pathLength={120}
                        fill="none"
                        stroke={accentColor}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={120}
                        strokeDashoffset={120 * (1 - heartDraw)}
                      />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Closing cursive word: "seminggu" */}
        <div
          style={{
            position: 'absolute',
            left: 32,
            top: 204,
            transform: 'translate(-50%, -50%) rotate(-2deg)',
          }}
        >
          <WipeText
            text="seminggu"
            frame={frame}
            startFrame={1696}
            durationFrames={34}
            variant="cursive"
            color={accentColor}
            fontSize={128}
          />
        </div>

        {/* Original Closing Rubber Stamp: "FULL WEEK • SIDE B" */}
        <RubberStampBadge
          text="FULL WEEK"
          subtext="SIDE B • END"
          frame={frame}
          startFrame={1756}
          fps={fps}
          rotateDeg={-10}
          color={accentColor}
          scale={0.72}
          style={{
            position: 'absolute',
            left: 245,
            top: 292,
            zIndex: 9,
          }}
        />
      </div>
    </>
  );
};
