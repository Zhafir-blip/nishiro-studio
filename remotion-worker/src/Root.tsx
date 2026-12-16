import React from 'react';
import { Composition } from 'remotion';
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
    </>
  );
};
