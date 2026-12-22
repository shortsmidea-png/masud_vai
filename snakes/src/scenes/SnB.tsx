import React from 'react';
import {Sc, gs, gp, p3, Frog, Lizard} from '../lib/sc';
import {Snake, CORN, big} from '../components/Snake';
import {rest, slither, ramp} from '../lib/snakeMove';
import {path3, V3, smooth, lerp, prog, clamp} from '../lib/util';
import {Bush, Rock, Ground, Ocean} from '../components/Env';
import {Egg} from './sets';
import {MALE, FEMALE} from './SnA';

/** snakes slide out of the crate, weak and thirsty, then lift their heads. 10.8s */
export const SnakesOut: React.FC = () => {
  const pm = gp([[-4, 0.1, -1.2], [0, 0.1, -1.2], [3.6, 0.7, 0.5], [6, 0.8, 0.9], [10.8, 0.8, 0.9]]);
  const pf = gp([[-4, -0.1, -1.2], [1.2, -0.1, -1.2], [5, -0.7, 0.4], [7, -0.8, 0.8], [10.8, -0.8, 0.8]]);
  return (
    <Sc set="beach" flat={8} crate cam={(t) => ({pos: path3(t, [[0, [0.4, 0.9, 3.6]], [6, [0.2, 0.6, 2.8]], [10.8, [0, 0.55, 2.3]]]), target: path3(t, [[0, [0, 0.25, -0.2]], [6, [0, 0.15, 0.6]], [10.8, [0, 0.25, 0.7]]]), fov: 40})}>
      {(t) => {
        const wob = t < 7 ? Math.sin(t * 3) * 0.1 : 0;
        const up = prog(t, 8.8, 10.2);
        return (
          <>
            <Snake spec={MALE} spine={gs(pm, t, MALE, {speed: 0.35, amp: 0.1, rate: 2.5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 3)} headLift={0.9 * up} />
            <Snake spec={FEMALE} spine={gs(pf, t, FEMALE, {speed: 0.35, amp: 0.1, rate: 2.5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 3 + 1)} headLift={0.8 * up} />
          </>
        );
      }}
    </Sc>
  );
};

/** no hunters: frogs, lizards, eggs sit calm while a snake slides past */
export const Fauna: React.FC = () => {
  const sn = big(CORN, 2.0);
  const path = gp([[-3, -7, 1.2], [8, -1.5, 0.8], [16.4, 6, 0.4]]);
  return (
    <Sc set="forest" flat={9} seed={4} cam={(t) => ({pos: path3(t, [[0, [-5, 1.4, 5.5]], [8, [-1.5, 1.0, 4.8]], [16.4, [3.5, 1.2, 4.6]]]), target: path3(t, [[0, [-4, 0.2, 0.5]], [8, [-1, 0.2, 0.7]], [16.4, [4, 0.2, 0.3]]]), fov: 40})}>
      {(t) => (
        <>
          <Frog position={[-2.2, 0, 0.2]} rotY={0.6} s={2.2} />
          <Frog position={[1.8, 0, -0.3]} rotY={-2.4} s={2.2} hop={t > 12 ? 0.2 : 0} />
          <Lizard position={[-0.4, 0, -0.5]} rotY={1.6} s={3.2} />
          <Lizard position={[3.5, 0, 0.1]} rotY={-0.8} s={3.2} />
          {[0, 1, 2, 3].map((i) => (
            <Egg key={i} position={[4.8 + (i % 2) * 0.2, 0.06, -0.4 + (i >> 1) * 0.2]} s={2.6} />
          ))}
          <Snake spec={sn} spine={gs(path, t, sn, {speed: 0.9, amp: 0.12, rate: 5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} />
        </>
      )}
    </Sc>
  );
};

/** both snakes crawl toward the tree line. 7s */
export const Crawl: React.FC = () => {
  const pm = gp([[-2, -0.5, 1.8], [7, 0.6, -5.5]]);
  const pf = gp([[-2.6, 0.7, 2.2], [7, 1.8, -5.9]]);
  return (
    <Sc set="forest" flat={10} seed={6} cam={(t) => ({pos: path3(t, [[0, [5.5, 1.5, 1.0]], [7, [5.5, 1.4, -3.0]]]), target: path3(t, [[0, [0.2, 0.2, 0.4]], [7, [1.0, 0.2, -4.0]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={MALE} spine={gs(pm, t, MALE, {speed: 1.1, amp: 0.14, rate: 5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} />
          <Snake spec={FEMALE} spine={gs(pf, t, FEMALE, {speed: 1.1, amp: 0.14, rate: 5})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5 + 2)} />
        </>
      )}
    </Sc>
  );
};

/** male resting in the shade (8s) */
export const ShadeRest: React.FC = () => (
  <Sc set="forest" flat={7} seed={3} exposure={0.85} cam={(t) => ({pos: path3(t, [[0, [2.4, 1.2, 3.2]], [8, [1.4, 0.8, 2.4]]]), target: [0, 0.2, 0], fov: 40})}>
    {(t) => (
      <>
        <Bush position={[-0.6, 0, -1.2]} s={2.4} seed={9} />
        <Snake spec={MALE} spine={rest([0.5, MALE.r * 0.95, 0.3], 2.6, {len: MALE.len, curl: 1.4, amp: 0.7, t, breath: 1})} t={t} tongue={0.2 + 0.2 * Math.sin(t * 1.5)} />
      </>
    )}
  </Sc>
);

/** female drinks at a stream (5s) */
export const Drink: React.FC = () => (
  <Sc set="forest" flat={8} seed={7} cam={(t) => ({pos: path3(t, [[0, [1.6, 0.8, 3.0]], [5, [0.8, 0.5, 2.1]]]), target: [0, 0.1, 0.1], fov: 38})}>
    {(t) => {
      const dip = 0.5 + 0.5 * Math.sin(t * 2.2);
      return (
        <>
          <mesh position={[0, 0.012, -1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[7, 2.4]} />
            <meshStandardMaterial color="#3f8fb8" roughness={0.08} metalness={0.1} transparent opacity={0.85} />
          </mesh>
          <Snake spec={FEMALE} spine={rest([0.2, FEMALE.r * 0.95, -0.2], 3.1, {len: FEMALE.len, curl: -0.8, amp: 0.6, t})} t={t} mouth={0.2 + 0.2 * dip} tongue={0.3} headLift={-0.15} />
        </>
      );
    }}
  </Sc>
);

/** dusk: female smells, sees frog, strikes at local 8.2 (10.1s total) */
export const FrogHunt: React.FC = () => {
  const path = gp([[-3, -4.5, 1.8], [7.6, -0.7, 0.62], [8.0, -0.6, 0.6], [8.3, 0.35, 0.5], [12, 0.35, 0.5]]);
  return (
    <Sc set="dusk" flat={12} seed={5} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-2.4, 0.9, 4.2]], [7, [0.2, 0.7, 2.8]], [10.1, [1.0, 0.6, 2.4]]]), target: path3(t, [[0, [-3, 0.2, 0.5]], [7, [-0.6, 0.15, 0.5]], [10.1, [-0.2, 0.15, 0.5]]]), fov: 38})}>
      {(t) => {
        const strike = prog(t, 8.1, 8.3);
        const hf = t > 8.2 ? 0 : 1;
        return (
          <>
            {hf > 0 && <Frog position={[0.55, 0, 0.45]} rotY={-2.2} s={2.2} />}
            <Snake spec={FEMALE} spine={gs(path, t, FEMALE, {speed: t < 8 ? 0.9 : 3, amp: 0.1, rate: t > 8 ? 30 : 5})} t={t} tongue={t < 8.1 ? 0.5 + 0.5 * Math.sin(t * 5.5) : 0.1} mouth={t > 8.15 ? 1 - prog(t, 8.5, 9) : 0} />
          </>
        );
      }}
    </Sc>
  );
};

/** swallow: a lump moves down the body. 12.6s */
export const Swallow: React.FC = () => (
  <Sc set="dusk" flat={10} seed={8} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [0.8, 0.8, 3.6]], [12.6, [0.0, 0.7, 3.0]]]), target: [-0.2, 0.1, 0.0], fov: 40})}>
    {(t) => {
      const b = lerp(0.04, 0.5, prog(t, 0.5, 9));
      return (
        <Snake spec={FEMALE} spine={rest([0.9, FEMALE.r * 0.95, 0.0], 1.8, {len: FEMALE.len, curl: 1.1, amp: 0.7, t, breath: 1})} t={t} bulge={t < 9.5 ? [b, 1.9 - prog(t, 7, 9.5) * 0.9] : undefined} tongue={0.2 + 0.2 * Math.sin(t * 1.4)} />
      );
    }}
  </Sc>
);
