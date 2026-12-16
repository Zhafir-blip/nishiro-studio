import React from 'react';
import { Img, staticFile } from 'remotion';

export const resolveMediaSrc = (src: string): string => {
  if (!src) return '';
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('/')
  ) {
    return src;
  }
  return staticFile(src);
};

export const GridPaperBg: React.FC<{
  bgColor: string;
  lineColor?: string;
}> = ({ bgColor, lineColor = 'rgba(20, 40, 24, 0.065)' }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      backgroundColor: bgColor,
      backgroundImage: `linear-gradient(to right, ${lineColor} 2px, transparent 2px), linear-gradient(to bottom, ${lineColor} 2px, transparent 2px)`,
      backgroundSize: '54px 54px',
    }}
  />
);

export const SunburstBg: React.FC<{
  bg: string;
  rayColor: string;
  rotationDeg: number;
}> = ({ bg, rayColor, rotationDeg }) => {
  const rays = Array.from({ length: 18 });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: bg,
        overflow: 'hidden',
      }}
    >
      <svg
        width="2400"
        height="2400"
        viewBox="-1200 -1200 2400 2400"
        style={{
          position: 'absolute',
          left: '50%',
          top: '48%',
          transform: `translate(-50%, -50%) rotate(${rotationDeg}deg)`,
        }}
      >
        {rays.map((_, i) => {
          const a1 = (i * 20 * Math.PI) / 180;
          const a2 = ((i * 20 + 10) * Math.PI) / 180;
          const r = 1300;
          const x1 = Math.cos(a1) * r;
          const y1 = Math.sin(a1) * r;
          const x2 = Math.cos(a2) * r;
          const y2 = Math.sin(a2) * r;
          return (
            <path
              key={i}
              d={`M 0 0 L ${x1} ${y1} L ${x2} ${y2} Z`}
              fill={rayColor}
            />
          );
        })}
      </svg>
    </div>
  );
};

export const SparkleStar: React.FC<{
  size?: number;
  fill?: string;
  stroke?: string;
  style?: React.CSSProperties;
}> = ({ size = 64, fill = '#FACC15', stroke = '#171717', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    style={style}
  >
    <path
      d="M32 4 Q34 28 60 32 Q34 36 32 60 Q30 36 4 32 Q30 28 32 4 Z"
      fill={fill}
      stroke={stroke}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const TeaLeafSticker: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 84, color = '#74A862', style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
    <path
      d="M18 82 C16 42, 46 14, 86 16 C86 56, 58 84, 18 82 Z"
      fill={color}
      stroke="#171717"
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path
      d="M20 80 C42 58, 60 40, 82 20"
      fill="none"
      stroke="#171717"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M44 56 L38 38 M58 42 L53 27 M48 54 L66 58"
      fill="none"
      stroke="#171717"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

export const MatchaCupAndMagnifier: React.FC<{
  frame: number;
  accentColor: string;
}> = ({ frame, accentColor }) => {
  const steamOffset1 = Math.sin(frame * 0.1) * 10;
  const steamOffset2 = Math.cos(frame * 0.09) * 12;
  const magX = Math.sin(frame * 0.055) * 85;
  const magY = Math.cos(frame * 0.07) * 38;
  const magRot = Math.sin(frame * 0.05) * 10 - 12;

  return (
    <div style={{ position: 'relative', width: 560, height: 520 }}>
      <svg width="560" height="520" viewBox="0 0 560 520">
        {/* Warm yellow sun circle behind cup */}
        <circle
          cx="280"
          cy="265"
          r="185"
          fill="#FDE68A"
          stroke="#171717"
          strokeWidth="8"
        />
        {/* Coaster / Saucer */}
        <ellipse
          cx="275"
          cy="415"
          rx="178"
          ry="40"
          fill="#D9A066"
          stroke="#171717"
          strokeWidth="8"
        />
        <ellipse
          cx="275"
          cy="407"
          rx="145"
          ry="28"
          fill="#EBC28E"
          stroke="#171717"
          strokeWidth="5"
        />

        {/* Cup Handle */}
        <path
          d="M 392 255 C 462 250, 468 352, 385 352"
          fill="none"
          stroke="#171717"
          strokeWidth="28"
          strokeLinecap="round"
        />
        <path
          d="M 392 255 C 462 250, 468 352, 385 352"
          fill="none"
          stroke="#FFFDF7"
          strokeWidth="13"
          strokeLinecap="round"
        />

        {/* Ceramic Mug Body */}
        <path
          d="M 145 225 L 164 368 C 170 404, 380 404, 386 368 L 405 225 Z"
          fill="#FFFDF7"
          stroke="#171717"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        {/* Cute tea bag string & green tag hanging on front */}
        <path
          d="M 225 232 C 215 268, 212 292, 212 310"
          fill="none"
          stroke="#171717"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <polygon
          points="192,310 232,310 236,356 188,356"
          fill={accentColor}
          stroke="#171717"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Mug Rim & Vibrant Teh Hijau Surface */}
        <ellipse
          cx="275"
          cy="225"
          rx="130"
          ry="38"
          fill="#FFFDF7"
          stroke="#171717"
          strokeWidth="8"
        />
        <ellipse
          cx="275"
          cy="228"
          rx="112"
          ry="27"
          fill={accentColor}
          stroke="#171717"
          strokeWidth="6"
        />
        {/* Foam highlight */}
        <path
          d="M 210 225 C 240 214, 305 214, 336 226"
          fill="none"
          stroke="#D9F99D"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Animated Rising Steam */}
        <path
          d={`M ${235 + steamOffset1} 182 C ${218 - steamOffset1} 148, ${255 + steamOffset1} 118, ${235} 82`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M ${235 + steamOffset1} 182 C ${218 - steamOffset1} 148, ${255 + steamOffset1} 118, ${235} 82`}
          fill="none"
          stroke="#171717"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={`M ${288 + steamOffset2} 174 C ${306 - steamOffset2} 138, ${268 + steamOffset2} 106, ${290} 68`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M ${288 + steamOffset2} 174 C ${306 - steamOffset2} 138, ${268 + steamOffset2} 106, ${290} 68`}
          fill="none"
          stroke="#171717"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={`M ${336 - steamOffset1} 184 C ${350 + steamOffset1} 152, ${322 - steamOffset1} 124, ${338} 92`}
          fill="none"
          stroke="#171717"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>

      {/* Scanning Magnifying Glass Overlay */}
      <div
        style={{
          position: 'absolute',
          left: 255 + magX,
          top: 120 + magY,
          transform: `rotate(${magRot}deg)`,
          filter: 'drop-shadow(10px 10px 0px #171717)',
        }}
      >
        <svg width="210" height="210" viewBox="0 0 210 210">
          <line
            x1="130"
            y1="130"
            x2="192"
            y2="192"
            stroke="#171717"
            strokeWidth="26"
            strokeLinecap="round"
          />
          <line
            x1="130"
            y1="130"
            x2="192"
            y2="192"
            stroke="#F97316"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <circle
            cx="86"
            cy="86"
            r="64"
            fill="rgba(255, 255, 255, 0.55)"
            stroke="#171717"
            strokeWidth="12"
          />
          <circle
            cx="86"
            cy="86"
            r="52"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5"
          />
          <path
            d="M 52 56 A 42 42 0 0 1 92 44"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

export const CycleClockWheel: React.FC<{
  handAngleDeg: number;
  accentColor: string;
}> = ({ handAngleDeg, accentColor }) => {
  const ticks = Array.from({ length: 12 });
  return (
    <svg
      width="470"
      height="470"
      viewBox="0 0 470 470"
      style={{ filter: 'drop-shadow(14px 14px 0px #08120D)' }}
    >
      {/* Top stopwatch button */}
      <rect
        x="205"
        y="12"
        width="60"
        height="32"
        rx="10"
        fill="#E04F3E"
        stroke="#171717"
        strokeWidth="7"
      />
      {/* Outer Rim */}
      <circle
        cx="235"
        cy="250"
        r="196"
        fill="#E5E7EB"
        stroke="#171717"
        strokeWidth="10"
      />
      <circle
        cx="235"
        cy="250"
        r="172"
        fill="#FAF6EE"
        stroke="#171717"
        strokeWidth="8"
      />
      {/* Matcha inner ring */}
      <circle
        cx="235"
        cy="250"
        r="138"
        fill="none"
        stroke={accentColor}
        strokeWidth="10"
        strokeDasharray="18 14"
      />

      {/* 12 Hour Ticks */}
      {ticks.map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const r1 = i % 3 === 0 ? 136 : 146;
        const r2 = 160;
        return (
          <line
            key={i}
            x1={235 + Math.sin(angle) * r1}
            y1={250 - Math.cos(angle) * r1}
            x2={235 + Math.sin(angle) * r2}
            y2={250 - Math.cos(angle) * r2}
            stroke="#171717"
            strokeWidth={i % 3 === 0 ? 8 : 5}
            strokeLinecap="round"
          />
        );
      })}

      {/* Hour hand */}
      <g transform={`translate(235, 250) rotate(${handAngleDeg * 0.22})`}>
        <line
          x1="0"
          y1="18"
          x2="0"
          y2="-88"
          stroke="#171717"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </g>

      {/* Fast Minute/Second hand */}
      <g transform={`translate(235, 250) rotate(${handAngleDeg})`}>
        <line
          x1="0"
          y1="26"
          x2="0"
          y2="-134"
          stroke="#E04F3E"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </g>

      <circle
        cx="235"
        cy="250"
        r="18"
        fill="#FACC15"
        stroke="#171717"
        strokeWidth="7"
      />
    </svg>
  );
};

export const PolaroidCard: React.FC<{
  src: string;
  code: string;
  width?: number;
  stampText?: string;
  stampProgress?: number;
  stampColor?: string;
  monoFont: string;
  displayFont: string;
  style?: React.CSSProperties;
}> = ({
  src,
  code,
  width = 430,
  stampText,
  stampProgress = 0,
  stampColor = '#E04F3E',
  monoFont,
  displayFont,
  style,
}) => {
  const pad = Math.round(width * 0.062);
  const bottomPad = Math.round(width * 0.19);
  const imgSize = width - pad * 2;

  return (
    <div
      style={{
        width,
        backgroundColor: '#FFFDF9',
        border: '6px solid #171717',
        borderRadius: 14,
        paddingTop: pad,
        paddingLeft: pad,
        paddingRight: pad,
        paddingBottom: bottomPad,
        boxShadow: '14px 14px 0px #171717',
        position: 'relative',
        ...style,
      }}
    >
      <div
        style={{
          width: imgSize,
          height: imgSize,
          overflow: 'hidden',
          border: '4px solid #171717',
          borderRadius: 6,
          backgroundColor: '#DCEAD7',
          position: 'relative',
        }}
      >
        <Img
          src={resolveMediaSrc(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </div>

      {/* Polaroid footer */}
      <div
        style={{
          position: 'absolute',
          left: pad + 4,
          right: pad + 4,
          bottom: Math.round(bottomPad * 0.26),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: monoFont,
          fontSize: Math.round(width * 0.056),
          fontWeight: 700,
          color: '#262626',
          letterSpacing: '0.03em',
        }}
      >
        <span>{code}</span>
        <span style={{ display: 'flex', gap: 6 }}>
          <span
            style={{
              width: 10,
              height: 10,
              backgroundColor: '#171717',
              display: 'inline-block',
            }}
          />
          <span
            style={{
              width: 10,
              height: 10,
              backgroundColor: '#74A862',
              display: 'inline-block',
            }}
          />
        </span>
      </div>

      {/* Optional Neo-Brutalist Rubber Stamp */}
      {stampText && stampProgress > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: -26,
            left: '50%',
            transform: `translateX(-50%) rotate(-7deg) scale(${2.1 - 1.1 * Math.min(1, stampProgress)})`,
            opacity: Math.min(1, stampProgress * 1.5),
            backgroundColor: '#FFF8F6',
            border: `6px solid ${stampColor}`,
            borderRadius: 10,
            padding: '6px 22px',
            boxShadow: '6px 6px 0px #171717',
            fontFamily: displayFont,
            fontSize: Math.round(width * 0.095),
            color: stampColor,
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}
        >
          {stampText}
        </div>
      )}
    </div>
  );
};

export const HeartPadlockBadge: React.FC<{ swingDeg: number }> = ({
  swingDeg,
}) => (
  <div
    style={{
      transform: `rotate(${swingDeg}deg)`,
      transformOrigin: '50% 10%',
      filter: 'drop-shadow(8px 8px 0px #171717)',
    }}
  >
    <svg width="160" height="175" viewBox="0 0 160 175">
      {/* Shackle */}
      <path
        d="M 48 76 L 48 46 A 32 32 0 0 1 112 46 L 112 76"
        fill="none"
        stroke="#171717"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M 48 76 L 48 46 A 32 32 0 0 1 112 46 L 112 76"
        fill="none"
        stroke="#E5E7EB"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Heart Lock Body */}
      <path
        d="M 80 160 C 80 160, 18 122, 18 82 C 18 58, 38 46, 58 54 C 70 59, 77 69, 80 76 C 83 69, 90 59, 102 54 C 122 46, 142 58, 142 82 C 142 122, 80 160, 80 160 Z"
        fill="#F43F5E"
        stroke="#171717"
        strokeWidth="8"
        strokeLinejoin="round"
      />
      {/* Keyhole */}
      <circle cx="80" cy="96" r="10" fill="#171717" />
      <polygon points="75,102 85,102 88,124 72,124" fill="#171717" />
    </svg>
  </div>
);

export const RetroDigicamFrame: React.FC<{
  photoSrc: string;
  songTitle: string;
  watermarkTag: string;
  monoFont: string;
}> = ({ photoSrc, songTitle, watermarkTag, monoFont }) => (
  <div
    style={{
      width: 970,
      height: 760,
      background: 'linear-gradient(145deg, #F3F4F6 0%, #D1D5DB 55%, #9CA3AF 100%)',
      border: '8px solid #171717',
      borderRadius: 48,
      boxShadow: '20px 20px 0px #171717',
      padding: '38px 40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'relative',
    }}
  >
    {/* Top camera metallic screw & indicator LED */}
    <div
      style={{
        position: 'absolute',
        top: 18,
        right: 68,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 16,
          height: 16,
          borderRadius: 999,
          backgroundColor: '#22C55E',
          border: '3px solid #171717',
        }}
      />
      <span
        style={{
          fontFamily: monoFont,
          fontSize: 18,
          fontWeight: 700,
          color: '#1F2937',
        }}
      >
        MATCHA-CAM 6.0
      </span>
    </div>

    {/* LCD Screen Bezel */}
    <div
      style={{
        width: 660,
        height: 660,
        backgroundColor: '#1F2937',
        border: '7px solid #171717',
        borderRadius: 26,
        padding: 18,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 14,
          overflow: 'hidden',
          position: 'relative',
          border: '3px solid #374151',
        }}
      >
        <Img
          src={resolveMediaSrc(photoSrc)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {/* Subtle scanline sheen */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 2px, transparent 2px, transparent 6px)',
          }}
        />

        {/* HUD Top Bar */}
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 20,
            right: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: monoFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#FFFFFF',
            textShadow: '2px 2px 0px #171717',
          }}
        >
          <span
            style={{
              backgroundColor: 'rgba(23,23,23,0.72)',
              padding: '4px 14px',
              borderRadius: 8,
              border: '2px solid #FFFFFF',
            }}
          >
            {songTitle}
          </span>
          <span
            style={{
              backgroundColor: 'rgba(23,23,23,0.72)',
              padding: '4px 12px',
              borderRadius: 8,
              border: '2px solid #A3E635',
              color: '#A3E635',
            }}
          >
            ▮▮▮ 100%
          </span>
        </div>

        {/* HUD Bottom Bar */}
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            left: 20,
            right: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: monoFont,
            fontSize: 24,
            fontWeight: 700,
            color: '#FFFFFF',
            textShadow: '2px 2px 0px #171717',
          }}
        >
          <span>▶ 01/03 · 00:20</span>
          <span>{watermarkTag}</span>
        </div>
      </div>
    </div>

    {/* Right-side Physical Camera Controls */}
    <div
      style={{
        width: 190,
        height: 640,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 28,
        paddingBottom: 16,
      }}
    >
      {/* W / T Zoom Rocker */}
      <div
        style={{
          display: 'flex',
          gap: 14,
          backgroundColor: '#E5E7EB',
          border: '5px solid #171717',
          borderRadius: 999,
          padding: '10px 22px',
          fontFamily: monoFont,
          fontSize: 22,
          fontWeight: 700,
          boxShadow: '4px 4px 0px #171717',
        }}
      >
        <span>W</span>
        <span>|</span>
        <span>T</span>
      </div>

      {/* Circular D-Pad Dial */}
      <div
        style={{
          width: 166,
          height: 166,
          borderRadius: 999,
          backgroundColor: '#E5E7EB',
          border: '6px solid #171717',
          boxShadow: '6px 6px 0px #171717',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: 74,
            height: 74,
            borderRadius: 999,
            backgroundColor: '#FAF6EE',
            border: '5px solid #171717',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: monoFont,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          OK
        </div>
      </div>

      {/* MENU & PLAY Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            backgroundColor: '#FAF6EE',
            border: '5px solid #171717',
            borderRadius: 999,
            padding: '10px 28px',
            fontFamily: monoFont,
            fontSize: 22,
            fontWeight: 700,
            boxShadow: '4px 4px 0px #171717',
            textAlign: 'center',
          }}
        >
          MENU
        </div>
        <div
          style={{
            backgroundColor: '#A3E635',
            border: '5px solid #171717',
            borderRadius: 999,
            padding: '10px 28px',
            fontFamily: monoFont,
            fontSize: 22,
            fontWeight: 700,
            boxShadow: '4px 4px 0px #171717',
            textAlign: 'center',
          }}
        >
          DISP
        </div>
      </div>
    </div>

    {/* Cute Corner Star Sticker */}
    <SparkleStar
      size={92}
      style={{
        position: 'absolute',
        top: -34,
        left: -26,
        transform: 'rotate(-14deg)',
        filter: 'drop-shadow(6px 6px 0px #171717)',
      }}
    />
  </div>
);
