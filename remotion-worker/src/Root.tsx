import React from 'react';
import { Composition } from 'remotion';
import { HerPaperPreset, herPaperPresetSchema } from './compositions/HerPaperPreset';
import { TehHijauEdit, tehHijauSchema } from './compositions/TehHijauEdit';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TehHijauEdit"
        component={TehHijauEdit}
        durationInFrames={1200}
        fps={60}
        width={1080}
        height={1920}
        schema={tehHijauSchema}
        defaultProps={{
          photo1: 'images/teh-hijau-1.jpg',
          photo2: 'images/teh-hijau-2.jpg',
          photo3: 'images/teh-hijau-3.jpg',
          songTitle: 'TEH HIJAU — TULUS',
          watermarkTag: '@nishiro.studio',
          matchaColor: '#6A9E5B',
          creamBg: '#FAF6EE',
          stampColor: '#E04F3E',
        }}
      />
      <Composition
        id="HerPaperPreset"
        component={HerPaperPreset}
        durationInFrames={3900}
        fps={60}
        width={1080}
        height={1920}
        schema={herPaperPresetSchema}
        defaultProps={{
          accentColor: '#D63329',
          headline: 'Happy Birthday,',
          recipientName: 'Someone Special',
          dateStamp: '12 · 17 · 26',
          closingMessage:
            'I never really knew what I was looking for—until I found you. Thank you for being my favorite chapter, my calm, and my home.',
          photo01: 'images/paper-preset/tpl_01.jpg',
          photo02: 'images/paper-preset/tpl_02.jpg',
          photo03: 'images/paper-preset/tpl_03.jpg',
          photo04: 'images/paper-preset/tpl_04.jpg',
          photo05: 'images/paper-preset/tpl_05.jpg',
          photo06: 'images/paper-preset/tpl_06.jpg',
          photo07: 'images/paper-preset/tpl_07.jpg',
          photo08: 'images/paper-preset/tpl_08.jpg',
          photo09: 'images/paper-preset/tpl_09.jpg',
        }}
      />
    </>
  );
};
