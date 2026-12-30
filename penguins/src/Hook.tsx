import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Shot, ShotCfg, Herd, Pond, KelpForest, Raft, FruitTree, Stall, Seaweed, BirdsUp, Moon, ActorCfg, CamKey} from './scenes/CS';
import {Aerial} from './scenes/Aerial';
import {Mannequin, Rain, Sign} from './scenes/sets';
import {Capy, CAPY_M, CAPY_F, CAPY_PUP, KELP_DRIFTER, CLOUD_GLIDER, TITAN_GRAZER, HOLLOW_FANG, THORN_GUARD, lerpCapy, CapySpec} from './components/Capy';
import {Cue, EndTitle, ProofTag, SpeciesTag, YearCounter} from './overlay/Overlays';
import {CountUp} from './overlay/Extra';
import {Ocean, Sky} from './components/Env';
import {Hdri, Sun} from './lib/assets';
import {Cam} from './lib/Cam';
import {Stage} from './scenes/common';
import {useCurrentFrame as _uf} from 'remotion';
import {V3, smooth, prog} from './lib/util';
import {FPS} from './config';

export const AUDIO = 612.11;
export const DURATION = 616.5;

const M = CAPY_M;
const F = CAPY_F;
const PUP = CAPY_PUP;
const r = (t: number, a: number, b: number) => smooth(Math.min(1, Math.max(0, (t - a) / (b - a))));
const forest = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'forest', cam, actors, extra, flat: 12, ...o});
const dusk = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'dusk', cam, actors, extra, flat: 16, exposure: 0.95, ...o});
const beach = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'beach', cam, actors, extra, flat: 14, ...o});
const sea = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({set: 'sea', cam, actors, extra, floorY: -7, ...o});
const night = (cam: CamKey[], actors: ActorCfg[], extra?: ShotCfg['extra'], o: Partial<ShotCfg> = {}): ShotCfg => ({
  set: 'dusk',
  cam,
  actors,
  flat: 16,
  exposure: 0.55,
  extra: (t) => (
    <>
      <Moon />
      {extra?.(t)}
    </>
  ),
  ...o,
});

const idle = (spec: CapySpec, x: number, z: number, yaw = 0, pose: ActorCfg['pose'] = {}, o: Partial<ActorCfg> = {}): ActorCfg => ({spec, at: [x, z], yaw, pose, ...o});
const grazeP = (ph = 0) => (t: number) => ({headPitch: 0.6 + 0.12 * Math.sin(t * 1.3 + ph), chew: 0.7});
const swimK = (x0: number, x1: number, y: number, z: number, d: number): ActorCfg['keys'] => [[0, x0, z, y], [d, x1, z + 0.4, y + 0.3]];

const SAME = (a: V3, b: V3, d: number, fov = 40): CamKey[] => [[0, a, b, fov], [d, a, b, fov]];

/* ===== the shots ===== */
type Entry = {from: number; to: number; C: React.FC; };
const S = (from: number, to: number, cfg: ShotCfg): Entry => ({from, to, C: () => <Shot {...cfg} />});
const A = (from: number, to: number, props: React.ComponentProps<typeof Aerial>): Entry => ({from, to, C: () => <Aerial {...props} />});

const morphK = (a: CapySpec, b: CapySpec, t0: number, t1: number) => (t: number) => lerpCapy(a, b, r(t, t0, t1));

const OPEN: V3 = [0, 0, 0];

export const SCENES: Entry[] = [
  /* ---- hook ---- */
  S(0, 2.4, sea([[0, [-2, -3.0, 4.2], [1.0, -3.6, 0]], [2.4, [2.8, -3.2, 4.0], [3.0, -3.6, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -3, 0, -3.6], [2.4, 6, 0.2, -3.4]], pose: {swim: 1}}], (t) => <KelpForest t={t} floorY={-7} n={40} />)),
  S(2.4, 4.6, forest([[0, [-4, 2.2, 7], [0, 3.5, 0]], [2.2, [4, 2.6, 7], [0, 3.2, 0]]], [{spec: CLOUD_GLIDER, keys: [[0, -7, 0, 6.2], [2.2, 8, 0, 3.6]], pose: {spread: 1}, scale: 2.2}], undefined, {flat: 9})),
  S(4.6, 6.1, forest([[0, [3, 1.1, 8], [0, 1.6, 0]], [1.5, [2, 1.0, 6], [0, 1.9, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -5, -2], [1.5, 1, 1]]}], (t) => <Mannequin position={[3.5, 0, 0.5]} rotY={-1.2} />, {flat: 11})),
  S(6.1, 8.5, dusk([[0, [-1, 0.9, 5.4], [1, 0.5, 0]], [2.4, [2, 1.0, 5], [1, 0.6, 0]]], [{spec: HOLLOW_FANG, keys: [[0, -5, -0.2], [2.4, 5, 0.3]], pose: {mouth: 0.25}}])),
  S(8.5, 11.7, dusk([[0, [3.2, 0.9, 5.2], [0, 0.9, 0]], [3.2, [1.4, 1.2, 4.2], [0, 1.0, 0]]], [{spec: THORN_GUARD, at: [0, 0], yaw: 0.5, pose: {erect: 1, glow: 1, headPitch: 0.1}}, {spec: HOLLOW_FANG, keys: [[0, 7, -3], [1.6, 4.6, -2.0], [3.2, 8, -4]], pose: {mouth: 0.3}}])),
  S(11.7, 17.0, forest([[0, [0, 1.3, 6.5], [0, 0.5, 0]], [5.3, [1.2, 1.0, 5], [0, 0.55, 0]]], [idle(M, -0.9, 0, 0.3, grazeP(0)), idle(F, 0.9, 0.1, Math.PI - 0.3, (t) => ({headPitch: 0.1 + 0.05 * Math.sin(t)}))], (t) => <Pond pos={[0, 0, -2.5]} r={2.2} />)),
  A(17.0, 22.5, {cam: [[0, [-150, 110, 210], [0, 12, 0]], [5.5, [150, 100, 210], [0, 12, 0]]], speed: 1}),

  /* ---- arrival ---- */
  {from: 22.5, to: 24.6, C: () => <FloodStorm mode="storm" />},
  {from: 24.6, to: 32.2, C: () => <FloodStorm mode="raft" />},
  {from: 32.2, to: 39.4, C: () => <RaftSea mode="day" />},
  {from: 39.4, to: 46.7, C: () => <RaftSea mode="sunset" />},
  S(46.7, 49.6, beach([[0, [2, 1.4, 6], [0, 0.4, -2.5]], [2.9, [1.6, 1.0, 3.6], [0, 0.4, -1.5]]], [idle(M, -0.6, 0.6, 0.3), idle(F, 0.6, 0.6, 0.2)], (t) => <Raft position={[0, -0.03, -3.4 + t * 0.5]} t={t} bob={0.4} />)),
  A(49.6, 53.7, {cam: [[0, [-200, 140, 200], [0, 8, 0]], [4.1, [60, 150, 230], [0, 8, 0]]]}),
  A(53.7, 59.4, {cam: [[0, [150, 95, 190], [0, 12, 10]], [5.7, [-70, 70, 150], [0, 10, 20]]]}),
  S(59.4, 60.6, forest([[0, [1.2, 0.5, 3.4], [0, 0.1, -1]], [1.2, [-0.5, 0.4, 3.0], [0, 0.1, -1]]], [idle(M, 0.6, 0.2, -2.5, {headPitch: 0.8})], (t) => <Pond pos={[0, 0, -1.2]} r={2.4} />)),
  S(60.6, 61.7, forest([[0, [3, 0.9, 5], [0, 0.5, 0]], [1.1, [2, 0.9, 4.5], [0, 0.5, 0]]], [idle(F, 0, 0, 0.5, grazeP(1))], (t) => <FruitTree position={[-3, 0, -2]} h={4} />)),
  S(61.7, 64.7, forest([[0, [0, 2.6, 8], [0, 0.6, 0]], [3, [0, 2.2, 6], [0, 0.6, 0]]], [idle(M, -1, 0, 0.2, grazeP(0)), idle(F, 1.2, -0.5, 3.1, grazeP(2))], undefined, {flat: 16})),
  S(64.7, 69.7, beach([[0, [1.5, 0.7, 4.2], [0, 0.3, 0]], [5, [0.6, 0.6, 3.2], [0, 0.35, 0]]], [idle(M, -0.5, 0, 0.5, (t) => ({crouch: 0.9, headPitch: 0.2 - r(t, 2, 4) * 0.3}), {}), idle(F, 0.5, 0.1, -0.5, (t) => ({crouch: 0.9 - r(t, 3, 4.5) * 0.9, headPitch: 0.3}))])),
  A(69.7, 71.4, {cam: [[0, [30, 18, 118], [0, 6, 40]], [1.7, [10, 12, 100], [0, 6, 40]]], beachPair: true}),
  S(71.4, 76.0, forest([[0, [1.5, 1.0, 6.5], [0, 0.4, 0]], [4.6, [1.0, 0.8, 4.0], [0, 0.4, -2.2]]], [{spec: M, keys: [[0, -3, 2.5], [2.5, -0.5, -0.6], [4.6, -0.2, -1.6, -0.05]]}, {spec: F, keys: [[0, -3.9, 2.9], [2.5, -1.3, -0.5], [4.6, -1.0, -1.7, -0.05]]}], (t) => <Pond pos={[0, 0, -2.5]} r={2.3} />)),

  /* ---- day one ---- */
  S(76.0, 78.9, forest([[0, [0.6, 0.7, 3.4], [0, 0.3, -1.3]], [2.9, [-0.3, 0.8, 3.0], [0, 0.3, -1.3]]], [idle(M, -0.5, -0.9, 0, (t) => ({headPitch: t < 1.6 ? 0.9 : 0.5, chew: t > 1.6 ? 1 : 0.2})), idle(F, 0.7, -0.9, 0.4, (t) => ({headPitch: 0.7, chew: t > 1.6 ? 0.9 : 0}))], () => <Pond pos={[0, 0, -2.5]} r={1.6} />)),
  S(78.9, 86.8, forest([[0, [1.4, 0.7, 3.8], [0, 0.2, -0.5]], [8, [2.6, 2.4, 9], [0, 0.3, -0.5]]], [idle(M, -0.4, 0, 0.5, {crouch: 1, headPitch: 0.3, chew: 0}), idle(F, 0.45, 0.1, -0.5, {crouch: 1, headPitch: 0.35})], () => <Pond pos={[0, 0, 0]} r={2.2} />)),
  A(86.8, 91.2, {cam: [[0, [0, 6, 90], [0, 1, 80]], [4.4, [20, 120, 190], [0, 10, 20]]], beachPair: true}),

  /* ---- boom ---- */
  S(91.2, 96.8, forest([[0, [1.5, 1.2, 5.5], [0, 0.35, 0]], [5.6, [-1.5, 1.0, 4.5], [0, 0.35, 0]]], [idle(F, -0.2, 0, 0.5, {headPitch: 0.2}), idle(M, 1.8, -0.6, 2.6, {headPitch: 0.4}), ...[0, 1, 2, 3].map((i): ActorCfg => ({spec: PUP, keys: [[0, 0.6 + i * 0.15, 0.2 + i * 0.12], [5.6, 0.6 + Math.sin(i * 2) * 1.4, 0.4 + Math.cos(i * 2) * 1.1]], show: [0.8 + i * 0.5, 9]}))])),
  S(96.8, 103.7, forest([[0, [0, 3.2, 9], [0, 0.4, 0]], [6.9, [0, 6.5, 14], [0, 0.6, 0]]], [], (t) => <Herd t={t} n={t < 2.4 ? 6 : t < 4.5 ? 40 : 110} spec={M} seed={5} rad={t < 2.4 ? 2 : t < 4.5 ? 5 : 9} lod={t < 2.4 ? 'hi' : 'lo'} />, {flat: 12})),
  S(103.7, 111.2, forest([[0, [0, 1.2, 5], [0, 0.5, 0]], [7.5, [1.4, 0.9, 3.4], [0, 0.5, 0]]], [idle(M, -0.6, 0, 0.2, {headPitch: 0.1}), idle(F, 0.6, 0.2, Math.PI - 0.2, {headPitch: 0.15}), idle(PUP, 2.4, 0.4, 0.2, {}), idle(PUP, 3.1, 0.6, Math.PI, {})], (t) => <Herd t={t} n={14} spec={M} rad={10} hole={4} lod="lo" seed={8} />)),
  S(111.2, 117.6, forest([[0, [1.2, 0.8, 3.4], [0, 0.3, 0]], [6.4, [0.6, 0.7, 2.6], [0, 0.3, 0]]], [idle({...PUP, s: 0.55}, -0.4, 0, 0.3, (t) => ({crouch: 0.6, headPitch: 0.5 + 0.1 * Math.sin(t * 6), bodyPitch: 0.1 * Math.sin(t * 3), mouth: 0.2})), idle({...PUP, s: 0.55}, 0.7, 0.2, 2.9, {crouch: 0.8, headPitch: 0.6})])),
  S(117.6, 125.5, forest([[0, [0, 1.0, 6], [0, 0.4, 0]], [7.9, [3, 1.2, 5], [0, 0.4, 0]]], [{spec: {...PUP, s: 0.7}, keys: [[0, -4, 0.5], [7.9, 3, 0.3]], pose: {}}, {spec: {...PUP, s: 0.7}, keys: [[0, -5, 0.9], [7.9, 2, 1.0]]}, {spec: {...PUP, s: 0.7}, keys: [[0, -4.5, -0.3], [7.9, 2.5, -0.5]]}])),
  S(125.5, 129.8, forest([[0, [0, 3, 9], [0, 0.5, 0]], [4.3, [0, 8, 16], [0, 0.5, 0]]], [], (t) => <Herd t={t} n={120} spec={M} rad={14} seed={9} />, {flat: 16})),
  A(129.8, 131.5, {cam: [[0, [0, 70, 150], [0, 6, 20]], [1.7, [0, 110, 140], [0, 6, 20]]], dots: [{x: 25, z: 40, n: 8}, {x: -30, z: 30, n: 8}, {x: 0, z: 90, n: 8}, {x: -10, z: -20, n: 8}]}),
  S(131.5, 132.2, forest([[0, [1, 1.0, 6], [0, 0.4, 0]], [0.7, [0.6, 1.0, 5.4], [0, 0.4, 0]]], [], (t) => (<><Pond pos={[0, 0, -1.5]} r={2.8} /><Herd t={t} n={8} spec={M} rad={6} hole={3} lod="hi" seed={21} /></>))),
  S(132.2, 133.2, dusk([[0, [-2, 1.2, 6], [0, 0.4, 0]], [1, [2, 1.3, 6], [0, 0.4, 0]]], [], (t) => <Herd t={t} n={14} spec={M} rad={9} seed={22} lod="lo" />)),
  S(133.2, 134.3, beach([[0, [2, 0.9, 5], [0, 0.4, 0]], [1.1, [-1, 0.9, 5], [0, 0.4, 0]]], [], (t) => <Herd t={t} n={7} spec={M} center={[0, 3]} rad={5} seed={23} lod="hi" />)),
  S(134.3, 135.6, forest([[0, [0.5, 1.0, 5], [0, 0.4, 0]], [1.3, [0, 0.9, 4], [0, 0.4, 0]]], [], (t) => <Herd t={t} n={7} spec={M} rad={5} seed={24} lod="hi" />)),
  S(135.6, 140.2, forest([[0, [-3, 1.5, 8], [1, 0.4, 0]], [4.6, [3, 1.5, 8], [-1, 0.4, 0]]], [], (t) => <Herd t={t} n={16} spec={M} rad={10} seed={25} lod="lo" />, {flat: 14})),
  S(140.2, 143.8, forest([[0, [0, 3.5, 7], [0, 0.4, 0]], [3.6, [1, 0.9, 3.2], [0, 0.5, 0]]], [idle(M, -0.2, 0, 0.3, grazeP(0)), idle(F, 1.0, 0.3, 3.3, grazeP(1))], (t) => <Herd t={t} n={20} spec={M} rad={10} hole={3} seed={26} />)),

  /* ---- overcrowding ---- */
  S(143.8, 151.0, forest([[0, [0, 5, 12], [0, 0.6, 0]], [7.2, [0, 2.5, 7], [0, 0.6, 0]]], [], (t) => <Herd t={t} n={150} spec={M} rad={16} seed={31} />, {flat: 20})),
  S(151.0, 152.5, dusk([[0, [0, 1.3, 6], [0, 0.4, 0]], [1.5, [0, 1.2, 5], [0, 0.4, 0]]], [], (t) => <Herd t={t} n={70} spec={M} rad={11} seed={32} />, {flat: 18})),
  S(152.5, 155.0, forest([[0, [0, 2.0, 6.5], [0, 0.5, 0]], [2.5, [1.6, 1.4, 5.5], [0, 0.5, 0]]], [], (t) => (<><Pond pos={[0, 0, -1]} r={2.4} /><Herd t={t} n={30} spec={M} rad={9} hole={3.2} seed={33} fight={1} graze={0.2} /></>))),
  S(155.0, 160.7, forest([[0, [0, 1.5, 7], [0, 0.5, 0]], [5.7, [2.5, 1.2, 5], [0, 0.5, 0]]], [idle(F, 2.4, -0.4, 0.3, (t) => ({headPitch: 0.5 + 0.1 * Math.sin(t * 2), chew: 1}))], (t) => (<><FruitTree position={[3.8, 0, -2.5]} h={3.6} /><Herd t={t} n={40} spec={M} rad={8} hole={2} center={[-2, 0]} seed={34} /></>))),
  S(160.7, 169.7, forest([[0, [0, 2.2, 9], [0, 1.0, 0]], [9, [0, 1.6, 7], [0, 1.0, 0]]], [], (t) => (
    <>
      <Stall position={[-4.5, 0, -2]} label="BURGERS" color="#c2331c" />
      <Stall position={[-1.5, 0, -2]} label="BURGERS" color="#c2331c" />
      <Stall position={[1.5, 0, -2]} label="BURGERS" color="#c2331c" />
      <Stall position={[4.5, 0, -2]} label={t > 4.4 ? 'NOODLES' : 'BURGERS'} color={t > 4.4 ? '#1f8a3c' : '#c2331c'} />
      {t > 4.4 && Array.from({length: Math.min(12, Math.floor((t - 4.4) * 3))}).map((_, i) => <Capy key={i} spec={M} lod="lo" position={[4.5 + Math.sin(i) * 0.4, 0, 0.3 + i * 0.8]} rotY={-Math.PI / 2} pose={{t, walk: 0}} />)}
    </>
  ), {flat: 14})),
  S(169.7, 174.4, forest([[0, [0, 2.0, 8], [0, 0.4, 0]], [4.7, [0, 5, 12], [0, 0.4, 0]]], [], (t) => <Herd t={t} n={60} spec={M} rad={11} seed={41} />, {flat: 16})),
  S(174.4, 177.5, forest([[0, [0, 5, 12], [0, 0.4, 0]], [3.1, [0, 7, 14], [0, 0.4, 0]]], [{spec: M, keys: [[0, -1, 0], [3.1, -8, 3]]}, {spec: M, keys: [[0, 0, 0.5], [3.1, 8, -3]]}, {spec: F, keys: [[0, 1, 0.1], [3.1, 2, -9]]}, {spec: F, keys: [[0, -0.5, -0.5], [3.1, -4, 9]]}], (t) => <Herd t={t} n={40} spec={M} rad={7} seed={42} />, {flat: 16})),
  S(177.5, 186.9, forest([[0, [0, 3.5, 11], [0, 0.4, 0]], [9.4, [0, 5.5, 14], [0, 0.4, 0]]], [], (t) => (
    <>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.4, 40]} /><meshPhysicalMaterial color="#3d94a8" roughness={0.1} transparent opacity={0.92} /></mesh>
      <Herd t={t} n={10} spec={{...M, color: '#8d6140'}} center={[-6, 0]} rad={3.6} seed={51} lod="hi" />
      <Herd t={t} n={10} spec={{...M, color: '#a07a50'}} center={[6, 0]} rad={3.6} seed={52} lod="hi" />
    </>
  ), {flat: 16})),
  {from: 186.9, to: 198.2, C: () => <TimeLapse />},

  /* ---- sea branch ---- */
  S(198.2, 205.4, beach([[0, [4, 1.0, 9], [0, 0.5, -1]], [7.2, [-2, 1.2, 6], [0, 0.4, -1]]], [{spec: M, keys: [[0, 5, 8], [7.2, 0.2, 1.2]]}, {spec: M, keys: [[0, 6, 9], [7.2, 1.2, 1.8]]}, {spec: F, keys: [[0, 7, 8], [7.2, 2.4, 1.0]]}], () => <Seaweed n={26} z={-1.8} />)),
  S(205.4, 215.3, beach([[0, [0, 1.0, 5], [0, 0.2, -1.2]], [9.9, [3, 1.1, 3], [0, 0.2, -2.5]]], [{spec: M, keys: [[0, 0, 0.5], [3, 0, -1.2], [8, 0.5, -2.8], [9.9, 0.5, -3.6]], pose: (t: number) => ({chew: 0.9, headPitch: 0.5, swim: r(t, 5, 7)})}, {spec: F, keys: [[0, 1.2, 1.0], [4, 1.2, -1.6], [9.9, 1.4, -3.4]], pose: (t: number) => ({chew: 0.9, headPitch: 0.5, swim: r(t, 6, 8)})}], () => <Seaweed n={30} z={-2.3} />)),
  S(215.3, 233.8, beach([[0, [2.0, 0.9, 3.6], [0, 0.45, -1]], [18.5, [-2.6, 0.9, 3.4], [0, 0.45, -1]]], [{spec: morphK(M, KELP_DRIFTER, 1.5, 16), at: [0, -1.2], yaw: 0.6, pose: (t: number) => ({swim: r(t, 14, 18) * 0.8, headPitch: 0.1})}], () => <Seaweed n={14} z={-2} />)),
  S(233.8, 235.8, sea([[0, [-1.5, -2.6, 4.5], [1, -3.4, 0]], [2, [2, -3, 4], [2.5, -3.4, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -2, 0.3, -3.5], [2, 4, 0.2, -3.2]], pose: {swim: 1}}], (t) => <KelpForest t={t} floorY={-7} n={40} />)),
  S(235.8, 243.8, sea([[0, [3, -1, 5.5], [0, -3, 0]], [8, [-3, -4.5, 4], [0, -5.5, 0]]], [{spec: KELP_DRIFTER, keys: [[0, 3, 0.4, -0.8], [3.5, 0.5, 0.2, -4], [8, -1, 0, -5.6]], pose: {swim: 1}}], (t) => <KelpForest t={t} floorY={-7} n={90} />, {seaK: 0.3})),
  S(243.8, 250.1, beach([[0, [3, 1.0, 5], [0, 0.4, -0.5]], [6.3, [0.5, 0.7, 2.6], [0, 0.3, -2]]], [idle(KELP_DRIFTER, 0.8, -0.2, 0.3, {headPitch: 0.1, swim: 0.1}), ...[0, 1, 2].map((i): ActorCfg => ({spec: {...KELP_DRIFTER, s: 0.3}, keys: [[0, -0.2 + i * 0.2, -0.5], [3, -0.2 + i * 0.2, -0.9], [6.3, -0.5 + i * 0.6, -3.2, -0.05]], pose: {swim: 1}}))])),
  S(250.1, 255.5, sea([[0, [-2, -3.6, 4.2], [0, -5, 0]], [5.4, [2, -4.2, 3.4], [-0.5, -5.2, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -1.5, 0.2, -5.2], [5.4, 0.8, 0, -5.4]], pose: (t: number) => ({swim: 0.4, headPitch: 0.4 + 0.1 * Math.sin(t * 3), chew: 1})}], (t) => <KelpForest t={t} floorY={-7} n={90} area={[-6, 6, -5, 3]} />, {seaK: 0.45})),
  S(255.5, 266.2, sea([[0, [3, -2, 6], [0, -3.4, 0]], [10.7, [-3, -2, 6], [0, -3.4, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -4, 0, -3.4], [10.7, 5, 0.5, -3.5]], pose: {swim: 1}}, {spec: {...KELP_DRIFTER, s: 0.7}, keys: [[0, -6, 1, -3], [10.7, 3, 1, -3.1]], pose: {swim: 1}}], (t) => <KelpForest t={t} floorY={-7} n={50} />)),

  /* ---- sky branch ---- */
  S(266.2, 271.4, forest([[0, [0, 1.2, 6], [0, 1.0, 0]], [5.2, [0, 1.4, 5.5], [0, 7.5, -1]]], [idle(M, -1.2, 0, 0.2, grazeP(0)), idle(M, 1.4, 0.3, 2.9, grazeP(1))], () => <FruitTree position={[0, 0, -2]} h={5} />, {flat: 12})),
  S(271.4, 277.9, forest([[0, [3, 1.8, 7], [0, 3, -2]], [6.5, [2, 1.6, 6], [0, 3, -2]]], [{spec: M, at: [0, -1.2], yaw: 0, pose: (t: number) => ({headPitch: -0.7, bodyPitch: -0.3 * Math.abs(Math.sin(t * 1.6)), mouth: 0.4})}], () => <FruitTree position={[0.8, 0, -3]} h={5} />, {flat: 12})),
  S(277.9, 284.3, forest([[0, [2.5, 1.5, 6.5], [0, 2.6, -2]], [6.4, [1.5, 3, 6], [0, 4, -2.5]]], [{spec: lerpCapy(CAPY_M, CLOUD_GLIDER, 0.35), keys: [[0, 0, -1.6], [2, 0.3, -2.4, 1.5], [3, 0.4, -2.6, 3.2], [6.4, 0.4, -2.6, 3.4]], pose: {}, scale: 1}], () => <FruitTree position={[0.8, 0, -3]} h={5} />, {flat: 12})),
  S(284.3, 292.2, forest([[0, [0, 0.9, 4.6], [0, 0.4, 0]], [7.9, [0.6, 0.7, 3.6], [0, 0.3, 0]]], [{spec: lerpCapy(M, CLOUD_GLIDER, 0.0), at: [0, 0], yaw: 0.3, scale: (t: number) => 1 - 0.78 * r(t, 0.5, 7), pose: grazeP(0)}, idle(M, 1.6, -0.8, 2.5, grazeP(1)), idle(M, -2.0, -1.0, 0.8, grazeP(2))])),
  S(292.2, 303.3, forest([[0, [-3, 1.4, 6.5], [0, 0.5, 0]], [11.1, [2, 1.3, 5.5], [0, 0.5, 0]]], [idle({...PUP, s: 0.5}, 0, 0, 0.3, grazeP(0)), idle({...PUP, s: 0.5}, 0.8, -0.3, 2.5, grazeP(1)), idle({...PUP, s: 0.5}, -0.6, 0.5, 0.9, grazeP(2))])),
  S(303.3, 309.7, forest([[0, [0.7, 0.55, 1.5], [0, 0.35, 0]], [6.4, [-0.4, 0.7, 1.7], [0, 0.4, 0]]], [{spec: morphK(lerpCapy(M, CLOUD_GLIDER, 0.9), CLOUD_GLIDER, 0.5, 6), at: [0, 0], yaw: 0.8, scale: 0.4, pose: (t: number) => ({spread: r(t, 2.8, 6.2) * 0.6, headPitch: 0.15})}])),
  S(309.7, 314.6, forest([[0, [1.0, 0.9, 2.0], [0, 0.45, 0]], [4.9, [-0.2, 1.1, 2.2], [0, 0.45, 0]]], [{spec: CLOUD_GLIDER, at: [0, 0, 0.45], yaw: 1.3, scale: 0.7, pose: (t: number) => ({spread: 0.6 + 0.4 * r(t, 0, 2), headPitch: 0.1})}])),
  S(314.6, 324.2, forest([[0, [-6, 5, 9], [0, 7, 0]], [9.6, [6, 3.6, 9], [0, 4.5, 0]]], [{spec: CLOUD_GLIDER, keys: [[0, -9, 0, 8.6], [2.2, -9, 0, 8.4], [9.6, 9, 0, 3.4]], pose: (t: number) => ({spread: r(t, 2.0, 2.6)}), scale: 1.6}], () => <FruitTree position={[-9.5, 0, 0]} h={8} />, {flat: 12})),
  S(324.2, 334.4, forest([[0, [4, 2.4, 6], [0, 4, 0]], [10.2, [-4, 3, 6], [0, 4.5, 0]]], [{spec: CLOUD_GLIDER, keys: [[0, 9, 0, 6], [10.2, -9, 0.5, 3]], pose: {spread: 1}, scale: 1.8}])),

  /* ---- giant branch ---- */
  S(334.4, 339.9, forest([[0, [-5, 1.2, 8], [1, 0.6, 0]], [5.5, [4, 1.4, 8], [-1, 0.6, 0]]], [], (t) => <Herd t={t} n={14} spec={M} rad={11} seed={61} lod="lo" />, {flat: 18})),
  S(339.9, 349.1, forest([[0, [4, 1.4, 6.5], [0, 0.6, 0]], [9.2, [3, 1.8, 7.5], [0, 0.8, 0]]], [{spec: (t: number) => lerpCapy(M, TITAN_GRAZER, r(t, 1, 9)), at: [0, 0], yaw: -0.2, pose: grazeP(0)}, idle(M, -3, 1, 0.5, grazeP(1))], undefined, {flat: 14})),
  S(349.1, 355.5, forest([[0, [5, 1.5, 7], [0, 0.9, 0]], [6.4, [4, 2.0, 8], [0, 1.2, 0]]], [{spec: (t: number) => lerpCapy(M, TITAN_GRAZER, 0.4 + 0.6 * r(t, 0, 6)), at: [0, 0], yaw: -0.3, pose: grazeP(0)}, idle(M, -3.2, 1, 0.5, grazeP(1))], undefined, {flat: 14})),
  S(355.5, 362.5, forest([[0, [1.4, 1.2, 4.6], [0, 1.0, 0]], [7, [3.0, 1.4, 3.0], [0, 0.9, 0]]], [{spec: (t: number) => ({...lerpCapy(M, TITAN_GRAZER, 0.85), incisor: 1 + r(t, 0, 4) * 3.2, legR: 0.085 + r(t, 3.5, 7) * 0.05}), at: [0, 0], yaw: 0.2, pose: (t: number) => ({mouth: 0.15 + 0.1 * Math.sin(t * 2), headPitch: 0.1})}], undefined, {flat: 14})),
  S(362.5, 368.7, forest([[0, [6, 2.0, 7], [0, 1.0, 0]], [6.2, [3, 1.6, 8], [0, 1.0, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -4, 0.2], [6.2, 4, 0.4]], pose: (t: number) => ({walk: 0.2, headPitch: 0.7, chew: 1})}], undefined, {flat: 14})),
  S(368.7, 374.9, forest([[0, [5, 1.4, 7], [0, 1.4, 0]], [6.2, [3, 2.2, 8], [0, 2.5, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -5, 0], [6.2, 4, 0.5]]}], (t) => <BirdsUp t={t} from={3.2} origin={[0, 4, -4]} />, {flat: 14, shake: (t: number) => (t < 3.2 ? 0.015 : 0.045)})),
  S(374.9, 383.7, forest([[0, [8, 1.8, 10], [0, 2, 0]], [8.8, [5, 1.8, 9], [0, 2, 0]]], [idle(TITAN_GRAZER, 0, 0, -0.4, grazeP(0))], () => <Mannequin position={[3.4, 0, 2.2]} rotY={-1.2} />, {flat: 14})),
  S(383.7, 395.6, dusk([[0, [7, 1.6, 9], [0, 1.8, 0]], [11.9, [-6, 1.8, 10], [0, 1.8, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -4, 0], [11.9, 4.5, -1]]}], undefined, {exposure: 0.9})),

  /* ---- hunter branch ---- */
  S(395.6, 403.7, dusk([[0, [0, 1.6, 9], [0, 1.2, 0]], [8.1, [0, 1.4, 7], [0, 1.2, 0]]], [idle(TITAN_GRAZER, -2.5, 0, 0.3, grazeP(0)), idle(TITAN_GRAZER, 3.5, -1, 2.6, grazeP(1))], undefined, {exposure: 0.8})),
  S(403.7, 405.2, dusk([[0, [-1, 0.8, 3.6], [0, 0.3, 0]], [1.5, [0.6, 0.8, 3.2], [0, 0.3, 0]]], [{spec: {...PUP, s: 0.5}, keys: [[0, -1.2, 0], [1.5, 1.4, 0.3]], pose: {headPitch: 0.1}}], undefined, {exposure: 0.8})),
  S(405.2, 407.6, beach([[0, [1.5, 0.7, 3.2], [0, 0.3, 0]], [2.4, [0.8, 0.6, 2.4], [0, 0.3, 0]]], [idle(M, 0, 0, -0.5, (t) => ({headPitch: 0.7, chew: 1}))], () => (<mesh position={[0.6, 0.06, -0.3]} scale={[0.1, 0.07, 0.07]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#f4f0e2" roughness={0.4} /></mesh>), {exposure: 0.9})),
  S(407.6, 409.4, beach([[0, [1.2, 0.5, 2.6], [0, 0.2, 0]], [1.8, [0.6, 0.5, 2.0], [0, 0.2, 0]]], [idle(M, -0.4, 0, -0.5, {headPitch: 0.8, mouth: 0.3})], () => (<><mesh position={[0.2, 0.08, -0.4]} scale={[0.16, 0.07, 0.12]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#d24a22" roughness={0.5} /></mesh><mesh position={[0.45, 0.08, -0.3]} scale={[0.14, 0.06, 0.1]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#d24a22" roughness={0.5} /></mesh></>))),
  S(409.4, 414.7, beach([[0, [1.5, 0.8, 3.2], [0, 0.2, -0.3]], [5.3, [0.6, 0.6, 2.2], [0, 0.2, -0.3]]], [idle(M, 0, 0, -0.5, {headPitch: 0.9, chew: 1, mouth: 0.2}), idle(F, 1.0, 0.3, -2.5, {headPitch: 0.8, chew: 1})], () => (<mesh position={[0.5, 0.05, -0.5]} rotation={[0, 0.3, 0]} scale={[0.4, 0.07, 0.12]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#9fb2bc" roughness={0.4} /></mesh>), {exposure: 0.85})),
  S(414.7, 421.8, dusk([[0, [0, 1.0, 3.8], [0, 0.4, 0]], [7.1, [0.6, 0.8, 2.4], [0, 0.4, 0]]], [idle(M, 0, 0, 0.2, (t) => ({headPitch: 0.4 - 0.2 * Math.sin(t * 0.8), mouth: 0.3 * r(t, 3, 5), chew: 0.8}))], undefined, {exposure: 0.8})),
  S(421.8, 427.0, dusk([[0, [1.4, 0.5, 2.2], [0, 0.2, 0]], [5.2, [0.8, 0.4, 1.6], [0, 0.2, 0]]], [idle({...HOLLOW_FANG, s: 0.18, color: '#8a8a92', headColor: '#7a7a82', fangs: false, eyeFwd: 0.2, glowEyes: false}, 0, 0, 0.4, (t) => ({headPitch: -0.3 - 0.1 * Math.sin(t * 5), mouth: 0.6 + 0.3 * Math.sin(t * 5)}))], undefined, {exposure: 0.8})),
  S(427.0, 434.6, dusk([[0, [1.6, 0.9, 2.8], [0.6, 0.55, 0]], [7.6, [1.3, 0.8, 2.2], [0.7, 0.55, 0]]], [{spec: morphK(M, HOLLOW_FANG, 0.8, 7), at: [0, 0], yaw: 0.2, scale: 1.2, pose: (t: number) => ({mouth: 0.3 + 0.2 * Math.sin(t * 1.5)})}], undefined, {exposure: 0.8})),
  S(434.6, 439.1, night([[0, [3, 1.1, 5.5], [0, 0.6, 0]], [4.5, [1, 0.8, 4], [0, 0.6, 0]]], [{spec: HOLLOW_FANG, at: [0, 0], yaw: 0.5, pose: {mouth: 0.35}}, {spec: HOLLOW_FANG, at: [-2.5, -2.5], yaw: 0.8}, {spec: HOLLOW_FANG, at: [3, -3.2], yaw: 2.4}])),
  S(439.1, 441.6, night([[0, [-2, 1.2, 6], [0, 0.6, 0]], [2.5, [1, 1.0, 5], [0, 0.6, 0]]], [{spec: HOLLOW_FANG, keys: [[0, -4, 0.3], [2.5, 3, 0.2]], pose: {mouth: 0.4}}, {spec: HOLLOW_FANG, keys: [[0, -5.5, -0.6], [2.5, 1.5, -0.6]]}, {spec: {...TITAN_GRAZER, s: 1.1}, keys: [[0, -1.5, 0.1], [2.5, 6, 0.1]]}])),
  S(441.6, 446.4, night([[0, [0.5, 0.9, 5.5], [0, 0.3, -1]], [4.8, [1.5, 0.8, 4], [0, 0.3, -1]]], [{spec: KELP_DRIFTER, keys: [[0, 0, -2.5], [4.8, 0, 1.0]], pose: {swim: 0.2}}, {spec: HOLLOW_FANG, keys: [[0, 0.5, -1.8], [4.8, 0.5, 1.8]], yaw: 0, pose: {mouth: 0.1}}], undefined, {})),
  S(446.4, 453.0, night([[0, [0.5, 0.6, 2.4], [0.5, 0.65, 0]], [6.6, [0.2, 0.7, 1.6], [0.5, 0.65, 0]]], [{spec: HOLLOW_FANG, at: [0, 0], yaw: 0.1, pose: (t: number) => ({mouth: 0.15 + 0.1 * Math.sin(t)})}], undefined, {})),
  S(453.0, 458.9, night([[0, [0, 3, 12], [0, 3, 0]], [5.9, [0, 4, 11], [0, 5, 0]]], [], (t) => <Herd t={t} n={0} spec={M} />, {})),
  S(458.9, 461.9, night([[0, [1, 0.6, 3.6], [0, -0.3, 0]], [3, [2, 0.8, 3.6], [0, -0.3, 0]]], [{spec: KELP_DRIFTER, keys: [[0, 0, 0.3, 0], [3, 0, -2.4, -0.4]], pose: (t: number) => ({swim: r(t, 1, 2)})}], undefined, {set: 'beach', flat: 14, exposure: 0.55})),
  S(461.9, 464.7, night([[0, [0, 2, 6], [0, 3.4, 0]], [2.8, [0.4, 2.4, 6], [0, 3.4, 0]]], [{spec: CLOUD_GLIDER, at: [0, 0, 3.0], yaw: 0.5, scale: 1.8, pose: {spread: 0.2}}], () => <FruitTree position={[0, 0, -0.4]} h={3.0} />, {})),
  S(464.7, 467.1, night([[0, [0, 1.4, 8], [0, 1.2, 0]], [2.4, [0, 1.2, 6], [0, 1.2, 0]]], [{spec: HOLLOW_FANG, at: [-2.4, -1], yaw: 0.4}, {spec: HOLLOW_FANG, at: [0.3, -2.2], yaw: 0.1}, {spec: HOLLOW_FANG, at: [2.8, -0.8], yaw: -0.4}], undefined, {})),

  /* ---- defence ---- */
  S(467.1, 473.6, dusk([[0, [0, 2.4, 12], [0, 1.2, 0]], [6.5, [0, 2.0, 10], [0, 1.2, 0]]], [], (t) => <Herd t={t} n={t < 3 ? 6 : 3} spec={TITAN_GRAZER} rad={8} seed={71} scale={1.0} />, {exposure: 0.75})),
  S(473.6, 480.6, dusk([[0, [2, 0.9, 4.2], [0, 0.4, 0]], [7, [1, 0.9, 3.4], [0, 0.4, 0]]], [{spec: {...PUP, s: 0.7, spines: '#d8caa8', spineTip: '#d8caa8', spineLen: 0.07}, at: [0, 0], yaw: 0.5, pose: {erect: 0.5}}, {spec: HOLLOW_FANG, keys: [[0, -4.5, -1], [3, -1.6, -0.4], [5, -1.4, -0.4], [7, -5, -1.8]], pose: {mouth: 0.3}}], undefined, {exposure: 0.8})),
  S(480.6, 486.5, dusk([[0, [2.2, 1.1, 3.6], [0, 0.55, 0]], [5.9, [-1, 1.2, 3.4], [0, 0.55, 0]]], [{spec: morphK(M, THORN_GUARD, 0.5, 5.4), at: [0, 0], yaw: 0.3, scale: 1.2, pose: (t: number) => ({erect: r(t, 1, 5)})}], undefined, {exposure: 0.85})),
  S(486.5, 493.0, forest([[0, [3, 1.2, 4.6], [0, 0.8, 0]], [6.5, [1.5, 1.3, 3.6], [0, 0.8, 0]]], [{spec: THORN_GUARD, at: [0, 0], yaw: 1.2, pose: (t: number) => ({headPitch: 0.1 + 0.1 * Math.sin(t * 8), chew: 1, glow: r(t, 3.5, 6.5), erect: 0.9})}], () => (<><mesh position={[1.6, 1.4, -0.3]} castShadow><cylinderGeometry args={[0.35, 0.5, 2.8, 10]} /><meshStandardMaterial color="#3a2a22" roughness={1} /></mesh><mesh position={[1.6, 3.2, -0.3]} scale={[1.5, 0.9, 1.5]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#2c4a22" roughness={1} /></mesh></>), {flat: 12})),
  S(493.0, 498.9, dusk([[0, [3, 1.2, 5], [0, 0.8, 0]], [5.9, [1.5, 1.2, 4.2], [0, 0.8, 0]]], [{spec: THORN_GUARD, at: [0, 0], yaw: 0.3, pose: {erect: 1, glow: 1}}, {spec: HOLLOW_FANG, keys: [[0, -4, 1], [2.4, -0.8, 0.5], [3.4, -0.8, 0.5], [5.9, -4, 1.5]], pose: {mouth: 0.4}}], undefined, {exposure: 0.9})),
  S(498.9, 502.5, dusk([[0, [-1, 1.3, 7], [0, 0.8, 0]], [3.6, [1, 1.3, 7], [0, 0.8, 0]]], [{spec: HOLLOW_FANG, keys: [[0, -1, 0], [3.6, -7, 2]], pose: {headYaw: 0.5}}, {spec: THORN_GUARD, at: [2, 0], yaw: 3.0, pose: {erect: 1}}], undefined, {exposure: 0.85})),
  {from: 502.5, to: 512.2, C: () => <Circle />},
  S(512.2, 524.0, dusk([[0, [2.6, 1.0, 4.6], [0, 0.8, 0]], [11.8, [-2.6, 1.0, 4.6], [0, 0.8, 0]]], [{spec: THORN_GUARD, at: [0, 0], yaw: 0.4, pose: (t: number) => ({erect: 1, glow: 1, headPitch: 0.15})}], undefined, {exposure: 0.9})),

  /* ---- finale ---- */
  {from: 524.0, to: 533.9, C: () => <Lineup />},
  A(533.9, 538.8, {cam: [[0, [70, 40, 130], [0, 10, 40]], [4.9, [-40, 50, 140], [0, 10, 40]]], dots: [{x: 10, z: 98, spec: KELP_DRIFTER, scale: 4}, {x: -20, z: 40, spec: CLOUD_GLIDER, scale: 12}, {x: 25, z: 20, spec: TITAN_GRAZER, scale: 3}, {x: -10, z: -10, spec: HOLLOW_FANG, scale: 5}, {x: 35, z: -20, spec: THORN_GUARD, scale: 4}]}),
  S(538.8, 543.6, sea([[0, [-2, -4.4, 4.6], [0, -5.3, 0]], [4.8, [2, -4.8, 4.2], [0, -5.3, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -2, 0, -5.2], [4.8, 3, 0.2, -5.3]], pose: (t: number) => ({swim: 0.35, headPitch: 0.4, chew: 1})}], (t) => <KelpForest t={t} floorY={-7} n={70} />, {seaK: 0.5})),
  S(543.6, 548.5, forest([[0, [5, 4, 8], [0, 5, 0]], [4.9, [-3, 5, 8], [0, 5.5, 0]]], [{spec: CLOUD_GLIDER, keys: [[0, 8, 0, 6.5], [4.9, -8, 0.5, 5.6]], pose: {spread: 1}, scale: 1.6}], undefined, {flat: 12})),
  S(548.5, 553.2, forest([[0, [8, 1.8, 11], [0, 2, 0]], [4.7, [-6, 1.4, 10], [0, 2, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -6, 0], [4.7, 7, -0.5]]}], undefined, {flat: 14, shake: 0.03})),
  S(553.2, 557.9, night([[0, [0, 1.0, 7], [0, 1.0, 0]], [4.7, [2, 1.0, 5], [0, 1.0, 0]]], [{spec: HOLLOW_FANG, keys: [[0, -3, 1], [4.7, 3, 0.6]], pose: {mouth: 0.2}}], undefined, {})),
  S(557.9, 563.5, dusk([[0, [-4, 1.2, 7], [0, 0.8, 0]], [5.6, [4, 1.2, 7], [0, 0.8, 0]]], [{spec: THORN_GUARD, keys: [[0, -4, 0], [5.6, 4, -0.5]], pose: {erect: 1, glow: 1}}], undefined, {exposure: 0.9})),
  A(563.5, 571.4, {cam: [[0, [90, 60, 150], [0, 8, 30]], [7.9, [-90, 60, 150], [0, 8, 30]]], dots: [{x: 10, z: 98, spec: KELP_DRIFTER, scale: 4}, {x: -20, z: 40, spec: CLOUD_GLIDER, scale: 12}, {x: 25, z: 20, spec: TITAN_GRAZER, scale: 3}, {x: -10, z: -10, spec: HOLLOW_FANG, scale: 5}, {x: 35, z: -20, spec: THORN_GUARD, scale: 4}]}),
  S(571.4, 577.6, beach([[0, [0, 1.8, 8], [0, 0.6, 0]], [6.2, [0, 1.6, 6], [0, 0.6, 0]]], [idle(KELP_DRIFTER, -1.4, 0.4, 0.7, {headPitch: 0.1}), idle(CLOUD_GLIDER, 1.8, 0.0, 2.7, {})], undefined, {})),
  S(577.6, 584.3, beach([[0, [0, 1.4, 6.5], [0, 0.4, 0]], [6.7, [0, 1.2, 5], [0, 0.4, 0]]], [idle(KELP_DRIFTER, -1.6, 0.4, 0.2, (t) => ({headPitch: 0.15 * Math.sin(t)})), idle(CLOUD_GLIDER, 1.6, 0.0, 3.0, (t) => ({headPitch: 0.3 * Math.sin(t * 2)}))])),
  S(584.3, 589.7, forest([[0, [0, 6, 10], [0, 0.4, 0]], [5.4, [0, 3.2, 8], [0, 0.6, 0]]], [idle(KELP_DRIFTER, -3.6, 0, 0.1, {}), idle(CLOUD_GLIDER, -1.8, 0, 0.1, {}), idle(TITAN_GRAZER, 0.4, 0, 0.1, {}), idle(HOLLOW_FANG, 3.1, 0, 0.1, {}), idle(THORN_GUARD, 4.6, 0, 0.1, {erect: 1})], undefined, {flat: 14})),
  S(589.7, 596.1, {set: 'beach', cam: [[0, [1.5, 1.0, 5], [0, 0.5, -2.5]], [6.4, [0.5, 1.1, 4.2], [0, 0.5, -2.8]]], actors: [idle(M, -0.5, -0.9, 1.0, {headPitch: 0.1}, {}), idle(F, 0.5, -0.9, 2.2, {headPitch: 0.15}, {})], extra: (t) => <Raft position={[0, -0.03, -4]} t={t} bob={0.4} />, flat: 14}),
  S(596.1, 601.9, forest([[0, [1, 1.0, 4], [0, 0.6, 0]], [5.8, [-1, 1.4, 6], [0, 0.6, 0]]], [idle(M, -0.5, 0, 0.5, grazeP(0)), idle(F, 0.8, 0.2, 2.6, grazeP(1))], undefined, {flat: 12})),
  S(601.9, 602.9, sea([[0, [0, -3, 4.5], [1, -3.3, 0]], [1, [1.6, -3, 4.5], [1, -3.3, 0]]], [{spec: KELP_DRIFTER, keys: [[0, -2, 0, -3.3], [1, 2, 0, -3.2]], pose: {swim: 1}}], (t) => <KelpForest t={t} floorY={-7} n={30} />)),
  S(602.9, 603.9, forest([[0, [-3, 2.4, 6], [0, 4, 0]], [1, [3, 2.4, 6], [0, 4, 0]]], [{spec: CLOUD_GLIDER, keys: [[0, -7, 0, 5], [1, 7, 0, 4]], pose: {spread: 1}, scale: 1.8}], undefined, {flat: 10})),
  S(603.9, 605.2, forest([[0, [6, 1.4, 9], [0, 1.5, 0]], [1.3, [4, 1.4, 8], [0, 1.5, 0]]], [{spec: TITAN_GRAZER, keys: [[0, -4, 0], [1.3, 2, 0]]}], undefined, {flat: 14})),
  S(605.2, 606.2, night([[0, [2, 1.0, 5], [0, 0.8, 0]], [1, [1, 1.0, 4], [0, 0.8, 0]]], [{spec: HOLLOW_FANG, at: [0, 0], yaw: 0.6, pose: {mouth: 0.2}}], undefined, {})),
  A(606.2, DURATION, {cam: [[0, [120, 70, 200], [0, 30, 0]], [4, [60, 50, 150], [0, 35, 0]], [10.3, [20, 60, 120], [0, 45, 0]]], glow: 1.4, dusk: true}),
];
export const TOTAL = Math.round(DURATION * FPS);

/* ===== composite scenes ===== */
const FloodStorm: React.FC<{mode: 'storm' | 'raft'}> = ({mode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const flash = [0.5, 1.6, 4.0, 6.0].reduce((m, a) => Math.max(m, t > a && t < a + 0.14 ? 1 : 0), 0);
  const drift = mode === 'raft' ? t * 0.55 : 0;
  return (
    <Stage exposure={0.9}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.3} />
      <Sky top="#1b2229" horizon="#59666f" sunDir={[0, 0.5, -1]} glow={0} />
      <fog attach="fog" args={['#4a5660', 8, 70]} />
      <directionalLight position={[8, 14, 6]} intensity={0.7 + flash * 3} color="#b9c9d6" castShadow />
      <ambientLight intensity={0.15 + flash * 1.2} color="#bcd0e0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -12]}>
        <planeGeometry args={[200, 120]} />
        <meshStandardMaterial color="#6b5236" roughness={0.45} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 18]}>
        <planeGeometry args={[100, 40]} />
        <meshStandardMaterial color="#38512a" roughness={1} />
      </mesh>
      <Rain t={t} center={[0, 0, -2]} n={900} />
      {mode === 'storm' && (
        <>
          <Capy spec={M} position={[-0.8, 0.12, 2.2]} rotY={2.4} pose={{t, walk: 0, headPitch: 0.1}} />
          <Capy spec={F} position={[0.9, 0.12, 2.6]} rotY={2.2} pose={{t, walk: 0, headPitch: 0.15}} />
        </>
      )}
      {mode === 'raft' && (
        <group position={[drift, 0, -2.5 - drift * 1.2]}>
          <Raft position={[0, 0.05, 0]} rotY={0.4} t={t} bob={1.4} />
          <Capy spec={M} position={[-0.5, 0.2, 0.1]} rotY={0.8} pose={{t, walk: 0, headPitch: 0.2, crouch: 0.6}} />
          <Capy spec={F} position={[0.55, 0.2, 0.2]} rotY={2.2} pose={{t, walk: 0, headPitch: 0.25, crouch: 0.6}} />
        </group>
      )}
      <Cam t={t} pos={mode === 'storm' ? [2.5, 1.4, 6.5] : [3 - t * 0.3, 1.6, 3.5]} target={mode === 'storm' ? [0, 0.7, 2] : [drift, 0.6, -2.5 - drift * 1.2]} fov={42} shake={0.03 + 0.02 * Math.sin(t)} />
    </Stage>
  );
};

const RaftSea: React.FC<{mode: 'day' | 'sunset'}> = ({mode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const sun = mode === 'sunset';
  const ang = t * 0.12;
  return (
    <Stage exposure={sun ? 0.95 : 1.0}>
      <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={sun ? 0.5 : 0.9} rotation={3.6} />
      <Sky top={sun ? '#3a5a90' : '#3f80c4'} horizon={sun ? '#f2a070' : '#d5e8f4'} sunDir={sun ? [-0.6, 0.12, -1] : [0.5, 0.6, -0.8]} sunColor={sun ? '#ff9a58' : '#ffffff'} glow={sun ? 0.9 : 0.4} />
      <fog attach="fog" args={[sun ? '#d8a080' : '#c5dff0', 30, 400]} />
      <Sun pos={sun ? [-30, 8, -60] : [30, 50, -40]} intensity={sun ? 2.0 : 2.6} size={40} color={sun ? '#ff9a58' : '#ffffff'} />
      <Ocean t={t * 2} size={4000} y={0} repeat={200} color={sun ? '#2a5a78' : '#167f9e'} />
      <Raft position={[0, 0.0, 0]} rotY={0.5} t={t} bob={1.2} />
      <Capy spec={M} position={[-0.45, 0.17, 0.1]} rotY={0.9} pose={{t, walk: 0, headPitch: 0.25 + 0.1 * Math.sin(t), crouch: 0.7}} />
      <Capy spec={F} position={[0.5, 0.17, 0.2]} rotY={2.5} pose={{t, walk: 0, headPitch: 0.3, crouch: 0.7}} />
      <Cam t={t} pos={sun ? [Math.sin(0.5 + t * 0.14) * (4.6 + t * 0.35), 0.75 + t * 0.12, Math.cos(0.5 + t * 0.14) * (4.6 + t * 0.35)] : [Math.sin(ang) * 6, 1.5 + t * 0.05, Math.cos(ang) * 6]} target={[0, 0.45, 0]} fov={sun ? 40 : 42} />
    </Stage>
  );
};

const TimeLapse: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const ang = t * 0.9;
  return (
    <Shot
      set="forest"
      flat={14}
      cam={[[0, [0, 3, 9], [0, 0.8, 0]], [11.3, [0, 3, 9], [0, 0.8, 0]]]}
      exposure={0.55 + 0.45 * Math.abs(Math.sin(ang))}
      actors={[]}
      extra={(tt) => <Herd t={tt} n={16} spec={lerpCapy(M, {...M, color: '#6f4a2e', bodyLen: 1.25, legLen: 0.3}, r(tt, 0, 11))} rad={6} seed={81} lod="hi" />}
    />
  );
};

const Circle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const n = 9;
  return (
    <Shot
      set="dusk"
      flat={18}
      exposure={0.7}
      cam={[[0, [0, 13, 7], [0, 0, 0]], [9.7, [6, 11, 9], [0, 0, 0]]]}
      actors={[]}
      extra={(tt) => (
        <>
          <Moon />
          {Array.from({length: n}).map((_, i) => {
            const a = (i / n) * Math.PI * 2;
            return <Capy key={i} spec={THORN_GUARD} scale={0.85} lod="lo" position={[Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6]} rotY={-a + Math.PI / 2 + Math.PI / 2 * 0} pose={{t: tt + i, walk: 0, erect: 1, glow: 1, headPitch: 0.1}} />;
          })}
          {Array.from({length: 5}).map((_, i) => (
            <Capy key={'p' + i} spec={PUP} position={[Math.cos(i * 1.3) * 0.8, 0, Math.sin(i * 1.3) * 0.8]} rotY={i} pose={{t: tt + i, walk: 0, crouch: 0.9}} />
          ))}
          {Array.from({length: 4}).map((_, i) => {
            const a = tt * 0.35 + (i / 4) * Math.PI * 2;
            return <Capy key={'f' + i} spec={HOLLOW_FANG} lod="lo" position={[Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5]} rotY={-a - Math.PI / 2} pose={{t: tt + i, walk: 0.7, rate: 1.6}} />;
          })}
        </>
      )}
    />
  );
};

const Lineup: React.FC = () => {
  const list: {spec: CapySpec; x: number; sw?: number}[] = [
    {spec: KELP_DRIFTER, x: -6.4, sw: 0.0},
    {spec: CLOUD_GLIDER, x: -3.2},
    {spec: TITAN_GRAZER, x: 0.6},
    {spec: HOLLOW_FANG, x: 4.0},
    {spec: THORN_GUARD, x: 7.0},
  ];
  return (
    <Shot
      set="forest"
      flat={20}
      cam={[[0, [-1, 2.2, 15], [0, 1.3, 0]], [9.9, [2, 2.4, 14], [0.5, 1.3, 0]]]}
      actors={list.map((l, i) => ({spec: l.spec, at: [l.x, 0], yaw: 0.0 + Math.PI / 2 * 0.55, pose: (t: number) => ({erect: 1, glow: 1, headPitch: 0.05 * Math.sin(t + i), bob: 1}), scale: l.spec === CLOUD_GLIDER ? 2.2 : 1}))}
    />
  );
};

/* ===== overlays ===== */
const CUES: Cue[] = [
  {from: 0, to: 22.4, a: '50,000,000', b: 'YEARS LATER'},
  {from: 22.6, to: 91.0, a: 'DAY 1', b: 'THE ARRIVAL'},
  {from: 91.2, to: 125.4, a: 'YEAR 10', b: 'SAME TWO PARENTS'},
  {from: 125.6, to: 143.7, a: 'YEAR 100', b: 'THE HERD SPREADS'},
  {from: 143.9, to: 177.4, a: 'YEAR 1,000', b: 'OVERCROWDING'},
  {from: 177.6, to: 198.1, a: 'YEAR 10,000', b: 'TWO GROUPS, NO MIXING'},
  {from: 198.3, to: 266.1, a: 'YEAR 1,000,000', b: 'THE SEA'},
  {from: 266.3, to: 334.3, a: 'YEAR 10,000,000', b: 'THE TREES'},
  {from: 334.5, to: 395.5, a: 'YEAR 30,000,000', b: 'THE GIANT'},
  {from: 395.7, to: 467.0, a: 'YEAR 40,000,000', b: 'THE HUNTER'},
  {from: 467.2, to: 523.9, a: 'YEAR 45,000,000', b: 'THE DEFENCE'},
  {from: 524.1, to: 606.0, a: 'YEAR 50,000,000', b: 'FIVE NEW SPECIES'},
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

export const Hook: React.FC = () => {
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
      <SpeciesTag name="KELP DRIFTER" color="#5fe8ff" from={0.1} to={2.3} />
      <SpeciesTag name="CLOUD GLIDER" color="#7ee07a" from={2.5} to={4.5} />
      <SpeciesTag name="TITAN GRAZER" color="#c8a060" from={4.7} to={6.0} />
      <SpeciesTag name="HOLLOW FANG" color="#ffd84a" from={6.2} to={8.4} />
      <SpeciesTag name="THORN GUARD" color="#8cff5a" from={8.6} to={11.6} />
      <SpeciesTag name="MALE" color="#d86a18" from={14.8} to={15.6} />
      <SpeciesTag name="FEMALE" color="#e0b04a" from={15.8} to={17.0} />
      {/* arrival */}
      <SpeciesTag name="MALE" color="#d86a18" from={28.5} to={30.2} />
      <SpeciesTag name="FEMALE" color="#e0b04a" from={30.4} to={32.0} />
      <CountUp from={32.3} to={36.2} v0={1} v1={9} label="DAYS AT SEA" />
      <ProofTag name="REAL HISTORY" note="their ancestors rafted across the ocean" from={40.5} to={46.0} />
      <SpeciesTag name="SIZE OF NEW ZEALAND" color="#5fe8ff" from={50.0} to={53.4} />
      <SpeciesTag name="RIVERS" color="#5fe8ff" from={53.8} to={55.0} />
      <SpeciesTag name="LAKES" color="#5fe8ff" from={55.1} to={56.0} />
      <SpeciesTag name="GRASS PLAINS" color="#9be05a" from={56.1} to={57.3} />
      <SpeciesTag name="THICK FOREST" color="#6fbf4a" from={57.4} to={58.4} />
      <SpeciesTag name="SLEEPING VOLCANO" color="#ff8a3a" from={58.5} to={59.3} />
      <SpeciesTag name="FRESH WATER" color="#5fe8ff" from={59.5} to={60.5} />
      <SpeciesTag name="ENDLESS FOOD" color="#9be05a" from={60.7} to={61.6} />
      <SpeciesTag name="NO PREDATORS" color="#ff4a2a" from={61.9} to={64.5} />
      <SpeciesTag name="DAY 1" color="#ffb31a" from={76.1} to={77.0} />
      <SpeciesTag name="NOBODY WATCHING" color="#ff8a4a" from={82.1} to={83.3} />
      <SpeciesTag name="NOBODY HUNTING" color="#ff4a2a" from={83.5} to={84.7} />
      <SpeciesTag name="NO HELP COMING" color="#ffb31a" from={84.9} to={86.7} />
      {/* boom */}
      <CountUp from={91.3} to={94.4} v0={4} v1={4} label="PUPS" color="#e0b04a" />
      <CountUp from={96.9} to={103.6} v0={6} v1={300} label="CAPYBARAS" doubling />
      <SpeciesTag name="BROTHER + SISTER" color="#ffb31a" from={107.6} to={109.0} />
      <SpeciesTag name="COUSIN + COUSIN" color="#ffb31a" from={109.2} to={111.0} />
      <SpeciesTag name="WEAK" color="#c9b88a" from={111.3} to={117.0} />
      <SpeciesTag name="STRONG" color="#5dff7a" from={117.7} to={125.0} />
      <SpeciesTag name="LAKES" color="#5fe8ff" from={131.5} to={132.1} />
      <SpeciesTag name="PLAINS" color="#9be05a" from={132.3} to={133.1} />
      <SpeciesTag name="BEACHES" color="#ffd88a" from={133.3} to={134.2} />
      <SpeciesTag name="FOREST" color="#6fbf4a" from={134.4} to={135.5} />
      <SpeciesTag name="DIFFERENT FOOD" color="#ffb31a" from={137.8} to={138.6} />
      <SpeciesTag name="DIFFERENT DANGERS" color="#ff6a4a" from={138.8} to={140.1} />
      {/* overcrowding */}
      <CountUp from={143.9} to={151.0} v0={1000} v1={5000} label="CAPYBARAS" />
      <SpeciesTag name="GRASS RUNNING OUT" color="#c9a050" from={151.1} to={152.4} />
      <SpeciesTag name="NEW FOOD, NEW HOME" color="#ffb31a" from={155.1} to={160.6} />
      <SpeciesTag name="ONLY BURGER SHOPS" color="#ff6a3a" from={160.8} to={163.4} />
      <SpeciesTag name="EVERY SHOP EMPTY" color="#c9b88a" from={163.7} to={165.0} />
      <SpeciesTag name="ONE NOODLE SHOP" color="#5dff7a" from={165.2} to={169.5} />
      <SpeciesTag name="STOP MEETING = STOP MIXING" color="#ffb31a" from={179.6} to={186.5} />
      <CountUp from={186.9} to={198.0} v0={10000} v1={1000000} label="YEARS" doubling />
      {/* sea */}
      <SpeciesTag name="SEAWEED = FREE FOOD" color="#9be05a" from={203.9} to={208.4} />
      <SpeciesTag name="WIDE TOES" color="#5fe8ff" from={215.4} to={217.5} />
      <SpeciesTag name="OILY FUR" color="#5fe8ff" from={217.7} to={220.1} />
      <SpeciesTag name="NOSE ON TOP" color="#5fe8ff" from={220.3} to={224.1} />
      <SpeciesTag name="FLIPPERS" color="#5fe8ff" from={224.4} to={226.8} />
      <SpeciesTag name="SLEEK BODY" color="#5fe8ff" from={227.0} to={230.1} />
      <SpeciesTag name="SALT GLAND" color="#5fe8ff" from={230.4} to={233.7} />
      <SpeciesTag name="KELP DRIFTER" color="#5fe8ff" sub="LIVES IN THE SEA" from={233.9} to={266.0} />
      <CountUp from={236.0} to={241.0} v0={0} v1={15} label="MINUTES UNDERWATER" color="#5fe8ff" />
      <ProofTag name="BEAVER" note="holds its breath about 15 min" from={241.2} to={243.7} />
      <ProofTag name="MANATEE" note="land animal with 4 legs once" from={257.2} to={262.5} />
      <ProofTag name="MARINE IGUANA" note="sneezes out salt today" from={263.2} to={266.0} />
      {/* sky */}
      <SpeciesTag name="FRUIT TOO HIGH" color="#ff6a3a" from={272.0} to={277.8} />
      <SpeciesTag name="SMALLER = BETTER" color="#7ee07a" from={278.0} to={284.2} />
      <CountUp from={284.4} to={292.1} v0={50} v1={2} label="KILOS" color="#7ee07a" />
      <ProofTag name="DWARF ELEPHANTS" note="island elephants shrank to pony size" from={298.3} to={303.0} />
      <SpeciesTag name="CLAWS CURVE INTO HOOKS" color="#7ee07a" from={303.4} to={305.6} />
      <SpeciesTag name="SKIN STRETCHES" color="#7ee07a" from={305.8} to={309.6} />
      <SpeciesTag name="FLAT TAIL RUDDER" color="#7ee07a" from={312.1} to={314.5} />
      <SpeciesTag name="CLOUD GLIDER" color="#7ee07a" sub="GLIDES 70 METRES" from={314.7} to={334.2} />
      <CountUp from={317.2} to={323.8} v0={0} v1={70} label="GLIDE" unit=" m" color="#7ee07a" />
      <ProofTag name="FLYING SQUIRREL" note="a rodent that glides today" from={327.2} to={334.0} />
      {/* giant */}
      <SpeciesTag name="NOTHING HUNTS" color="#c8a060" from={338.5} to={339.8} />
      <CountUp from={349.1} to={355.4} v0={100} v1={950} label="KILOS" color="#c8a060" />
      <SpeciesTag name="TEETH NEVER STOP GROWING" color="#f0e2b0" from={355.6} to={360.1} />
      <SpeciesTag name="PILLAR LEGS" color="#c8a060" from={360.3} to={362.4} />
      <SpeciesTag name="TITAN GRAZER" color="#c8a060" sub="NEARLY ONE TONNE" from={375.0} to={395.4} />
      <ProofTag name="JOSEPHOARTIGASIA" note="giant rodent · South America · 3 million years ago" from={385.5} to={395.4} />
      {/* hunter */}
      <SpeciesTag name="SLOW" color="#c9b88a" from={403.7} to={404.2} />
      <SpeciesTag name="SOFT" color="#c9b88a" from={404.3} to={404.6} />
      <SpeciesTag name="ALONE" color="#ff6a4a" from={404.7} to={405.5} />
      <SpeciesTag name="EGGS" color="#f4f0e0" from={407.7} to={408.1} />
      <SpeciesTag name="CRABS" color="#ff6a3a" from={408.3} to={409.3} />
      <SpeciesTag name="DEAD FISH" color="#9fb2bc" from={409.5} to={414.6} />
      <ProofTag name="GRASSHOPPER MOUSE" note="a rodent that hunts scorpions" from={421.9} to={427.0} />
      <SpeciesTag name="SHARP TEETH" color="#ffd84a" from={427.1} to={428.7} />
      <SpeciesTag name="WIDE JAWS" color="#ffd84a" from={428.9} to={430.5} />
      <SpeciesTag name="EYES SLIDE FORWARD" color="#ffd84a" from={430.7} to={432.0} />
      <SpeciesTag name="NIGHT HUNTER" color="#ffd84a" from={432.2} to={434.5} />
      <SpeciesTag name="HOLLOW FANG" color="#ffd84a" sub="HUNTS ITS OWN COUSINS" from={434.7} to={467.0} />
      {/* defence */}
      <CountUp from={467.3} to={473.4} v0={200} v1={40} label="TITAN GRAZERS" color="#ff6a4a" />
      <SpeciesTag name="STIFF, SHARP HAIR" color="#8cff5a" from={473.8} to={480.4} />
      <SpeciesTag name="HAIR → SPINES" color="#8cff5a" from={480.7} to={483.3} />
      <ProofTag name="PORCUPINE" note="quills are hardened hair" from={483.5} to={486.4} />
      <SpeciesTag name="POISON TREE" color="#8cff5a" from={486.6} to={493.0} />
      <SpeciesTag name="THORN GUARD" color="#8cff5a" sub="POISONED SPINES" from={493.1} to={524.0} />
      <ProofTag name="AFRICAN CRESTED RAT" note="really smears plant poison on its fur" from={513.7} to={523.9} />
      {/* ending */}
      <SpeciesTag name="KELP DRIFTER" color="#5fe8ff" from={526.1} to={527.4} />
      <SpeciesTag name="CLOUD GLIDER" color="#7ee07a" from={527.6} to={529.0} />
      <SpeciesTag name="TITAN GRAZER" color="#c8a060" from={529.2} to={530.7} />
      <SpeciesTag name="HOLLOW FANG" color="#ffd84a" from={530.9} to={532.2} />
      <SpeciesTag name="THORN GUARD" color="#8cff5a" from={532.4} to={533.8} />
      <SpeciesTag name="5 SPECIES" color="#ffb31a" from={534.0} to={538.6} />
      <SpeciesTag name="CANNOT BREED" color="#ff4a2a" from={571.6} to={577.4} />
      <SpeciesTag name="ONE MALE · ONE FEMALE" color="#ffb31a" from={591.8} to={595.9} />
      <EndTitle from={610.4} />
      <Audio src={staticFile('audio/voiceover.mp3')} />
    </AbsoluteFill>
  );
};
