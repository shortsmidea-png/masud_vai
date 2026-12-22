import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Stage} from '../scenes/common';
import {BeachSet, ForestSet, DuskSet} from '../scenes/sets';
import {Hdri, Sun} from './assets';
import {Cam} from './Cam';
import {V3, lerp, rng, smooth} from './util';
import {makePath} from './snakeMove';
import {Snake, SnakeSpec} from '../components/Snake';

export type SetName = 'beach' | 'forest' | 'dusk' | 'sea' | 'none';
export type CamOut = {pos: V3; target: V3; fov?: number; shake?: number};

export const useT = (speed = 1) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (frame / fps) * speed;
};

/** Generic shot: a set, a camera function and the contents. */
export const Sc: React.FC<{
  set: SetName;
  cam: (t: number) => CamOut;
  children: (t: number) => React.ReactNode;
  flat?: number;
  exposure?: number;
  speed?: number;
  seaK?: number; // sea darkness 0..1
  seed?: number;
  crate?: boolean;
  ao?: number;
  dusk?: boolean;
  floorY?: number;
}> = ({set, cam, children, flat = 8, exposure = 1, speed = 1, seaK = 0.15, seed = 2, crate = false, ao, dusk = false, floorY = -6}) => {
  const t = useT(speed);
  const c = cam(t);
  return (
    <Stage exposure={exposure} ao={ao}>
      {set === 'beach' && <BeachSet t={t} flat={flat} crate={crate} dusk={dusk} />}
      {set === 'forest' && <ForestSet flat={flat} seed={seed} />}
      {set === 'dusk' && <DuskSet flat={flat} seed={seed} />}
      {set === 'sea' && <UnderSea t={t} k={seaK} floorY={floorY} />}
      {children(t)}
      <Cam t={t} pos={c.pos} target={c.target} fov={c.fov ?? 40} shake={c.shake ?? 0} />
    </Stage>
  );
};

/** Underwater: colour fog, bright sand floor, light shafts, coral, fish. */
export const UnderSea: React.FC<{t: number; k?: number; floorY?: number}> = ({t, k = 0.15, floorY = -6}) => {
  const scene = useThree((s) => s.scene);
  const c = new THREE.Color('#2f9fd2').lerp(new THREE.Color('#041a2c'), k);
  scene.background = c;
  scene.fog = new THREE.FogExp2(c.getHex(), lerp(0.05, 0.1, k));
  const corals = React.useMemo(() => {
    const r = rng(11);
    return Array.from({length: 46}).map((_, i) => ({
      x: -22 + r() * 44,
      z: -16 + r() * 22,
      h: 0.5 + r() * 1.7,
      w: 0.25 + r() * 0.5,
      col: ['#ff6a8a', '#ffb23a', '#b46aff', '#ff7a3a', '#47e0c0'][i % 5],
      kind: i % 3,
    }));
  }, []);
  return (
    <>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={lerp(0.9, 0.2, k)} />
      <directionalLight position={[2, 20, 4]} intensity={lerp(2.4, 0.3, k)} color="#bfefff" />
      <ambientLight intensity={lerp(0.35, 0.08, k)} color="#7fc7ff" />
      <mesh position={[0, floorY, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[140, 100]} />
        <meshStandardMaterial color="#c9b98c" roughness={1} />
      </mesh>
      {corals.map((c2, i) => (
        <group key={i} position={[c2.x, floorY, c2.z]}>
          {c2.kind === 0 ? (
            <mesh position={[0, c2.h / 2, 0]} castShadow>
              <coneGeometry args={[c2.w, c2.h, 8]} />
              <meshStandardMaterial color={c2.col} roughness={0.7} />
            </mesh>
          ) : c2.kind === 1 ? (
            <mesh position={[0, c2.h * 0.35, 0]} scale={[c2.w * 1.3, c2.h * 0.6, c2.w * 1.3]} castShadow>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={c2.col} roughness={0.8} />
            </mesh>
          ) : (
            [0, 1, 2].map((j) => (
              <mesh key={j} position={[(j - 1) * c2.w * 0.7, c2.h * 0.4, 0]} rotation={[0, 0, (j - 1) * 0.25]} castShadow>
                <cylinderGeometry args={[c2.w * 0.18, c2.w * 0.3, c2.h * 0.9, 8]} />
                <meshStandardMaterial color={c2.col} roughness={0.7} />
              </mesh>
            ))
          )}
        </group>
      ))}
      <FishSchool t={t} floorY={floorY} />
    </>
  );
};

export const FishSchool: React.FC<{t: number; floorY?: number; n?: number; center?: V3; color?: string}> = ({t, floorY = -6, n = 40, center, color = '#ffd23a'}) => {
  const items = React.useMemo(() => {
    const r = rng(5);
    return Array.from({length: n}).map(() => ({a: r() * 6.28, rad: 1 + r() * 2.5, y: r() * 1.6, sp: 0.5 + r() * 0.5, ph: r() * 6}));
  }, [n]);
  const c = center ?? [4, floorY + 2.2, -3];
  return (
    <>
      {items.map((it, i) => {
        const a = it.a + t * it.sp;
        const x = c[0] + Math.cos(a) * it.rad * 1.6;
        const z = c[2] + Math.sin(a) * it.rad;
        return (
          <mesh key={i} position={[x, c[1] + it.y + Math.sin(t * 2 + it.ph) * 0.1, z]} rotation={[0, -a, 0]} scale={[0.22, 0.09, 0.05]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={i % 4 === 0 ? '#ff7a3a' : color} roughness={0.35} />
          </mesh>
        );
      })}
    </>
  );
};

/** Key path on the ground: [time, x, z] */
export const gp = (keys: [number, number, number][]) => makePath(keys.map(([t, x, z]) => [t, x, 0, z]));
/** key path 3D */
export const p3 = (keys: [number, number, number, number][]) => makePath(keys);

export const Frog: React.FC<{position: V3; rotY?: number; s?: number; hop?: number; color?: string}> = ({position, rotY = 0, s = 1, hop = 0, color = '#4fa83a'}) => (
  <group position={[position[0], position[1] + Math.abs(Math.sin(hop * 6)) * hop * 0.08, position[2]]} rotation={[0, rotY, 0]} scale={s}>
    <mesh position={[0, 0.045, 0]} scale={[0.05, 0.04, 0.065]} castShadow>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color={color} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.07, 0.06]} scale={[0.04, 0.03, 0.035]} castShadow>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color={color} roughness={0.35} />
    </mesh>
    {[-1, 1].map((sd) => (
      <group key={sd}>
        <mesh position={[sd * 0.022, 0.1, 0.07]} scale={0.014}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#f0e68c" />
        </mesh>
        <mesh position={[sd * 0.04, 0.015, -0.03]} scale={[0.02, 0.014, 0.05]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 0.03, 0.025]} scale={[0.04, 0.03, 0.045]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color="#e8f0a0" />
    </mesh>
  </group>
);

export const Lizard: React.FC<{position: V3; rotY?: number; s?: number}> = ({position, rotY = 0, s = 1}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={s}>
    <mesh position={[0, 0.02, 0]} scale={[0.025, 0.02, 0.09]} castShadow>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#6f8a3a" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.025, 0.1]} scale={[0.02, 0.015, 0.03]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color="#6f8a3a" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.015, -0.17]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.012, 0.16, 8]} />
      <meshStandardMaterial color="#6f8a3a" roughness={0.5} />
    </mesh>
    {[-1, 1].map((sd) => [0.045, -0.05].map((z, j) => (
      <mesh key={sd + '' + j} position={[sd * 0.03, 0.008, z]} scale={[0.02, 0.006, 0.012]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshStandardMaterial color="#5a7230" />
      </mesh>
    )))}
  </group>
);

/** Pig or deer: simple four-legged body. */
export const Beast: React.FC<{position: V3; rotY?: number; s?: number; kind?: 'pig' | 'deer'; t?: number; walk?: number}> = ({position, rotY = 0, s = 1, kind = 'pig', t = 0, walk = 0}) => {
  const pig = kind === 'pig';
  const body = pig ? '#d99a8c' : '#a8754a';
  const lh = pig ? 0.28 : 0.55;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <group position={[0, lh + 0.2, 0]}>
        <mesh scale={[pig ? 0.55 : 0.5, pig ? 0.3 : 0.26, 0.28]} castShadow>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={body} roughness={0.8} />
        </mesh>
        <mesh position={[pig ? 0.55 : 0.55, pig ? 0.0 : 0.25, 0]} scale={pig ? [0.22, 0.2, 0.2] : [0.18, 0.12, 0.1]} castShadow>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={body} roughness={0.8} />
        </mesh>
        {!pig && <mesh position={[0.4, 0.15, 0]} rotation={[0, 0, -0.8]} scale={[0.07, 0.3, 0.07]}><sphereGeometry args={[1, 8, 8]} /><meshStandardMaterial color={body} /></mesh>}
        {pig && <mesh position={[0.76, -0.02, 0]} scale={[0.05, 0.08, 0.1]}><sphereGeometry args={[1, 8, 8]} /><meshStandardMaterial color="#e8a8a0" /></mesh>}
        {[-1, 1].map((sd) => [0.35, -0.35].map((x, j) => (
          <mesh key={sd + '' + j} position={[x, -lh / 2 - 0.1, sd * 0.16 + Math.sin(t * 6 + j * Math.PI + sd) * 0 ]} rotation={[0, 0, Math.sin(t * 6 + (j + (sd > 0 ? 1 : 0)) * Math.PI) * 0.4 * walk]} scale={[0.05, lh / 2 + 0.05, 0.05]} castShadow>
            <cylinderGeometry args={[1, 0.8, 1, 8]} />
            <meshStandardMaterial color={pig ? '#c88a7c' : '#8a5e3a'} />
          </mesh>
        )))}
      </group>
    </group>
  );
};

export const Bus: React.FC<{position: V3; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[12, 2.6, 2.5]} />
      <meshStandardMaterial color="#f2b600" roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.95, 1.26]}>
      <boxGeometry args={[11, 0.8, 0.02]} />
      <meshStandardMaterial color="#223a52" roughness={0.2} />
    </mesh>
    {[-4, 4].map((x) => [-1.2, 1.2].map((z) => (
      <mesh key={x + '' + z} position={[x, 0.45, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.3, 16]} />
        <meshStandardMaterial color="#111" roughness={0.9} />
      </mesh>
    )))}
  </group>
);

export const Rocks: React.FC<{items: [number, number, number, number][]}> = ({items}) => null;
export {smooth};
export type {SnakeSpec};
export {Snake, Sun};

import {slither} from './snakeMove';
/** ground snake spine following a head path */
export const gs = (path: (tau: number) => V3, t: number, spec: SnakeSpec, o: {speed?: number; amp?: number; wl?: number; rate?: number; n?: number; y?: number} = {}) =>
  slither(path, t, {len: spec.len, speed: o.speed ?? 1, y0: o.y ?? spec.r * 0.95, amp: o.amp ?? spec.len * 0.05, wl: o.wl ?? spec.len * 0.3, rate: o.rate ?? 7, n: o.n ?? 70});

export type SwarmProps = {
  spec: SnakeSpec;
  t: number;
  count: number;
  seed?: number;
  radius?: number; // spread
  center?: [number, number];
  speed?: number;
  lod?: 'hi' | 'lo';
  n?: number;
  tint?: string[];
  heading?: (i: number, r: () => number) => {x0: number; z0: number; x1: number; z1: number; t0: number; t1: number} | null;
  scaleVar?: number;
};
/** many snakes wandering on loops (or heading to targets) */
export const Swarm: React.FC<SwarmProps> = ({spec, t, count, seed = 1, radius = 6, center = [0, 0], speed = 0.6, lod = 'lo', n = 16, tint, heading, scaleVar = 0.25}) => {
  const items = React.useMemo(() => {
    const r = rng(seed);
    return Array.from({length: 600}).map((_, i) => {
      const hd = heading ? heading(i, r) : null;
      return {
        cx: center[0] + (r() - 0.5) * radius * 2,
        cz: center[1] + (r() - 0.5) * radius * 2,
        R: 0.5 + r() * 1.4,
        a0: r() * 6.28,
        w: (0.4 + r() * 0.7) * (r() < 0.5 ? -1 : 1) * speed,
        k: 1 - scaleVar / 2 + r() * scaleVar,
        col: tint ? tint[i % tint.length] : undefined,
        hd,
      };
    });
  }, [seed, radius, center[0], center[1], speed, scaleVar]);
  return (
    <>
      {items.slice(0, Math.max(0, Math.min(600, Math.floor(count)))).map((it, i) => {
        const sp = it.col ? ({...spec, base: it.col} as SnakeSpec) : spec;
        const path = (tau: number): V3 => {
          if (it.hd) {
            const u = Math.min(1, Math.max(0, (tau - it.hd.t0) / (it.hd.t1 - it.hd.t0)));
            return [lerp(it.hd.x0, it.hd.x1, u) + (tau > it.hd.t1 ? (tau - it.hd.t1) * 0.3 : 0), 0, lerp(it.hd.z0, it.hd.z1, u) + Math.sin(tau * 3 + i) * 0.1];
          }
          return [it.cx + Math.cos(it.a0 + it.w * tau) * it.R, 0, it.cz + Math.sin(it.a0 + it.w * tau) * it.R];
        };
        const len = spec.len * it.k;
        const sa = {...sp, len, r: sp.r * it.k};
        return <Snake key={i} spec={sa} spine={slither(path, t, {len, speed: Math.max(0.2, Math.abs(it.w) * it.R * 1.0), y0: sa.r * 0.95, amp: len * 0.06, wl: len * 0.3, rate: 7, n})} t={t} lod={lod} />;
      })}
    </>
  );
};
