import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {Crate, Rain, Ship, BeachSet} from './sets';
import {BEACH, Clouds, IslandForest, Lagoon, Smoke, Terrain, islandH} from './S6Island';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Bird, DUCK_F, DUCK_M} from '../components/Bird';
import {BrokenCrate, Ocean, PalmTree, Sky} from '../components/Env';
import {V3, lerp, path3, prog} from '../lib/util';

const lightning = (t: number) => [0.6, 1.35, 3.7].reduce((m, a) => Math.max(m, t > a && t < a + 0.16 ? 1 : 0), 0);

/** A storm hits a cargo ship; the crate falls into the sea; the lid lifts. local 0..5.8 */
export const StormShip: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const fl = lightning(t);
  const u = prog(t, 1.6, 2.9, (x) => Math.min(1, Math.max(0, x)));
  const falling = t > 1.6 && t < 2.9;
  const C: V3 = [0.4, 0, -8];
  const bob = Math.sin(t * 2.2) * 0.07;
  const cratePos: V3 = t < 1.6 ? [-1, -50, -21] : t < 2.9 ? [lerp(-1, C[0], u), lerp(7, 0.12, u * u), lerp(-21, C[2], u)] : [C[0], 0.1 + bob, C[2]];
  const lid = prog(t, 4.0, 4.6);
  const camPos = path3(t, [[0, [9, 3.4, 6]], [2.0, [6, 3.0, 2]], [3.2, [3.5, 1.6, -1.5]], [4.0, [2.2, 1.3, -4.8]], [5.8, [1.4, 1.1, -5.6]]]);
  const camTarget = path3(t, [[0, [-2, 3, -20]], [2.0, [-0.5, 3.5, -16]], [3.2, [0.4, 0.4, -8]], [5.8, [0.4, 0.45, -8]]]);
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
        <Bird spec={DUCK_M} position={[0.28, 0.06, 0.08]} rotation={[0, 2.6, 0]} pose={{t, headPitch: -0.2 + Math.sin(t * 3) * 0.2, bob: Math.sin(t * 4) * 0.004}} />
        <Bird spec={DUCK_F} position={[-0.25, 0.06, -0.05]} rotation={[0, 0.5, 0]} pose={{t, headPitch: -0.1 + Math.sin(t * 2.4 + 1) * 0.2}} />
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

/** Calm dawn: the crate drifts to the shore and breaks apart. local 0..4.4 */
export const CrateBeach: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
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

/** The ducks climb out, tired and thirsty. local 0..4.2 */
export const DucksOut: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const walk = prog(t, 0.4, 2.4);
  const turn = prog(t, 2.2, 3.0);
  const alive = prog(t, 3.3, 3.6);
  const pant = t < 3.2 ? 0.45 + 0.35 * Math.sin(t * 8) : 0;
  const pos = (a: V3, b: V3): V3 => [lerp(a[0], b[0], walk), 0, lerp(a[2], b[2], walk)];
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} crate flat={6} />
      <Bird spec={DUCK_M} position={pos([0.15, 0, -1.0], [0.5, 0, 0.5])} rotation={[0, lerp(-Math.PI / 2, Math.PI, turn), 0]} pose={{t, walk: walk > 0 && walk < 1 ? 0.7 : 0, walkRate: 2, headPitch: t < 3.3 ? 0.45 : -0.25, beakOpen: pant, bodyPitch: t < 3.3 ? 0.08 : 0, flap: alive > 0.1 && alive < 0.95 ? 1 : 0, flapRate: 6}} />
      <Bird spec={DUCK_F} position={pos([-0.15, 0, -1.05], [-0.45, 0, 0.4])} rotation={[0, lerp(-Math.PI / 2, 0, turn), 0]} pose={{t: t + 0.4, walk: walk > 0 && walk < 1 ? 0.7 : 0, walkRate: 2, headPitch: t < 3.3 ? 0.5 : -0.2, beakOpen: pant, bodyPitch: t < 3.3 ? 0.08 : 0, flap: alive > 0.1 && alive < 0.95 ? 1 : 0, flapRate: 6}} />
      <Cam t={t} pos={path3(t, [[0, [0.2, 0.8, 3.4]], [2.4, [0.1, 0.7, 2.6]], [4.2, [0.05, 0.62, 2.1]]])} target={[0, 0.3, path3(t, [[0, [0, 0, -0.5]], [4.2, [0, 0, 0.3]]])[2]]} fov={40} />
    </Stage>
  );
};

/** Old, big island: slow descent to the beach where the pair stands. local 0..11.6 */
export const IslandAerial: React.FC<{end?: boolean}> = ({end = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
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
      <Bird spec={DUCK_F} position={[B[0] - 0.42, B[1], B[2] + 0.25]} rotation={[0, -0.1, 0]} pose={{t, headPitch: 0.4 + 0.3 * Math.sin(t * 5)}} />
      <Bird spec={DUCK_M} position={[B[0] + 0.45, B[1], B[2] + 0.25]} rotation={[0, Math.PI + 0.1, 0]} pose={{t, headPitch: Math.sin(t * 1.7) * 0.08}} />
      <Cam t={t} pos={pos} target={target} fov={42} />
    </Stage>
  );
};
