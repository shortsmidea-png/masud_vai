import React from 'react';
import {Composition} from 'remotion';
import {Hook, TOTAL} from './Hook';
import {FPS, HEIGHT, WIDTH} from './config';

export const RemotionRoot: React.FC = () => (
  <Composition id="Video" component={Hook} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
);
