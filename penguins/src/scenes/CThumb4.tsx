import React from 'react';
import {Stage} from './common';
import {Hdri, Sun, useTex} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ocean, Sky} from '../components/Env';
import {Bird, DUCK_M, GIANT_WADDLER} from '../components/Bird';

const IslandCard: React.FC = () => {
  const tex = useTex('island.png');
  const W = 17, H = W * (1065 / 2425);
  return (
    <mesh position={[0, -0.35 + H / 2, 0]} rotation={[-0.2, 0, 0]}>
      <planeGeometry args={[W, H]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.04} toneMapped={false} />
    </mesh>
  );
};

export const CThumb4: React.FC = () => (
  <Stage exposure={1.05}>
    <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={0.9} rotation={3.6} />
    <Sky top="#2f78c4" horizon="#cfe6f2" sunDir={[-0.5, 0.45, -1]} sunColor="#fff0c8" glow={0.6} />
    <fog attach="fog" args={['#cfe6f2', 60, 420]} />
    <Sun pos={[-12, 12, 8]} intensity={2.7} size={14} color="#fff0d0" />
    <ambientLight intensity={0.2} />
    <Ocean t={1.5} y={-0.12} />
    <IslandCard />
    <Bird spec={GIANT_WADDLER} pose={{t: 0.3, walk: 0}} position={[3.7, 1.2, 1.2]} rotation={[0, Math.PI * 0.82, 0]} scale={2.7} />
    <Bird spec={DUCK_M} pose={{t: 0.5, walk: 0}} position={[-3.4, 1.0, 2.8]} rotation={[0, -0.3, 0]} scale={7} />
    <Cam t={0} pos={[0, 6.4, 17]} target={[0, 2.5, 0]} fov={36} shake={0} />
  </Stage>
);
