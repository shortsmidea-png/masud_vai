import React from 'react';
import {Stage} from './common';
import {Hdri, Sun, useTex} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ocean, Sky} from '../components/Env';
import {Cat, HOUSE_M, HOUSE_F, PEAK_STALKER} from '../components/Cat';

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

export const CThumb5: React.FC = () => (
  <Stage exposure={1.05}>
    <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={0.9} rotation={3.6} />
    <Sky top="#2f78c4" horizon="#cfe6f2" sunDir={[-0.5, 0.45, -1]} sunColor="#fff0c8" glow={0.6} />
    <fog attach="fog" args={['#cfe6f2', 60, 420]} />
    <Sun pos={[-12, 12, 8]} intensity={2.7} size={14} color="#fff0d0" />
    <ambientLight intensity={0.2} />
    <Ocean t={1.5} y={-0.12} />
    <IslandCard />
    <Cat spec={PEAK_STALKER} pose={{t: 0.2, walk: 0, headPitch: 0.05, headYaw: 0.25, tailUp: 0.3}} position={[2.6, 1.2, 0.8]} rotY={-0.95} scale={1.95} />
    <Cat spec={HOUSE_M} pose={{t: 0.4, walk: 0, headYaw: 0.2, tailUp: 0.6}} position={[-4.6, 1.0, 1.6]} rotY={-1.0} scale={5} />
    <Cat spec={HOUSE_F} pose={{t: 0.9, walk: 0, headYaw: -0.2, sit: 0.4, tailUp: 0.5}} position={[-1.3, 1.05, 2.8]} rotY={-1.25} scale={5} />
    <Cam t={0} pos={[0, 6.4, 17]} target={[0, 2.0, 0]} fov={36} shake={0} />
  </Stage>
);
