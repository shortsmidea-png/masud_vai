import React, {useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../lib/util';

/** One cat body plan, +x is forward. s=1 is a ~0.5 m house cat. */
export type CatSpec = {
  cat: true;
  s: number;
  bodyLen: number;
  bodyH: number;
  bodyW: number;
  legLen: number;
  legR: number;
  headR: number;
  muzzle?: number; // muzzle length multiplier
  earL: number;
  tailLen: number;
  tailR: number;
  color: string;
  belly: string;
  stripe?: string;
  spots?: string;
  eye: string;
  eyeS?: number; // eye size multiplier
  fangs?: number; // saber canine length (m, before scale), 0 = none
  webbed?: boolean;
  wet?: boolean;
  chest?: number; // chest/shoulder bulk multiplier
  nose?: string;
  seed?: number;
};

export type CatPose = {
  t: number;
  walk?: number;
  rate?: number;
  mouth?: number;
  headPitch?: number; // + looks down
  headYaw?: number;
  bodyPitch?: number; // + nose down
  crouch?: number;
  swim?: number;
  tailUp?: number; // 0 low .. 1 up
  sit?: number;
  lie?: number;
  hang?: number; // 0..1 body tilted for climbing
};

const sph = new THREE.SphereGeometry(1, 20, 14);
const cone = new THREE.ConeGeometry(1, 1, 5);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
const leg = new THREE.CylinderGeometry(1, 0.62, 1, 10);

const M: React.FC<{c: string; r?: number; wet?: boolean}> = ({c, r = 0.85, wet}) => (
  <meshPhysicalMaterial color={c} roughness={wet ? 0.35 : r} clearcoat={wet ? 0.6 : 0} />
);

export const Cat: React.FC<{spec: CatSpec; pose: CatPose; position?: [number, number, number]; rotY?: number; scale?: number; lod?: 'hi' | 'lo'}> = ({spec: S, pose: P, position = [0, 0, 0], rotY = 0, scale = 1, lod = 'hi'}) => {
  const t = P.t;
  const walk = P.walk ?? 0;
  const rate = P.rate ?? 1.6;
  const ph = t * rate * Math.PI * 2;
  const crouch = P.crouch ?? 0;
  const swim = P.swim ?? 0;
  const sit = P.sit ?? 0;
  const lie = P.lie ?? 0;
  const jaw = P.mouth ?? 0;
  const tailUp = P.tailUp ?? 0.35;
  const chest = S.chest ?? 1;
  const legLen = S.legLen * (1 - 0.5 * crouch - 0.55 * lie - 0.2 * sit) * (1 - 0.3 * swim);
  const bob = Math.abs(Math.sin(ph)) * 0.012 * walk;
  const bodyY = legLen + S.bodyH * 0.5 + bob - swim * 0.02;
  const hipX = S.bodyLen * 0.33;
  const bl = S.bodyLen;

  const mats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({color: S.color, roughness: S.wet ? 0.4 : 0.9, clearcoat: S.wet ? 0.5 : 0});
    const belly = new THREE.MeshPhysicalMaterial({color: S.belly, roughness: 0.9});
    return {body, belly};
  }, [S.color, S.belly, S.wet]);

  // pattern marks sit on the body surface
  const marks = useMemo(() => {
    const r = rng(S.seed ?? 3);
    const out: {x: number; a: number; sx: number; sy: number; sz: number}[] = [];
    if (S.stripe) {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const x = (-0.42 + (i / (n - 1)) * 0.78) * bl;
        for (let k = -5; k <= 5; k++) out.push({x, a: k * 0.27, sx: bl * 0.026, sy: S.bodyH * 0.03, sz: S.bodyW * 0.15});
      }
    }
    if (S.spots) {
      const n = lod === 'lo' ? 16 : 34;
      for (let i = 0; i < n; i++) out.push({x: (r() - 0.5) * 0.85 * bl, a: (r() - 0.5) * 2.5, sx: bl * (0.02 + r() * 0.02), sy: S.bodyH * 0.025, sz: S.bodyW * 0.07});
    }
    return out;
  }, [S.stripe, S.spots, S.seed, bl, S.bodyH, S.bodyW, lod]);
  const markCol = S.stripe ?? S.spots ?? '#222';

  const legs: [number, number, number][] = [
    [hipX, 1, 0],
    [hipX, -1, 1],
    [-hipX, 1, 1],
    [-hipX, -1, 0],
  ];
  const tailSeg = 7;
  const ts = (i: number) => {
    const k = i / tailSeg;
    return tailUp * (0.2 + 1.5 * k) - 0.15 + Math.sin(t * 2.2 - i * 0.7) * 0.09 * (0.4 + k) + walk * Math.sin(ph - i * 0.5) * 0.05;
  };
  const ehs = S.headR;
  const tailNode = (i: number): React.ReactNode => {
    if (i >= tailSeg) return null;
    const segL = S.tailLen / tailSeg;
    const dark = i >= tailSeg - 2 && !!S.stripe;
    const bend = -(tailUp - 0.4) * 0.3 + Math.sin(t * 2.2 - i * 0.7) * 0.05 * (0.4 + i / tailSeg) + walk * Math.sin(ph - i * 0.5) * 0.03;
    return (
      <group position={[i === 0 ? 0 : segL, 0, 0]} rotation={[0, 0, i === 0 ? 0 : bend]}>
        <mesh geometry={sph} scale={[segL * 0.62, S.tailR * (1 - i * 0.05), S.tailR * (1 - i * 0.05)]} position={[segL * 0.5, 0, 0]} castShadow material={dark ? undefined : mats.body}>
          {dark && <M c="#1c1815" r={0.9} />}
        </mesh>
        {tailNode(i + 1)}
      </group>
    );
  };
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={S.s * scale}>
      <group position={[0, bodyY, 0]} rotation={[swim * 0.05, 0, -(P.bodyPitch ?? 0) + sit * 0.7 - (P.hang ?? 0) * 0.5]}>
        {/* torso */}
        <mesh geometry={sph} scale={[bl * 0.5, S.bodyH * 0.5, S.bodyW * 0.5]} castShadow receiveShadow material={mats.body} />
        <mesh geometry={sph} scale={[bl * 0.3, S.bodyH * 0.5 * Math.min(chest, 1.12), S.bodyW * 0.5 * Math.min(chest, 1.12)]} position={[bl * 0.2, 0, 0]} castShadow material={mats.body} />
        <mesh geometry={sph} scale={[bl * 0.38, S.bodyH * 0.38, S.bodyW * 0.44]} position={[0, -S.bodyH * 0.16, 0]} material={mats.belly} />
        {marks.map((m, i) => {
          const y = Math.cos(m.a) * S.bodyH * 0.5 * (1 - (m.x / (bl * 0.5)) ** 2 * 0.5);
          const z = Math.sin(m.a) * S.bodyW * 0.5 * (1 - (m.x / (bl * 0.5)) ** 2 * 0.5);
          return <mesh key={i} geometry={sph} position={[m.x, y * 0.97, z * 0.97]} rotation={[m.a, 0, 0]} scale={[m.sx, m.sy, m.sz]}><M c={markCol} r={0.95} /></mesh>;
        })}

        {/* head */}
        <group position={[bl * 0.5, S.bodyH * 0.22, 0]} rotation={[0, P.headYaw ?? 0, -(P.headPitch ?? 0)]}>
          <mesh geometry={sph} scale={[ehs * 1.0, ehs * 0.9, ehs * 1.12]} position={[ehs * 0.35, 0, 0]} castShadow material={mats.body} />
          <mesh geometry={sph} scale={[ehs * 0.55 * (S.muzzle ?? 1), ehs * 0.4, ehs * 0.55]} position={[ehs * 1.05, -ehs * 0.28, 0]} material={mats.belly} />
          <mesh geometry={sph} scale={[ehs * 0.14, ehs * 0.1, ehs * 0.16]} position={[ehs * (1.05 + 0.5 * (S.muzzle ?? 1)), -ehs * 0.12, 0]}><M c={S.nose ?? '#d98a8a'} r={0.5} /></mesh>
          {/* eyes */}
          {[-1, 1].map((sd) => (
            <group key={'e' + sd} position={[ehs * 0.95, ehs * 0.18, sd * ehs * 0.5]} rotation={[0, sd * -0.35, 0]}>
              <mesh geometry={sph} scale={[ehs * 0.17 * (S.eyeS ?? 1), ehs * 0.2 * (S.eyeS ?? 1), ehs * 0.17 * (S.eyeS ?? 1)]}><meshStandardMaterial color={S.eye} roughness={0.2} emissive={S.eye} emissiveIntensity={0.25} /></mesh>
              <mesh geometry={sph} scale={[ehs * 0.04, ehs * 0.17 * (S.eyeS ?? 1), ehs * 0.04]} position={[ehs * 0.1 * (S.eyeS ?? 1), 0, 0]}><M c="#050505" r={0.3} /></mesh>
            </group>
          ))}
          {/* ears */}
          {[-1, 1].map((sd) => (
            <group key={'r' + sd} position={[ehs * 0.1, ehs * 0.72, sd * ehs * 0.62]} rotation={[sd * 0.25, 0, sd * -0.28]}>
              <mesh geometry={cone} scale={[ehs * 0.5, S.earL, ehs * 0.3]} position={[0, S.earL * 0.45, 0]} castShadow material={mats.body} />
              <mesh geometry={cone} scale={[ehs * 0.32, S.earL * 0.75, ehs * 0.14]} position={[ehs * 0.05, S.earL * 0.35, 0]}><M c="#d9a0a0" r={0.9} /></mesh>
            </group>
          ))}
          {/* whiskers */}
          {lod === 'hi' && [-1, 1].flatMap((sd) => [-0.12, 0, 0.12].map((a, k) => (
            <mesh key={`w${sd}${k}`} geometry={cyl} position={[ehs * 1.2, -ehs * 0.18 + a * ehs * 0.5, sd * ehs * 0.5]} rotation={[sd * 1.25, 0, a * 1.6]} scale={[0.0012, ehs * 1.5, 0.0012]}><M c="#f2f2f2" r={0.5} /></mesh>
          )))}
          {/* lower jaw + fangs */}
          <group position={[ehs * 0.95, -ehs * 0.38, 0]} rotation={[0, 0, -jaw * 0.7]}>
            <mesh geometry={sph} scale={[ehs * 0.42 * (S.muzzle ?? 1), ehs * 0.14, ehs * 0.36]} position={[ehs * 0.12, -ehs * 0.04, 0]} material={mats.belly} />
          </group>
          {(S.fangs ?? 0) > 0 && [-1, 1].map((sd) => (
            <mesh key={'f' + sd} geometry={cone} position={[ehs * 1.25, -ehs * 0.55 - (S.fangs ?? 0) * 0.45 - jaw * 0.02, sd * ehs * 0.28]} rotation={[0, 0, Math.PI]} scale={[ehs * 0.09, S.fangs, ehs * 0.09]}><M c="#f6f1e2" r={0.3} /></mesh>
          ))}
        </group>

        {/* tail */}
        <group position={[-bl * 0.46, S.bodyH * 0.1, 0]} rotation={[0, Math.sin(t * 1.3) * 0.12, Math.PI - 0.3]}>
          {tailNode(0)}
        </group>
      </group>

      {/* legs */}
      {legs.map(([x, sd, o], i) => {
        const sw = Math.sin(ph + o * Math.PI) * 0.7 * walk + (swim ? Math.sin(ph * 2.2 + o * 3) * 0.9 * swim : 0);
        const lift = Math.max(0, Math.cos(ph + o * Math.PI)) * 0.4 * walk;
        const L = legLen + S.bodyH * 0.3;
        const front = x > 0;
        return (
          <group key={i} position={[x, bodyY - S.bodyH * 0.2, sd * S.bodyW * 0.36]} rotation={[0, 0, sw]}>
            <mesh geometry={leg} scale={[S.legR * (front ? 1.05 : 1.2), L * 0.92, S.legR * (front ? 1.05 : 1.2)]} position={[0, -L * 0.46, 0]} castShadow material={mats.body} />
            <mesh geometry={sph} scale={[S.legR * (S.webbed ? 2.3 : 1.6), S.legR * 0.95, S.legR * (S.webbed ? 1.7 : 1.35)]} position={[S.legR * 0.7, -L * 0.93 + lift * 0.05 + S.legR * 0.5, 0]} castShadow material={mats.belly} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------------- species ---------------- */
const base = {cat: true as const, nose: '#d98a8a'};

export const HOUSE_M: CatSpec = {...base, s: 1, bodyLen: 0.5, bodyH: 0.2, bodyW: 0.17, legLen: 0.17, legR: 0.03, headR: 0.085, earL: 0.055, tailLen: 0.38, tailR: 0.024, color: '#d98a3a', belly: '#f0d6a8', stripe: '#8a4c1a', eye: '#8fd24a', seed: 4};
export const HOUSE_F: CatSpec = {...base, s: 0.92, bodyLen: 0.46, bodyH: 0.19, bodyW: 0.16, legLen: 0.16, legR: 0.028, headR: 0.08, earL: 0.052, tailLen: 0.36, tailR: 0.022, color: '#9a9aa0', belly: '#ecebe6', stripe: '#3d3d44', eye: '#e8c43a', seed: 5};

export const SURF_CAT: CatSpec = {...base, s: 1.75, bodyLen: 0.6, bodyH: 0.25, bodyW: 0.23, legLen: 0.13, legR: 0.04, headR: 0.1, muzzle: 0.9, earL: 0.04, tailLen: 0.26, tailR: 0.035, color: '#8a8670', belly: '#cfc9b0', spots: '#2a2824', eye: '#d6b43a', webbed: true, wet: true, chest: 1.1, seed: 7};
export const CANOPY_CAT: CatSpec = {...base, s: 1.45, bodyLen: 0.52, bodyH: 0.16, bodyW: 0.14, legLen: 0.2, legR: 0.026, headR: 0.078, muzzle: 0.85, earL: 0.05, tailLen: 0.72, tailR: 0.026, color: '#dcae52', belly: '#f4e6c0', spots: '#4a2a12', eye: '#2a1a0a', eyeS: 1.55, seed: 9};
export const PEAK_STALKER: CatSpec = {...base, s: 3.2, bodyLen: 0.62, bodyH: 0.3, bodyW: 0.26, legLen: 0.2, legR: 0.042, headR: 0.125, muzzle: 1.05, earL: 0.05, tailLen: 0.3, tailR: 0.05, color: '#a58660', belly: '#d8c4a0', stripe: '#3c2a1c', eye: '#f0c030', fangs: 0.1, chest: 1.3, seed: 12};
