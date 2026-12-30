import {CGallery} from './scenes/CGallery';
import React from 'react';
import {Composition} from 'remotion';
import {CatGallery} from './scenes/CatGallery';
import {CThumb5} from './scenes/CThumb5';
import {PenGallery} from './scenes/PenGallery';
import {CThumb} from './scenes/CThumb';
import {CThumb2} from './scenes/CThumb2';
import {CThumb3} from './scenes/CThumb3';
import {CThumb4} from './scenes/CThumb4';
import {PenVideo, TOTAL} from './PenVideo';
import {FPS, HEIGHT, WIDTH} from './config';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="CGallery" component={CGallery} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{which: 'CAPY_M' as const, cam: [2.4, 1.1, 3.2] as [number, number, number], target: [0, 0.5, 0] as [number, number, number]}} />
    <Composition id="CatGallery" component={CatGallery} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CThumb5" component={CThumb5} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="PenGallery" component={PenGallery} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CThumb" component={CThumb} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CThumb2" component={CThumb2} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CThumb3" component={CThumb3} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CThumb4" component={CThumb4} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="Video" component={PenVideo} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
