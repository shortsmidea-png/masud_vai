import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Shot, ShotCfg, Pond, BirdsUp, Moon, ActorCfg, CamKey} from './scenes/CS';
import {Aerial} from './scenes/Aerial';
import {Rain, Crate, Ship} from './scenes/sets';
import {Penguin, PenSpec, PEN_COLD, PEN_GAL, PEN_ANC, PEN_GIANT, PEN_CHICK, Egg} from './components/Penguin';
import {ProofTag, SpeciesTag, YearCounter, EndTitle, Cue} from './overlay/Overlays';
import {CountUp} from './overlay/Extra';
import {Ocean, Sky} from './components/Env';
import {Hdri, Sun} from './lib/assets';
import {Cam} from './lib/Cam';
import {Stage} from './scenes/common';
import {V3, smooth, lerp} from './lib/util';
import {FPS} from './config';

export const AUDIO = 650.61;
export const DURATION = 654;
export const TOTAL = Math.round(DURATION * FPS);

const r = (t: number, a: number, b: number) => smooth(Math.min(1, Math.max(0, (t - a) / (b - a))));
/** blend two cat species (numbers lerp, colours lerp) */
export const lerpPen = (a: PenSpec, b: PenSpec, k: number): PenSpec => {
  const o: any = {...a};
  (Object.keys(a) as (keyof PenSpec)[]).forEach((key) => {
    const va: any = a[key];
    const vb: any = b[key];
    if (typeof va === 'number' && typeof vb === 'number') o[key] = lerp(va, vb, k);
    else if (typeof va === 'string' && va.startsWith('#') && typeof vb === 'string' && vb.startsWith('#')) o[key] = '#' + new THREE.Color(va).lerp(new THREE.Color(vb), k).getHexString();
  });
  o.bare = lerp(a.bare ?? 0, b.bare ?? 0, k);
  return o as PenSpec;
};

const forest = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'forest', cam, actors, extra, flat: 12, ...o});
const dusk = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'dusk', cam, actors, extra, flat: 16, exposure: 0.95, ...o});
const beach = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'beach', cam, actors, extra, flat: 14, ...o});
const sea = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'sea', cam, actors, extra, floorY: -7, ...o});
const idle = (spec: PenSpec | ((t: number) => PenSpec), x: number, z: number, yaw = 0, pose: ActorCfg['pose'] = {}, o: Partial<ActorCfg> = {}): ActorCfg => ({spec, at: [x, z], yaw, pose, ...o});
const FACE_CAM_UNUSED = -Math.PI / 2;
const TO_SEA = Math.PI / 2;

/* ---------- small props ---------- */
const Fish: React.FC<{p: V3; ry?: number; s?: number; t?: number}> = ({p, ry = 0, s = 1, t = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <mesh scale={[0.16, 0.05, 0.03]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#b9d3e0" roughness={0.25} metalness={0.6} /></mesh>
    <mesh position={[-0.17, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.05, 0.07, 0.01]}><coneGeometry args={[1, 1, 3]} /><meshStandardMaterial color="#8fb0c4" /></mesh>
    <group rotation={[0, Math.sin(t * 14) * 0.4, 0]} />
  </group>
);
const Shoal: React.FC<{t: number; n?: number; y?: number; z?: number}> = ({t, n = 26, y = 1.6, z = 0}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const a = t * 0.8 + i * 0.7;
      return <Fish key={i} p={[Math.sin(a) * 3.2 + (i % 5) * 0.4 - 6 + (t % 12), y + Math.sin(i * 1.7 + t) * 0.8, z + Math.cos(a * 0.7 + i) * 2]} ry={Math.PI + Math.sin(a) * 0.2} s={1.2} t={t} />;
    })}
  </>
);
const Rocks: React.FC = () => (
  <>
    {[[-4, -2, 1.6], [3.5, -3, 2.2], [0.5, -5, 3], [-7, -6, 2.4], [7, -5, 2.8]].map(([x, z, s], i) => (
      <mesh key={i} position={[x, s * 0.35, z]} scale={[s, s * 0.8, s]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7d7468" roughness={1} />
      </mesh>
    ))}
  </>
);

type SceneEntry = {from: number; to: number; C: React.FC};
const S = (from: number, to: number, cfg: ShotCfg): SceneEntry => ({from, to, C: () => <Shot {...cfg} />});
const A = (from: number, to: number, props: React.ComponentProps<typeof Aerial>): SceneEntry => ({from, to, C: () => <Aerial {...props} />});

/** ocean shot: crate on the sea (storm / night / sunset) */
const SeaFloe: React.FC<{mode: 'storm' | 'calm' | 'sunset'; cams: CamKey[]; pens?: boolean; ship?: boolean}> = ({mode, cams, pens = true, ship = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const storm = mode === 'storm';
  const sun = mode === 'sunset';
  const flash = storm ? [0.6, 1.9, 3.8, 5.5].reduce((m, a) => Math.max(m, t > a && t < a + 0.14 ? 1 : 0), 0) : 0;
  const ck = cams.map((c) => c) as CamKey[];
  const pos = (() => {
    // simple linear interpolation of camera keys
    let i = 0;
    while (i < ck.length - 2 && t > ck[i + 1][0]) i++;
    const a = ck[i], b = ck[Math.min(i + 1, ck.length - 1)];
    const k = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
    const L = (u: V3, v: V3): V3 => [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)];
    return {p: L(a[1], b[1]), tg: L(a[2], b[2])};
  })();
  const bob = storm ? 1.6 : 0.6;
  return (
    <Stage exposure={storm ? 0.85 : sun ? 0.95 : 1}>
      <Hdri file={storm ? 'textures/hdri/quarry_01_1k.hdr' : 'textures/hdri/blouberg_sunrise_2_1k.hdr'} background={false} intensity={storm ? 0.3 : sun ? 0.5 : 0.9} rotation={3.6} />
      <Sky top={storm ? '#1b2229' : sun ? '#3a5a90' : '#3f80c4'} horizon={storm ? '#59666f' : sun ? '#f2a070' : '#d5e8f4'} sunDir={sun ? [-0.6, 0.12, -1] : storm ? [0, 0.5, -1] : [0.5, 0.6, -0.8]} sunColor={sun ? '#ff9a58' : '#fff'} glow={sun ? 0.9 : storm ? 0 : 0.4} />
      <fog attach="fog" args={[storm ? '#4a5660' : sun ? '#d8a080' : '#c5dff0', storm ? 8 : 30, storm ? 70 : 400]} />
      {storm ? <directionalLight position={[8, 14, 6]} intensity={0.7 + flash * 3} color="#b9c9d6" castShadow /> : <Sun pos={sun ? [-30, 8, -60] : [30, 50, -40]} intensity={sun ? 2 : 2.6} size={40} color={sun ? '#ff9a58' : '#fff'} />}
      {storm && <ambientLight intensity={0.15 + flash * 1.2} color="#bcd0e0" />}
      <Ocean t={t * (storm ? 6 : 2)} size={4000} y={0} repeat={200} color={storm ? '#26404a' : sun ? '#2a5a78' : '#167f9e'} />
      {storm && <Rain t={t} center={[0, 0, 0]} n={900} />}
      {ship && <Ship position={[-9, -0.3, -16]} t={t} />}
      <group position={[0, 0.12 + Math.sin(t * 1.7) * 0.1 * bob, 0]} rotation={[Math.sin(t * 1.3) * 0.12 * bob, 0.5, Math.sin(t * 1.1) * 0.16 * bob]}>
        <mesh position={[0, -0.05, 0]} castShadow receiveShadow><cylinderGeometry args={[1.25, 1.5, 0.4, 24]} /><meshStandardMaterial color="#e6f1f6" roughness={0.35} /></mesh>
        {pens && (
          <>
            <Penguin spec={PEN_COLD} pose={{t, headPitch: 0.1, flip: storm ? 0.3 : 0}} position={[-0.35, 0.15, 0.1]} rotY={0.9} />
            <Penguin spec={PEN_COLD} pose={{t: t + 1, headPitch: 0.15, flip: storm ? 0.3 : 0}} position={[0.35, 0.15, -0.1]} rotY={2.4} />
          </>
        )}
      </group>
      <Cam t={t} pos={pos.p} target={pos.tg} fov={42} shake={storm ? 0.04 : 0.008} />
    </Stage>
  );
};
const SC = (from: number, to: number, props: React.ComponentProps<typeof SeaFloe>): SceneEntry => ({from, to, C: () => <SeaFloe {...props} />});


/* ---------- penguin-specific props ---------- */
const LavaGround: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 4]} receiveShadow><planeGeometry args={[80, 30]} /><meshStandardMaterial color="#1f1b19" roughness={1} /></mesh>
    {[[-6, 1.5, 1.0], [5, 0.5, 0.8], [-3, -1, 0.5], [8, 3, 1.3], [-9, 4, 1.4], [2.5, -1.4, 0.45], [-1.5, 6, 0.9], [0, -0.3, 0.3], [11, 0, 1.0], [-12, 0, 1.2]].map(([x, z, sc], i) => (
      <mesh key={i} position={[x, sc * 0.3, z]} rotation={[0, i, 0]} scale={[sc * 1.3, sc * 0.75, sc]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={i % 2 ? '#2d2724' : '#3a322e'} roughness={1} />
      </mesh>
    ))}
  </>
);
const Cave: React.FC<{p: V3; s?: number; ry?: number}> = ({p, s = 1, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <mesh position={[-0.55, 0.3, 0]} scale={[0.35, 0.6, 0.7]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#2d2724" roughness={1} /></mesh>
    <mesh position={[0.55, 0.3, 0]} scale={[0.35, 0.6, 0.7]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#2a2522" roughness={1} /></mesh>
    <mesh position={[0, 0.72, 0]} scale={[0.85, 0.3, 0.75]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#332c28" roughness={1} /></mesh>
    <mesh position={[0, 0.3, -0.5]} scale={[0.7, 0.55, 0.12]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#080707" roughness={1} /></mesh>
  </group>
);
const ColdCoast: React.FC<{cams: CamKey[]; pens: {spec: PenSpec; p: V3; ry: number; pose?: any}[]}> = ({cams, pens}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i < cams.length - 2 && t > cams[i + 1][0]) i++;
  const a = cams[i], b = cams[Math.min(i + 1, cams.length - 1)];
  const k = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const L = (u: V3, v: V3): V3 => [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)];
  return (
    <Stage exposure={0.95}>
      <Sky top="#7f95a6" horizon="#d4dde3" sunDir={[0.3, 0.3, -1]} sunColor="#fff" glow={0.1} />
      <fog attach="fog" args={['#c8d2d9', 18, 140]} />
      <ambientLight intensity={0.8} color="#dbe6ee" />
      <directionalLight position={[6, 10, 6]} intensity={1.6} color="#e8f0f6" castShadow />
      <Ocean t={t * 1.5} size={2000} y={0} repeat={120} color="#1f4a5e" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 16]} receiveShadow><planeGeometry args={[120, 36]} /><meshStandardMaterial color="#e9eef1" roughness={1} /></mesh>
      {[[-6, 2, 1.2], [4, 1, 0.9], [8, 4, 1.5], [-9, 6, 1.3], [1, -0.5, 0.6]].map(([x, z, sc], i2) => (
        <mesh key={i2} position={[x, sc * 0.3, z]} scale={[sc * 1.4, sc * 0.8, sc]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6d7378" roughness={1} /></mesh>
      ))}
      {pens.map((q, j) => <Penguin key={j} spec={q.spec} pose={{t: t + j * 0.7, ...(q.pose ?? {})}} position={q.p} rotY={q.ry} />)}
      <Cam t={t} pos={L(a[1], b[1])} target={L(a[2], b[2])} fov={40} shake={0.004} />
    </Stage>
  );
};
const CC = (from: number, to: number, props: React.ComponentProps<typeof ColdCoast>): SceneEntry => ({from, to, C: () => <ColdCoast {...props} />});

/* ================= TIMELINE ================= */
const FACE = -Math.PI / 2;
const SEA = Math.PI / 2;
const walkK = (x0: number, z0: number, x1: number, z1: number, d: number): ActorCfg['keys'] => [[0, x0, z0, 0], [d, x1, z1, 0]];
const PANT = {pant: 1, flip: 0.9, hunch: 0.3};
const lava = (cam: CamKey[], actors: ActorCfg[], extra?: (t: number) => React.ReactNode, o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'beach', cam, actors, extra: (t: number) => <><LavaGround />{extra?.(t)}</>, flat: 14, exposure: 1.05, ...o});
const swimK = (x0: number, x1: number, d: number, y = -1.1, z = 0): ActorCfg['keys'] => [[0, x0, z, y], [d, x1, z, y]];
const SW = {swim: 1};

const PenCrowd: React.FC<{t: number; n: number; rad: number; mix?: boolean; pose?: any}> = ({t, n, rad, mix, pose}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const a = i * 2.399;
      const rr = rad * (0.2 + ((i * 37) % 100) / 120);
      const sp = mix ? lerpPen(PEN_COLD, PEN_GAL, (i % 5) / 4) : PEN_COLD;
      return <Penguin key={i} spec={{...sp, s: sp.s * (0.9 + (i % 4) * 0.06)}} pose={{t: t + i * 0.3, walk: 0, ...(pose ?? {})}} position={[Math.cos(a) * rr, 0, Math.sin(a) * rr * 0.7]} rotY={-a - 1} />;
    })}
  </>
);

export const SCENES: SceneEntry[] = [
  /* ---- hook ---- */
  S(0, 5.5, lava([[0, [2.6, 0.7, 4.6], [0, 0.4, 0]], [5.5, [1.6, 0.6, 3.2], [0, 0.42, 0]]], [idle(PEN_GAL, 0, 0, -0.9, PANT)])),
  S(5.5, 8.37, lava([[0, [0.6, 0.3, 2.0], [0, 0.1, 0]], [2.9, [0.2, 0.3, 1.5], [0, 0.1, 0]]], [])),
  S(8.37, 10.88, lava([[0, [0, 0.5, 3.5], [0, 3.2, -3]], [2.5, [0.5, 0.5, 3.2], [0, 3.4, -3]]], [idle(PEN_GAL, 0, 0, -0.9, PANT)])),
  S(10.88, 13.93, lava([[0, [4, 1.2, 10], [0, 0.5, 0]], [3, [3, 1.0, 9], [0, 0.5, 0]]], [idle(PEN_GAL, 0, 0, -0.9, PANT)])),
  S(13.93, 24.47, lava([[0, [2.0, 0.55, 2.2], [0, 0.4, 0]], [10.5, [-1.4, 0.7, 2.4], [0, 0.42, 0]]], [idle(PEN_GAL, 0, 0, -0.8, (t) => ({pant: 1, flip: 0.9, hunch: 0.3 + 0.05 * Math.sin(t)}))])),
  S(24.47, 28.89, lava([[0, [1.6, 0.4, 3.0], [0, 0.35, 0]], [4.4, [1.0, 0.45, 2.2], [0, 0.35, 0]]], [idle(PEN_GAL, 0, 0, -1.0, {pant: 1, flip: 1, hunch: 0.35})])),
  S(28.89, 44.09, lava([[0, [0, 1.3, 8], [0, 0.4, 0]], [15.2, [0.5, 0.9, 5], [0, 0.4, 0]]], [idle(PEN_GAL, -0.5, 0, FACE + 0.5, (t) => ({pant: 0.6, flip: 0.6, hunch: 0.2})), idle(PEN_GAL, 0.6, 0.3, FACE - 0.3, (t) => ({pant: 0.5, flip: 0.5, hunch: 0.2}))])),

  /* ---- the journey ---- */
  CC(44.09, 49.07, {cams: [[0, [3, 1.1, 6], [0, 0.5, 0]], [5, [1.8, 0.9, 4.5], [0, 0.5, 0]]], pens: [{spec: PEN_COLD, p: [-0.4, 0.03, 0], ry: FACE + 0.5}, {spec: PEN_COLD, p: [0.5, 0.03, 0.4], ry: FACE - 0.4}]}),
  CC(49.07, 54.42, {cams: [[0, [-2, 0.5, 4.5], [0, 0.4, -1]], [5.3, [2, 0.6, 4.5], [0, 0.4, -1]]], pens: [{spec: PEN_COLD, p: [0, 0.03, 0.5], ry: SEA}, {spec: PEN_COLD, p: [1.0, 0.03, 0.9], ry: SEA + 0.3}, {spec: PEN_COLD, p: [-1.2, 0.03, 0.4], ry: SEA - 0.2}]}),
  SC(54.42, 58.32, {mode: 'storm', cams: [[0, [5, 2.4, 7], [0, 0.6, 0]], [3.9, [3, 1.5, 5], [0, 0.6, 0]]]}),
  SC(58.32, 61.48, {mode: 'storm', cams: [[0, [4, 1.8, 6], [0, 0.6, 0]], [3.2, [2.5, 1.2, 4.2], [0, 0.6, 0]]]}),
  SC(61.48, 66.64, {mode: 'storm', cams: [[0, [2.5, 1.2, 4], [0, 0.5, 0]], [5.2, [1.5, 1.0, 3.2], [0, 0.5, 0]]]}),
  SC(66.64, 75.63, {mode: 'calm', cams: [[0, [3.5, 1.6, 5], [0, 0.5, 0]], [9, [-3, 1.4, 5], [0, 0.5, 0]]]}),
  SC(75.63, 80.99, {mode: 'calm', cams: [[0, [-3.5, 1.2, 4.5], [0, 0.5, 0]], [5.4, [3, 1.2, 4.5], [0, 0.5, 0]]]}),
  SC(80.99, 83.36, {mode: 'sunset', cams: [[0, [3, 1.2, 4.5], [0, 0.5, 0]], [2.4, [2, 1.0, 3.8], [0, 0.5, 0]]]}),
  SC(83.36, 87.28, {mode: 'sunset', cams: [[0, [1.6, 0.9, 3.6], [-8, 1, -20]], [3.9, [1.2, 0.9, 3.2], [-10, 1, -25]]]}),
  S(87.28, 92.9, lava([[0, [2, 0.9, 7], [0, 0.6, -2]], [5.6, [0, 0.9, 5.4], [0, 0.6, -2]]], [{spec: PEN_COLD, keys: [[0, -0.3, -1.6, 0], [5.6, 0.4, 0.5, 0]], yaw: FACE + 0.2}, {spec: PEN_COLD, keys: [[0.5, 0.8, -1.8, 0], [5.6, 1.1, 0.6, 0]], yaw: FACE - 0.1}])),
  S(92.9, 95.76, lava([[0, [1.4, 0.7, 4.2], [0, 0.4, 0]], [2.9, [0.8, 0.6, 3.2], [0, 0.4, 0]]], [idle(PEN_COLD, -0.4, 0, FACE + 0.3, (t) => ({headYaw: Math.sin(t * 1.5) * 0.6})), idle(PEN_COLD, 0.5, 0.2, FACE - 0.3, (t) => ({headYaw: Math.sin(t * 1.3 + 1) * 0.6}))])),

  /* ---- where penguins come from ---- */
  S(95.76, 101.85, beach([[0, [2.2, 0.8, 5], [0, 0.4, 0]], [6, [1, 0.7, 4], [0, 0.4, 0]]], [{spec: PEN_ANC, keys: walkK(-3, 0, 2, 0.3, 6)}])),
  S(101.85, 107.23, beach([[0, [0, 1.0, 5], [0, 0.7, 0]], [5.4, [1, 1.1, 4.4], [0, 0.8, 0]]], [idle(PEN_ANC, 0, 0, FACE, (t) => ({flip: 0.7 + 0.3 * Math.sin(t * 7)}))])),
  S(107.23, 117.19, beach([[0, [2.0, 0.7, 4], [0, 0.4, 0]], [9.9, [-1.5, 0.8, 4.2], [0, 0.4, 0]]], [idle(PEN_ANC, 0, 0, FACE + 0.6, (t) => ({headYaw: 0.3 * Math.sin(t * 0.7)}))])),
  S(117.19, 120.62, beach([[0, [-2, 0.7, 4.2], [0, 0.4, 0]], [3.4, [2, 0.7, 4.2], [0, 0.4, 0]]], [{spec: PEN_ANC, keys: walkK(-2.5, 0.2, 2.5, 0.2, 3.4)}])),
  S(120.62, 128.88, sea([[0, [0.2, -0.2, 5], [0, -1.1, 0]], [8.2, [2.5, -0.5, 4.5], [0.5, -1.2, 0]]], [{spec: PEN_ANC, keys: swimK(-2.5, 2.5, 8.2, -0.8), pose: SW}], (t) => <Shoal t={t} y={-1.3} n={16} />)),
  S(128.88, 130.97, sea([[0, [0.5, -0.8, 2.5], [0, -0.9, 0]], [2.1, [0.3, -0.8, 2.0], [0, -0.9, 0]]], [{spec: PEN_ANC, keys: swimK(-0.5, 0.5, 2.1, -0.9), pose: SW}])),
  S(130.97, 134.97, sea([[0, [0, -0.6, 4.5], [0, -1.0, 0]], [4, [1.5, -0.8, 4], [0.5, -1.0, 0]]], [{spec: PEN_ANC, keys: swimK(-3, 3, 4, -1.0), pose: SW}, {spec: PEN_ANC, keys: swimK(-4, 2, 4, -1.4), pose: SW}])),
  S(134.97, 142.46, beach([[0, [0, 1.0, 6.5], [0, 0.5, 0]], [7.5, [1.5, 0.9, 5.5], [0, 0.5, 0]]], [idle(PEN_ANC, -1, 0, FACE + 0.3, {}), idle(PEN_COLD, 0.2, 0.3, FACE, {flip: 0.3}), idle(PEN_COLD, 1.3, 0, FACE - 0.3, {})])),
  S(142.46, 149.14, lava([[0, [2.4, 0.9, 6.5], [0, 0.5, 0]], [6.7, [0.5, 0.8, 5], [0, 0.5, 0]]], [idle(PEN_COLD, -0.4, 0, FACE + 0.4, {headPitch: 0.1}), idle(PEN_COLD, 0.5, 0.3, FACE - 0.3, {headPitch: 0.1})])),

  /* ---- problem 1: heat ---- */
  S(149.14, 153.54, lava([[0, [2, 0.8, 5.5], [0, 0.4, 0]], [4.4, [1, 0.7, 4.2], [0, 0.4, 0]]], [idle(PEN_COLD, -0.4, 0, FACE + 0.4, {}), idle(PEN_COLD, 0.5, 0.2, FACE - 0.3, {})])),
  S(153.54, 161.53, lava([[0, [0.9, 0.5, 1.6], [0, 0.35, 0]], [8, [-0.6, 0.55, 1.6], [0, 0.38, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.7, {headPitch: 0.1})])),
  S(161.53, 165.07, lava([[0, [3, 1.2, 8], [0, 0.5, 0]], [3.5, [2, 1.0, 6.5], [0, 0.5, 0]]], [idle(PEN_COLD, -0.3, 0, FACE, {pant: 0.5, flip: 0.5}), idle(PEN_COLD, 0.5, 0.3, FACE, {pant: 0.5, flip: 0.5})])),
  S(165.07, 167.94, lava([[0, [0.7, 0.25, 1.4], [0, 0.05, 0]], [2.9, [0.4, 0.3, 1.2], [0, 0.08, 0]]], [{spec: PEN_COLD, keys: [[0, -0.1, 0, 0], [2.9, 0.15, 0.1, 0]], pose: {walk: 1}, yaw: 0.2}])),
  S(167.94, 170.8, lava([[0, [0.5, 2.4, 1.4], [0, 0.4, 0]], [2.9, [0.2, 2.6, 1.0], [0, 0.4, 0]]], [idle(PEN_COLD, 0, 0, FACE, {pant: 0.5})])),
  S(170.8, 175.45, lava([[0, [1.3, 0.5, 2.2], [0, 0.4, 0]], [4.7, [1.0, 0.5, 1.8], [0, 0.42, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.5, (t) => ({pant: 1, flip: 0.7, hunch: 0.3}))])),
  S(175.45, 178.43, lava([[0, [2.5, 1.0, 7], [0, 0.5, 0]], [3, [1.5, 0.9, 6], [0, 0.5, 0]]], [idle(PEN_COLD, -0.4, 0, FACE, {pant: 1, flip: 0.8}), idle(PEN_COLD, 0.5, 0.2, FACE, {pant: 1, flip: 0.8})], undefined, {exposure: 1.15})),
  S(178.43, 181.04, lava([[0, [3, 0.8, 7], [0, 0.4, 0]], [2.6, [-1, 0.8, 7], [0, 0.4, 0]]], [{spec: PEN_COLD, keys: walkK(-4, 1, -0.2, -0.5, 2.6), pose: {walk: 1}}], undefined)),
  S(181.04, 189.11, lava([[0, [1.5, 0.5, 2.6], [0, 0.4, 0]], [8, [-1, 0.6, 2.4], [0, 0.4, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.5, (t) => ({pant: 1, flip: 0.9}))])),
  S(189.11, 195.58, lava([[0, [0, 1.1, 7], [0, 0.4, 0]], [6.4, [1.5, 1.0, 6.4], [0, 0.4, 0]]], [{spec: PEN_COLD, keys: walkK(-4, 1, 0, -0.3, 3), pose: {walk: 1, pant: 0.8}}, {spec: PEN_COLD, keys: walkK(-5, 1.8, 0.8, -0.4, 6), pose: {walk: 0.7, pant: 0.8}}, {spec: PEN_COLD, keys: walkK(-6, 0.8, 1.6, -0.2, 6.4), pose: {walk: 0.4, pant: 0.8}}])),
  S(195.58, 203.9, lava([[0, [0, 1.0, 6], [0, 0.4, 0]], [8.3, [1, 0.9, 4.8], [0, 0.4, 0]]], [idle(PEN_COLD, -0.5, 0, FACE + 0.3, {pant: 0.6, flip: 0.5}), idle(PEN_COLD, 0.5, 0.1, FACE - 0.3, {pant: 0.6, flip: 0.5}), {spec: PEN_CHICK, keys: [[0, 0.1, 0.9, 0], [8.3, 0.3, 1.2, 0]], show: [3, 9]}, {spec: PEN_CHICK, keys: [[0, 0.8, 0.9, 0], [8.3, 0.7, 1.3, 0]], show: [5, 9]}])),
  S(203.9, 215.15, beach([[0, [0, 2.2, 10], [0, 0.5, 0]], [11, [2, 1.5, 7], [0, 0.5, 0]]], [], (t) => <><LavaGround /><PenCrowd t={t} n={10} rad={5} /></>)),

  /* ---- the heat: adaptations ---- */
  S(215.15, 224.38, lava([[0, [1.0, 0.5, 1.8], [0, 0.35, 0]], [9.2, [-0.5, 0.55, 1.8], [0, 0.38, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.6, {pant: 0.8, flip: 0.5})])),
  S(224.38, 231.05, lava([[0, [0.7, 0.4, 1.2], [0, 0.35, 0]], [6.7, [0.5, 0.42, 1.0], [0, 0.35, 0]]], [idle((t) => lerpPen(PEN_COLD, PEN_GAL, r(t, 0, 6)), 0, 0, FACE + 0.5, {pant: 0.7})])),
  S(231.05, 236.17, lava([[0, [0.5, 0.42, 0.9], [0, 0.38, 0]], [5.1, [0.35, 0.4, 0.8], [0, 0.38, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {pant: 0.7, headYaw: 0.2})])),
  S(236.17, 245.46, lava([[0, [0.8, 0.35, 1.5], [0, 0.25, 0]], [9.3, [-0.2, 0.35, 1.4], [0, 0.25, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.3, (t) => ({flip: 0.1 + 0.05 * Math.sin(t * 2)}))])),
  S(245.46, 255.14, lava([[0, [1.3, 0.4, 1.8], [0, 0.25, 0]], [9.7, [-0.8, 0.4, 1.8], [0, 0.28, 0]]], [idle((t) => lerpPen(PEN_COLD, PEN_GAL, 0.4 + 0.4 * r(t, 0, 9)), 0, 0, FACE + 0.6, (t) => ({flip: r(t, 0, 7), pant: 0.8}))])),
  S(255.14, 262.67, lava([[0, [1.6, 0.6, 2.6], [0, 0.35, 0]], [7.5, [0.5, 0.6, 2.4], [0, 0.35, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.7, {flip: 1, pant: 0.8, hunch: 0.15})])),
  S(262.67, 266.73, lava([[0, [1.0, 0.15, 1.4], [0, 0.06, 0]], [4, [0.6, 0.15, 1.2], [0, 0.08, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.8, {flip: 1, hunch: 1, pant: 0.6})])),
  S(266.73, 275.76, lava([[0, [0.9, 0.12, 1.2], [0.05, 0.05, 0]], [9, [0.3, 0.14, 1.0], [0.05, 0.05, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {flip: 1, hunch: 1, pant: 0.5})])),
  S(275.76, 278.85, lava([[0, [2.2, 0.8, 4.5], [0, 0.4, 0]], [3.1, [1.6, 0.7, 3.8], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.5, PANT)])),
  S(278.85, 287.39, lava([[0, [3.5, 1.2, 7.5], [0, 0.4, 0]], [8.5, [-1, 1.0, 6.5], [0, 0.4, 0]]], [idle(PEN_GAL, -0.5, 0, FACE + 0.4, PANT), idle(PEN_GAL, 0.7, 0.4, FACE - 0.3, PANT)])),
  S(287.39, 290.59, lava([[0, [0.5, 0.45, 0.95], [0, 0.38, 0]], [3.2, [0.35, 0.42, 0.85], [0, 0.38, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {pant: 0.3})])),
  S(290.59, 292.85, lava([[0, [1.5, 0.45, 2.2], [0, 0.35, 0]], [2.3, [1.0, 0.45, 1.8], [0, 0.35, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.6, {pant: 1, flip: 1})])),
  S(292.85, 295.27, lava([[0, [0.9, 0.2, 1.7], [0, 0.1, 0]], [2.4, [0.6, 0.2, 1.4], [0, 0.1, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.6, {hunch: 1, flip: 1})])),
  S(295.27, 301.62, lava([[0, [2, 1.0, 6], [0, 0.5, 0]], [6.4, [0.6, 0.8, 4.4], [0, 0.5, 0]]], [idle(PEN_GAL, -0.4, 0, FACE + 0.4, PANT), idle(PEN_GAL, 0.5, 0.2, FACE - 0.3, PANT)])),

  /* ---- problem 2: the nest ---- */
  S(301.62, 304.48, lava([[0, [0, 0.8, 5], [0, 0.4, 0]], [2.9, [0.8, 0.8, 4.4], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE, PANT)])),
  S(304.48, 310.81, beach([[0, [1.5, 0.6, 3.5], [0, 0.3, 0]], [6.3, [0.6, 0.5, 2.8], [0, 0.3, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.5, (t) => ({headPitch: 0.5 + 0.2 * Math.sin(t * 4), crouch: 0.4}))])),
  S(310.81, 317.31, lava([[0, [0.7, 0.25, 0.9], [0, 0.05, 0]], [6.5, [0.4, 0.25, 0.8], [0, 0.05, 0]]], [], (t) => <Egg p={[0, 0.05, 0]} s={1.6} hot={Math.min(1, t / 5)} />)),
  S(317.31, 324.67, lava([[0, [1.6, 0.9, 3.6], [0, 0.4, 0]], [7.3, [0.6, 0.8, 3.0], [0, 0.4, 0]]], [{spec: PEN_GAL, keys: [[0, 1.6, 1.4, 0], [4, 0.1, 0.3, 0], [5, 0, -0.1, 0]], yaw: FACE + 0.2, pose: (t) => ({walk: t < 4 ? 1 : 0, sit: t > 5 ? 1 : 0, flip: 0.4})}], () => <Cave p={[0, 0, -0.3]} s={1.4} />)),
  S(324.67, 326.41, lava([[0, [0.7, 0.35, 1.2], [0, 0.1, 0]], [1.7, [0.5, 0.3, 1.0], [0, 0.1, 0]]], [], () => <Egg p={[0, 0.05, 0]} s={1.6} hot={1} />)),
  S(326.41, 332.18, lava([[0, [0, 1.4, 7], [0, 0.5, 0]], [5.8, [1.5, 1.2, 6], [0, 0.5, 0]]], [idle(PEN_GAL, -2.2, -0.1, FACE, {sit: 1}), idle(PEN_GAL, 0.1, -0.1, FACE, {sit: 1}), idle(PEN_GAL, 2.4, -0.1, FACE, {sit: 1})], () => <><Cave p={[-2.2, 0, -0.5]} s={1.4} /><Cave p={[0.1, 0, -0.5]} s={1.4} /><Cave p={[2.4, 0, -0.5]} s={1.4} /></>)),
  S(332.18, 337.49, lava([[0, [0, 1.0, 6], [0, 0.5, 0]], [5.3, [0.5, 0.9, 5.2], [0, 0.5, 0]]], [idle({...PEN_COLD, s: 1.3}, -1.4, 0.8, FACE + 0.3, {}), {spec: PEN_GAL, keys: [[0, 2.2, 1.0, 0], [3, 0.2, 0.1, 0]], yaw: FACE + 0.1, pose: {walk: 1}}], () => <Cave p={[0.2, 0, -0.5]} s={1.3} />)),
  S(337.49, 341.23, lava([[0, [0, 2.4, 9], [0, 0.5, 0]], [3.7, [0, 3.6, 10], [0, 0.5, 0]]], [], (t) => <PenCrowd t={t} n={14} rad={5.5} mix />)),
  S(341.23, 348.82, lava([[0, [2, 0.7, 4.5], [0, 0.4, 0]], [7.6, [0, 0.7, 4.0], [0, 0.4, 0]]], [idle(PEN_COLD, -0.8, 0, FACE + 0.3, {}), idle(PEN_GAL, 0.5, 0.2, FACE - 0.3, {})])),
  S(348.82, 354.44, lava([[0, [1.0, 0.5, 2.5], [0, 0.3, 0]], [5.6, [-0.5, 0.5, 2.4], [0, 0.3, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.5, {})])),
  S(354.44, 364.42, lava([[0, [0, 1.2, 7], [0, 0.5, 0]], [10, [2, 1.0, 6], [0, 0.5, 0]]], [idle({...PEN_COLD, s: 1.4}, -1.2, 0, FACE + 0.3, {}), idle(PEN_GAL, 1.2, 0.3, FACE - 0.3, {})])),
  S(364.42, 369.25, beach([[0, [2, 1.0, 6.5], [0, 0.5, 0]], [4.8, [0, 1.0, 6], [0, 0.5, 0]]], [idle({...PEN_GIANT, s: 2.6}, 0, 0, FACE + 0.4, {})])),
  S(369.25, 375.69, beach([[0, [0, 1.4, 8], [0, 0.8, 0]], [6.4, [2, 1.4, 7], [0, 0.8, 0]]], [idle({...PEN_GIANT, s: 2.8}, 0, 0, FACE + 0.3, {headYaw: 0.3}), idle(PEN_GAL, 2.4, 0.6, FACE - 0.3, {})])),
  S(375.69, 386.65, beach([[0, [4, 1.4, 9], [0, 1.0, 0]], [11, [-1, 1.8, 8.5], [0, 1.2, 0]]], [idle(PEN_GIANT, 0, 0, FACE + 0.5, (t) => ({headYaw: 0.3 * Math.sin(t * 0.5)})), idle(PEN_COLD, 2.6, 0.8, FACE - 0.5, {})])),
  S(386.65, 395.04, beach([[0, [0, 1.5, 9], [0, 0.8, 0]], [8.4, [2, 1.4, 8], [0, 0.8, 0]]], [idle(PEN_GIANT, -2, 0, FACE + 0.3, {}), idle(PEN_COLD, 0.2, 0.4, FACE, {}), idle(PEN_GAL, 1.6, 0.5, FACE - 0.3, {})])),
  S(395.04, 398.44, lava([[0, [0, 1.0, 5], [0, 0.4, 0]], [3.4, [1, 0.9, 4.2], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE, {pant: 0.5, flip: 0.5})])),

  /* ---- problem 3: the food ---- */
  S(398.44, 401.33, beach([[0, [2, 0.9, 6], [0, 0.4, -2]], [2.9, [1, 0.8, 5], [0, 0.4, -2]]], [{spec: PEN_GAL, keys: [[0, 0.2, 0.3, 0], [2.9, 0.3, -1.6, 0]], yaw: SEA, pose: {walk: 1}}])),
  S(401.33, 411.09, sea([[0, [0, 0.2, 6], [0, -1.2, 0]], [9.8, [2, -0.4, 5], [0.5, -1.3, 0]]], [], (t) => <Shoal t={t} n={30} y={-1.3} />)),
  S(411.09, 417.9, sea([[0, [0.5, -0.3, 5.5], [0, -1.2, 0]], [6.8, [-1, -0.6, 5], [0, -1.2, 0]]], [], (t) => <Shoal t={t} n={44} y={-1.2} />)),
  S(417.9, 424.57, sea([[0, [0, -0.4, 5.5], [0, -1.2, 0]], [6.7, [1.5, -0.5, 4.5], [0.5, -1.2, 0]]], [{spec: PEN_GAL, keys: swimK(-2.5, 2.5, 6.7, -1.0), pose: SW}], (t) => <Shoal t={t} n={40} y={-1.2} />)),
  S(424.57, 429.7, beach([[0, [2.5, 0.6, 4], [0, 0.3, -1]], [5.1, [1.5, 0.6, 3.4], [0, 0.3, -1.4]]], [{spec: PEN_GAL, keys: [[0, 0.3, -1.0, 0], [3, 0.3, 0.8, 0]], yaw: FACE + 0.4, pose: {walk: 1}}], undefined, {})),
  S(429.7, 437.5, sea([[0, [0, 0.0, 6], [0, -1.2, 0]], [7.8, [1, -0.4, 5.5], [0, -1.2, 0]]], [], (t) => <Shoal t={t} n={Math.max(0, Math.round(30 - t * 4))} y={-1.2} />)),
  S(437.5, 441.26, sea([[0, [0, -0.2, 5], [0, -1.2, 0]], [3.7, [0.6, -0.4, 4.5], [0, -1.2, 0]]], [{spec: PEN_GAL, keys: swimK(-2, 2, 3.7, -1.0), pose: SW}], undefined)),
  S(441.26, 443.2, beach([[0, [1.4, 0.5, 3], [0, 0.35, 0]], [1.9, [1.0, 0.5, 2.6], [0, 0.35, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {sit: 0.6, headPitch: 0.5})])),
  S(443.2, 450.59, beach([[0, [0, 1.6, 8], [0, 0.4, 0]], [7.4, [1.5, 1.4, 7], [0, 0.4, 0]]], [idle(PEN_GAL, -1.5, 0, FACE + 0.3, {sit: 0.5, headPitch: 0.4}), idle(PEN_GAL, 0.2, 0.3, FACE, {sit: 0.5, headPitch: 0.4})])),
  S(450.59, 453.89, sea([[0, [0, -0.3, 5], [0, -1.2, 0]], [3.3, [1, -0.5, 4.2], [0, -1.2, 0]]], [{spec: PEN_GAL, keys: swimK(-3, 3, 3.3, -1.1), pose: SW}], (t) => <Shoal t={t} n={8} y={-1.2} />)),
  S(453.89, 459.26, sea([[0, [1, -0.2, 5], [0, -1.2, 0]], [5.4, [-1, -0.5, 4.5], [0, -1.2, 0]]], [{spec: PEN_GAL, keys: swimK(3, -3, 5.4, -1.0), pose: SW}], (t) => <Shoal t={t} n={14} y={-1.2} />)),
  S(459.26, 463.76, sea([[0, [0, -0.4, 4.5], [0, -1.1, 0]], [4.5, [1, -0.6, 4], [0, -1.1, 0]]], [{spec: PEN_GAL, keys: swimK(-3, 3, 4.5, -0.9), pose: SW}, {spec: PEN_GAL, keys: swimK(-4, 2, 4.5, -1.4), pose: SW}], (t) => <Shoal t={t} n={22} y={-1.2} />)),

  /* ---- time ---- */
  S(463.76, 468.45, lava([[0, [2, 0.8, 5.5], [0, 0.4, 0]], [4.7, [1, 0.7, 4.5], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {flip: 0.4})])),
  S(468.45, 474.32, beach([[0, [0, 1.2, 7], [0, 0.4, 0]], [5.9, [1, 1.1, 6], [0, 0.4, 0]]], [idle(PEN_COLD, 0, 0, FACE + 0.3, {headPitch: 0.1})])),
  S(474.32, 481.78, beach([[0, [0, 1.2, 8], [0, 0.5, 0]], [7.4, [2, 1.1, 7], [0, 0.5, 0]]], [idle(PEN_ANC, -1.4, 0, FACE + 0.3, {}), idle(PEN_ANC, 0, 0.3, FACE, {}), idle(PEN_ANC, 1.4, 0, FACE - 0.3, {})])),
  S(481.78, 494.77, lava([[0, [0, 1.2, 8], [0, 0.5, 0]], [13, [2, 1.0, 6], [0, 0.5, 0]]], [idle(PEN_GAL, -1.2, 0, FACE + 0.3, {flip: 0.4}), idle(PEN_GAL, 0.4, 0.3, FACE, {pant: 0.4, flip: 0.4})])),
  A(494.77, 500.65, {cam: [[0, [-150, 110, 200], [0, 12, 0]], [5.9, [150, 90, 210], [0, 12, 0]]], smoke: false, glow: 1.0, dusk: true}),
  A(500.65, 506.04, {cam: [[0, [130, 80, 190], [0, 12, 0]], [5.4, [-120, 70, 170], [0, 12, 0]]], smoke: false, speed: 3}),
  S(506.04, 509.42, lava([[0, [1.5, 0.8, 5], [0, 0.4, 0]], [3.4, [0.8, 0.7, 4.2], [0, 0.4, 0]]], [idle((t) => lerpPen(PEN_COLD, PEN_GAL, 0.3 + 0.2 * r(t, 0, 3)), 0, 0, FACE + 0.4, {flip: 0.4})])),
  S(509.42, 514.26, lava([[0, [1.4, 0.7, 4.5], [0, 0.4, 0]], [4.8, [0.4, 0.7, 4.0], [0, 0.4, 0]]], [idle((t) => lerpPen(PEN_COLD, PEN_GAL, 0.5 + 0.1 * r(t, 0, 4)), 0, 0, FACE + 0.4, {flip: 0.4})])),
  S(514.26, 519.48, lava([[0, [0.8, 0.5, 1.8], [0, 0.4, 0]], [5.2, [0.4, 0.5, 1.5], [0, 0.4, 0]]], [idle((t) => lerpPen(PEN_COLD, PEN_GAL, 0.6 + 0.3 * r(t, 0, 5)), 0, 0, FACE + 0.5, {flip: 0.5, pant: 0.4})])),
  S(519.48, 522.97, lava([[0, [1.4, 0.7, 4.5], [0, 0.4, 0]], [3.5, [0.8, 0.7, 3.8], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {flip: 0.6, pant: 0.4})])),
  S(522.97, 527.11, lava([[0, [1.2, 0.9, 4.6], [0, 0.4, 0]], [4.1, [0.4, 0.8, 4.0], [0, 0.4, 0]]], [idle(PEN_GAL, 0, -0.1, FACE, {sit: 1})], () => <Cave p={[0, 0, -0.5]} s={1.3} />)),
  S(527.11, 529.52, sea([[0, [0.5, -0.2, 4.5], [0, -1.1, 0]], [2.4, [1.5, -0.5, 4], [0, -1.1, 0]]], [{spec: PEN_GAL, keys: swimK(-2, 2, 2.4, -1.0), pose: SW}], (t) => <Shoal t={t} y={-1.2} n={20} />)),
  S(529.52, 531.91, lava([[0, [1.2, 0.6, 3.4], [0, 0.4, 0]], [2.4, [0.6, 0.6, 2.8], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.5, {flip: 1, hunch: 0.4})])),
  S(531.91, 537.54, beach([[0, [0, 1.0, 6], [0, 0.5, 0]], [5.6, [1, 0.9, 5], [0, 0.5, 0]]], [idle(PEN_COLD, -0.8, 0, FACE + 0.3, {}), idle(PEN_GAL, 0.7, 0.2, FACE - 0.3, {pant: 0.4, flip: 0.6})])),

  /* ---- science check ---- */
  S(537.54, 541.22, beach([[0, [0, 1.3, 8], [0, 0.5, 0]], [3.7, [1, 1.1, 7], [0, 0.5, 0]]], [idle(PEN_COLD, -1.0, 0, FACE + 0.3, {}), idle(PEN_GAL, 0.8, 0.2, FACE - 0.3, {pant: 0.4})])),
  S(541.22, 547.29, lava([[0, [2, 0.8, 5], [0, 0.4, 0]], [6, [0.5, 0.7, 4], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {pant: 0.7, flip: 0.7})])),
  S(547.29, 553.86, lava([[0, [1.2, 0.5, 2.6], [0, 0.4, 0]], [6.6, [-0.4, 0.5, 2.4], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.5, (t) => ({pant: 1, flip: 0.6 + 0.4 * Math.sin(t * 0.5)}))])),
  S(553.86, 559.85, lava([[0, [1.4, 0.9, 4.6], [0, 0.4, 0]], [6, [0.4, 0.8, 4.0], [0, 0.4, 0]]], [idle(PEN_GAL, 0, -0.1, FACE, {sit: 1})], () => <Cave p={[0, 0, -0.5]} s={1.3} />)),
  S(559.85, 565.93, lava([[0, [0, 1.1, 6.5], [0, 0.5, 0]], [6, [1, 1.0, 5.6], [0, 0.5, 0]]], [idle({...PEN_COLD, s: 1.3}, -1, 0, FACE + 0.3, {}), idle(PEN_GAL, 0.8, 0.3, FACE - 0.3, {})])),
  CC(565.93, 572.5, {cams: [[0, [3, 1.0, 6], [0, 0.5, 0]], [6.6, [1, 0.9, 4.5], [0, 0.5, 0]]], pens: [{spec: PEN_COLD, p: [-0.4, 0.03, 0], ry: SEA}, {spec: PEN_COLD, p: [0.5, 0.03, 0.4], ry: SEA}]}),
  SC(572.5, 578.44, {mode: 'calm', cams: [[0, [3.5, 1.6, 5], [0, 0.5, 0]], [5.9, [-3, 1.4, 5], [0, 0.5, 0]]]}),
  S(578.44, 584.69, beach([[0, [0, 2, 10], [0, 0.5, 0]], [6.2, [2, 1.6, 8], [0, 0.5, 0]]], [], (t) => <><LavaGround /><PenCrowd t={t} n={12} rad={5} mix /></>)),
  S(584.69, 589.04, beach([[0, [0, 1.6, 8], [0, 0.5, 0]], [4.3, [1, 1.4, 7], [0, 0.5, 0]]], [idle(PEN_GAL, -1.2, 0, FACE + 0.3, {}), idle(PEN_GIANT, 1.8, 0, FACE - 0.3, {})])),
  S(589.04, 594.89, lava([[0, [1.8, 0.7, 4], [0, 0.4, 0]], [5.8, [0.6, 0.7, 3.4], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.4, {pant: 0.5, flip: 0.7})])),
  S(594.89, 603.58, lava([[0, [2.5, 0.9, 5.5], [0, 0.4, 0]], [8.7, [-1.5, 0.9, 5], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.3, {pant: 0.6, flip: 0.8, headPitch: 0.15})])),

  /* ---- ending ---- */
  S(603.58, 612.74, lava([[0, [0, 1.0, 6], [0, 0.5, 0]], [9.2, [1.5, 0.9, 4.8], [0, 0.5, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.3, {pant: 0.7, flip: 0.9, hunch: 0.2})], undefined, {exposure: 1.1})),
  S(612.74, 616.84, lava([[0, [3, 1.2, 8], [0, 0.6, 0]], [4.1, [1.5, 1.0, 6.5], [0, 0.6, 0]]], [])),
  S(616.84, 624.96, lava([[0, [1.4, 0.8, 4.6], [0, 0.4, 0]], [8.1, [0.6, 0.7, 3.4], [0, 0.4, 0]]], [idle(PEN_GAL, 0, 0, FACE + 0.5, (t) => ({pant: 0.4, flip: 1, hunch: 0.3}))])),
  S(624.96, 628.69, sea([[0, [0, -0.3, 5], [0, -1.2, 0]], [3.7, [1, -0.5, 4.5], [0, -1.2, 0]]], [{spec: PEN_GAL, keys: swimK(-3, 3, 3.7, -1.0), pose: SW}], (t) => <Shoal t={t} y={-1.3} n={26} />)),
  S(628.69, 635.29, lava([[0, [0.9, 0.25, 1.4], [0, 0.1, 0]], [6.6, [0.5, 0.22, 1.1], [0, 0.1, 0]]], [], () => <><Cave p={[0, 0, -0.4]} s={1.2} /><Egg p={[0, 0.05, -0.05]} s={1.5} /></>)),
  A(635.29, 642.73, {cam: [[0, [120, 70, 200], [0, 30, 0]], [7.4, [60, 50, 150], [0, 35, 0]]], glow: 1.0, dusk: true, smoke: false}),
  A(642.73, DURATION, {cam: [[0, [60, 50, 150], [0, 35, 0]], [11.3, [-60, 90, 180], [0, 30, 0]]], dusk: true, smoke: false}),
];


/* ===== overlays ===== */

const CUES: Cue[] = [
  {from: 0, to: 43.9, a: '50,000,000', b: 'YEARS LATER'},
  {from: 44.1, to: 95.7, a: 'DAY 0', b: 'THE JOURNEY'},
  {from: 95.8, to: 148.9, a: '60,000,000 YEARS AGO', b: 'WHERE PENGUINS COME FROM'},
  {from: 149.1, to: 215.0, a: 'DAY 1', b: 'THE HEAT'},
  {from: 215.1, to: 301.5, a: 'YEAR 10,000', b: 'PROBLEM 1: THE HEAT'},
  {from: 301.6, to: 398.3, a: 'YEAR 1,000,000', b: 'PROBLEM 2: THE NEST'},
  {from: 398.4, to: 463.7, a: 'YEAR 5,000,000', b: 'PROBLEM 3: THE FOOD'},
  {from: 463.8, to: 537.4, a: 'YEAR 30,000,000', b: 'TROPICAL PENGUINS'},
  {from: 537.5, to: 603.5, a: 'SCIENCE CHECK', b: 'REAL OR IMAGINATION?'},
  {from: 603.6, to: 654, a: 'YEAR 50,000,000', b: 'THE ISLAND TODAY'},
];

const Whip: React.FC<{children: React.ReactNode; dur: number; first: boolean; last: boolean; dir: number}> = ({children, dur, first, last, dir}) => {
  const f = useCurrentFrame();
  const W = 5;
  const inK = first ? 0 : interpolate(f, [0, W], [1, 0], {extrapolateRight: 'clamp'});
  const outK = last ? 0 : interpolate(f, [dur - W, dur], [0, 1], {extrapolateLeft: 'clamp'});
  const blur = (inK * inK + outK * outK) * 22;
  const x = (inK * inK * 8 - outK * outK * 8) * dir;
  return (
    <AbsoluteFill style={{filter: blur > 0.2 ? `blur(${blur}px)` : undefined, transform: `translateX(${x}%) scale(${1 + (inK + outK) * 0.05})`}}>
      {children}
    </AbsoluteFill>
  );
};

export const PenVideo: React.FC = () => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {SCENES.map((s, i) => {
        const from = Math.round(s.from * fps);
        const dur = Math.round(s.to * fps) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} premountFor={10}>
            <Whip dur={dur} first={i === 0} last={i === SCENES.length - 1} dir={i % 2 ? -1 : 1}>
              <s.C />
            </Whip>
          </Sequence>
        );
      })}
      <SpeciesTag name="GALAPAGOS-TYPE PENGUIN" color="#e08d84" from={1.0} to={5.4} />
      <SpeciesTag name="BLACK VOLCANIC ROCK" color="#c9b88a" from={6.4} to={8.3} />
      <SpeciesTag name="STRAIGHT-OVERHEAD SUN" color="#ffd84a" from={8.5} to={10.8} />
      <SpeciesTag name="AIR SO HOT IT SHIMMERS" color="#ff8a4a" from={11.0} to={13.8} />
      <SpeciesTag name="PANTING LIKE A DOG" color="#ff8a4a" from={14.0} to={23.4} />
      <SpeciesTag name="2 PENGUINS · 50,000,000 YEARS" color="#ffb31a" from={32.4} to={37.5} />
      <SpeciesTag name="COLD ROCKY COAST" color="#9fc8e0" from={44.2} to={48.4} />
      <SpeciesTag name="CHILLY WATER · PLENTY OF FISH" color="#5fe8ff" from={49.1} to={53.5} />
      <SpeciesTag name="A VIOLENT STORM" color="#ff8a4a" from={54.5} to={61.2} />
      <SpeciesTag name="SWEPT AWAY" color="#ff6a4a" from={61.6} to={66.5} />
      <SpeciesTag name="COLD OCEAN CURRENT" color="#5fe8ff" from={66.7} to={74.9} />
      <SpeciesTag name="NORTH · DAY AFTER DAY" color="#9fc8e0" from={75.7} to={80.3} />
      <SpeciesTag name="WARMER WATER" color="#ffb31a" from={81.0} to={82.8} />
      <SpeciesTag name="LAND AHEAD" color="#5dff7a" from={83.4} to={86.6} />
      <SpeciesTag name="TROPICAL VOLCANIC ISLAND" color="#ff8a4a" from={87.3} to={92.2} />
      <SpeciesTag name="WHERE PENGUINS COME FROM" color="#ffb31a" from={95.8} to={101.2} />
      <SpeciesTag name="THEY COULD FLY" color="#9fc8e0" from={104.6} to={106.5} />
      <ProofTag name="WAIMANU" note="oldest known penguin fossil · ~61 million years old" from={107.3} to={116.6} />
      <SpeciesTag name="ALREADY FLIGHTLESS" color="#ffb31a" from={117.2} to={119.9} />
      <SpeciesTag name="FIRST LEARNED TO DIVE, LIKE PUFFINS" color="#5fe8ff" from={120.7} to={128.2} />
      <SpeciesTag name="WINGS → FLIPPERS" color="#5fe8ff" from={128.9} to={134.3} />
      <SpeciesTag name="BUILT FOR COLD SEAS" color="#9fc8e0" from={137.0} to={142.4} />
      <SpeciesTag name="THE EQUATOR TEST" color="#ff8a4a" from={143.2} to={148.4} />
      <SpeciesTag name="PROBLEM: THEY ARE BUILT FOR COLD" color="#ff8a4a" from={151.2} to={153.0} />
      <SpeciesTag name="DENSEST FEATHERS OF ANY BIRD" color="#9fc8e0" from={153.6} to={160.8} />
      <SpeciesTag name="HOT ROCKS BURN THEIR FEET" color="#ff4a2a" from={165.1} to={167.4} />
      <SpeciesTag name="NO SWEATING" color="#ff8a4a" from={170.9} to={174.8} />
      <SpeciesTag name="DAY ONE: SURVIVE" color="#ffb31a" from={175.5} to={178.4} />
      <SpeciesTag name="SHADE + PANTING" color="#ffb31a" from={181.1} to={188.2} />
      <SpeciesTag name="SOME COOL DOWN FASTER" color="#5dff7a" from={189.2} to={195.0} />
      <SpeciesTag name="NATURAL SELECTION" color="#5dff7a" from={199.5} to={208.9} />
      <SpeciesTag name="THE HEAT · THE NEST · THE FOOD" color="#ffb31a" from={203.9} to={214.2} />
      <SpeciesTag name="FEATHERS = A WINTER COAT" color="#ff8a4a" from={217.9} to={224.0} />
      <SpeciesTag name="FEWER FACE FEATHERS" color="#5dff7a" from={224.4} to={230.4} />
      <SpeciesTag name="BARE SKIN LETS HEAT ESCAPE" color="#5dff7a" from={231.1} to={235.2} />
      <SpeciesTag name="FLIPPERS HOLD HEAT IN" color="#9fc8e0" from={237.9} to={245.4} />
      <SpeciesTag name="...SO EVOLUTION BENDS AN OLD DESIGN" color="#ffb31a" from={246.2} to={254.4} />
      <SpeciesTag name="FLIPPERS HELD OUT" color="#5dff7a" from={257.2} to={262.1} />
      <SpeciesTag name="SHADING THE FEET" color="#5dff7a" from={262.7} to={266.5} />
      <SpeciesTag name="FEET LOSE + GAIN HEAT FAST" color="#ffb31a" from={266.8} to={272.6} />
      <ProofTag name="GALAPAGOS PENGUIN" note="lives on the equator · temperatures above 100°F" from={278.9} to={287.4} />
      <ProofTag name="GALAPAGOS PENGUIN" note="bare facial skin · pants · flippers out · shades feet" from={288.0} to={295.0} />
      <SpeciesTag name="NO SOFT SOIL TO BURROW" color="#c9b88a" from={304.5} to={310.3} />
      <SpeciesTag name="LAVA CAN COOK AN EGG" color="#ff4a2a" from={313.3} to={316.6} />
      <SpeciesTag name="CAVES + CRACKS = COOLER" color="#5dff7a" from={317.4} to={324.1} />
      <SpeciesTag name="CAVE-NESTERS WIN" color="#5dff7a" from={326.5} to={329.8} />
      <SpeciesTag name="SMALL BODIES FIT DEEPER" color="#5dff7a" from={332.2} to={336.9} />
      <SpeciesTag name="THE POPULATION GETS SMALLER" color="#ffb31a" from={337.5} to={340.3} />
      <ProofTag name="GALAPAGOS PENGUIN" note="about 2 kg · about 50 cm tall" from={342.9} to={354.1} />
      <SpeciesTag name="BERGMANN'S RULE" color="#ffb31a" from={357.1} to={363.9} />
      <SpeciesTag name="NOT A LAW" color="#ff4a2a" from={366.5} to={368.6} />
      <ProofTag name="GIANT PENGUINS NEAR THE EQUATOR" note="fossils from Peru" from={369.3} to={375.1} />
      <ProofTag name="KUMIMANU" note="~57 million years ago · ~1.7 m tall · ~100 kg" from={375.7} to={386.0} />
      <SpeciesTag name="SIZE DEPENDS ON MANY THINGS" color="#ffb31a" from={386.7} to={390.2} />
      <SpeciesTag name="SMALL SIZE IS NOT GUARANTEED" color="#ff4a2a" from={390.8} to={397.4} />
      <SpeciesTag name="THE FOOD" color="#ffb31a" from={398.5} to={400.6} />
      <SpeciesTag name="COLD WATER ON A HOT ISLAND" color="#5fe8ff" from={406.5} to={410.5} />
      <SpeciesTag name="COLD CURRENT = NUTRIENTS = FISH" color="#5fe8ff" from={411.1} to={420.1} />
      <SpeciesTag name="FISH IN THE COOL MORNING" color="#5fe8ff" from={420.7} to={424.0} />
      <SpeciesTag name="EL NIÑO" color="#ff8a4a" from={432.5} to={437.0} />
      <SpeciesTag name="THE FISH DISAPPEAR" color="#ff4a2a" from={437.6} to={442.6} />
      <SpeciesTag name="A BRUTAL FILTER" color="#ff4a2a" from={450.6} to={453.3} />
      <SpeciesTag name="SHARPER HUNTERS · TOUGHER SURVIVORS" color="#5dff7a" from={459.3} to={462.9} />
      <SpeciesTag name="HOW LONG DOES THIS TAKE?" color="#ffb31a" from={463.8} to={467.8} />
      <SpeciesTag name="PENGUINS EVOLVE SLOWLY" color="#ffb31a" from={468.5} to={473.7} />
      <SpeciesTag name="OLDEST FOSSILS: ~60 MILLION YEARS" color="#9fc8e0" from={474.4} to={481.3} />
      <SpeciesTag name="MILLIONS OF YEARS, NOT THOUSANDS" color="#ffb31a" from={481.8} to={493.7} />
      <SpeciesTag name="VOLCANOES BUILD + BURY ISLANDS" color="#ff8a4a" from={497.7} to={500.7} />
      <SpeciesTag name="SEAS RISE AND FALL" color="#5fe8ff" from={501.1} to={502.9} />
      <SpeciesTag name="COLD CURRENTS COME AND GO" color="#9fc8e0" from={503.4} to={505.6} />
      <SpeciesTag name="10 MILLION YEARS: SMALLER + MORE BARE SKIN" color="#5dff7a" from={509.5} to={518.9} />
      <SpeciesTag name="30 MILLION YEARS: FULLY TROPICAL" color="#5dff7a" from={519.5} to={522.5} />
      <SpeciesTag name="NESTS IN LAVA TUNNELS" color="#5dff7a" from={523.0} to={526.6} />
      <SpeciesTag name="FISHES AT DAWN · RESTS AT NOON" color="#5dff7a" from={527.2} to={531.6} />
      <SpeciesTag name="ANCESTOR vs DESCENDANT" color="#ffb31a" from={532.0} to={536.6} />
      <SpeciesTag name="SCIENCE CHECK" color="#ffb31a" from={537.6} to={540.0} />
      <SpeciesTag name="REAL: A PENGUIN CAN LIVE ON THE EQUATOR" color="#5dff7a" from={541.3} to={546.2} />
      <SpeciesTag name="REAL: PANTING, BARE SKIN, FLIPPERS OUT" color="#5dff7a" from={547.4} to={552.9} />
      <SpeciesTag name="REAL: NESTING IN CAVES AND CRACKS" color="#5dff7a" from={554.0} to={557.9} />
      <SpeciesTag name="REAL: HOT PLACES OFTEN FAVOR SMALLER BODIES" color="#5dff7a" from={559.9} to={564.8} />
      <SpeciesTag name="IMAGINATION: CARRIED NORTH BY A CURRENT" color="#ff4a2a" from={566.0} to={571.8} />
      <SpeciesTag name="REAL HISTORY WAS SLOWER + MORE COMPLICATED" color="#ffd84a" from={572.6} to={577.3} />
      <SpeciesTag name="IMAGINATION: 50 MILLION YEARS IN ONE DIRECTION" color="#ff4a2a" from={578.5} to={583.7} />
      <SpeciesTag name="REAL EVOLUTION ZIGZAGS" color="#ffd84a" from={584.7} to={588.1} />
      <ProofTag name="GALAPAGOS PENGUIN: ENDANGERED" note="fewer than 2,000 left" from={591.7} to={597.2} />
      <SpeciesTag name="WARMING SEAS + STRONGER EL NIÑO" color="#ff8a4a" from={598.0} to={602.7} />
      <SpeciesTag name="A WORLD CHANGING FASTER THAN EVOLUTION" color="#ff4a2a" from={603.6} to={611.6} />
      <SpeciesTag name="50 MILLION YEARS LATER" color="#ffb31a" from={612.8} to={616.0} />
      <SpeciesTag name="THE COLD CURRENT STILL FLOWS" color="#5fe8ff" from={625.0} to={627.9} />
      <SpeciesTag name="A STORM · A CURRENT · 2 PENGUINS" color="#ffb31a" from={635.3} to={641.6} />
      <EndTitle from={643} />
      <Audio src={staticFile('audio/voiceover.mp3')} />
    </AbsoluteFill>
  );
};
