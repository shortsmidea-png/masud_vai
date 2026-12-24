import React from 'react';
import {Sc, gs, gp, p3, Frog, Swarm} from '../lib/sc';
import {Snake, CORN, big} from '../components/Snake';
import {rest, slither, coil} from '../lib/snakeMove';
import {path3, V3, smooth, lerp, prog, clamp, rng} from '../lib/util';
import {Bush, Rock, PalmTree} from '../components/Env';
import {Egg} from './sets';
import {MALE, FEMALE} from './SnA';

const BABY = big(CORN, 0.4);

/** eggs hatch (14s) */
export const Eggs: React.FC = () => (
  <Sc set="beach" flat={8} cam={(t) => ({pos: path3(t, [[0, [1.2, 0.9, 2.2]], [14, [0.4, 0.7, 1.7]]]), target: [0, 0.1, 0], fov: 38})}>
    {(t) => {
      const r = rng(9);
      return (
        <>
          <Bush position={[-0.2, 0, -1.0]} s={2.0} seed={2} />
          {Array.from({length: 18}).map((_, i) => {
            const a = (i / 18) * 6.28;
            const rr = 0.1 + (i % 3) * 0.06 + 0.04 * Math.floor(i / 6);
            const hatch = i < 16 ? 12.4 + (i % 8) * 0.25 : 99;
            const shake = t > hatch - 0.8 && t < hatch ? Math.sin(t * 40) * 0.01 : 0;
            if (t > hatch + 0.4) return null;
            return <Egg key={i} position={[Math.cos(a) * rr + shake, 0.045 + 0.03 * Math.floor(i / 9), Math.sin(a) * rr]} s={2.3} />;
          })}
          {Array.from({length: 16}).map((_, i) => {
            const hatch = 12.4 + (i % 8) * 0.25;
            if (t < hatch) return null;
            const a = (i / 16) * 6.28;
            const dx = Math.cos(a) * 1.8;
            const dz = Math.sin(a) * 1.4;
            const path = gp([[hatch - 2, Math.cos(a) * 0.1, Math.sin(a) * 0.1], [hatch + 4, dx, dz]]);
            return <Snake key={i} spec={BABY} spine={gs(path, t, BABY, {speed: 0.5, amp: 0.04, rate: 9, n: 26})} t={t} lod="lo" />;
          })}
          <Snake spec={FEMALE} spine={rest([0.6, FEMALE.r * 0.95, 0.5], 3.6, {len: FEMALE.len, curl: 1.8, amp: 0.6, t, breath: 1})} t={t} tongue={0.3 + 0.3 * Math.sin(t * 2)} />
        </>
      );
    }}
  </Sc>
);

/** numbers double (20s) */
export const Doubling: React.FC = () => (
  <Sc set="beach" flat={14} cam={(t) => ({pos: path3(t, [[0, [0, 2.4, 7]], [10, [5, 4.4, 9]], [20, [-5, 7, 13]]]), target: [0, 0.2, 0], fov: 42})}>
    {(t) => <Swarm spec={big(CORN, 1.6)} t={t} count={2 * Math.pow(2, (t / 20) * 7.2)} radius={7} seed={5} speed={0.5} n={20} />}
  </Sc>
);

/** brother and sister intertwine (14s) */
export const Siblings: React.FC = () => {
  const a = big(CORN, 1.8);
  return (
    <Sc set="beach" flat={8} cam={(t) => ({pos: path3(t, [[0, [0.4, 0.9, 3.6]], [14, [-0.5, 0.7, 2.7]]]), target: [0, 0.15, 0], fov: 38})}>
      {(t) => {
        const L = 70;
        const mk = (sgn: number) =>
          Array.from({length: L + 1}).map((_, i) => {
            const s = i / L;
            const x = 0.9 - s * 2.0;
            const tw = Math.sin(s * 14 - t * 0.8) * 0.09 * smooth(s * 4) * sgn;
            return [x, a.r * 0.95 + (sgn > 0 ? 0 : 0) + Math.max(0, Math.cos(s * 14 - t * 0.8) * sgn) * a.r * 1.2, tw] as V3;
          });
        return (
          <>
            <Snake spec={a} spine={mk(1)} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} headLift={0.25} />
            <Snake spec={{...a, base: '#e0902a'}} spine={mk(-1)} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5 + 1)} headLift={0.25} />
          </>
        );
      }}
    </Sc>
  );
};

/** weak ones fade, strong ones recover (21s) */
export const WeakStrong: React.FC = () => {
  const strong = big(CORN, 1.8);
  const weak = {...big(CORN, 1.5), base: '#cfc6a8', accent: '#9a8a6a', edge: '#6a5a40'};
  return (
    <Sc set="beach" flat={10} cam={(t) => ({pos: path3(t, [[0, [0, 1.6, 6]], [21, [0, 2.4, 5.2]]]), target: [0, 0.2, 0], fov: 40})}>
      {(t) => (
        <>
          {Array.from({length: 4}).map((_, i) => {
            const x = -2.6 + i * 0.6;
            const k = 1 - prog(t, 4 + i * 1.2, 7 + i * 1.5);
            if (k <= 0.02) return null;
            const sp = {...weak, r: weak.r * (0.4 + 0.6 * k), len: weak.len * (0.5 + 0.5 * k)};
            return <Snake key={'w' + i} spec={sp} spine={rest([x, sp.r * 0.95, 0.5], 1.6 + i * 0.3, {len: sp.len, curl: 2.2, amp: 1.4, t, breath: 1})} t={t} />;
          })}
          {Array.from({length: 4}).map((_, i) => {
            const x = 0.5 + i * 0.6;
            const up = prog(t, 6 + i * 0.5, 9 + i * 0.5);
            return <Snake key={'s' + i} spec={strong} spine={rest([x, strong.r * 0.95, 0.6], 3.3 - i * 0.2, {len: strong.len, curl: 0.5, amp: 0.7, t, breath: 1})} t={t} headLift={0.7 * up} glow={t > 9 && t < 15 ? '#5dff7a' : undefined} tongue={0.4 + 0.3 * Math.sin(t * 5 + i)} />;
          })}
        </>
      )}
    </Sc>
  );
};

/** three snakes race; fast ones live to breed (23.6s) */
export const Selection: React.FC = () => {
  const spec = big(CORN, 1.6);
  const paths = [gp([[-2, -8, -1.2], [6, 9, -1.2], [30, 9, -1.2]]), gp([[-2, -8, 0], [6, 6, 0], [30, 6, 0]]), gp([[-2, -8, 1.2], [6, 3, 1.2], [30, 3, 1.2]])];
  const cols = ['#e0902a', '#d86a18', '#a08a60'];
  return (
    <Sc set="beach" flat={20} cam={(t) => ({pos: path3(t, [[0, [-2, 1.6, 6.5]], [6, [4, 1.6, 6.5]], [14, [6.5, 2.4, 8]], [23.6, [6.5, 4.2, 8]]]), target: path3(t, [[0, [-5, 0.2, 0]], [6, [3, 0.2, 0]], [14, [6.5, 0.2, 0]], [23.6, [6.5, 0.2, 0]]]), fov: 42})}>
      {(t) => (
        <>
          {paths.map((p, i) => (
            <Snake key={i} spec={{...spec, base: cols[i]}} spine={gs(p, t, spec, {speed: [2.4, 1.6, 0.9][i], amp: 0.1, rate: [14, 9, 5][i]})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6 + i)} />
          ))}
          {t > 11 && [8, 4, 1].map((n, i) =>
            Array.from({length: n}).map((_, j) => <Egg key={i + '-' + j} position={[[10, 7, 4][i] + j * 0.16, 0.05, [-1.2, 0, 1.2][i]]} s={2.2} />),
          )}
        </>
      )}
    </Sc>
  );
};

/** year 1000: pile of snakes everywhere (20.8s) */
export const OverPile: React.FC = () => (
  <Sc set="beach" flat={10} cam={(t) => ({pos: path3(t, [[0, [0, 2.6, 7.5]], [10, [4, 5.5, 8]], [20.8, [-4, 9, 9]]]), target: [0, 0.2, 0], fov: 42})}>
    {(t) => (
      <>
        <Swarm spec={big(CORN, 1.4)} t={t} count={t < 4 ? 120 + t * 40 : 280} radius={3.6} seed={2} speed={0.7} n={14} scaleVar={0.4} />
        {t < 9 && <Frog position={[2.6, 0, 1.6]} s={3} />}
      </>
    )}
  </Sc>
);

/** some wander into the sea, some climb trees, most fail (17.6s) */
export const Scatter: React.FC = () => {
  const toSea = (i: number, r: () => number) => ({x0: -3 + r() * 6, z0: 1 + r() * 2, x1: -2 + r() * 4, z1: -9, t0: 1 + r() * 4, t1: 9 + r() * 5});
  return (
    <Sc set="beach" flat={14} cam={(t) => ({pos: path3(t, [[0, [8, 3.8, 9]], [17.6, [5, 5, 8]]]), target: [-1, 0.3, -2], fov: 44})}>
      {(t) => (
        <>
          <Swarm spec={big(CORN, 1.5)} t={t} count={22} seed={7} radius={4} n={18} heading={toSea} />
          <Swarm spec={big({...CORN, base: '#9a7a50'}, 1.5)} t={t} count={Math.max(0, 40 * (1 - prog(t, 8, 15)))} seed={9} radius={4} speed={0.2} n={14} />
        </>
      )}
    </Sc>
  );
};

/** banana shops vs the one mango shop (33s) */
export const Market: React.FC = () => {
  const stalls: {x: number; name: string; col: string}[] = [
    {x: -7.5, name: 'BANANAS', col: '#ffe14a'},
    {x: -3.75, name: 'BANANAS', col: '#ffe14a'},
    {x: 0, name: 'BANANAS', col: '#ffe14a'},
    {x: 3.75, name: 'BANANAS', col: '#ffe14a'},
    {x: 7.5, name: 'MANGOES', col: '#ff8a1a'},
  ];
  return (
    <Sc set="beach" flat={16} cam={(t) => ({pos: path3(t, [[0, [0, 3.2, 11]], [16, [-1, 2.6, 9]], [33, [5, 2.6, 8]]]), target: path3(t, [[0, [0, 1.0, -2]], [16, [-2, 0.8, -2]], [33, [6, 0.8, -2]]]), fov: 46})}>
      {(t) => (
        <MarketInner t={t} stalls={stalls} />
      )}
    </Sc>
  );
};

import {Sign} from './sets';
const MarketInner: React.FC<{t: number; stalls: {x: number; name: string; col: string}[]}> = ({t, stalls}) => {
  const move = prog(t, 18, 26);
  const heading = (i: number, r: () => number) => {
    const st = i % 5 === 4 ? 3 : i % 4;
    const sx = stalls[st].x;
    const mx = stalls[4].x;
    return {x0: sx - 1 + r() * 2, z0: 0.6 + r() * 1.2, x1: sx - 1 + r() * 2, z1: 0.3 + r() * 1.2, t0: 0, t1: 1};
  };
  return (
    <>
      {stalls.map((s, i) => (
        <group key={i} position={[s.x, 0, -2.2]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[2.4, 1.0, 1.0]} />
            <meshStandardMaterial color="#8a6a46" roughness={0.9} />
          </mesh>
          {[-0.8, -0.3, 0.2, 0.7].map((x, j) => (
            <mesh key={j} position={[x, 1.08, 0]} scale={s.name === 'BANANAS' ? [0.4, 0.09, 0.09] : [0.15, 0.15, 0.15]} castShadow>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={s.col} roughness={0.5} />
            </mesh>
          ))}
          <Sign text={s.name} position={[0, 2.5, 0]} w={2.6} color={s.col} bg="#1c2b36" />
        </group>
      ))}
      <Swarm spec={big(CORN, 1.1)} t={t} count={26 * (1 - 0.55 * move)} seed={21} radius={1} center={[-3, 1.4]} speed={0.6} n={14} />
      <Swarm spec={big(CORN, 1.1)} t={t} count={22 * (1 - 0.55 * move)} seed={22} radius={1} center={[2, 1.4]} speed={0.6} n={14} />
      <Swarm spec={big({...CORN, base: '#e0902a'}, 1.2)} t={t} count={t < 18 ? 2 : 2 + 40 * move} seed={23} radius={1.2} center={[7.2, 1.2]} speed={0.4} n={14} />
    </>
  );
};

/** snakes spread out in different directions (8.6s) */
export const Branches: React.FC = () => {
  const dirs = [[-1, -1.6], [1, 1.3], [0.2, -1.8], [-1.6, 0.4], [1.8, -0.5]];
  const heading = (i: number, r: () => number) => {
    const d = dirs[i % 5];
    return {x0: (r() - 0.5) * 2, z0: (r() - 0.5) * 2, x1: d[0] * 6, z1: d[1] * 6, t0: 0, t1: 9};
  };
  return (
    <Sc set="beach" flat={16} cam={(t) => ({pos: path3(t, [[0, [0, 6, 5]], [8.6, [0, 11, 7]]]), target: [0, 0, -0.5], fov: 50})}>
      {(t) => <Swarm spec={big(CORN, 2.8)} t={t} count={45} seed={31} radius={0.8} n={16} heading={heading} tint={['#d86a18', '#5fb8d6', '#2f9a40', '#5c6630', '#8f7a4c']} />}
    </Sc>
  );
};

/** time passes: sun sweeps, snakes rest (11s) */
export const TimePass: React.FC = () => (
  <Sc set="beach" flat={10} exposure={1} cam={(t) => ({pos: path3(t, [[0, [-4, 1.4, 6]], [11, [4, 1.8, 6]]]), target: [0, 0.2, 0], fov: 40})}>
    {(t) => (
      <>
        {Array.from({length: 7}).map((_, i) => (
          <Snake key={i} spec={big(CORN, 1.6)} spine={rest([-2.4 + i * 0.8, 0.05, -0.5 + (i % 3) * 0.5], 1 + i, {len: 1.9, curl: 1 + (i % 3), amp: 0.7, t, breath: 1})} t={t} tongue={0.2 + 0.2 * Math.sin(t * 1.5 + i)} />
        ))}
        <mesh position={[0, 8, -30]} scale={[40, 0.01, 40]} />
        <ambientLight intensity={0.3 * (0.5 + 0.5 * Math.sin(t * 1.2))} />
      </>
    )}
  </Sc>
);
