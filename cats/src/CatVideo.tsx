import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Shot, ShotCfg, Pond, BirdsUp, Moon, ActorCfg, CamKey} from './scenes/CS';
import {Aerial} from './scenes/Aerial';
import {Rain, Crate, Ship} from './scenes/sets';
import {Cat, CatSpec, HOUSE_M, HOUSE_F, SURF_CAT, CANOPY_CAT, PEAK_STALKER} from './components/Cat';
import {ProofTag, SpeciesTag, YearCounter, EndTitle, Cue} from './overlay/Overlays';
import {CountUp} from './overlay/Extra';
import {Ocean, Sky} from './components/Env';
import {Hdri, Sun} from './lib/assets';
import {Cam} from './lib/Cam';
import {Stage} from './scenes/common';
import {V3, smooth, lerp} from './lib/util';
import {FPS} from './config';

export const AUDIO = 577.31;
export const DURATION = 580.5;
export const TOTAL = Math.round(DURATION * FPS);

const r = (t: number, a: number, b: number) => smooth(Math.min(1, Math.max(0, (t - a) / (b - a))));
const M = HOUSE_M;
const F = HOUSE_F;
const KIT: CatSpec = {...HOUSE_M, s: 0.5, color: '#caa070', stripe: '#6a4a2a'};
const KIT2: CatSpec = {...HOUSE_F, s: 0.5, color: '#d8d0c4', stripe: '#777'};

/** blend two cat species (numbers lerp, colours lerp) */
export const lerpCat = (a: CatSpec, b: CatSpec, k: number): CatSpec => {
  const o: any = {...a};
  (Object.keys(a) as (keyof CatSpec)[]).forEach((key) => {
    const va: any = a[key];
    const vb: any = b[key];
    if (typeof va === 'number' && typeof vb === 'number') o[key] = lerp(va, vb, k);
    else if (typeof va === 'string' && va.startsWith('#') && typeof vb === 'string' && vb.startsWith('#')) o[key] = '#' + new THREE.Color(va).lerp(new THREE.Color(vb), k).getHexString();
  });
  o.fangs = lerp(a.fangs ?? 0, b.fangs ?? 0, k);
  o.stripe = k < 0.5 ? a.stripe ?? b.stripe : b.stripe ?? a.stripe;
  o.spots = k < 0.5 ? a.spots : b.spots;
  o.webbed = k > 0.5 ? b.webbed : a.webbed;
  o.wet = k > 0.6 ? b.wet : a.wet;
  return o as CatSpec;
};

const forest = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'forest', cam, actors, extra, flat: 12, ...o});
const dusk = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'dusk', cam, actors, extra, flat: 16, exposure: 0.95, ...o});
const beach = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'beach', cam, actors, extra, flat: 14, ...o});
const sea = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'sea', cam, actors, extra, floorY: -7, ...o});
const idle = (spec: CatSpec | ((t: number) => CatSpec), x: number, z: number, yaw = 0, pose: ActorCfg['pose'] = {}, o: Partial<ActorCfg> = {}): ActorCfg => ({spec, at: [x, z], yaw, pose, ...o});
const FACE_CAM = -Math.PI / 2;
const TO_SEA = Math.PI / 2;

/* ---------- small props ---------- */
const Bark = '#6a4a30';
const Limb: React.FC<{p: V3; len?: number; rz?: number; ry?: number; rad?: number}> = ({p, len = 4, rz = 0, ry = 0, rad = 0.11}) => (
  <mesh position={p} rotation={[0, ry, Math.PI / 2 + rz]} castShadow>
    <cylinderGeometry args={[rad * 0.7, rad, len, 8]} />
    <meshStandardMaterial color={Bark} roughness={1} />
  </mesh>
);
const Trunk: React.FC<{p: V3; h?: number; rad?: number}> = ({p, h = 8, rad = 0.3}) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow>
    <cylinderGeometry args={[rad * 0.8, rad, h, 10]} />
    <meshStandardMaterial color={Bark} roughness={1} />
  </mesh>
);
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
const SeaCrate: React.FC<{mode: 'storm' | 'calm' | 'sunset'; cams: CamKey[]; lid?: number; cats?: boolean; ship?: boolean}> = ({mode, cams, lid = 0, cats = true, ship = false}) => {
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
        <Crate position={[0, 0, 0]} lid={lid} />
        {cats && (
          <>
            <Cat spec={M} pose={{t, sit: 0.6, headPitch: 0.1}} position={[-0.3, 0.06, 0.1]} rotY={1.0} />
            <Cat spec={F} pose={{t, sit: 0.6, headPitch: 0.2}} position={[0.3, 0.06, -0.1]} rotY={2.6} />
          </>
        )}
      </group>
      <Cam t={t} pos={pos.p} target={pos.tg} fov={42} shake={storm ? 0.04 : 0.008} />
    </Stage>
  );
};
const SC = (from: number, to: number, props: React.ComponentProps<typeof SeaCrate>): SceneEntry => ({from, to, C: () => <SeaCrate {...props} />});

/* ================= TIMELINE ================= */
const walkK = (x0: number, z0: number, x1: number, z1: number, d: number, y = 0): ActorCfg['keys'] => [[0, x0, z0, y], [d, x1, z1, y]];
const grazeP = (ph = 0) => (t: number) => ({headPitch: 0.5 + 0.1 * Math.sin(t * 1.3 + ph)});

export const SCENES: SceneEntry[] = [
  /* ---- hook: three hunters ---- */
  S(0, 5.2, dusk([[0, [-3.5, 0.9, 7], [0, 1.4, 0]], [5.2, [3, 1.1, 7], [0, 1.4, 0]]], [{spec: PEAK_STALKER, keys: walkK(-9, 0, 9, 0.3, 5.2), pose: {tailUp: 0.2}}], undefined, {exposure: 0.7})),
  S(5.2, 9.9, dusk([[0, [1.5, 1.3, 3.8], [0, 1.4, 0]], [4.7, [1.0, 1.2, 3.2], [0, 1.4, 0]]], [idle(PEAK_STALKER, 0, 0, -0.9, (t) => ({headPitch: 0.1, headYaw: 0.4 * Math.sin(t * 0.8), mouth: 0.1}))], undefined, {exposure: 0.8})),
  S(9.9, 17.06, dusk([[0, [-2, 1.0, 8], [-1, 1.4, 0]], [7.2, [4, 1.8, 7], [2, 1.3, 0]]], [{spec: PEAK_STALKER, keys: walkK(-6, 0.5, 7, 0, 7.2), pose: {tailUp: 0.15}}])),
  S(17.06, 21.8, beach([[0, [2.2, 1.0, 5.5], [0, 0.4, -1]], [4.7, [1.4, 0.8, 3.2], [0, 0.3, -2.6]]], [{spec: SURF_CAT, keys: [[0, 0.3, 1.0], [3.5, 0.3, -2.4], [4.7, 0.3, -3.4, -0.25]], yaw: TO_SEA}])),
  S(21.8, 26.5, sea([[0, [0.5, 0.3, 4.5], [0, -1.2, 0]], [4.7, [3.2, -0.2, 3.6], [1.2, -1.4, 0]]], [{spec: SURF_CAT, keys: [[0, -2.2, 0, -0.9], [2.4, 0.2, 0.2, -1.6], [4.7, 2.6, 0.2, -0.8]], pose: {swim: 1, mouth: 0.4}}], (t) => <Shoal t={t} y={-1.2} />)),
  S(26.5, 34.03, forest([[0, [0, 3.5, 9], [0, 3.5, 0]], [7.5, [3, 3.8, 8], [0, 3.6, 0]]], [{spec: CANOPY_CAT, keys: [[0, -3.2, 0, 3.0], [1.8, -2.4, 0, 3.0], [2.6, 0, 0, 4.0], [3.4, 2.2, 0, 3.1], [5.5, 3.2, 0, 3.1], [6.5, 5.6, 0, 4.2], [7.5, 7.5, 0, 3.2]], pose: {tailUp: 0.7}}], () => (
    <>
      <Limb p={[-1.5, 2.8, 0]} len={4} rad={0.12} />
      <Limb p={[3.4, 2.9, 0]} len={3.6} rad={0.12} />
      <Limb p={[8.2, 3.0, 0]} len={3} rad={0.12} />
      <Trunk p={[-3.4, 0, 0]} h={6} rad={0.4} />
      <Trunk p={[5.4, 0, 0]} h={6} rad={0.4} />
    </>
  ), {flat: 10})),
  S(34.03, 37.03, forest([[0, [-3, 1.5, 11], [0, 1.0, 0]], [3, [3, 1.4, 11], [0, 1.0, 0]]], [{spec: PEAK_STALKER, keys: walkK(-6, 0, -1, 0, 3), pose: {}, scale: 0.8}, {spec: SURF_CAT, keys: walkK(-2, 1.5, 3, 1.5, 3)}, {spec: CANOPY_CAT, keys: walkK(1, 3, 6, 3, 3)}], undefined, {flat: 14})),
  A(37.03, 41.4, {cam: [[0, [-200, 130, 190], [0, 8, 0]], [4.4, [90, 140, 220], [0, 8, 0]]], smoke: false}),
  S(41.4, 48.15, beach([[0, [2.4, 0.7, 4.4], [0, 0.25, 0]], [6.7, [1.0, 0.55, 3.0], [0, 0.25, 0]]], [idle(M, -0.55, 0.2, 0.4, (t) => ({tailUp: 0.5, headPitch: 0.1 * Math.sin(t)})), idle(F, 0.5, 0.2, Math.PI - 0.4, (t) => ({tailUp: 0.4, sit: 0.5, headPitch: 0.1}))])),

  /* ---- storm and arrival ---- */
  SC(48.15, 52.53, {mode: 'storm', cams: [[0, [7, 2.2, 9], [-9, 1.5, -16]], [4.4, [-4, 1.6, 6], [-8, 1.4, -14]]], ship: true, cats: false}),
  SC(52.53, 60.56, {mode: 'storm', cams: [[0, [5, 2.5, 8], [0, 0.6, 0]], [8, [3, 1.6, 5], [0, 0.6, 0]]], ship: false, cats: false}),
  SC(60.56, 62.76, {mode: 'storm', cams: [[0, [3.5, 1.6, 4], [0, 0.5, 0]], [2.2, [2.2, 1.1, 2.6], [0, 0.4, 0]]], cats: false}),
  SC(62.76, 70.76, {mode: 'storm', cams: [[0, [0.9, 0.9, 2.4], [0, 0.4, 0]], [8, [-0.4, 0.8, 2.0], [0, 0.4, 0]]], cats: true}),
  SC(70.76, 74.5, {mode: 'sunset', cams: [[0, [3.8, 1.5, 5], [0, 0.4, 0]], [3.7, [2.4, 1.0, 3.8], [0, 0.4, 0]]], cats: true}),
  S(74.5, 78.73, beach([[0, [1.5, 0.8, 4.4], [0, 0.3, -1]], [4.2, [1.0, 0.7, 3.4], [0, 0.3, -0.5]]], [{spec: M, keys: [[0, -0.2, -1.0], [3, -0.8, 0.5]], pose: {headPitch: 0.3}}, {spec: F, keys: [[0.8, 0.4, -1.0], [3.8, 0.6, 0.6]], pose: {headPitch: 0.3, crouch: 0.2}}], undefined, {})),
  S(78.73, 81.4, beach([[0, [0, 0.55, 3.6], [0, 0.4, -6]], [2.7, [-1.5, 0.7, 3.6], [0.5, 0.5, -8]]], [idle(M, -0.4, 0, -0.4, {headPitch: 0.2, tailUp: 0.2}), idle(F, 0.4, 0.1, -0.7, {headPitch: 0.3, tailUp: 0.2})])),
  A(81.4, 85.2, {cam: [[0, [30, 18, 118], [0, 6, 40]], [3.8, [-40, 50, 140], [0, 20, 10]]], smoke: false}),
  A(85.2, 87.9, {cam: [[0, [-70, 70, 150], [0, 40, 10]], [2.7, [0, 90, 120], [0, 60, 0]]], smoke: false, dusk: true}),
  S(87.9, 93.34, beach([[0, [2.8, 1.1, 8], [0, 0.4, 0]], [5.4, [1.6, 0.9, 6.5], [0, 0.4, 0]]], [idle(M, -0.3, 0, FACE_CAM + 0.5, {tailUp: 0.2, headPitch: 0.1, sit: 0.6}), idle(F, 0.4, 0.2, FACE_CAM - 0.4, {tailUp: 0.2, headPitch: 0.25, sit: 0.6})])),
  S(93.34, 100.21, forest([[0, [0, 1.2, 5.6], [0, 0.35, 0]], [6.9, [0.8, 1.0, 4.2], [0, 0.4, 0]]], [idle(M, -0.7, 0, 0.3, (t) => ({headYaw: Math.sin(t * 1.2) * 0.6, headPitch: 0.1})), idle(F, 0.6, 0.2, Math.PI - 0.3, (t) => ({headYaw: Math.sin(t * 1.4 + 1) * 0.6, headPitch: 0.2}))])),
  S(100.21, 104.11, forest([[0, [1.5, 0.45, 3.6], [0, 0.2, 0]], [3.9, [0.8, 0.4, 2.8], [0, 0.2, 0]]], [idle(M, 0, 0, 0.3, (t) => ({headPitch: 0.7 + 0.1 * Math.sin(t * 3), crouch: 0.5}))])),
  S(104.11, 110.42, forest([[0, [0, 1.8, 7], [0, 0.4, 0]], [6.3, [2.5, 1.5, 6], [0, 0.4, 0]]], [{spec: M, keys: walkK(-3, 0, 3, 0.5, 6.3)}, {spec: F, keys: walkK(-4, 1.2, 2, 1.8, 6.3)}], undefined, {flat: 14})),
  S(110.42, 114.6, sea([[0, [0, 0.0, 6], [0, -1.2, 0]], [4.2, [2, -0.3, 5], [0, -1.2, 0]]], [], (t) => <Shoal t={t} n={50} y={-1.2} />)),
  S(114.6, 118.22, beach([[0, [0, 1.4, 5], [0, 3.5, -3]], [3.6, [1, 1.6, 4.4], [0, 3.8, -3]]], [], (t) => <BirdsUp t={t} from={0.3} origin={[0, 3.2, -3]} />, {})),
  S(118.22, 122.1, forest([[0, [0.4, 0.5, 3.2], [0, 0.3, 0]], [3.9, [-0.2, 0.55, 3.0], [0, 0.3, 0]]], [idle(F, 0, 0, 0.5, (t) => ({headYaw: Math.sin(t * 2) * 0.5, crouch: 0.3, headPitch: 0.4}))])),
  S(122.1, 125.07, forest([[0, [1.2, 0.6, 4.2], [0, 0.25, 0]], [2.9, [0.4, 0.5, 3.4], [0, 0.25, 0]]], [idle(M, -0.3, 0, 0.3, (t) => ({crouch: 0.9, headPitch: 0.4})), idle(F, 0.6, 0.2, 2.7, (t) => ({headPitch: 0.5, crouch: 0.4}))])),
  S(125.07, 128.79, forest([[0, [1.6, 0.7, 4.5], [0, 0.2, 0]], [3.7, [1.0, 0.6, 3.6], [0, 0.2, 0]]], [{spec: M, keys: [[0, -1.5, 0.1], [1.5, -0.1, 0.1], [1.8, 0.05, 0.1], [3.7, 0.6, 0.6]], pose: (t) => ({crouch: t > 1.2 && t < 1.7 ? 1 : 0.1, bodyPitch: t > 1.6 && t < 2.2 ? 0.25 : 0})}], () => <Fish p={[0.5, 0.05, 0.2]} s={0.4} />)),
  S(128.79, 137.16, forest([[0, [0, 1.3, 5.2], [0, 0.35, 0]], [8.4, [1.4, 1.0, 4.4], [0, 0.35, 0]]], [idle(M, -0.8, 0, 0.3, grazeP(0)), idle(F, 0.6, 0.1, Math.PI - 0.3, (t) => ({headPitch: 0.2 + 0.05 * Math.sin(t)})), {spec: KIT, keys: [[0, 0.5, 0.9], [8.4, 0.2, 1.4]], show: [1.5, 9]}, {spec: KIT2, keys: [[0, 0.9, 1.0], [8.4, 1.2, 1.2]], show: [3, 9]}, {spec: KIT, keys: [[0, 1.3, 0.8], [8.4, 0.9, 1.6]], show: [4.5, 9]}])),
  S(137.16, 146.0, forest([[0, [0, 6, 12], [0, 0.5, 0]], [8.8, [2, 3.2, 8], [0, 0.5, 0]]], [], (t) => <CatCrowd t={t} n={14} rad={6} />, {flat: 14})),
  S(146.0, 162.0, forest([[0, [-4, 2.4, 9], [0, 0.4, 0]], [16, [4, 2.0, 9], [0, 0.4, 0]]], [], (t) => <CatCrowd t={t} n={22} rad={8} mix />, {flat: 16})),
  S(162.0, 169.09, forest([[0, [0, 5.5, 11], [0, 0.4, 0]], [7, [0, 3, 8], [0, 0.4, 0]]], [], (t) => <CatCrowd t={t} n={30} rad={9} mix />, {flat: 16})),
  S(169.09, 173.26, beach([[0, [-1, 1.0, 6], [0, 0.4, -2]], [4.1, [1, 1.1, 5.5], [0, 0.4, -2]]], [idle(M, 0, 0, TO_SEA, {tailUp: 0.4}), idle(F, 0.7, 0.4, TO_SEA + 0.3, {tailUp: 0.4})])),
  S(173.26, 176.83, forest([[0, [0, 1.2, 6], [0, 1.6, 0]], [3.6, [1, 1.8, 6], [0, 2.4, 0]]], [idle(M, -0.5, 0, 0.3, {tailUp: 0.3}), idle(F, 0.6, 0, 2.8, {tailUp: 0.3})])),
  S(176.83, 179.64, dusk([[0, [0, 1.3, 9], [0, 2.6, 0]], [2.8, [-1, 1.5, 8], [0, 3.0, 0]]], [idle(M, 0, 0, FACE_CAM + 0.4, {tailUp: 0.3})], () => <Rocks />, {flat: 8})),
  A(179.64, 185.81, {cam: [[0, [-120, 150, 200], [0, 15, 0]], [6.2, [120, 90, 180], [0, 25, 0]]], smoke: false}),

  /* ---- branch 1: Surf Cat ---- */
  S(185.81, 190.4, beach([[0, [2.4, 0.9, 5.2], [0, 0.3, -1.4]], [4.6, [1.4, 0.8, 4.0], [0, 0.3, -2.2]]], [idle(M, -0.4, 0.5, TO_SEA + 0.4, {tailUp: 0.3, headPitch: 0.3}), idle(F, 0.5, 0.9, TO_SEA - 0.3, {tailUp: 0.3, headPitch: 0.3})])),
  S(190.4, 194.91, beach([[0, [1.8, 0.7, 4.2], [0, 0.3, -1.2]], [4.5, [1.0, 0.6, 3.4], [0, 0.3, -1.6]]], [idle(M, -1.4, 1.6, 0.4, {sit: 0.7, headPitch: 0.5, tailUp: 0.1}), {spec: F, keys: [[0, 0.4, 1.0], [3.2, 0.4, -1.5], [4.5, 0.4, -2.4]], yaw: TO_SEA}])),
  S(194.91, 202.81, beach([[0, [2.8, 0.9, 4.6], [0, 0.3, -2]], [7.9, [-1.5, 0.8, 4.2], [0, 0.3, -2]]], [{spec: (t) => lerpCat(M, SURF_CAT, r(t, 0, 8)), keys: [[0, -1.2, 0.4], [4, 0.2, -1.5], [7.9, 1.5, -2.3]], pose: {tailUp: 0.2}}])),
  S(202.81, 210.59, beach([[0, [1.4, 0.6, 3.6], [0, 0.35, -1.8]], [7.8, [-0.8, 0.55, 3.2], [0, 0.35, -1.8]]], [idle((t) => lerpCat(M, SURF_CAT, 0.35 + 0.65 * r(t, 0, 7)), 0, -1.6, TO_SEA - 0.5, (t) => ({headPitch: 0.25, tailUp: 0.2}))])),
  S(210.59, 217.92, beach([[0, [0.5, 0.28, 1.7], [0.2, 0.08, -1.8]], [7.3, [0.1, 0.25, 1.4], [0.3, 0.08, -2.0]]], [idle(SURF_CAT, 0.2, -1.6, TO_SEA - 0.6, {headPitch: 0.1})])),
  S(217.92, 222.53, beach([[0, [2.0, 0.8, 4.4], [0, 0.4, -2.2]], [4.6, [1.0, 0.7, 3.6], [0, 0.4, -2.4]]], [{spec: SURF_CAT, keys: [[0, 0.3, 0.2], [4.6, 0.3, -2.8]], yaw: TO_SEA}])),
  S(222.53, 228.4, sea([[0, [0, 0.2, 5], [0, -1.3, 0]], [5.9, [2.5, -0.2, 4.0], [1.2, -1.4, 0]]], [{spec: SURF_CAT, keys: [[0, -2.4, 0, -0.9], [3, 0, 0.2, -1.6], [5.9, 2.6, 0.2, -0.9]], pose: {swim: 1}}], (t) => <Shoal t={t} y={-1.2} />)),
  S(228.4, 235.6, beach([[0, [2.6, 0.8, 4.2], [0, 0.2, -2.4]], [7.2, [1.6, 0.6, 3.4], [0, 0.2, -2.6]]], [idle(SURF_CAT, 0.5, -2.5, TO_SEA - 0.3, (t) => ({headPitch: 0.6, crouch: 0.4 + 0.1 * Math.sin(t * 3), tailUp: 0.1}))])),
  S(235.6, 240.03, beach([[0, [1.8, 0.5, 3.0], [0, 0.2, -2.6]], [4.4, [1.0, 0.45, 2.6], [0, 0.2, -2.7]]], [idle(SURF_CAT, 0.2, -2.6, TO_SEA - 0.2, (t) => ({headPitch: 0.5 + 0.3 * Math.max(0, Math.sin(t * 4)), crouch: 0.5, mouth: 0.2}))])),
  S(240.03, 244.95, sea([[0, [0, -0.2, 5], [0, -1.3, 0]], [4.9, [2, -0.4, 4], [0.5, -1.4, 0]]], [{spec: SURF_CAT, keys: [[0, -1.8, 0, -0.6], [2.4, 0, 0, -1.5], [4.9, 1.8, 0.2, -0.7]], pose: {swim: 1, mouth: 0.3}}], (t) => <><Shoal t={t} y={-1.0} /><Fish p={[0.9, -1.45, 0]} s={0.9} /></>)),

  /* ---- branch 2: Canopy Cat ---- */
  S(244.95, 251.22, forest([[0, [0, 2.5, 9], [0, 3.5, 0]], [6.3, [-2, 4.5, 8], [0, 4.5, 0]]], [idle(M, 0, 1, 0.4, {tailUp: 0.4})], () => (
    <>
      <Trunk p={[-2.5, 0, -1]} h={9} rad={0.45} />
      <Trunk p={[3, 0, -1]} h={9} rad={0.45} />
    </>
  ), {flat: 10})),
  S(251.22, 258.02, forest([[0, [0, 4.2, 8], [0, 4.4, 0]], [6.8, [1, 4.8, 7], [0, 4.6, 0]]], [{spec: M, keys: [[0, -3, 0, 4.0], [6.8, 3, 0, 4.0]], pose: {tailUp: 0.5, headPitch: 0.3}}], () => (<><Limb p={[0, 3.9, 0]} len={9} rad={0.14} /><Trunk p={[-4.5, 0, 0]} h={8} rad={0.45} /></>), {flat: 10})),
  S(258.02, 264.42, forest([[0, [2, 3.2, 6], [0, 3.4, 0]], [6.4, [-1, 3.6, 5.5], [0, 3.5, 0]]], [{spec: (t) => lerpCat(M, CANOPY_CAT, r(t, 0, 6)), keys: [[0, -1, 0, 3.05], [6.4, 1.5, 0, 3.05]], pose: {tailUp: 0.5}}], () => <Limb p={[0, 2.9, 0]} len={7} rad={0.13} />, {flat: 10})),
  S(264.42, 272.43, forest([[0, [0, 3, 8], [0, 3.6, 0]], [8, [1.5, 4, 7], [0, 4, 0]]], [{spec: (t) => lerpCat(M, CANOPY_CAT, 0.2 + 0.8 * r(t, 0, 8)), keys: [[0, -3, 0, 3.05], [4, 0, 0, 3.05], [8, 3, 0, 3.05]]}], () => <><Limb p={[0, 2.9, 0]} len={9} rad={0.13} /><Trunk p={[-5, 0, 0]} h={8} rad={0.4} /></>, {flat: 10})),
  S(272.43, 278.61, forest([[0, [0.4, 3.2, 2.6], [0, 3.15, 0]], [6.2, [-0.2, 3.2, 2.2], [0, 3.15, 0]]], [idle(CANOPY_CAT, 0, 0, 0.2, {tailUp: 0.4}, {})], () => <Limb p={[0, 2.9, 0]} len={7} rad={0.13} />, {flat: 10})),
  S(278.61, 282.25, forest([[0, [0, 3.6, 8], [0, 3.6, 0]], [3.6, [0, 3.8, 7], [0, 3.6, 0]]], [{spec: CANOPY_CAT, keys: [[0, -2, 0, 3.05], [3.6, 2, 0, 3.05]], pose: {tailUp: 0.9}}], () => <Limb p={[0, 2.9, 0]} len={8} rad={0.12} />, {flat: 10})),
  { from: 282.25, to: 288.58, C: () => <Shot {...forest([[0, [2.5, 5.6, 4.2], [0, 4.9, 0]], [6.3, [-1, 3.6, 3.8], [0, 3.4, 0]]], [], (t) => (
    <>
      <Trunk p={[0, 0, 0]} h={8} rad={0.3} />
      <group position={[0.3, 6.5 - t * 0.9, 0]} rotation={[0, 0, -Math.PI / 2 + 0.05]}><Cat spec={CANOPY_CAT} pose={{t, walk: 0.3, rate: 0.8, tailUp: 0.6}} rotY={0} /></group>
    </>
  ), {flat: 10})} /> },
  S(288.58, 294.1, forest([[0, [0, 3.4, 7.5], [0, 3.4, 0]], [5.5, [1, 3.5, 7], [0, 3.4, 0]]], [{spec: CANOPY_CAT, keys: [[0, -3, 0, 3.05], [5.5, 3, 0, 3.05]]}], () => <Limb p={[0, 2.9, 0]} len={9} rad={0.12} />, {flat: 10})),
  { from: 294.1, to: 297.62, C: () => <Shot {...forest([[0, [3.4, 5.4, 3.8], [0, 4.8, 0]], [3.5, [-1, 4.0, 3.4], [0, 3.6, 0]]], [], (t) => (
    <>
      <Trunk p={[0, 0, 0]} h={8} rad={0.3} />
      <group position={[0.34, 5.6 - t * 0.8, 0]} rotation={[0, 0, -Math.PI / 2]}><Cat spec={CANOPY_CAT} pose={{t, walk: 0.25, rate: 0.7, tailUp: 0.6}} /></group>
    </>
  ), {flat: 10})} /> },
  S(297.62, 302.12, forest([[0, [0.8, 2.5, 4], [0, 3.0, 0]], [4.5, [-1, 2.6, 3.8], [0, 3.0, 0]]], [{spec: CANOPY_CAT, at: [0, 0, 3.0], yaw: 0, pose: {tailUp: 0.7, bodyPitch: 0.0, headPitch: 0.2}}], () => <Limb p={[0, 2.82, 0]} len={7} rad={0.13} />, {flat: 10})),
  S(302.12, 305.3, forest([[0, [0, 3.5, 9], [0, 3.8, 0]], [3.2, [1, 3.8, 8], [0, 3.8, 0]]], [{spec: CANOPY_CAT, keys: [[0, -4, 0, 3.05], [1.2, -2, 0, 3.05], [1.9, 0, 0, 4.4], [2.6, 2.5, 0, 3.05], [3.2, 4, 0, 3.05]], pose: {tailUp: 0.8}}], () => <><Limb p={[-3, 2.9, 0]} len={5} rad={0.12} /><Limb p={[4.5, 2.9, 0]} len={4} rad={0.12} /></>, {flat: 10})),

  /* ---- branch 3: Peak Stalker ---- */
  S(305.3, 310.88, dusk([[0, [0, 4, 12], [0, 3, -3]], [5.6, [3, 6, 11], [0, 4, -4]]], [], () => <Rocks />, {flat: 6, exposure: 0.9})),
  S(310.88, 313.24, dusk([[0, [2, 1.2, 7], [0, 1.2, 0]], [2.4, [-2, 1.8, 7], [0, 1.3, 0]]], [idle(M, 0, 0, -0.5, {tailUp: 0.2, headPitch: 0.1})], () => <Rocks />, {flat: 8})),
  S(313.24, 318.97, dusk([[0, [-3, 1.1, 7.5], [0, 1.0, 0]], [5.7, [3, 1.2, 7], [0, 1.0, 0]]], [{spec: M, keys: walkK(-6, 0, 6, 0, 5.7), pose: {tailUp: 0.2}}], () => <Rocks />, {flat: 8})),
  S(318.97, 324.94, dusk([[0, [1.5, 1.4, 7], [0, 1.4, 0]], [6, [-2, 2.0, 8], [0, 1.6, 0]]], [{spec: M, keys: walkK(-3, 0.5, 2, 0.2, 6)}], () => <Rocks />, {flat: 8})),
  S(324.94, 333.21, dusk([[0, [0, 1.6, 8], [0, 1.4, 0]], [8.3, [3, 2.0, 7], [0, 1.5, 0]]], [idle((t) => lerpCat(M, PEAK_STALKER, r(t, 0, 8)), 0, 0, FACE_CAM + 0.6, {tailUp: 0.2, headPitch: 0.1})], () => <Rocks />, {flat: 8})),
  S(333.21, 337.84, dusk([[0, [-4, 1.4, 8.5], [0, 1.6, 0]], [4.6, [3, 2.0, 8], [0, 1.8, 0]]], [{spec: PEAK_STALKER, keys: walkK(-5, 0.5, 4, 0, 4.6), pose: {tailUp: 0.15}}], () => <Rocks />, {flat: 8})),
  S(337.84, 347.36, dusk([[0, [1.5, 1.2, 5.5], [0, 1.2, 0]], [9.5, [0.5, 1.3, 4.5], [0, 1.4, 0]]], [idle(PEAK_STALKER, 0, 0, -0.7, (t) => ({headYaw: 0.3 * Math.sin(t * 0.5), mouth: 0.05, tailUp: 0.15}))])),
  S(347.36, 355.04, dusk([[0, [0, 2.5, 11], [0, 1.2, 0]], [7.7, [2, 2.2, 10], [0, 1.2, 0]]], [{spec: SURF_CAT, keys: walkK(-5, 1, -2, 1, 7.7), scale: 0.8}], () => <Rocks />, {flat: 8})),
  S(355.04, 360.06, forest([[0, [0, 0.6, 2.8], [0, 0.2, 0]], [5, [0.5, 0.55, 2.2], [0, 0.2, 0]]], [idle({...HOUSE_M, s: 0.28}, 0, 0, 0.3, {headPitch: 0.4})], () => null)),
  S(360.06, 367.78, forest([[0, [0, 1.1, 5.5], [0, 0.6, 0]], [7.7, [1.5, 0.9, 4.2], [0, 0.6, 0]]], [idle({...HOUSE_M, s: 0.7}, 0.6, 0.6, 0.3, grazeP(0)), idle({...HOUSE_F, s: 0.5}, -0.8, 0.3, 0.3, grazeP(1))])),
  S(367.78, 372.07, dusk([[0, [-2, 1.1, 7.5], [0, 1.3, 0]], [4.3, [2, 1.2, 7], [0, 1.4, 0]]], [{spec: {...PEAK_STALKER, s: 1.6}, keys: walkK(-3, 0.3, 3, 0, 4.3)}], undefined, {flat: 8})),
  S(372.07, 381.53, dusk([[0, [0, 1.6, 8], [0, 1.3, 0]], [9.4, [-2, 2.0, 8], [0, 1.5, 0]]], [idle(PEAK_STALKER, 0, 0, FACE_CAM + 0.7, (t) => ({headPitch: 0.1 + 0.05 * Math.sin(t * 0.7), tailUp: 0.2}))], () => <Rocks />, {flat: 8})),
  S(381.53, 388.16, dusk([[0, [3.5, 1.5, 6.5], [0, 1.5, 0]], [6.6, [0.5, 1.7, 6], [0, 1.5, 0]]], [idle(PEAK_STALKER, 0, 0, -0.5, (t) => ({headYaw: 0.5 * Math.sin(t * 0.6), tailUp: 0.2}))])),
  S(388.16, 395.75, dusk([[0, [0, 6, 14], [0, 1.2, 0]], [7.6, [-3, 3, 11], [0, 1.4, 0]]], [{spec: PEAK_STALKER, keys: walkK(4, 0, -3, 1, 7.6)}], () => <Rocks />, {flat: 8})),

  /* ---- time passes ---- */
  A(395.75, 401.05, {cam: [[0, [120, 70, 200], [0, 30, 0]], [5.3, [60, 50, 150], [0, 35, 0]]], glow: 1.4, dusk: true}),
  A(401.05, 408.44, {cam: [[0, [-150, 100, 210], [0, 12, 0]], [7.4, [150, 90, 210], [0, 12, 0]]], smoke: false, speed: 3}),
  A(408.44, 411.8, {cam: [[0, [0, 160, 220], [0, 10, 0]], [3.4, [60, 90, 160], [0, 10, 0]]], smoke: false, dusk: true}),
  S(411.8, 414.38, beach([[0, [2, 0.9, 5.5], [0, 0.4, -2]], [2.6, [1, 0.8, 4.5], [0, 0.4, -2.2]]], [{spec: SURF_CAT, keys: [[0, 0, 0.2], [2.6, 0.4, -2.6]], yaw: TO_SEA}])),
  S(414.38, 416.72, forest([[0, [0, 3.4, 8], [0, 3.4, 0]], [2.3, [1, 3.6, 7], [0, 3.4, 0]]], [{spec: CANOPY_CAT, keys: [[0, -3, 0, 3.05], [2.3, 3, 0, 3.05]]}], () => <Limb p={[0, 2.9, 0]} len={9} rad={0.12} />, {flat: 10})),
  S(416.72, 422.6, dusk([[0, [-2, 2.8, 9], [0, 1.6, 0]], [5.9, [2, 2.2, 9], [0, 1.6, 0]]], [idle(PEAK_STALKER, -1, 0, -0.5, {tailUp: 0.2}), {spec: PEAK_STALKER, keys: walkK(7, -1, 2, -1, 5.9), scale: 0.9}], () => <Rocks />, {flat: 8})),
  S(422.6, 425.68, forest([[0, [0, 4, 12], [0, 1.5, 0]], [3, [1, 3.4, 11], [0, 1.5, 0]]], [{spec: SURF_CAT, keys: walkK(-5, 1, -3, 1, 3)}, {spec: CANOPY_CAT, keys: walkK(3, 1, 5, 1, 3)}], undefined, {flat: 14})),
  S(425.68, 429.13, dusk([[0, [0, 1.6, 7], [0, 1.2, 0]], [3.4, [0, 1.2, 4.6], [0, 1.2, 0]]], [idle(PEAK_STALKER, 0, 0, FACE_CAM, (t) => ({headPitch: 0.4, mouth: 0.1}))], () => <Rocks />, {flat: 8, exposure: 1.0})),
  S(429.13, 436.72, dusk([[0, [0, 1.4, 7], [0, 1.2, 0]], [7.6, [2, 1.6, 6], [0, 1.2, 0]]], [idle(PEAK_STALKER, -1.2, 0, -0.4, (t) => ({headPitch: 0.4 + 0.1 * Math.sin(t * 2), tailUp: 0.1, crouch: 0.2})), idle(PEAK_STALKER, 1.8, -0.6, -2.5, {headPitch: 0.45, tailUp: 0.1, crouch: 0.2})], undefined, {flat: 8, exposure: 0.85})),
  S(436.72, 441.9, forest([[0, [-2, 1.8, 10], [0, 1.6, 0]], [5.2, [2, 2.0, 9], [0, 1.6, 0]]], [{spec: PEAK_STALKER, keys: walkK(-8, 0, 1, 0.5, 5.2)}, {spec: PEAK_STALKER, keys: walkK(-9, 1.4, 0, 1.8, 5.2)}], undefined, {flat: 12})),
  S(441.9, 447.32, forest([[0, [0, 3.4, 9], [0, 3.6, 0]], [5.4, [1, 3.8, 8], [0, 3.8, 0]]], [{spec: CANOPY_CAT, at: [0, 0, 3.05], yaw: FACE_CAM + 0.4, pose: {tailUp: 0.6}}, {spec: PEAK_STALKER, at: [-1.6, 0], yaw: 0.2, pose: {headPitch: -0.2}}], () => <Limb p={[0, 2.9, 0]} len={8} rad={0.12} />, {flat: 10})),
  S(447.32, 454.18, forest([[0, [2, 2, 6], [0, 3.4, 0]], [6.9, [-2, 3, 6], [0, 4, 0]]], [{spec: CANOPY_CAT, keys: [[0, -0.2, 0, 0.4], [1.5, 0, 0, 3.0], [3.0, 0.3, 0, 5.2], [6.9, 0.3, 0, 5.2]], pose: {tailUp: 0.8}}], (t) => <Trunk p={[0, 0, 0]} h={9} rad={0.3} />, {flat: 10})),
  S(454.18, 459.14, forest([[0, [3, 1.8, 6], [0, 2.2, 0]], [4.9, [-3, 1.8, 6], [0, 2.4, 0]]], [{spec: PEAK_STALKER, keys: [[0, 1.5, 0.2], [2.5, 0, 1.6], [4.9, -1.6, 0.2]], pose: {headPitch: -0.5}}], () => <Trunk p={[0, 0, 0]} h={9} rad={0.3} />, {flat: 10})),
  S(459.14, 464.88, forest([[0, [2, 1.6, 6], [0, 1.4, 0]], [5.7, [3, 1.8, 7], [3, 1.4, 0]]], [{spec: PEAK_STALKER, keys: walkK(-1.5, 0.2, 7, 0.4, 5.7)}], () => <Trunk p={[0, 0, 0]} h={9} rad={0.3} />, {flat: 10})),
  S(464.88, 469.77, beach([[0, [2.8, 1.0, 6], [0, 0.4, -2]], [4.9, [1, 0.9, 5.4], [0, 0.4, -2.4]]], [{spec: SURF_CAT, keys: [[0, 0.8, 0.2], [2, 0.8, -2.0], [4.9, 0.8, -3.6, -0.2]], yaw: TO_SEA}])),
  S(469.77, 473.95, beach([[0, [0, 1.4, 7], [0, 0.6, -2]], [4.2, [2, 1.6, 6], [0, 0.6, -2]]], [{spec: PEAK_STALKER, keys: walkK(-4, 1, 3, 1.4, 4.2)}], undefined, {})),
  S(473.95, 479.2, forest([[0, [0, 2.4, 9], [0, 1.3, 0]], [5.2, [1, 2.0, 8], [0, 1.4, 0]]], [idle(M, -1.2, 0, 0.3, {tailUp: 0.4}), idle(F, 0.6, 0.5, 2.9, {tailUp: 0.4})])),
  S(479.2, 485.71, forest([[0, [-3, 2.4, 10], [0, 1.4, 0]], [6.5, [3, 2.4, 10], [0, 1.4, 0]]], [idle(SURF_CAT, -3.5, 0, 0.5, {tailUp: 0.3}), idle(CANOPY_CAT, 0, 0, 0.5, {tailUp: 0.5}), idle(PEAK_STALKER, 4, 0.5, 0.5, {tailUp: 0.2})], undefined, {flat: 14})),
  S(485.71, 488.53, beach([[0, [1.4, 0.8, 4.4], [0, 0.4, -2.6]], [2.8, [0.8, 0.7, 3.6], [0, 0.4, -2.8]]], [{spec: SURF_CAT, keys: [[0, 0.3, -0.5], [2.8, 0.3, -3.2, -0.2]], yaw: TO_SEA}])),
  S(488.53, 489.31, forest([[0, [1, 3.4, 6], [0, 3.4, 0]], [0.8, [0.5, 3.4, 5.5], [0, 3.4, 0]]], [{spec: CANOPY_CAT, at: [0, 0, 3.05], yaw: 0.2, pose: {tailUp: 0.6}}], () => <Limb p={[0, 2.9, 0]} len={7} rad={0.12} />, {flat: 10})),
  S(489.31, 493.73, dusk([[0, [2, 1.4, 7], [0, 1.6, 0]], [4.4, [0, 1.8, 6], [0, 1.7, 0]]], [idle(PEAK_STALKER, 0, 0, -0.5, {tailUp: 0.2})], () => <Rocks />, {flat: 8})),
  A(493.73, 497.3, {cam: [[0, [-80, 90, 170], [0, 20, 10]], [3.6, [80, 100, 150], [0, 20, 10]]], smoke: false}),
  S(497.3, 499.83, forest([[0, [0, 2.4, 9], [0, 1.3, 0]], [2.5, [0, 2.0, 8], [0, 1.4, 0]]], [idle(SURF_CAT, -3, 0, 0.5, {}), idle(CANOPY_CAT, 0, 0, 0.5, {tailUp: 0.5}), idle(PEAK_STALKER, 3.5, 0.5, 0.5, {})], undefined, {flat: 14})),
  S(499.83, 507.31, sea([[0, [0, -0.2, 5], [0, -1.2, 0]], [7.5, [2, -0.4, 4], [0.5, -1.3, 0]]], [{spec: SURF_CAT, keys: [[0, -2.4, 0, -0.8], [3.7, 0, 0, -1.5], [7.5, 2.4, 0.2, -0.8]], pose: {swim: 1, mouth: 0.3}}], (t) => <Shoal t={t} y={-1.1} />)),
  S(507.31, 513.01, forest([[0, [0, 3.4, 8], [0, 3.5, 0]], [5.7, [1, 3.6, 7], [0, 3.5, 0]]], [{spec: CANOPY_CAT, keys: [[0, -3, 0, 3.05], [5.7, 3, 0, 3.05]], pose: {tailUp: 0.7}}], () => <Limb p={[0, 2.9, 0]} len={9} rad={0.12} />, {flat: 10})),
  S(513.01, 520.43, dusk([[0, [0, 6, 14], [0, 1.2, 0]], [7.4, [-3, 3, 11], [0, 1.4, 0]]], [{spec: HOUSE_M, keys: walkK(3, 0, -2, 1, 7.4), scale: 1}], () => <Rocks />, {flat: 8})),
  S(520.43, 524.4, dusk([[0, [0, 1.6, 8], [0, 1.4, 0]], [3.9, [1, 1.8, 7], [0, 1.5, 0]]], [idle(PEAK_STALKER, 0, 0, FACE_CAM + 0.7, {tailUp: 0.2})])),
  S(524.4, 531.08, forest([[0, [0, 3, 12], [0, 1.4, 0]], [6.7, [3, 2.6, 11], [0, 1.4, 0]]], [idle(SURF_CAT, -3, 0.5, 0.2, {}), idle(CANOPY_CAT, -0.8, 0.8, 0.2, {tailUp: 0.5}), idle(PEAK_STALKER, 3, 0.3, 0.2, {})], undefined, {flat: 14})),
  S(531.08, 540.53, forest([[0, [0, 2, 8], [0, 1, 0]], [9.4, [0, 6, 14], [0, 1, 0]]], [], (t) => <CatCrowd t={t} n={10} rad={5} mix />, {flat: 14})),
  S(540.53, 545.16, forest([[0, [0, 2.2, 9], [0, 1, 0]], [4.6, [0, 3, 12], [0, 1, 0]]], [idle(M, -0.5, 0, 0.3, {sit: 0.5}), idle(F, 0.4, 0.2, 2.9, {sit: 0.5})], undefined, {flat: 14})),

  /* ---- ending, mirrors the hook ---- */
  S(545.16, 549.09, dusk([[0, [-2, 1.2, 8], [0, 1.6, 0]], [3.9, [3, 1.6, 7], [0, 1.6, 0]]], [{spec: PEAK_STALKER, keys: walkK(-6, 0, 5, 0.3, 3.9)}], () => <Rocks />, {flat: 8})),
  S(549.09, 553.1, dusk([[0, [3, 1.6, 8], [0, 3, 0]], [4, [-1, 2.0, 8], [0, 3.2, 0]]], [idle(PEAK_STALKER, 0, 0, FACE_CAM + 0.8, {tailUp: 0.2, headYaw: 0.2}, {})], () => <Rocks />, {flat: 8, exposure: 0.9})),
  S(553.1, 556.53, sea([[0, [0, 0.3, 5], [0, -1.0, 0]], [3.4, [1, 0.5, 4.5], [0, -0.2, 0]]], [{spec: SURF_CAT, keys: [[0, 0, 0, -2.0], [2, 0.3, 0, -0.9], [3.4, 0.6, 0.1, 0.1]], pose: {swim: 1}}], (t) => <Shoal t={t} y={-1.2} />)),
  S(556.53, 560.11, forest([[0, [0, 3.4, 8], [0, 3.6, 0]], [3.6, [1, 3.6, 7], [0, 3.6, 0]]], [{spec: CANOPY_CAT, keys: [[0, -3, 0, 3.05], [1.8, 0, 0, 4.0], [3.6, 3, 0, 3.05]], pose: {tailUp: 0.8}}], () => <Limb p={[0, 2.9, 0]} len={9} rad={0.12} />, {flat: 10})),
  A(560.11, 569.71, {cam: [[0, [120, 70, 200], [0, 30, 0]], [4, [60, 50, 150], [0, 35, 0]], [9.6, [20, 60, 120], [0, 45, 0]]], glow: 1.0, dusk: true, smoke: false}),
  A(569.71, DURATION, {cam: [[0, [20, 60, 120], [0, 45, 0]], [10.8, [-60, 90, 180], [0, 30, 0]]], dusk: true, smoke: false}),
];

/** a bunch of house cats of mixed colours wandering */
const PALETTE: CatSpec[] = [HOUSE_M, HOUSE_F, {...HOUSE_M, color: '#2a2a2e', stripe: '#111', belly: '#444', eye: '#e8c43a'}, {...HOUSE_F, color: '#eee6d8', stripe: '#b0a089'}, {...HOUSE_M, color: '#8a5a3a', stripe: '#3a2418'}, {...HOUSE_F, color: '#d8b080', stripe: '#8a5a2a'}];
const CatCrowd: React.FC<{t: number; n: number; rad: number; mix?: boolean}> = ({t, n, rad, mix}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const a = i * 2.399 + t * 0.12 * (i % 2 ? 1 : -1);
      const rr = rad * (0.25 + ((i * 37) % 100) / 130);
      const base = PALETTE[i % PALETTE.length];
      const spec = mix && i % 3 === 0 ? lerpCat(base, i % 2 ? SURF_CAT : CANOPY_CAT, 0.3 + (i % 5) * 0.1) : base;
      return <Cat key={i} spec={spec} lod="lo" pose={{t: t + i, walk: 0.7, rate: 1.3, tailUp: 0.5}} position={[Math.cos(a) * rr, 0, Math.sin(a) * rr]} rotY={-a - Math.PI / 2} />;
    })}
  </>
);

/* ================= overlays ================= */
const CUES: Cue[] = [
  {from: 0, to: 47.9, a: '50,000,000', b: 'YEARS LATER'},
  {from: 48.1, to: 137.0, a: 'DAY 1', b: 'THE ARRIVAL'},
  {from: 137.2, to: 169.0, a: 'YEAR 10,000', b: 'NO PLAN, NO GOAL'},
  {from: 169.2, to: 185.7, a: 'YEAR 100,000', b: 'THREE HOMES'},
  {from: 185.9, to: 244.9, a: 'YEAR 1,000,000', b: 'THE BEACH'},
  {from: 245.0, to: 305.2, a: 'YEAR 10,000,000', b: 'THE TREES'},
  {from: 305.3, to: 395.6, a: 'YEAR 30,000,000', b: 'THE MOUNTAIN'},
  {from: 395.8, to: 473.9, a: 'YEAR 40,000,000', b: 'THE DROUGHT'},
  {from: 474.0, to: 544.9, a: 'YEAR 45,000,000', b: 'THE LESSON'},
  {from: 545.2, to: 580, a: 'YEAR 50,000,000', b: 'THREE KINDS OF CATS'},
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

export const CatVideo: React.FC = () => {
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
      <YearCounter cues={CUES} />
      {/* hook */}
      <SpeciesTag name="PEAK STALKER" color="#d8a860" from={5.4} to={9.8} />
      <SpeciesTag name="SURF CAT" color="#5fe8ff" from={17.2} to={21.6} />
      <SpeciesTag name="CANOPY CAT" color="#7ee07a" from={26.7} to={33.5} />
      <SpeciesTag name="2 HOUSE CATS" color="#ffb31a" from={41.6} to={47.9} />
      {/* arrival */}
      <SpeciesTag name="MALE" color="#d98a3a" from={64.8} to={66.4} />
      <SpeciesTag name="FEMALE" color="#9a9aa0" from={66.6} to={67.9} />
      <CountUp from={67.8} to={70.4} v0={4} v1={4} label="KG EACH" color="#ffb31a" />
      <SpeciesTag name="NO PEOPLE · NO HOUSES · NO BOWLS" color="#ff8a4a" from={87.95} to={93.2} />
      <SpeciesTag name="WHERE IS THE FOOD?" color="#ffb31a" from={95} to={99.8} />
      <SpeciesTag name="FEW RODENTS" color="#c9b88a" from={100.3} to={104} />
      <SpeciesTag name="FISH IN THE SEA" color="#5fe8ff" from={110.5} to={114.4} />
      <SpeciesTag name="BIRDS ON THE CLIFFS" color="#f4f0e0" from={114.7} to={118.1} />
      <SpeciesTag name="INSECTS · LIZARDS · FROGS" color="#9be05a" from={118.3} to={121.9} />
      <SpeciesTag name="MORE KITTENS" color="#ffb31a" from={128.9} to={136.6} />
      {/* no plan */}
      <SpeciesTag name="EVOLUTION HAS NO PLAN" color="#ffb31a" from={138.5} to={142} />
      <SpeciesTag name="BETTER FIT = MORE KITTENS" color="#5dff7a" from={153.2} to={162} />
      <SpeciesTag name="BEACH" color="#ffd88a" from={169.2} to={172.8} />
      <SpeciesTag name="FOREST" color="#6fbf4a" from={173.3} to={176.4} />
      <SpeciesTag name="MOUNTAIN" color="#c8a060" from={176.9} to={179.5} />
      {/* beach */}
      <SpeciesTag name="WATERPROOF COAT" color="#5fe8ff" from={202.9} to={206.8} />
      <SpeciesTag name="STRONG, STOCKY BODY" color="#5fe8ff" from={207.3} to={210.4} />
      <SpeciesTag name="WEBBED TOES" color="#5fe8ff" from={210.7} to={217.4} />
      <SpeciesTag name="SURF CAT" color="#5fe8ff" sub="CATCHES FISH" from={218.0} to={244.9} />
      <ProofTag name="FISHING CAT" note="partly webbed toes · swims and dives" from={231.5} to={239.5} />
      <ProofTag name="FISHING CAT" note="taps the water to lure fish" from={239.6} to={244.9} />
      {/* forest */}
      <SpeciesTag name="BIRDS" color="#f4f0e0" from={251.3} to={257.5} />
      <SpeciesTag name="LIZARDS" color="#9be05a" from={258.1} to={261} />
      <SpeciesTag name="FRUIT BATS" color="#c9a0d8" from={261.7} to={263.9} />
      <SpeciesTag name="SOFT, BROAD PAWS" color="#7ee07a" from={272.5} to={278.1} />
      <SpeciesTag name="LONGER TAIL = BALANCE" color="#7ee07a" from={278.7} to={281.7} />
      <SpeciesTag name="FLEXIBLE ANKLES" color="#7ee07a" from={282.3} to={286} />
      <SpeciesTag name="CANOPY CAT" color="#7ee07a" sub="LIVES IN THE TREES" from={286.6} to={305.2} />
      <ProofTag name="MARGAY" note="ankles rotate 180° · walks down trees head first" from={290.9} to={297.1} />
      <ProofTag name="MARGAY" note="can hang from one hind foot" from={297.6} to={304.8} />
      {/* mountain */}
      <SpeciesTag name="COLD WIND" color="#9fb2bc" from={313.3} to={315.3} />
      <SpeciesTag name="ROCKY GROUND" color="#c9b88a" from={315.8} to={318.5} />
      <SpeciesTag name="BIGGER PREY" color="#ff6a4a" from={319.0} to={324.4} />
      <SpeciesTag name="IMAGINATION" color="#ff4a2a" sub="A BOLD STEP" from={324.95} to={333.1} />
      <SpeciesTag name="PEAK STALKER" color="#d8a860" sub="THE GIANT HUNTER" from={333.3} to={337.8} />
      <SpeciesTag name="WE NEED TO BE HONEST" color="#ffb31a" from={337.9} to={341.9} />
      <SpeciesTag name="THE ISLAND RULE" color="#ffb31a" from={342.3} to={346.8} />
      <SpeciesTag name="SMALL ANIMALS GET BIGGER" color="#5dff7a" from={347.4} to={354.6} />
      <SpeciesTag name="MICE → GIANTS" color="#5dff7a" from={355.1} to={358.3} />
      <SpeciesTag name="ELEPHANTS → DWARFS" color="#ff8a4a" from={358.7} to={360.1} />
      <ProofTag name="DWARF ELEPHANTS & HIPPOS" note="Mediterranean islands" from={360.6} to={367.3} />
      <ProofTag name="WRANGEL MAMMOTHS" note="6 tonnes → 2 tonnes in about 5,000 years" from={367.8} to={371.6} />
      <CountUp from={367.9} to={371.6} v0={6} v1={2} label="TONNES" color="#ff8a4a" />
      <SpeciesTag name="MEAT-EATERS: UNCLEAR" color="#ffd84a" from={372.1} to={375.7} />
      <SpeciesTag name="LITTLE SUPPORT FOR THE RULE" color="#ffd84a" from={376.4} to={379.2} />
      <SpeciesTag name="SIZE FOLLOWS PREY" color="#ffd84a" from={379.6} to={381.1} />
      <SpeciesTag name="NOT GUARANTEED" color="#ff4a2a" from={381.55} to={383.0} />
      <SpeciesTag name="IT IS A WHAT-IF" color="#ff4a2a" from={383.35} to={385.4} />
      <SpeciesTag name="NEEDS BIG PREY + MILLIONS OF YEARS" color="#ffd84a" from={385.7} to={387.8} />
      <SpeciesTag name="THE MOST IMAGINATIVE PART" color="#ff4a2a" from={388.2} to={393.0} />
      {/* time passes */}
      <SpeciesTag name="VOLCANOES" color="#ff8a3a" from={398.5} to={400.6} />
      <SpeciesTag name="SEAS RISE AND FALL" color="#5fe8ff" from={401.1} to={405.4} />
      <SpeciesTag name="FORESTS GROW AND BURN" color="#9be05a" from={405.9} to={408} />
      <SpeciesTag name="SURF CATS · THE SHORE" color="#5fe8ff" from={411.85} to={414.3} />
      <SpeciesTag name="CANOPY CATS · THE TREES" color="#7ee07a" from={414.4} to={416.6} />
      <SpeciesTag name="PEAK STALKERS · THE MOUNTAIN" color="#d8a860" from={416.8} to={420.3} />
      <SpeciesTag name="A LONG DROUGHT" color="#ff8a3a" from={426.1} to={429.0} />
      <SpeciesTag name="HUNGRY HUNTERS" color="#ff4a2a" from={429.2} to={433.3} />
      <SpeciesTag name="NO FIGHT NEEDED" color="#7ee07a" from={441.95} to={446.9} />
      <SpeciesTag name="BRANCHES TOO THIN" color="#7ee07a" from={456.4} to={459.2} />
      <SpeciesTag name="THEY GIVE UP" color="#c9b88a" from={459.6} to={462} />
      <SpeciesTag name="SWIM OUT PAST THE WAVES" color="#5fe8ff" from={467.95} to={471.4} />
      <SpeciesTag name="NEITHER SIDE WINS" color="#ffb31a" from={471.8} to={476.4} />
      {/* lesson + science check */}
      <SpeciesTag name="A PLACE IS EVERYTHING" color="#ffb31a" from={483.3} to={485.4} />
      <SpeciesTag name="MANY ANIMALS · EACH PERFECT FOR ONE PLACE" color="#ffb31a" from={493.75} to={498.6} />
      <SpeciesTag name="SCIENCE CHECK" color="#ffb31a" from={497.4} to={499.8} />
      <SpeciesTag name="REAL: CATS CAN SWIM AND FISH" color="#5dff7a" from={499.9} to={507.2} />
      <SpeciesTag name="REAL: CATS CAN CLIMB" color="#5dff7a" from={507.4} to={513} />
      <SpeciesTag name="REAL: ISLANDS CHANGE BODY SIZE" color="#5dff7a" from={513.1} to={520.0} />
      <SpeciesTag name="IMAGINATION: A GIANT HOUSE-CAT DESCENDANT" color="#ff4a2a" from={520.5} to={524} />
      <SpeciesTag name="IMAGINATION: THREE CLEAN BRANCHES" color="#ff4a2a" from={524.5} to={531} />
      <SpeciesTag name="EVOLUTION HAS NO SCRIPT" color="#ffb31a" from={534.2} to={540.2} />
      <SpeciesTag name="TEN RUNS = TEN ENDINGS" color="#ffb31a" from={540.6} to={542.5} />
      <SpeciesTag name="MAYBE THEY WOULD NOT SURVIVE" color="#ff8a4a" from={543.05} to={543.9} />
      <SpeciesTag name="BUT IN THIS ONE, THEY DID" color="#5dff7a" from={544.15} to={544.9} />
      <SpeciesTag name="PEAK STALKER" color="#d8a860" from={549.2} to={553} />
      <SpeciesTag name="SURF CAT" color="#5fe8ff" from={553.2} to={556.4} />
      <SpeciesTag name="CANOPY CAT" color="#7ee07a" from={556.6} to={560} />
      <SpeciesTag name="2 CATS → 3 KINDS" color="#ffb31a" from={560.2} to={563} />
      <EndTitle from={566.5} />
      <Audio src={staticFile('audio/voiceover.mp3')} />
    </AbsoluteFill>
  );
};
