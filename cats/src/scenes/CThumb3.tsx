import React from 'react';
import {Stage} from './common';
import {Hdri, Sun, useTex} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ocean, Sky} from '../components/Env';
import {Capy, CAPY_M, CAPY_F, TITAN_GRAZER} from '../components/Capy';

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

export const CThumb3: React.FC = () => (
  <Stage exposure={1.05}>
    <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={0.9} rotation={3.6} />
    <Sky top="#2f78c4" horizon="#cfe6f2" sunDir={[-0.5, 0.45, -1]} sunColor="#fff0c8" glow={0.6} />
    <fog attach="fog" args={['#cfe6f2', 60, 420]} />
    <Sun pos={[-12, 12, 8]} intensity={2.7} size={14} color="#fff0d0" />
    <ambientLight intensity={0.2} />
    <Ocean t={1.5} y={-0.12} />
    <IslandCard />
    <Capy spec={TITAN_GRAZER} pose={{t: 0.2, walk: 0, headPitch: 0.05, headYaw: 0.25}} position={[1.9, 1.2, 1.3]} rotY={0.35} scale={1.72} />
    <Capy spec={CAPY_M} pose={{t: 0.4, walk: 0, headYaw: 0.2}} position={[-4.2, 1.0, 1.0]} rotY={0.7} scale={1.9} />
    <Capy spec={CAPY_F} pose={{t: 0.9, walk: 0, headYaw: -0.2}} position={[3.3, 1.05, 2.7]} rotY={-0.5} scale={1.9} />
    <Cam t={0} pos={[0, 6.4, 17]} target={[0, 2.0, 0]} fov={36} shake={0} />
  </Stage>
);
