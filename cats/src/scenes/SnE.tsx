import React from 'react';
import {Sc, gs, gp, p3, Swarm} from '../lib/sc';
import {Snake, CORN, TITAN, EATER, REEF, RATTLE, SKY, big, lerpSnake} from '../components/Snake';
import {rest, slither, coil, ramp, makePath} from '../lib/snakeMove';
import {path3, V3, smooth, lerp, prog, clamp, rng} from '../lib/util';
import {Rock, PalmTree} from '../components/Env';
import {Rings} from './sets';
import {MALE, FEMALE} from './SnA';

const FAT = {...big(CORN, 1.5), r: big(CORN, 1.5).r * 1.4};

/** millions of fat slow snakes; a shadow approaches (21.6s) */
export const Buffet: React.FC = () => {
  const ep = gp([[0, -16, -3], [14, -9, -2.6], [21.6, -5, -2.4]]);
  const eater = big(EATER, 1.4);
  return (
    <Sc set="dusk" flat={14} exposure={0.85} cam={(t) => ({pos: path3(t, [[0, [4, 3.4, 9]], [21.6, [3, 2.0, 7]]]), target: path3(t, [[0, [0, 0.3, 0]], [21.6, [-3, 0.4, -1.5]]]), fov: 44})}>
      {(t) => (
        <>
          <Swarm spec={FAT} t={t} count={130} radius={3.8} seed={41} speed={0.25} n={16} />
          <Snake spec={eater} spine={gs(ep, t, eater, {speed: 0.9, amp: 0.18, rate: 6})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6)} lod="hi" />
        </>
      )}
    </Sc>
  );
};

/** scent trail into a crack (15s) */
export const EaterScent: React.FC = () => {
  const eater = big(EATER, 1.5);
  const path = gp([[-2, -7, 2.4], [2, -4.6, 1.2], [5, -2.2, 1.8], [8, 0.2, 0.4], [11, 2.2, 0.9], [13, 3.2, 0.1], [15, 3.9, -0.2]]);
  const dots = Array.from({length: 30}).map((_, i) => path((i / 29) * 14 - 1));
  return (
    <Sc set="dusk" flat={14} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-5, 1.3, 6]], [7, [-1, 1.4, 4.5]], [15, [5.5, 1.5, 3.4]]]), target: path3(t, [[0, [-6.4, 0.2, 2.4]], [8, [-0.6, 0.2, 0.8]], [15, [3.6, 0.3, -0.1]]]), fov: 42})}>
      {(t) => (
        <>
          <Rock position={[4.9, 0.2, -0.8]} s={1.3} seed={4} />
          <Rock position={[4.4, 0.15, 0.9]} s={0.9} seed={7} />
          <mesh position={[4.0, 0.05, 0.0]} scale={[0.5, 0.25, 0.4]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
          {dots.map((p, i) => (
            <mesh key={i} position={[p[0], 0.03 + 0.02 * Math.sin(t * 4 + i), p[2]]} scale={0.05 + 0.02 * Math.sin(t * 5 + i)}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#7dffb0" transparent opacity={t > i * 0.3 - 1 ? 0.8 : 0.2} />
            </mesh>
          ))}
          <Snake spec={eater} spine={gs(path, t, eater, {speed: 1.6, amp: 0.2, rate: 8})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 9)} />
        </>
      )}
    </Sc>
  );
};

/** bites a rattler, venom does nothing (15.7s) */
export const EaterVenom: React.FC = () => {
  const eater = big(EATER, 1.4);
  const prey = big(RATTLE, 1.3);
  const ep = gp([[-2, -6, 0.2], [6, -1.6, 0.3], [9.5, -0.35, 0.32], [10.2, -0.3, 0.3], [16, -0.3, 0.3]]);
  return (
    <Sc set="dusk" flat={14} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-2, 1.3, 6.5]], [9, [1.6, 0.9, 3.6]], [15.7, [0.8, 0.8, 2.6]]]), target: path3(t, [[0, [-4, 0.2, 0.3]], [9, [-0.4, 0.2, 0.2]], [15.7, [0, 0.2, 0.2]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={prey} spine={coil(0.4, 0.05, {len: prey.len, R: 0.35, turns: 1.2, r: prey.r, headUp: 0.9, yaw: 3.4, t, headDir: [-1, 0], n: 90})} t={t} rattle={t < 10.2 ? 1 : 0.2} mouth={t > 9.4 ? 0.8 : 0.2} tongue={0.3} />
          <Snake spec={eater} spine={gs(ep, t, eater, {speed: t < 9 ? 1.3 : 0.2, amp: 0.15, rate: 6})} t={t} mouth={t > 9.6 && t < 12 ? 1 : 0} tongue={0.5} glow={t > 10.4 && t < 13 ? '#58d8ff' : undefined} />
          {t > 10.2 && t < 13 && (
            <mesh position={[-0.35, 0.12 - (t - 10.2) * 0.04, 0.3]} scale={0.03}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#9bff3a" />
            </mesh>
          )}
        </>
      )}
    </Sc>
  );
};

/** every rock hides one; snakes freeze, then hide (23.9s) */
export const Afraid: React.FC = () => {
  const r = rng(3);
  const rocks = Array.from({length: 14}).map(() => ({x: (r() - 0.5) * 12, z: -2 - r() * 7, s: 0.5 + r() * 0.9, seed: Math.floor(r() * 90)}));
  const hide = (i: number, rr: () => number) => {
    const k = rocks[i % rocks.length];
    return {x0: (rr() - 0.5) * 8, z0: 1 + rr() * 3, x1: k.x, z1: k.z + 0.5, t0: 8 + rr() * 7, t1: 15 + rr() * 6};
  };
  return (
    <Sc set="dusk" flat={14} exposure={0.85} cam={(t) => ({pos: path3(t, [[0, [0, 2.6, 8]], [23.9, [-1, 3.4, 6]]]), target: [0, 0.4, -3], fov: 46})}>
      {(t) => (
        <>
          {rocks.map((k, i) => <Rock key={i} position={[k.x, 0.1, k.z]} s={k.s} seed={k.seed} />)}
          <Swarm spec={big(CORN, 1.5)} t={t} count={26} seed={12} radius={4} center={[0, 2]} speed={0.2} n={16} heading={hide} />
          {rocks.slice(0, 8).map((k, i) => (
            <mesh key={'e' + i} position={[k.x + 0.1, 0.12, k.z + 0.55]} scale={0.03}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#ffe27a" />
            </mesh>
          ))}
          <mesh position={[8 - t * 0.5, 0.01, -1]} scale={[3, 0.01, 1.2]} rotation={[0, 0, 0]}>
            <sphereGeometry args={[1, 16, 8]} />
            <meshBasicMaterial color="#000" transparent opacity={0.35} />
          </mesh>
        </>
      )}
    </Sc>
  );
};

/** snakes get loud: tail becomes a rattle (19.6s) */
export const RattleMorph: React.FC = () => {
  const path = gp([[-3, -4, 1.4], [8, 0.6, 0.9], [19.6, 3, 0.6]]);
  return (
    <Sc set="dusk" flat={14} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-2, 1.1, 6]], [10, [1.6, 1.0, 4.4]], [19.6, [3.2, 0.9, 3.4]]]), target: path3(t, [[0, [-3, 0.2, 0.9]], [10, [0.4, 0.2, 0.8]], [19.6, [2.6, 0.2, 0.6]]]), fov: 40})}>
      {(t) => {
        const k = ramp(t, 3, 15);
        const sp = lerpSnake(big(CORN, 1.8), big(RATTLE, 1.35), k);
        return <Snake spec={sp} spine={gs(path, t, sp, {speed: 0.9, amp: 0.1, rate: 5})} t={t} rattleSize={k} rattle={t > 15 ? 1 : 0} tongue={0.5 + 0.5 * Math.sin(t * 6)} />;
      }}
    </Sc>
  );
};

/** rattle close-up with sound rings, then heat pits (25.8s) */
export const RattleShake: React.FC = () => {
  const spec = big(RATTLE, 1.8);
  return (
    <Sc set="dusk" flat={14} exposure={0.95} cam={(t) => ({pos: path3(t, [[0, [2.2, 0.8, 4.2]], [10, [2.9, 1.2, 3.8]], [14.6, [-0.9, 0.7, 2.6]], [25.8, [-0.8, 0.6, 2.3]]]), target: path3(t, [[0, [0, 0.3, 0]], [10, [0.5, 0.3, 0.4]], [14.6, [-0.2, 0.3, 0.3]], [25.8, [-0.1, 0.3, 0.3]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={spec} spine={coil(0, 0, {len: spec.len, R: 0.38, turns: 1.4, r: spec.r, headUp: 0.9, yaw: 0.2, t, n: 100, headDir: [-1, 0.2]})} t={t} rattle={1} tongue={0.4} mouth={0.05} headLift={0.15} pitGlow={t > 14.6 ? '#ff7a2a' : undefined} />
          <Rings position={[0.6, 0.5, 0]} t={t} from={0.2} to={13} color="#ffe9a0" />
          {t > 14.6 && (
            <>
              <mesh position={[-1.5, 0.05, 0.4]} scale={[0.11, 0.06, 0.07]}>
                <sphereGeometry args={[1, 12, 8]} />
                <meshBasicMaterial color="#ff8a2a" />
              </mesh>
              {[0, 1, 2].map((i) => {
                const a = ((t * 0.8 + i * 0.33) % 1);
                return (
                  <mesh key={i} position={[-0.3 - a * 1.1, 0.12, 0.35 + 0.02 * i]} scale={0.04 + a * 0.12}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshBasicMaterial color="#ff6a1a" transparent opacity={0.6 * (1 - a)} />
                  </mesh>
                );
              })}
            </>
          )}
        </>
      )}
    </Sc>
  );
};

/** the Snake Eater meets the Rattle Guard: hesitates, turns away, sometimes bites (34.9s) */
export const Standoff: React.FC = () => {
  const eater = big(EATER, 1.4);
  const rat = big(RATTLE, 1.3);
  const ep = gp([[-2, -8, 0.3], [9, -1.9, 0.3], [13, -1.7, 0.3], [18, -4.5, 1.4], [23, -9, 1.8], [24.5, -9, 1.8], [28, -2.2, 0.35], [30, -0.4, 0.3], [35, -0.4, 0.3]]);
  return (
    <Sc set="dusk" flat={16} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-3, 1.2, 6.5]], [12, [-0.4, 1.0, 4.4]], [24, [-3, 1.3, 5.4]], [30, [0, 0.9, 3.4]], [35, [0.4, 0.8, 3.0]]]), target: path3(t, [[0, [-5, 0.2, 0.3]], [12, [-1, 0.3, 0.3]], [24, [-4, 0.3, 0.8]], [30, [-0.3, 0.2, 0.3]], [35, [0, 0.2, 0.2]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={rat} spine={coil(1.0, 0.3, {len: rat.len, R: 0.35, turns: 1.3, r: rat.r, headUp: 0.9, yaw: 3.3, t, headDir: [-1, 0], n: 90})} t={t} rattle={t > 6 && t < 28 ? 1 : 0.2} mouth={0.1} />
          <Snake spec={eater} spine={gs(ep, t, eater, {speed: 1.5, amp: 0.15, rate: 6})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 8)} mouth={t > 29 && t < 32 ? 1 : 0} />
        </>
      )}
    </Sc>
  );
};

/** all five species lined up (18s) */
export const Lineup: React.FC<{dur?: number}> = () => {
  const row: [any, number, number][] = [[big(REEF, 1.2), -6, 0], [big(SKY, 1.5), -3, 0], [big(TITAN, 0.28), 0, 0], [big(EATER, 1.1), 3, 0], [big(RATTLE, 1.1), 6, 0]];
  return (
    <Sc set="beach" flat={16} cam={(t) => ({pos: path3(t, [[0, [-6, 1.2, 6]], [8, [0, 1.8, 8.5]], [16.8, [6, 1.2, 6]]]), target: path3(t, [[0, [-6, 0.3, 0]], [8, [0, 0.4, 0]], [16.8, [6, 0.3, 0]]]), fov: 42})}>
      {(t) => (
        <>
          {row.map(([sp, x], i) => (
            <Snake key={i} spec={sp} spine={rest([x, sp.r * 0.95, 0.5], 0.12 * (i - 2) + 0.35, {len: sp.len, curl: 0.5 * (i % 2 ? 1 : -1), amp: 0.5, t, breath: 1}).map((p) => (i === 0 ? [p[0], p[1], p[2]] : p) as V3)} t={t} paddle={i === 0 ? 1 : undefined} flat={i === 1 ? 0.4 : 0} headLift={0.55} tongue={0.3 + 0.3 * Math.sin(t * 3 + i)} rattle={i === 4 ? 1 : 0} />
          ))}
        </>
      )}
    </Sc>
  );
};

/** two different species meet and ignore each other (16.2s) */
export const NoBreed: React.FC = () => {
  const a = big(CORN, 1.9);
  const b = big(RATTLE, 1.4);
  const pa = gp([[-2, -5, 0.4], [6, -0.8, 0.5], [9, -0.7, 0.5], [12, -3, 1.4], [16.2, -7, 1.8]]);
  const pb = gp([[-2, 5, 0.2], [6, 0.8, 0.5], [9, 0.7, 0.5], [12, 3, -0.4], [16.2, 7, -0.8]]);
  return (
    <Sc set="beach" flat={14} dusk cam={(t) => ({pos: path3(t, [[0, [0, 1.4, 6.5]], [16.2, [0, 1.0, 5.0]]]), target: [0, 0.3, 0.4], fov: 40})}>
      {(t) => (
        <>
          <Snake spec={a} spine={gs(pa, t, a, {speed: 1.1, amp: 0.1, rate: 5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6)} />
          <Snake spec={b} spine={gs(pb, t, b, {speed: 1.1, amp: 0.1, rate: 5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6 + 1)} />
        </>
      )}
    </Sc>
  );
};

/** the broken crate, two snakes on the sand at dusk (8s) */
export const SnCrateEnd: React.FC = () => (
  <Sc set="beach" flat={8} dusk crate cam={(t) => ({pos: path3(t, [[0, [1.8, 0.9, 3.6]], [8, [1.0, 0.7, 2.8]]]), target: [0, 0.3, -0.5], fov: 40})}>
    {(t) => (
      <>
        <Snake spec={MALE} spine={rest([-0.5, MALE.r * 0.95, 0.4], 2.4, {len: MALE.len, curl: 1.1, amp: 0.6, t, breath: 1})} t={t} tongue={0.3 + 0.3 * Math.sin(t * 2)} headLift={0.4} />
        <Snake spec={FEMALE} spine={rest([0.55, FEMALE.r * 0.95, 0.4], 3.9, {len: FEMALE.len, curl: -1.1, amp: 0.6, t, breath: 1})} t={t} tongue={0.3 + 0.3 * Math.sin(t * 2 + 1)} headLift={0.4} />
      </>
    )}
  </Sc>
);
