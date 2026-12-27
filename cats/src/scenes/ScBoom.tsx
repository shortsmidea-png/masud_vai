import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {BeachSet, Egg, Flock, ForestSet, Sign} from './sets';
import {Cam} from '../lib/Cam';
import {Bird, BirdSpec, DUCKLING, DUCK_F, DUCK_M, lerpSpec} from '../components/Bird';
import {Bush, GrassTufts, Ground, JungleTree, Rock} from '../components/Env';
import {Hdri, Sun} from '../lib/assets';
import {Sky} from '../components/Env';
import {V3, clamp, lerp, path1, path3, prog, rng} from '../lib/util';

const useT = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};

const EGGS: V3[] = [
  [0.1, 0.045, 0], [0.07, 0.045, 0.08], [-0.03, 0.045, 0.1], [-0.1, 0.045, 0.04], [-0.1, 0.045, -0.05],
  [-0.03, 0.045, -0.1], [0.07, 0.045, -0.08], [0.03, 0.045, 0.02], [-0.03, 0.09, -0.02], [0.02, 0.09, 0.03],
];

/** She lays ten eggs, nothing eats them, nine hatch. local 0..5.1 */
export const Nest: React.FC = () => {
  const t = useT();
  return (
    <Stage exposure={1.0}>
      <ForestSet flat={6} seed={4} />
      <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.2, 0.045, 10, 28]} />
        <meshStandardMaterial color="#8a6a3a" roughness={1} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 24]} />
        <meshStandardMaterial color="#6e5530" roughness={1} />
      </mesh>
      {EGGS.map((p, i) => {
        const show = prog(t, 0.2 + i * 0.22, 0.4 + i * 0.22);
        const hatch = i < 9 ? prog(t, 3.5 + i * 0.12, 3.7 + i * 0.12) : 0;
        const s = show * (1 - hatch);
        const out = prog(t, 3.7 + i * 0.12, 4.6 + i * 0.12);
        const ang = i * 0.9 + 0.4;
        return (
          <React.Fragment key={i}>
            {s > 0.01 && <Egg position={p} s={1.6 * s} />}
            {hatch > 0.05 && (
              <Bird
                spec={DUCKLING}
                scale={clamp(hatch)}
                position={[p[0] + Math.cos(ang) * 0.35 * out, 0, p[2] + Math.sin(ang) * 0.35 * out + 0.0]}
                rotation={[0, -ang, 0]}
                pose={{t: t + i, walk: out > 0 && out < 1 ? 0.8 : 0, walkRate: 5, headPitch: 0.3 * Math.sin(t * 4 + i)}}
              />
            )}
          </React.Fragment>
        );
      })}
      <Bird spec={DUCK_F} position={[-0.55, 0, 0.12]} rotation={[0, -0.2, 0]} pose={{t, headPitch: 0.2 + 0.15 * Math.sin(t * 2), bodyPitch: 0}} />
      <Cam t={t} pos={path3(t, [[0, [1.0, 0.7, 1.5]], [3.4, [0.8, 0.55, 1.2]], [5.1, [0.45, 0.45, 0.95]]])} target={[-0.1, 0.1, 0]} fov={40} />
    </Stage>
  );
};

/** The population explodes. local 0..7.7 */
export const FlockBoom: React.FC = () => {
  const t = useT();
  const n = path1(t, [[0, 4], [1.6, 8], [2.4, 14], [3.3, 22], [4.4, 28], [7.7, 34]]);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={13} beachZ={-12} />
      <Flock t={t} n={n} seed={2} radius={6} center={[0, 2]} />
      <Cam t={t} pos={path3(t, [[0, [1.5, 1.2, 6]], [3.2, [0, 3.6, 12.5]], [7.7, [-3.5, 2.2, 7.5]]])} target={[0, 0.3, 1]} fov={42} />
    </Stage>
  );
};

/** Brothers breed with sisters; the weak chick dies; the strong ones recover. local 0..14.2 */
export const Inbreed: React.FC = () => {
  const t = useT();
  const grow = prog(t, 3.3, 10.4);
  const weakFall = prog(t, 1.7, 2.4);
  const weakGone = prog(t, 2.5, 3.0);
  const strongSpec: BirdSpec = lerpSpec(DUCKLING, DUCK_F, grow);
  const bobH = Math.sin(t * 5);
  const cam = path3(t, [[0, [0.3, 0.45, 1.5]], [1.3, [0.5, 0.35, 1.3]], [2.6, [0.8, 0.3, 1.2]], [4.0, [0.4, 0.5, 2.0]], [9.0, [0.4, 0.8, 2.8]], [12.2, [0, 3.2, 9]], [14.2, [-2, 2.6, 8]]]);
  const tgt = path3(t, [[0, [0, 0.25, 0]], [1.3, [0.5, 0.15, 0.4]], [2.6, [0.7, 0.1, 0.4]], [4.0, [0.2, 0.2, 0]], [9.0, [0.2, 0.25, 0]], [12.2, [0, 0.4, 1]], [14.2, [0, 0.4, 1]]]);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={13} beachZ={-12} />
      {/* brother and sister */}
      <Bird spec={DUCK_M} position={[0.28, 0, 0]} rotation={[0, Math.PI, 0]} pose={{t, headPitch: -0.1 + 0.25 * bobH * (t < 2 ? 1 : 0.2)}} />
      <Bird spec={DUCK_F} position={[-0.28, 0, 0]} rotation={[0, 0, 0]} pose={{t: t + 1, headPitch: -0.1 + 0.25 * Math.sin(t * 5 + 1) * (t < 2 ? 1 : 0.2)}} />
      {/* the weak chick */}
      {weakGone < 0.98 && t > 1.2 && (
        <Bird
          spec={{...DUCKLING, color: '#cfc7a0', neckColor: '#cfc7a0', wingColor: '#c4bb90'}}
          scale={0.8 * (1 - weakGone)}
          position={[0.75, 0.03 * weakFall, 0.4]}
          rotation={[weakFall * 1.45, 0.5, 0]}
          pose={{t, walk: weakFall < 0.1 ? 0.3 : 0, walkRate: 2, headPitch: 0.5 + weakFall * 0.4, bob: 0}}
        />
      )}
      {/* the strong ones */}
      {[[0.5, 0.2], [0.95, -0.3], [0.2, 0.6], [1.3, 0.1]].map(([x, z], i) => (
        <Bird key={i} spec={strongSpec} position={[x, 0, z]} rotation={[0, -0.5 + i * 1.3, 0]} pose={{t: t + i, headPitch: 0.5 + 0.4 * Math.sin(t * 5 + i * 2), walk: 0}} />
      ))}
      {/* the healthy island */}
      <Flock t={t} n={path1(t, [[9, 0], [12.4, 26]])} seed={5} radius={6} center={[0, 2]} />
      <Cam t={t} pos={cam} target={tgt} fov={40} />
    </Stage>
  );
};

/** Millions of ducks; one food; fights; ducklings starve. local 0..16.2 */
export const Overcrowd: React.FC = () => {
  const t = useT();
  const brawl = prog(t, 12.4, 13.6);
  const starve = prog(t, 15.0, 15.8);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={13} beachZ={-12} />
      <Flock t={t} n={34} seed={7} radius={6} tight={0.42} center={[0, 1.5]} brawl={brawl} speed={0.7} />
      {starve > 0.01 &&
        [[-1.2, 2.5], [0.4, 3.0], [1.6, 2.0], [-0.2, 1.2]].map(([x, z], i) => (
          <Bird key={i} spec={DUCKLING} scale={1.4} position={[x, 0.04 * starve, z]} rotation={[starve * 1.45, i, 0]} pose={{t, walk: 0}} />
        ))}
      <Cam t={t} pos={path3(t, [[0, [0, 6.5, 13]], [6, [4, 3.8, 8.5]], [12, [0, 2.6, 6.5]], [16.2, [-1.5, 1.6, 5.2]]])} target={[0, 0.3, 1.5]} fov={42} />
    </Stage>
  );
};

/** "Think of a street with only burger shops" — then one shop sells something else. local 0..6.8 */
export const Street: React.FC = () => {
  const t = useT();
  const shops = [-6, -3, 0, 3, 6];
  const move = prog(t, 4.2, 6.4);
  const specs = [DUCK_M, DUCK_F];
  return (
    <Stage exposure={1.0}>
      <Hdri file="textures/hdri/spruit_sunrise_1k.hdr" background={false} intensity={0.8} />
      <Sky top="#5d9bd0" horizon="#e3eedc" sunDir={[0.6, 0.6, 0.5]} glow={0.3} />
      <fog attach="fog" args={['#d6e4d2', 30, 90]} />
      <Sun pos={[-6, 14, 9]} intensity={2.4} size={18} color="#fff1d8" />
      <ambientLight intensity={0.15} />
      <Ground size={100} flatR={20} amp={0.3} tint="#cfe0b0" repeat={30} seed={6} />
      {shops.map((x, i) => (
        <group key={i} position={[x, 0, -3.5]}>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 2.2, 2]} />
            <meshStandardMaterial color={i === 4 ? '#e6f0dc' : '#efe6d4'} roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.25, 1.15]} rotation={[0.3, 0, 0]} castShadow>
            <boxGeometry args={[2.5, 0.08, 0.9]} />
            <meshStandardMaterial color={i === 4 ? '#1f7a4a' : '#b3261e'} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.9, 1.01]}>
            <boxGeometry args={[1.5, 1.0, 0.05]} />
            <meshStandardMaterial color="#2a3a44" roughness={0.3} />
          </mesh>
          <Sign text={i === 4 ? 'SOMETHING ELSE' : 'BURGER'} position={[0, 2.95, 0.4]} w={2.3} bg={i === 4 ? '#1f7a4a' : '#b3261e'} />
        </group>
      ))}
      {Array.from({length: 12}).map((_, i) => {
        const shop = i % 4;
        const sx = shops[shop] + ((i / 4) | 0) * 0.55 - 0.5 + (i % 2) * 0.3;
        const sz = -1.7 + (((i / 4) | 0) * 0.45);
        const tx = shops[4] + (i % 3) * 0.55 - 0.55, tz = -1.7 + ((i / 3) | 0) * 0.4;
        const k = i < 6 ? move : prog(t, 4.6, 6.6);
        const x = lerp(sx, tx, k), z = lerp(sz, tz, k);
        const dx = tx - sx, dz = tz - sz;
        const heading = k > 0 && k < 1 ? Math.atan2(-dz, dx) : Math.PI / 2;
        return <Bird key={i} spec={specs[i % 2]} scale={1.1} position={[x, 0, z]} rotation={[0, heading, 0]} pose={{t: t + i * 0.6, walk: k > 0 && k < 1 ? 0.8 : 0, walkRate: 2.6, headPitch: 0.1 * Math.sin(t * 3 + i)}} />;
      })}
      <Cam t={t} pos={path3(t, [[0, [-1, 2.0, 8]], [3, [1.5, 1.9, 7]], [6.8, [4.5, 1.8, 5.4]]])} target={path3(t, [[0, [-1, 1.2, -3]], [6.8, [4.2, 1.0, -2.6]]])} fov={44} />
    </Stage>
  );
};

/** The ducks spread out: the sea, the cliffs, the deep forest. local 0..17.1 */
export const Spread: React.FC = () => {
  const t = useT();
  const ducks = useMemo(() => {
    const r = rng(33);
    return Array.from({length: 27}).map((_, i) => {
      const g = i % 3;
      const sx = (r() - 0.5) * 4.4, sz = 1.2 + (r() - 0.2) * 2.6;
      const target: V3 = g === 0 ? [(r() - 0.5) * 6, 0, -7.6 - r() * 0.6] : g === 1 ? [13 + r() * 3, 0, -2 + r() * 4] : [-13 - r() * 3, 0, -1 + r() * 4];
      const depart = i < 9 ? 3.2 + i * 0.35 : 7.0 + (i % 8) * 0.28;
      return {g, sx, sz, target, depart, male: i % 2 === 0};
    });
  }, []);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={16} beachZ={-8.5} />
      <JungleTree position={[-17, 0, -3]} h={9} seed={31} />
      <JungleTree position={[-19, 0, 2]} h={10} seed={32} />
      <JungleTree position={[-16, 0, 5]} h={8} seed={33} />
      <JungleTree position={[-21, 0, -6]} h={11} seed={34} />
      <Bush position={[-14.5, 0, 0]} s={1.3} seed={35} />
      <Bush position={[-14.8, 0, 3.5]} s={1.1} seed={36} />
      <Rock position={[18, 2.2, -2]} s={4.6} seed={51} />
      <Rock position={[20, 3.4, 3]} s={6} seed={52} />
      <Rock position={[17, 1.3, 5]} s={2.8} seed={53} />
      <GrassTufts count={500} area={10} clearR={0} h={0.12} seed={4} center={[-14, 1]} />
      {ducks.map((d, i) => {
        const k = prog(t, d.depart, d.depart + 6.5);
        const x = lerp(d.sx, d.target[0], k), z = lerp(d.sz, d.target[2], k);
        const moving = k > 0.001 && k < 0.999;
        const heading = moving ? Math.atan2(-(d.target[2] - d.sz), d.target[0] - d.sx) : 1.2 * Math.sin(i * 2.1);
        return <Bird key={i} spec={d.male ? DUCK_M : DUCK_F} scale={1.05} position={[x, 0, z]} rotation={[0, heading, 0]} pose={{t: t + i * 0.37, walk: moving ? 0.7 : 0, walkRate: 2.2, headPitch: moving ? 0.05 : 0.55 + 0.4 * Math.sin(t * 5 + i)}} />;
      })}
      <Cam t={t} pos={path3(t, [[0, [1.5, 1.7, 8.5]], [6, [0, 2.6, 10.5]], [11, [0, 4.5, 14]], [17.1, [0, 6.5, 20]]])} target={[0, 0.4, 0]} fov={46} />
    </Stage>
  );
};
