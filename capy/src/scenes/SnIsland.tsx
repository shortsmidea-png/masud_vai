import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {StormShip as _s} from './ScArrival';
import {Crate, Rain, Ship, BeachSet} from './sets';
import {BEACH, Clouds, IslandForest, Lagoon, Smoke, Terrain, islandH} from './S6Island';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {BrokenCrate, Ocean, PalmTree, Sky} from '../components/Env';
import {V3, lerp, path3, prog} from '../lib/util';
import {Snake, big, CORN} from '../components/Snake';
import {coil, slither} from '../lib/snakeMove';
import {gs, gp} from '../lib/sc';
import {MALE, FEMALE} from './SnA';

const lightning = (t: number) => [0.6, 1.35, 3.7, 6.2].reduce((m, a) => Math.max(m, t > a && t < a + 0.16 ? 1 : 0), 0);

/** Island aerial; `speed` stretches the 11.6 s descent to the shot length. */
export const SnIsland: React.FC<{end?: boolean; speed?: number}> = ({end = false, speed = 1}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame / fps) * speed;
  const B: V3 = [BEACH.x, BEACH.y, BEACH.z];
  const ang = 0.3 + t * 0.03;
  const far: V3 = [Math.sin(ang) * 230, 125, Math.cos(ang) * 230];
  const pos = end
    ? path3(t, [[0, [B[0] + 0.6, B[1] + 1.6, B[2] + 4.2]], [1.4, [B[0] + 2, B[1] + 6, B[2] + 16]], [4.6, far]])
    : path3(t, [[0, far], [4, [60, 42, 125]], [8, [20, 16, 76]], [11.6, [B[0] + 2.5, B[1] + 2.0, B[2] + 7.5]]]);
  const target = end
    ? path3(t, [[0, [B[0], B[1] + 0.3, B[2]]], [1.4, [B[0], B[1] + 0.5, B[2] - 1]], [4.6, [0, 10, 0]]])
    : path3(t, [[0, [0, 10, 0]], [4, [0, 12, 10]], [8, [10, 6, 30]], [11.6, [B[0], B[1] + 0.3, B[2]]]]);
  const ph = (x: number, dz: number): V3 => [B[0] + x, islandH(B[0] + x, B[2] + dz), B[2] + dz];
  const m = big(CORN, 1.9);
  const f = big(CORN, 1.7);
  const ym = B[1] + m.r * 0.9;
  return (
    <Stage exposure={1.0}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.85} />
      <Sky top="#3f80c4" horizon="#cfe6f3" sunDir={[0.6, 0.7, 0.45]} glow={0.4} />
      <fog attach="fog" args={['#b9dcf2', 250, 700]} />
      <Sun pos={[120, 160, 90]} intensity={2.6} size={160} />
      <Terrain />
      <Lagoon />
      <Ocean t={t} size={4000} y={0} repeat={260} color="#167f9e" />
      <IslandForest />
      <Smoke t={t} />
      <Clouds t={t} />
      <BrokenCrate position={[B[0] + 0.05, Math.max(B[1], islandH(B[0], B[2] - 1.05)) + 0.02, B[2] - 1.05]} rotation={[0, 0.25, 0]} />
      {[[-4.2, -1.5, 6.5, 0.3, 0.4], [5, -1.2, 7.2, 0.35, 2.6], [-10, -6, 7, 0.3, 1.0], [12, -5, 6.5, 0.35, 2.2], [-16, -3, 6, 0.25, 0.3], [18, -8, 7.5, 0.3, 2.9], [4, -9, 6.8, 0.2, 1.7], [-6, -12, 7.2, 0.3, 0.8]].map(([x, dz, h, l, r], i) => (
        <PalmTree key={i} position={ph(x, dz)} h={h} lean={l} rotY={r} t={t} />
      ))}
      <Snake spec={m} spine={slither(gp([[0, B[0] - 0.9, B[2] + 0.1], [1, B[0] - 0.9, B[2] + 0.1]]), t, {len: m.len, speed: 0.001, y0: ym, amp: 0.1, wl: 0.4, rate: 1}).map((p, i) => [B[0] - 0.8 + i * 0.012 + Math.sin(i * 0.4) * 0.05, ym, B[2] + 0.25 + i * 0.018] as V3).reverse().reverse()} t={t} tongue={0.6 + 0.4 * Math.sin(t * 6)} />
      <Snake spec={f} spine={Array.from({length: 71}).map((_, i) => [B[0] + 0.8 - i * 0.012 - Math.sin(i * 0.4) * 0.05, ym, B[2] + 0.25 + i * 0.016] as V3)} t={t} tongue={0.6 + 0.4 * Math.sin(t * 6 + 2)} />
      <Cam t={t} pos={pos} target={target} fov={42} />
    </Stage>
  );
};

/** storm, ship, crate with two snakes. `speed` slows the original 5.8 s. */
export const SnStorm: React.FC<{speed?: number}> = ({speed = 0.66}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame / fps) * speed;
  const fl = lightning(t);
  const u = prog(t, 1.6, 2.9, (x) => Math.min(1, Math.max(0, x)));
  const falling = t > 1.6 && t < 2.9;
  const C: V3 = [0.4, 0, -8];
  const bob = Math.sin(t * 2.2) * 0.07;
  const cratePos: V3 = t < 1.6 ? [-1, -50, -21] : t < 2.9 ? [lerp(-1, C[0], u), lerp(7, 0.12, u * u), lerp(-21, C[2], u)] : [C[0], 0.1 + bob, C[2]];
  const lid = prog(t, 4.0, 4.6);
  const camPos = path3(t, [[0, [9, 3.4, 6]], [2.0, [6, 3.0, 2]], [3.2, [3.5, 1.6, -1.5]], [4.0, [2.2, 1.3, -4.8]], [5.8, [1.4, 1.1, -5.6]]]);
  const camTarget = path3(t, [[0, [-2, 3, -20]], [2.0, [-0.5, 3.5, -16]], [3.2, [0.4, 0.4, -8]], [5.8, [0.4, 0.45, -8]]]);
  const s1 = big(CORN, 1.0);
  const spA = coil(0.2, 0.0, {len: s1.len, R: 0.1, turns: 2, r: s1.r, headUp: 0.5, yaw: 0.5 + Math.sin(t * 3) * 0.15, t, headDir: [0.5, 0.2], n: 60});
  const spB = coil(-0.22, 0.02, {len: s1.len, R: 0.1, turns: 2, r: s1.r, headUp: 0.4, yaw: 2.4 + Math.sin(t * 2.4) * 0.15, t, headDir: [-0.5, 0.1], n: 60});
  const off = (sp: V3[], y: number) => sp.map((p) => [p[0], p[1] + y, p[2]] as V3);
  return (
    <Stage exposure={0.9}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.35} />
      <Sky top="#1f262c" horizon="#59666f" sunDir={[0, 0.5, -1]} glow={0} />
      <fog attach="fog" args={['#4a5660', 12, 140]} />
      <directionalLight position={[8, 14, 6]} intensity={0.7 + fl * 3} color="#b9c9d6" castShadow />
      <ambientLight intensity={0.12 + fl * 1.2} color="#bcd0e0" />
      <Ocean t={t * 5} y={0} repeat={50} color="#1b3a47" />
      <Ship position={[-2, -0.4, -26]} t={t} />
      <Rain t={t} center={[2, 0, -6]} />
      <group position={cratePos} rotation={[Math.sin(t * 1.9) * 0.07, 0.3, Math.sin(t * 2.3) * 0.08 + (falling ? u * 1.2 : 0)]}>
        <Crate position={[0, 0, 0]} lid={lid} />
        <Snake spec={big(MALE, 0.55)} spine={off(spA, 0.06)} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6)} lod="hi" />
        <Snake spec={big(FEMALE, 0.55)} spine={off(spB, 0.06)} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5 + 1)} lod="hi" />
      </group>
      {t > 2.9 && t < 4.2 && (
        <mesh position={[C[0], 0.03, C[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4 + (t - 2.9) * 1.8, 0.5 + (t - 2.9) * 2.1, 40]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - (t - 2.9) / 1.3)} />
        </mesh>
      )}
      <Cam t={t} pos={camPos} target={camTarget} fov={40} shake={0.03 + 0.03 * Math.sin(t)} />
    </Stage>
  );
};

export const SnCrateBeach: React.FC<{speed?: number}> = ({speed = 0.82}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame / fps) * speed;
  const z = -45 + 42.8 * prog(t, 0, 3.3, (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 1.6));
  const x = 0.3 + Math.sin(t * 0.8) * 0.3;
  const broke = t > 3.35;
  const shake = 0.07 * prog(t, 3.3, 3.4) * (1 - prog(t, 3.5, 4.0));
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t * 3} crate={broke} flat={6} />
      {!broke && <Crate position={[x, -0.02 + Math.sin(t * 2.2) * 0.05, z]} rotation={[Math.sin(t * 1.7) * 0.05, 0.4 + 0.1 * Math.sin(t), Math.sin(t * 2) * 0.05]} />}
      <Cam t={t} pos={path3(t, [[0, [1.4, 1.0, 5.2]], [3.3, [0.9, 0.7, 1.9]], [4.4, [0.6, 0.9, 2.8]]])} target={[x * 0.5, 0.35, Math.max(z, -14)]} fov={40} shake={shake} />
    </Stage>
  );
};
