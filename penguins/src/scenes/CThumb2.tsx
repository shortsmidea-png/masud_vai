import React from 'react';
import * as THREE from 'three';
import {Stage} from './common';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ocean, PalmTree, Rock, Sky} from '../components/Env';
import {Capy, CAPY_M, CAPY_F, TITAN_GRAZER} from '../components/Capy';

export const CThumb2: React.FC = () => (
  <Stage exposure={1.05}>
    <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={0.9} rotation={3.6} />
    <Sky top="#2f78c4" horizon="#cfe6f2" sunDir={[-0.5, 0.45, -1]} sunColor="#fff0c8" glow={0.6} />
    <fog attach="fog" args={['#cfe6f2', 60, 420]} />
    <Sun pos={[-12, 12, -8]} intensity={2.7} size={14} color="#fff0d0" />
    <ambientLight intensity={0.14} />
    <Ocean t={1.5} y={-0.12} />
    {/* tiny island: sand disc with a soft grassy top */}
    <mesh position={[0, -0.7, 0]} receiveShadow>
      <cylinderGeometry args={[4.5, 6.2, 1.5, 64]} />
      <meshStandardMaterial color="#e9d29a" roughness={1} />
    </mesh>
    <mesh position={[0, 0.02, 0]} receiveShadow>
      <cylinderGeometry args={[3.7, 4.4, 0.12, 64]} />
      <meshStandardMaterial color="#6faa4a" roughness={1} />
    </mesh>
    <PalmTree position={[3.1, 0, -1.8]} h={4.8} lean={0.3} rotY={2.6} t={0} />
    <Rock position={[2.7, 0.05, 2.3]} s={0.35} seed={41} />
    <Rock position={[-2.8, 0.05, 2.5]} s={0.28} seed={42} />
    <Capy spec={TITAN_GRAZER} pose={{t: 0.2, walk: 0, headPitch: 0.1, headYaw: 0.2}} position={[0.1, 0.08, -1.3]} rotY={0.2} scale={0.78} />
    <Capy spec={CAPY_M} pose={{t: 0.4, walk: 0, headYaw: 0.2}} position={[-1.35, 0.08, 1.5]} rotY={0.6} scale={1.2} />
    <Capy spec={CAPY_F} pose={{t: 0.9, walk: 0, headYaw: -0.2}} position={[1.35, 0.08, 1.7]} rotY={-0.6} scale={1.2} />
    <Cam t={0} pos={[0, 4.6, 11.2]} target={[0, 1.2, 0.2]} fov={38} shake={0} />
  </Stage>
);
