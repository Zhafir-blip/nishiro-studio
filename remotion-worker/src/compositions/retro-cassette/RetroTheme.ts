import { loadFont as loadKalam } from '@remotion/google-fonts/Kalam';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadSpaceMono } from '@remotion/google-fonts/SpaceMono';
import { staticFile } from 'remotion';

/* ============================================================================
 * TYPOGRAPHY — 3-Font Retro Scrapbook System (Playfair + Kalam + SpaceMono)
 * ========================================================================== */
export const { fontFamily: serifItalicFont } = loadPlayfair('italic', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

export const { fontFamily: serifBoldFont } = loadPlayfair('normal', {
  weights: ['700', '800', '900'],
  subsets: ['latin'],
});

export const { fontFamily: cursiveFont } = loadKalam('normal', {
  weights: ['400', '700'],
  subsets: ['latin'],
});

export const { fontFamily: monoFont } = loadSpaceMono('normal', {
  weights: ['400', '700'],
  subsets: ['latin'],
});

/* ============================================================================
 * COLOR PALETTE — Warm 90s Analog Scrapbook (Burgundy + Cream Grid + Ink)
 * ========================================================================== */
export const RETRO_PALETTE = {
  paperBg: '#EFE7D6',
  paperWarmHighlight: '#F7F1E3',
  gridLine: 'rgba(138, 121, 95, 0.22)',
  gridMajorLine: 'rgba(138, 121, 95, 0.30)',
  burgundy: '#8E1A2A',
  burgundyDark: '#69101C',
  burgundyStrip: '#961C2C',
  crimsonInk: '#9B1B28',
  inkBlack: '#181615',
  inkSoft: '#2D2826',
  creamWhite: '#FAF6ED',
  tapeCream: '#E8DEC7',
  cassetteGold: '#EAB13B',
  cassetteOrange: '#DD682A',
  cassetteRed: '#B6232D',
  cassetteShell: '#1E1D1C',
  cassetteShellLight: '#312E2C',
} as const;

export const resolveMedia = (src: string): string => {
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

/* ============================================================================
 * MASTER WORLD COORDINATE ANCHORS (1080x1080 Viewport on Continuous Desk)
 * Reserved across all 4 stages so scenes seamlessly peek into each other
 * without ever colliding!
 * ========================================================================== */
export const WORLD_ANCHORS = {
  // Stage 1: Intro Burgundy Sleeve + Cassette Side A + "Ternyata aku"
  introCassette: { x: 0, y: 0 },
  introTernyata: { x: 65, y: 315 },

  // Stage 2: Beat Drop & Grid Paper Journey + Polaroid 01
  aduhEnggakMau: { x: 930, y: 820 },
  jauhCircle: { x: 1950, y: 950 },
  jauhDari: { x: 2700, y: 770 },
  vinylKamu1: { x: 3620, y: 810 },
  aduhEnggakKuat: { x: 3720, y: 1780 },
  polaroid01Cluster: { x: 4660, y: 1780 },
  enggakMau2: { x: 4640, y: 2820 },
  kalauCircle: { x: 5620, y: 3040 },
  enggakAda: { x: 5640, y: 3960 },
  vinylKamu2: { x: 6580, y: 4120 },

  // Stage 3: Polaroid Burst (on Vinyl #2) + 3D Flip Cassette on 2nd Sleeve
  polaroidBurst: { x: 6580, y: 4120 },
  flipCassette: { x: 5260, y: 4160 },

  // Stage 4: Wordplay "bertemu" + 7-Day Calendar Finale
  tetapRindu: { x: 5260, y: 5220 },
  walauTerus: { x: 6180, y: 5520 },
  wordplayBertemu: { x: 7220, y: 5620 },
  calendarFinale: { x: 8180, y: 6220 },
} as const;
