import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import { RETRO_PALETTE, WORLD_ANCHORS } from './RetroTheme';
import {
  BurgundySleeve,
  CassetteC60,
  MiniFilmCanister,
  PolaroidCard,
  RubberStampBadge,
  SpinningVinyl,
  WipeText,
} from './ScrapbookProps';

interface Stage3Props {
  frame: number;
  fps: number;
  photo2: string;
  photo3: string;
  photo4: string;
  photo5: string;
  photo6: string;
  photo7: string;
  photo8: string;
  accentColor: string;
}

/**
 * STAGE 3 (00:16.1 – 00:23.6 | frames 966 – 1416):
 * 1. Signature #1 — 5-Polaroid Rapid Stack Burst ("Cinta / cinta, / aku / nilai / sepuluh")
 *    slapping rapidly onto spinning Vinyl #2 with tactile overshoot & organic tilt.
 * 2. Signature #2 — Whip-pan left onto Burgundy Sleeve #2 + Custom Photo Cassette C-60:
 *    Side A (Photo #7 + "Ka-kamu buat candu") -> TRUE 3D 180° rotateX FLIP with plastic spine ->
 *    Side B (Photo #8 + "Kamu yang kutunggu") -> Pan straight down to Stage 4 ("Tetap").
 */
export const Stage3SignatureScenes: React.FC<Stage3Props> = ({
  frame,
  fps,
  photo2,
  photo3,
  photo4,
  photo5,
  photo6,
  photo7,
  photo8,
  accentColor,
}) => {
  const burstPos = WORLD_ANCHORS.polaroidBurst;
  const flipPos = WORLD_ANCHORS.flipCassette;

  /* ---- 1. POLAROID STACK BURST CONFIG (02..06) ---- */
  const polaroidStack = [
    {
      index: '02',
      caption: 'Cinta',
      photo: photo2,
      dropFrame: 974,
      captionFrame: 980,
      rot: -4.8,
      dx: -16,
      dy: 10,
      fromY: -95,
    },
    {
      index: '03',
      caption: 'cinta,',
      photo: photo3,
      dropFrame: 1012,
      captionFrame: 1017,
      rot: 4.4,
      dx: 18,
      dy: -10,
      fromY: -95,
    },
    {
      index: '04',
      caption: 'aku',
      photo: photo4,
      dropFrame: 1036,
      captionFrame: 1041,
      rot: -3.2,
      dx: -12,
      dy: -6,
      fromY: -90,
    },
    {
      index: '05',
      caption: 'nilai',
      photo: photo5,
      dropFrame: 1072,
      captionFrame: 1077,
      rot: 3.4,
      dx: 10,
      dy: 8,
      fromY: -90,
    },
    {
      index: '06',
      caption: 'sepuluh',
      photo: photo6,
      dropFrame: 1096,
      captionFrame: 1102,
      rot: -2.2,
      dx: -4,
      dy: 0,
      fromY: -95,
    },
  ];

  /* ---- 2. SECOND BURGUNDY SLEEVE APPEARANCE (fades in while Polaroids cover screen) ---- */
  const sleeve2Opacity = interpolate(frame, [985, 1020], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  /* ---- 3. TRUE 3D CASSETTE FLIP MATH (frames 1270 – 1302 | 21.17s – 21.70s) ---- */
  const flipProgress = interpolate(frame, [1270, 1302], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const flipDeg = flipProgress * 180;
  // Physical lift off the burgundy desk right in the middle of the 3D flip
  const liftArc = Math.sin(flipProgress * Math.PI);
  const flipScale = 1 + liftArc * 0.085;
  const flipShadowBlur = 32 + liftArc * 44;
  const flipShadowOffsetY = 24 + liftArc * 56;
  const flipShadowOpacity = 0.44 - liftArc * 0.14;

  const cassW = 840;
  const cassH = 516;
  const spineDepth = 28; // Physical cassette shell thickness in px

  return (
    <>
      {/* ====================================================================
       * SIGNATURE #1: 5-POLAROID RAPID STACK BURST (02–06 on top of Vinyl #2)
       * ================================================================== */}
      {frame >= 968 && frame <= 1220 && (
        <div
          style={{
            position: 'absolute',
            left: burstPos.x,
            top: burstPos.y,
            zIndex: 12,
          }}
        >
          {polaroidStack.map((item, idx) => {
            if (frame < item.dropFrame) return null;

            const slam = spring({
              frame: frame - item.dropFrame,
              fps,
              config: { damping: 14, stiffness: 255, mass: 0.65 },
            });
            const dropScale = interpolate(slam, [0, 1], [1.26, 1]);
            const dropY = interpolate(slam, [0, 1], [item.fromY, item.dy]);
            const dropRot = interpolate(
              slam,
              [0, 1],
              [item.rot + (idx % 2 === 0 ? -7 : 7), item.rot],
            );
            const dropOpacity = interpolate(
              frame,
              [item.dropFrame, item.dropFrame + 4],
              [0, 1],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );

            return (
              <div
                key={item.index}
                style={{
                  position: 'absolute',
                  left: item.dx,
                  top: dropY,
                  opacity: dropOpacity,
                  transform: `translate(-50%, -50%) scale(${dropScale})`,
                  zIndex: 10 + idx,
                }}
              >
                <PolaroidCard
                  photoSrc={item.photo}
                  indexLabel={item.index}
                  caption={item.caption}
                  captionStartFrame={item.captionFrame}
                  frame={frame}
                  width={735}
                  rotateDeg={dropRot}
                  accentColor={accentColor}
                />

                {/* Original Nishiro Innovation: Crimson Rubber Stamp "10 / 10" slams onto Polaroid 06! */}
                {item.index === '06' && (
                  <RubberStampBadge
                    text="10 / 10"
                    subtext="RATED"
                    frame={frame}
                    startFrame={1108}
                    fps={fps}
                    rotateDeg={14}
                    color={accentColor}
                    scale={1.08}
                    style={{
                      position: 'absolute',
                      right: 22,
                      top: 26,
                      zIndex: 25,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
       * SIGNATURE #2: BURGUNDY SLEEVE #2 + 3D FLIPPING CASSETTE C-60
       * ================================================================== */}
      {frame >= 980 && frame <= 1520 && (
        <div
          style={{
            position: 'absolute',
            left: flipPos.x,
            top: flipPos.y,
            opacity: sleeve2Opacity,
            zIndex: 14,
          }}
        >
          {/* Second Burgundy Sleeve: right edge sits cleanly beside the Polaroid stack,
              bottom edge stops cleanly at y = +505 so panning down reveals cream grid! */}
          <BurgundySleeve
            x={-80}
            y={-320}
            width={1580}
            height={1640}
            rotateDeg={-1.8}
            trackNumber="02"
            accentColor={accentColor}
          />

          {/* Original Nishiro Prop: 35mm Film Canister peeking near bottom-right corner */}
          <MiniFilmCanister
            x={475}
            y={565}
            scale={0.94}
            rotateDeg={14}
            frame={frame}
            zIndex={5}
          />

          {/* Spinning 12" MONO Vinyl behind TOP-LEFT of the cassette */}
          <SpinningVinyl
            x={-255}
            y={-215}
            size={610}
            frame={frame}
            rpm={10}
            labelColor={accentColor}
            zIndex={2}
          />

          {/* Dynamic floating floor shadow directly beneath the 3D flipping cassette */}
          <div
            style={{
              position: 'absolute',
              left: -cassW / 2 + 24,
              top: -cassH / 2 + flipShadowOffsetY,
              width: cassW - 48,
              height: cassH - 36,
              borderRadius: 28,
              backgroundColor: `rgba(18, 6, 8, ${flipShadowOpacity})`,
              filter: `blur(${flipShadowBlur}px)`,
              transform: `scale(${1 - liftArc * 0.06}, ${
                Math.max(0.18, Math.abs(Math.cos((flipDeg * Math.PI) / 180)))
              })`,
              zIndex: 4,
              pointerEvents: 'none',
            }}
          />

          {/* 3D PERSPECTIVE STAGE FOR CASSETTE FLIP (rotateX 0° -> 180°) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 10,
              width: cassW,
              height: cassH,
              transform: `translate(-50%, -50%) perspective(1450px) scale(${flipScale})`,
              transformStyle: 'preserve-3d',
              zIndex: 8,
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                transformStyle: 'preserve-3d',
                transform: `rotateX(${flipDeg}deg)`,
              }}
            >
              {/* FRONT FACE — SIDE A (Photo #7 Right + "Ka-kamu / buat / candu") */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: `translateZ(${spineDepth / 2}px)`,
                }}
              >
                <CassetteC60
                  side="A"
                  frame={frame}
                  width={cassW}
                  height={cassH}
                  photoSrc={photo7}
                  photoPosition="right"
                  smoked
                  glossShift={interpolate(frame, [1160, 1290], [-220, 260], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })}
                  style={{ boxShadow: 'none' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      width: '100%',
                      marginTop: -10,
                    }}
                  >
                    {/* Line 1: "Ka-kamu" */}
                    <div style={{ display: 'flex', alignItems: 'baseline' }}>
                      <WipeText
                        text="Ka-"
                        frame={frame}
                        startFrame={1160}
                        durationFrames={14}
                        variant="serifItalic"
                        color={RETRO_PALETTE.inkBlack}
                        fontSize={60}
                        style={{ paddingRight: 2 }}
                      />
                      <WipeText
                        text="kamu"
                        frame={frame}
                        startFrame={1174}
                        durationFrames={20}
                        variant="cursive"
                        color={accentColor}
                        fontSize={64}
                        style={{ paddingLeft: 0 }}
                      />
                    </div>

                    {/* Line 2: "buat" */}
                    <WipeText
                      text="buat"
                      frame={frame}
                      startFrame={1204}
                      durationFrames={18}
                      variant="serifItalic"
                      color={RETRO_PALETTE.inkBlack}
                      fontSize={58}
                    />

                    {/* Line 3: "candu" */}
                    <WipeText
                      text="candu"
                      frame={frame}
                      startFrame={1230}
                      durationFrames={24}
                      variant="cursive"
                      color={accentColor}
                      fontSize={74}
                      style={{ marginTop: -4 }}
                    />
                  </div>
                </CassetteC60>
              </div>

              {/* 3D PHYSICAL CASSETTE PLASTIC SPINE (visible edge during 90° mid-flip!) */}
              <div
                style={{
                  position: 'absolute',
                  left: 10,
                  right: 10,
                  bottom: -spineDepth / 2,
                  height: spineDepth,
                  background:
                    'linear-gradient(180deg, #33302E 0%, #1C1B1A 50%, #2D2A28 100%)',
                  border: '1.5px solid #484440',
                  borderRadius: 4,
                  transform: 'rotateX(-90deg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-around',
                  padding: '0 64px',
                }}
              >
                <div
                  style={{
                    width: 110,
                    height: 10,
                    borderRadius: 2,
                    backgroundColor: '#100F0E',
                    border: '1px solid #3C3835',
                  }}
                />
                <div
                  style={{
                    width: 240,
                    height: 12,
                    borderRadius: 2,
                    backgroundColor: '#121110',
                    border: '1px solid #3C3835',
                  }}
                />
                <div
                  style={{
                    width: 110,
                    height: 10,
                    borderRadius: 2,
                    backgroundColor: '#100F0E',
                    border: '1px solid #3C3835',
                  }}
                />
              </div>

              {/* BACK FACE — SIDE B (Photo #8 Left + "Kamu / yang / kutunggu") */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: `rotateX(180deg) translateZ(${spineDepth / 2}px)`,
                }}
              >
                <CassetteC60
                  side="B"
                  frame={frame}
                  width={cassW}
                  height={cassH}
                  photoSrc={photo8}
                  photoPosition="left"
                  smoked
                  glossShift={interpolate(frame, [1285, 1405], [-240, 240], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })}
                  style={{ boxShadow: 'none' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      width: '100%',
                      marginTop: -10,
                    }}
                  >
                    {/* Line 1: "Kamu" */}
                    <WipeText
                      text="Kamu"
                      frame={frame}
                      startFrame={1296}
                      durationFrames={22}
                      variant="cursive"
                      color={accentColor}
                      fontSize={68}
                    />

                    {/* Line 2: "yang" */}
                    <WipeText
                      text="yang"
                      frame={frame}
                      startFrame={1326}
                      durationFrames={18}
                      variant="serifItalic"
                      color={RETRO_PALETTE.inkBlack}
                      fontSize={58}
                    />

                    {/* Line 3: "kutunggu" */}
                    <WipeText
                      text="kutunggu"
                      frame={frame}
                      startFrame={1352}
                      durationFrames={26}
                      variant="cursive"
                      color={accentColor}
                      fontSize={66}
                      style={{ marginTop: -4 }}
                    />
                  </div>
                </CassetteC60>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
