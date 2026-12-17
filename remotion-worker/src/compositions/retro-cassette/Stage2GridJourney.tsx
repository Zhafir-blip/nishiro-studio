import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import { RETRO_PALETTE, WORLD_ANCHORS } from './RetroTheme';
import {
  DoubleUnderline,
  FilmSlideCard,
  HandDrawnOval,
  MiniFilmCanister,
  MiniWalkmanHeadphones,
  RedThreadPath,
  SpinningVinyl,
  TornPaperStrip,
  VintagePostageStamp,
  WipeText,
} from './ScrapbookProps';

interface Stage2Props {
  frame: number;
  fps: number;
  photo1: string;
  accentColor: string;
}

/**
 * STAGE 2 (00:03.3 – 00:16.1 | frames 198 – 966):
 * Complete Cream Graph Paper journey following the continuous crimson thread:
 * 1. "Aduh enggak mau" (beat drop!)
 * 2. "jauh" (circled) -> "Jauh dari" -> Vinyl #1 "kamu"
 * 3. "Aduh enggak kuat" -> Polaroid 01 + "Aku dibebani rindu"
 * 4. Zig-zag "Enggak mau" -> "kalau" (circled) -> "Enggak ada" -> Vinyl #2 "kamu"
 */
export const Stage2GridJourney: React.FC<Stage2Props> = ({
  frame,
  fps,
  photo1,
  accentColor,
}) => {
  // Helper for snappy tactile paper pop-in
  const paperPop = (startFrame: number) =>
    spring({
      frame: Math.max(0, frame - startFrame),
      fps,
      config: { damping: 14, stiffness: 210, mass: 0.7 },
    });

  // Softly fade out "Enggak ada" once Stage 3 starts so whip-pan left to 2nd sleeve stays clean
  const enggakAdaFadeOut = interpolate(frame, [955, 985], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Polaroid 01 slide/pop entrance + playhead sweep
  const polaroid01In = paperPop(536);
  const polaroid01Playhead = interpolate(frame, [555, 705], [0.15, 0.88], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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

  return (
    <>
      {/* ====================================================================
       * CONTINUOUS RED THREAD NETWORK (Draws smoothly ahead of camera pans!)
       * ================================================================== */}
      {/* Thread 0: Left starter curve into "Aduh" */}
      <RedThreadPath
        x={a1.x - 580}
        y={a1.y - 60}
        d="M 10 95 Q 95 48 188 76"
        pathLength={240}
        frame={frame}
        startFrame={194}
        durationFrames={26}
        color={accentColor}
      />

      {/* Thread 1: Graceful loop-de-loop from under "mau" -> across to "jauh" -> up to "Jauh dari" */}
      <RedThreadPath
        x={a1.x + 85}
        y={a1.y + 345}
        d="M 0 18 C 110 -32 205 -12 295 45 C 385 102 490 100 515 48 C 530 14 492 2 474 30 C 456 60 515 110 660 85 C 835 55 955 95 1045 62 C 1108 38 1130 -14 1094 -20 C 1062 -25 1058 28 1132 52 C 1255 90 1425 42 1620 -18"
        pathLength={2050}
        frame={frame}
        startFrame={268}
        durationFrames={105}
        color={accentColor}
      />

      {/* Thread 2: Flowing curve from Vinyl #1 down into "Aduh enggak kuat" */}
      <RedThreadPath
        x={a4.x + 120}
        y={a4.y + 305}
        d="M 0 0 C 120 120 140 250 18 335 C -95 415 -40 505 85 485"
        pathLength={820}
        frame={frame}
        startFrame={446}
        durationFrames={44}
        color={accentColor}
      />

      {/* Thread 3: Arching thread above Polaroid 01 + loop below down into "Enggak mau" */}
      <RedThreadPath
        x={a6.x - 420}
        y={a6.y - 340}
        d="M 0 110 C 145 -35 285 -60 325 22 C 345 62 300 72 288 40 C 276 8 360 -42 540 16 C 680 62 810 42 885 -18"
        pathLength={1150}
        frame={frame}
        startFrame={550}
        durationFrames={75}
        color={accentColor}
      />
      <RedThreadPath
        x={a6.x + 160}
        y={a6.y + 220}
        d="M 0 0 C 110 68 180 185 82 265 C -15 345 -180 390 -240 495 C -275 556 -225 602 -185 575 C -155 554 -175 516 -208 540 C -250 572 -180 680 -60 725"
        pathLength={1250}
        frame={frame}
        startFrame={675}
        durationFrames={68}
        color={accentColor}
      />

      {/* Thread 4: Sweeping loop from "Enggak mau" -> "kalau" -> down to "Enggak ada" */}
      <RedThreadPath
        x={a7.x - 180}
        y={a7.y + 245}
        d="M 0 85 C 120 10 220 -25 275 45 C 310 90 278 130 245 106 C 218 86 248 40 335 72 C 470 122 655 190 835 190 C 980 190 1110 240 1185 215"
        pathLength={1500}
        frame={frame}
        startFrame={738}
        durationFrames={78}
        color={accentColor}
      />
      <RedThreadPath
        x={a8.x + 15}
        y={a8.y + 180}
        d="M -210 25 C -80 -20 90 55 210 120 C 310 175 345 275 235 330 C 130 385 -40 420 -180 485"
        pathLength={1050}
        frame={frame}
        startFrame={806}
        durationFrames={56}
        color={accentColor}
      />

      {/* ====================================================================
       * BEAT 1 (03.30s – 04.95s): "Aduh / enggak / mau"
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a1.x, top: a1.y }}>
        {/* Original Nishiro Prop: 90s Walkman Orange-Foam Headphones peeking top-right */}
        <MiniWalkmanHeadphones
          x={375}
          y={-340}
          scale={1.18}
          rotateDeg={20}
          frame={frame}
          swayAmp={3.5}
          zIndex={5}
        />

        {/* "Aduh" — bold crimson serif punch right on beat drop */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: -32,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <WipeText
            text="Aduh"
            frame={frame}
            startFrame={198}
            durationFrames={14}
            variant="serifBold"
            color={accentColor}
            fontSize={164}
            letterSpacing="-0.03em"
          />
        </div>

        {/* Torn burgundy strip "enggak" popping in tilted slightly */}
        {frame >= 220 && (
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: 126,
              transform: `translate(-50%, -50%) scale(${paperPop(222)})`,
            }}
          >
            <TornPaperStrip
              variant="burgundy"
              bgColor={accentColor}
              padding="18px 54px"
              rotateDeg={-3.6}
              minWidth={410}
            >
              <WipeText
                text="enggak"
                frame={frame}
                startFrame={224}
                durationFrames={18}
                variant="serifItalic"
                color={RETRO_PALETTE.creamWhite}
                fontSize={92}
              />
            </TornPaperStrip>
          </div>
        )}

        {/* "mau" — bold black cursive + double crimson underline */}
        <div
          style={{
            position: 'absolute',
            left: 124,
            top: 282,
            transform: 'translate(-50%, -50%) rotate(-4deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <WipeText
            text="mau"
            frame={frame}
            startFrame={254}
            durationFrames={20}
            variant="cursive"
            color={RETRO_PALETTE.inkBlack}
            fontSize={132}
          />
          <DoubleUnderline
            width={215}
            frame={frame}
            startFrame={272}
            durationFrames={18}
            color={accentColor}
            style={{ marginTop: -12 }}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 2 (04.95s – 05.85s): "jauh" circled by Hand-Drawn Crimson Oval
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a2.x, top: a2.y }}>
        <div
          style={{
            position: 'relative',
            transform: 'translate(-50%, -50%)',
            display: 'inline-block',
            padding: '28px 66px',
          }}
        >
          <WipeText
            text="jauh"
            frame={frame}
            startFrame={300}
            durationFrames={20}
            variant="cursive"
            color={accentColor}
            fontSize={164}
          />
          <HandDrawnOval
            width={480}
            height={224}
            frame={frame}
            startFrame={316}
            durationFrames={22}
            color={accentColor}
            strokeWidth={6}
            rotateDeg={-3.5}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 3 (05.80s – 06.75s): "Jauh dari" + Vintage 35mm Film Canister
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a3.x, top: a3.y }}>
        <MiniFilmCanister
          x={-165}
          y={-225}
          scale={0.86}
          rotateDeg={-16}
          frame={frame}
          zIndex={4}
        />

        {/* "Jauh" — bold black serif with offset shadow */}
        <div
          style={{
            position: 'absolute',
            left: -35,
            top: -28,
            transform: 'translate(-50%, -50%) rotate(-7deg)',
          }}
        >
          <WipeText
            text="Jauh"
            frame={frame}
            startFrame={350}
            durationFrames={20}
            variant="serifBold"
            color={RETRO_PALETTE.inkBlack}
            fontSize={142}
            offsetShadow
          />
        </div>

        {/* "dari" — classic dark serif italic */}
        <div
          style={{
            position: 'absolute',
            left: 95,
            top: 96,
            transform: 'translate(-50%, -50%) rotate(-4deg)',
          }}
        >
          <WipeText
            text="dari"
            frame={frame}
            startFrame={374}
            durationFrames={18}
            variant="serifItalic"
            color={RETRO_PALETTE.inkSoft}
            fontSize={96}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 4 (06.70s – 07.80s): VINYL #1 + Torn White Paper "kamu" + Tape
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a4.x, top: a4.y }}>
        <SpinningVinyl
          x={0}
          y={0}
          size={740}
          frame={frame}
          rpm={10}
          labelColor={accentColor}
          zIndex={2}
        />

        {frame >= 394 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 8,
              transform: `translate(-50%, -50%) scale(${paperPop(396)})`,
              zIndex: 5,
            }}
          >
            <TornPaperStrip
              variant="cream"
              padding="28px 82px 24px"
              rotateDeg={3.5}
              minWidth={560}
              showTapeTopRight
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <WipeText
                  text="kamu"
                  frame={frame}
                  startFrame={404}
                  durationFrames={22}
                  variant="cursive"
                  color={accentColor}
                  fontSize={154}
                />
                <DoubleUnderline
                  width={340}
                  frame={frame}
                  startFrame={420}
                  durationFrames={18}
                  color={accentColor}
                  style={{ marginTop: -14 }}
                />
              </div>
            </TornPaperStrip>
          </div>
        )}
      </div>

      {/* ====================================================================
       * BEAT 5 (07.80s – 09.30s): "Aduh / enggak / kuat"
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a5.x, top: a5.y }}>
        {frame >= 468 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: -125,
              transform: `translate(-50%, -50%) scale(${paperPop(470)})`,
            }}
          >
            <TornPaperStrip
              variant="burgundy"
              bgColor={accentColor}
              padding="20px 64px"
              rotateDeg={-3}
              minWidth={450}
            >
              <WipeText
                text="Aduh"
                frame={frame}
                startFrame={472}
                durationFrames={18}
                variant="serifItalic"
                color={RETRO_PALETTE.creamWhite}
                fontSize={134}
              />
            </TornPaperStrip>
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: 10,
            top: 48,
            transform: 'translate(-50%, -50%) rotate(-4deg)',
          }}
        >
          <WipeText
            text="enggak"
            frame={frame}
            startFrame={498}
            durationFrames={20}
            variant="serifBold"
            color={RETRO_PALETTE.inkBlack}
            fontSize={112}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: 30,
            top: 185,
            transform: 'translate(-50%, -50%) rotate(-3deg)',
          }}
        >
          <WipeText
            text="kuat"
            frame={frame}
            startFrame={522}
            durationFrames={20}
            variant="cursive"
            color={accentColor}
            fontSize={122}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 6 (09.30s – 11.80s): POLAROID 01 + "Aku dibebani rindu"
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a6.x, top: a6.y }}>
        {/* Decorative framing Vinyls at opposite corners */}
        <SpinningVinyl
          x={430}
          y={-410}
          size={560}
          frame={frame}
          rpm={8}
          labelColor={accentColor}
          zIndex={1}
        />
        <SpinningVinyl
          x={-515}
          y={415}
          size={540}
          frame={frame}
          rpm={-8}
          labelColor={accentColor}
          zIndex={1}
        />

        {/* Original Nishiro Prop: 35mm Film Canister layered cleanly above bottom-left vinyl */}
        <MiniFilmCanister
          x={-205}
          y={368}
          scale={0.96}
          rotateDeg={-18}
          frame={frame}
          zIndex={6}
        />

        {/* Vintage Postage Stamp tucked subtly bottom-right of "rindu" */}
        <VintagePostageStamp
          x={372}
          y={312}
          rotateDeg={11}
          scale={0.86}
          accentColor={accentColor}
          label="35MM"
          zIndex={4}
        />

        {/* PHOTO #1: ORIGINAL 35MM FILM SLIDE MOUNT + METALLIC PAPERCLIP */}
        {frame >= 530 && (
          <div
            style={{
              position: 'absolute',
              left: -215,
              top: -12,
              transform: `translate(-50%, -50%) scale(${polaroid01In})`,
              zIndex: 5,
            }}
          >
            <FilmSlideCard
              photoSrc={photo1}
              indexLabel="35A"
              filmStock="PORTRA 400"
              playheadProgress={polaroid01Playhead}
              width={445}
              rotateDeg={-5.5}
              accentColor={accentColor}
            />
          </div>
        )}

        {/* Right Lyric Stack: "Aku" (burgundy strip) / "dibebani" / "rindu" */}
        <div
          style={{
            position: 'absolute',
            left: 230,
            top: -12,
            transform: 'translate(-50%, -50%) rotate(4deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            zIndex: 6,
          }}
        >
          {frame >= 558 && (
            <div style={{ transform: `scale(${paperPop(560)})` }}>
              <TornPaperStrip
                variant="burgundy"
                bgColor={accentColor}
                padding="12px 44px"
                rotateDeg={2.5}
                minWidth={210}
              >
                <WipeText
                  text="Aku"
                  frame={frame}
                  startFrame={564}
                  durationFrames={18}
                  variant="serifItalic"
                  color={RETRO_PALETTE.creamWhite}
                  fontSize={78}
                />
              </TornPaperStrip>
            </div>
          )}

          <WipeText
            text="dibebani"
            frame={frame}
            startFrame={598}
            durationFrames={28}
            variant="serifBold"
            color={RETRO_PALETTE.inkBlack}
            fontSize={82}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginTop: -8,
            }}
          >
            <WipeText
              text="rindu"
              frame={frame}
              startFrame={648}
              durationFrames={26}
              variant="cursive"
              color={accentColor}
              fontSize={120}
            />
            <DoubleUnderline
              width={255}
              frame={frame}
              startFrame={668}
              durationFrames={20}
              color={accentColor}
              style={{ marginTop: -12 }}
            />
          </div>
        </div>
      </div>

      {/* ====================================================================
       * BEAT 7 (11.80s – 13.00s): "Enggak mau" + Mini Retro Radio Peek
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a7.x, top: a7.y }}>
        {frame >= 710 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: -54,
              transform: `translate(-50%, -50%) scale(${paperPop(712)})`,
            }}
          >
            <TornPaperStrip
              variant="burgundy"
              bgColor={accentColor}
              padding="20px 58px"
              rotateDeg={-1.8}
              minWidth={475}
            >
              <WipeText
                text="Enggak"
                frame={frame}
                startFrame={714}
                durationFrames={20}
                variant="serifItalic"
                color={RETRO_PALETTE.creamWhite}
                fontSize={114}
              />
            </TornPaperStrip>
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: -95,
            top: 124,
            transform: 'translate(-50%, -50%) rotate(-5deg)',
          }}
        >
          <WipeText
            text="mau"
            frame={frame}
            startFrame={742}
            durationFrames={22}
            variant="serifBold"
            color={RETRO_PALETTE.inkBlack}
            fontSize={132}
            offsetShadow
          />
        </div>

        {/* Original Nishiro Prop: 35mm Film Canister peeking lower-right (no collision) */}
        <MiniFilmCanister
          x={255}
          y={362}
          scale={1.06}
          rotateDeg={-14}
          frame={frame}
          zIndex={5}
        />
      </div>

      {/* ====================================================================
       * BEAT 8 (13.00s – 14.00s): "kalau" circled + Walkman Headphones + Vinyl Edge
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a8.x, top: a8.y }}>
        {/* Decorative top vinyl rim peeking into frame */}
        <SpinningVinyl
          x={18}
          y={-575}
          size={560}
          frame={frame}
          rpm={9}
          labelColor={accentColor}
          zIndex={1}
        />

        {/* 90s Orange-Foam Walkman Headphones flanking upper-left of "kalau" */}
        <MiniWalkmanHeadphones
          x={-355}
          y={-125}
          scale={0.98}
          rotateDeg={-22}
          frame={frame}
          swayAmp={3.8}
          zIndex={4}
        />

        <div
          style={{
            position: 'relative',
            transform: 'translate(-50%, -50%) rotate(-2deg)',
            display: 'inline-block',
            padding: '28px 72px',
          }}
        >
          <WipeText
            text="kalau"
            frame={frame}
            startFrame={782}
            durationFrames={20}
            variant="cursive"
            color={accentColor}
            fontSize={158}
          />
          <HandDrawnOval
            width={510}
            height={224}
            frame={frame}
            startFrame={798}
            durationFrames={22}
            color={accentColor}
            strokeWidth={6}
            rotateDeg={-3}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 9 (14.00s – 15.05s): "Enggak ada"
       * ================================================================== */}
      <div
        style={{
          position: 'absolute',
          left: a9.x,
          top: a9.y,
          opacity: enggakAdaFadeOut,
        }}
      >
        {frame >= 840 && (
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: -54,
              transform: `translate(-50%, -50%) scale(${paperPop(842)})`,
            }}
          >
            <TornPaperStrip
              variant="burgundy"
              bgColor={accentColor}
              padding="20px 56px"
              rotateDeg={-4.5}
              minWidth={450}
            >
              <WipeText
                text="Enggak"
                frame={frame}
                startFrame={844}
                durationFrames={20}
                variant="serifItalic"
                color={RETRO_PALETTE.creamWhite}
                fontSize={112}
              />
            </TornPaperStrip>
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: -40,
            top: 124,
            transform: 'translate(-50%, -50%) rotate(-5deg)',
          }}
        >
          <WipeText
            text="ada"
            frame={frame}
            startFrame={870}
            durationFrames={20}
            variant="serifItalic"
            color={RETRO_PALETTE.inkBlack}
            fontSize={106}
          />
        </div>
      </div>

      {/* ====================================================================
       * BEAT 10 (15.00s – 16.20s): VINYL #2 + Torn White Paper "kamu"
       * (Serves as landing platform for Stage 3's 5-Polaroid Rapid Burst!)
       * ================================================================== */}
      <div style={{ position: 'absolute', left: a10.x, top: a10.y }}>
        <SpinningVinyl
          x={0}
          y={0}
          size={780}
          frame={frame}
          rpm={10}
          labelColor={accentColor}
          zIndex={2}
        />

        {frame >= 896 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 6,
              transform: `translate(-50%, -50%) scale(${paperPop(898)})`,
              zIndex: 5,
            }}
          >
            <TornPaperStrip
              variant="cream"
              padding="28px 86px 24px"
              rotateDeg={3.2}
              minWidth={575}
              showTapeTopRight
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <WipeText
                  text="kamu"
                  frame={frame}
                  startFrame={902}
                  durationFrames={22}
                  variant="cursive"
                  color={accentColor}
                  fontSize={158}
                />
                <DoubleUnderline
                  width={345}
                  frame={frame}
                  startFrame={918}
                  durationFrames={18}
                  color={accentColor}
                  style={{ marginTop: -14 }}
                />
              </div>
            </TornPaperStrip>
          </div>
        )}
      </div>
    </>
  );
};
