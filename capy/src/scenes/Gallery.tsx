import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ground, Sky} from '../components/Env';
import {CORN, EATER, REEF, RATTLE, SKY, TITAN, Snake, SnakeSpec} from '../components/Snake';
import {makePath, slither, rest} from '../lib/snakeMove';

const SPECS: Record<string, SnakeSpec> = {CORN, REEF, SKY, TITAN, EATER, RATTLE};
export const Gallery: React.FC<{which: string; cam: [number, number, number]; target: [number, number, number]; yaw?: number; mouth?: number}> = ({which, cam, target, yaw = 0.3, mouth = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const spec = SPECS[which];
  const path = makePath([[0, 0, 0, 0], [4, 0, 0, spec.len * 1.2]]);
  const sp = slither(path, 2, {len: spec.len, speed: spec.len * 0.3, y0: spec.r, amp: spec.len * 0.06, wl: spec.len * 0.3, rate: 0});
  const up = rest([0, spec.r, 0], yaw, {len: spec.len, curl: 0.4, amp: 0.8});
  return (
    <Stage exposure={1}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.9} />
      <Sky top="#4a86c8" horizon="#e8dcc0" sunDir={[0.4, 0.5, 0.6]} glow={0.3} />
      <Sun pos={[6, 10, 8]} intensity={2.6} size={14} />
      <Ground tex="sand" size={120} flatR={30} amp={0.2} repeat={20} seed={3} />
      <Snake spec={spec} spine={sp} t={t} mouth={mouth} tongue={0.8} rattle={1} />
      <Cam t={t} pos={cam} target={target} fov={40} />
    </Stage>
  );
};
