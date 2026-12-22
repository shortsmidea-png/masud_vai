import React from 'react';
import {Composition} from 'remotion';
import {Hook, TOTAL} from './Hook';
import {Gallery} from './scenes/Gallery';
import {FPS, HEIGHT, WIDTH} from './config';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Video" component={Hook} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Gallery" component={Gallery} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{which: 'CORN', cam: [0.6, 0.5, 1.2] as [number, number, number], target: [0, 0.05, 0.5] as [number, number, number]}} />
  </>
);
