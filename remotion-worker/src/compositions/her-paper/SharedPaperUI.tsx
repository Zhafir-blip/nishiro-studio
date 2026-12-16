import { loadFont as loadOutfit } from '@remotion/google-fonts/Outfit';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadSyne } from '@remotion/google-fonts/Syne';
import {
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const useFrame30 = (): number => {
  const rawFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (rawFrame * 30) / fps;
};

export const spring30 = (
  frame30Offset: number,
  fps: number,
  config: { damping: number; stiffness: number },
): number =>
  spring({
    frame: Math.max(0, Math.round((frame30Offset * fps) / 30)),
    fps,
    config,
  });

export const { fontFamily: displayFont } = loadSyne('normal', {
  weights: ['700', '800'],
  subsets: ['latin'],
});

export const { fontFamily: serifFont } = loadPlayfair('italic', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

export const { fontFamily: serifRegularFont } = loadPlayfair('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

export const { fontFamily: uiFont } = loadOutfit('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

export const resolveAsset = (src: string): string => {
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
