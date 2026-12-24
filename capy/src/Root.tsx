import {CGallery} from './scenes/CGallery';
import React from 'react';
import {Composition} from 'remotion';
import {Hook, TOTAL} from './Hook';
import {FPS, HEIGHT, WIDTH} from './config';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="CGallery" component={CGallery} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{which: 'CAPY_M' as const, cam: [2.4, 1.1, 3.2] as [number, number, number], target: [0, 0.5, 0] as [number, number, number]}} />
    <Composition id="Video" component={Hook} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
