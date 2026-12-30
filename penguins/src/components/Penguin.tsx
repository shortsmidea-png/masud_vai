import React from 'react';
import * as THREE from 'three';

export type PenSpec = {
  pen: true;
  s: number;
  h: number; // body height
  w: number; // body width (front-back)
  back: string;
  belly: string;
  beak: string;
  feet: string;
  bare?: number; // bare pink facial skin 0..1
  bareCol?: string;
  headR: number;
  beakL: number;
  flipL: number;
  fluff?: number;
  cheek?: string;
  eye?: string;
  legH?: number;
  wet?: boolean;
};

export type PenPose = {
  t: number;
  walk?: number;
  rate?: number;
  pant?: number; // 0..1 beak open and chest pulsing
  flip?: number; // 0 flippers down .. 1 held out wide
  hunch?: number; // lean forward
  sit?: number; // low, nesting
  swim?: number; // horizontal swimming
  mouth?: number;
  headPitch?: number;
  headYaw?: number;
  crouch?: number;
};

const sph = new THREE.SphereGeometry(1, 20, 14);
const cone = new THREE.ConeGeometry(1, 1, 10);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 8);
const Mt: React.FC<{c: string; r?: number; wet?: boolean}> = ({c, r = 0.8, wet}) => <meshPhysicalMaterial color={c} roughness={wet ? 0.3 : r} clearcoat={wet ? 0.6 : 0} />;

export const Penguin: React.FC<{spec: PenSpec; pose: PenPose; position?: [number, number, number]; rotY?: number; scale?: number; lod?: 'hi' | 'lo'}> = ({spec: S, pose: P, position = [0, 0, 0], rotY = 0, scale = 1}) => {
  const t = P.t;
  const walk = P.walk ?? 0;
  const ph = t * (P.rate ?? 2.2) * Math.PI * 2;
  const pant = P.pant ?? 0;
  const flip = P.flip ?? 0;
  const hunch = P.hunch ?? 0;
  const sit = P.sit ?? 0;
  const swim = P.swim ?? 0;
  const fl = S.fluff ?? 1;
  const legH = (S.legH ?? 0.05) * (1 - 0.8 * sit);
  const bodyY = legH + S.h * 0.5 - sit * S.h * 0.08;
  const pulse = 1 + Math.sin(t * 16) * 0.035 * pant;
  const jaw = Math.max(P.mouth ?? 0, pant * (0.55 + 0.25 * Math.sin(t * 16)));
  const bare = S.bare ?? 0;
  const bareCol = S.bareCol ?? '#dd9a8e';
  const flipAngle = 0.12 + flip * 1.15 + (swim ? Math.sin(t * 9) * 0.5 : 0) + walk * Math.sin(ph) * 0.08;
  const headY = S.h * 0.5 + S.headR * 0.55;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={S.s * scale}>
      <group position={[0, swim ? S.h * 0.5 + 0.02 : bodyY, 0]} rotation={[Math.sin(ph) * 0.1 * walk, 0, -swim * Math.PI / 2 - hunch * 0.45 - (P.crouch ?? 0) * 0.25]}>
        {/* torso */}
        <mesh geometry={sph} scale={[S.w * 0.5 * fl * pulse, S.h * 0.5, S.w * 0.46 * fl * pulse]} castShadow><Mt c={S.back} wet={S.wet} /></mesh>
        <mesh geometry={sph} scale={[S.w * 0.43 * fl * pulse, S.h * 0.47, S.w * 0.4 * fl * pulse]} position={[S.w * 0.1, -S.h * 0.01, 0]}><Mt c={S.belly} r={0.9} wet={S.wet} /></mesh>
        {/* head */}
        <group position={[S.w * 0.1, headY, 0]} rotation={[0, P.headYaw ?? 0, -(P.headPitch ?? 0) - hunch * 0.25]}>
          <mesh geometry={sph} scale={[S.headR, S.headR * 0.95, S.headR * 0.95]} castShadow><Mt c={S.back} /></mesh>
          {S.cheek && <mesh geometry={sph} scale={[S.headR * 0.7, S.headR * 0.55, S.headR * 0.98]} position={[S.headR * 0.1, -S.headR * 0.25, 0]}><Mt c={S.cheek} r={0.9} /></mesh>}
          {bare > 0 && [-1, 1].map((sd) => (
            <mesh key={sd} geometry={sph} scale={[S.headR * 0.5, S.headR * (0.18 + 0.3 * bare), S.headR * 0.2]} position={[S.headR * 0.55, S.headR * 0.0, sd * S.headR * 0.78]} rotation={[sd * 0.2, 0, 0]}><Mt c={bareCol} r={0.7} /></mesh>
          ))}
          {bare > 0 && <mesh geometry={sph} scale={[S.headR * 0.3, S.headR * 0.22 * bare, S.headR * 0.7]} position={[S.headR * 0.82, -S.headR * 0.12, 0]}><Mt c={bareCol} r={0.7} /></mesh>}
          {[-1, 1].map((sd) => (
            <mesh key={'e' + sd} geometry={sph} scale={[S.headR * 0.13, S.headR * 0.13, S.headR * 0.13]} position={[S.headR * 0.68, S.headR * 0.18, sd * S.headR * 0.68]}><meshStandardMaterial color={S.eye ?? '#0a0a0a'} roughness={0.2} /></mesh>
          ))}
          {/* beak */}
          <group position={[S.headR * 0.85, -S.headR * 0.08, 0]}>
            <mesh geometry={cone} scale={[S.headR * 0.3, S.beakL, S.headR * 0.3]} position={[S.beakL * 0.5, S.headR * 0.03, 0]} rotation={[0, 0, -Math.PI / 2]}><Mt c={S.beak} r={0.4} /></mesh>
            <group rotation={[0, 0, -jaw * 0.45]}>
              <mesh geometry={cone} scale={[S.headR * 0.24, S.beakL * 0.9, S.headR * 0.24]} position={[S.beakL * 0.45, -S.headR * 0.07, 0]} rotation={[0, 0, -Math.PI / 2]}><Mt c={S.beak} r={0.4} /></mesh>
            </group>
          </group>
        </group>
        {/* flippers */}
        {[-1, 1].map((sd) => (
          <group key={'f' + sd} position={[S.w * 0.02, S.h * 0.2, sd * S.w * 0.42]} rotation={[-sd * flipAngle, 0, 0]}>
            <mesh geometry={sph} scale={[S.flipL * 0.13, S.flipL * 0.5, S.flipL * 0.04]} position={[0, -S.flipL * 0.45, 0]} castShadow><Mt c={S.back} wet={S.wet} /></mesh>
          </group>
        ))}
        {/* tail */}
        <mesh geometry={cone} scale={[S.w * 0.14, S.h * 0.2, S.w * 0.14]} position={[-S.w * 0.5, -S.h * 0.42, 0]} rotation={[0, 0, 2.2]}><Mt c={S.back} /></mesh>
      </group>
      {/* legs and feet */}
      {!swim && [-1, 1].map((sd, i) => {
        const sw = Math.sin(ph + i * Math.PI) * walk;
        const lift = Math.max(0, Math.cos(ph + i * Math.PI)) * walk * 0.03;
        return (
          <group key={'l' + sd} position={[sw * 0.08 + S.w * 0.05, 0, sd * S.w * 0.2]}>
            <mesh geometry={cyl} scale={[0.012, legH + 0.02, 0.012]} position={[0, legH * 0.5 + lift, 0]}><Mt c={S.feet} /></mesh>
            <mesh geometry={sph} scale={[S.w * 0.28, 0.012, S.w * 0.2]} position={[S.w * 0.12, 0.012 + lift, 0]}><Mt c={S.feet} r={0.7} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

const P0 = {pen: true as const};
export const PEN_COLD: PenSpec = {...P0, s: 1, h: 0.5, w: 0.34, back: '#1d2026', belly: '#f1efe8', beak: '#2b2b2b', feet: '#c9a597', bare: 0.12, headR: 0.075, beakL: 0.065, flipL: 0.27, fluff: 1.08, cheek: '#f4f1ea', legH: 0.045};
export const PEN_GAL: PenSpec = {...P0, s: 0.82, h: 0.46, w: 0.27, back: '#23262b', belly: '#eeeae0', beak: '#2b2b2b', feet: '#2f2f2f', bare: 1, bareCol: '#e08d84', headR: 0.068, beakL: 0.07, flipL: 0.22, fluff: 0.93, cheek: '#f4f1ea', legH: 0.05};
export const PEN_ANC: PenSpec = {...P0, s: 1, h: 0.5, w: 0.3, back: '#5a4a3b', belly: '#cdbfa8', beak: '#4a3b2f', feet: '#6a5a4a', headR: 0.058, beakL: 0.24, flipL: 0.24, fluff: 0.98, legH: 0.06};
export const PEN_GIANT: PenSpec = {...PEN_ANC, s: 3.3, back: '#4c4136', belly: '#bdb09a', beakL: 0.3};
export const PEN_CHICK: PenSpec = {...P0, s: 0.4, h: 0.48, w: 0.36, back: '#9a9488', belly: '#d9d3c4', beak: '#3a3a3a', feet: '#555', headR: 0.1, beakL: 0.05, flipL: 0.16, fluff: 1.1, legH: 0.03};

export const Egg: React.FC<{p: [number, number, number]; s?: number; hot?: number}> = ({p, s = 1, hot = 0}) => (
  <mesh geometry={sph} position={p} scale={[0.035 * s, 0.047 * s, 0.035 * s]} castShadow>
    <meshStandardMaterial color={hot ? '#f4d6b8' : '#efe9dc'} roughness={0.6} emissive={hot ? '#ff5a1a' : '#000'} emissiveIntensity={hot * 0.4} />
  </mesh>
);
