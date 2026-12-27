import React from 'react';
import {Sc, gs, gp, p3, Bus, Frog, Lizard, FishSchool} from '../lib/sc';
import {Snake, CORN, SKY, TITAN, EATER, REEF, RATTLE, big, lerpSnake} from '../components/Snake';
import {coil, rest, slither, ramp, makePath} from '../lib/snakeMove';
import {path3, V3, smooth, prog, lerp} from '../lib/util';
import {Rock, Bush} from '../components/Env';
import {Rings} from './sets';

export const MALE = big({...CORN, base: '#c95d14', accent: '#8e1a10'}, 1.9);
export const FEMALE = big({...CORN, base: '#e0902a', accent: '#b02a18'}, 1.7);

/* ---------- HOOK ---------- */
export const GliderHook: React.FC = () => {
  const spec = big(SKY, 3.2);
  const path = p3([[-0.8, -8, 5.8, 0], [0, -6.2, 5.6, 0], [0.9, -3.6, 5.0, 0.1], [2.2, 1.2, 3.2, 0.3], [3.4, 5.4, 1.9, 0.5], [4.4, 9.5, 1.0, 0.6]]);
  return (
    <Sc set="forest" flat={7} cam={(t) => ({pos: path3(t, [[0, [1.5, 3.4, 8.5]], [4.4, [3.5, 2.6, 7.5]]]), target: path3(t, [[0, [-3, 5, 0]], [2, [0, 3.6, 0.2]], [4.4, [5, 1.8, 0.4]]]), fov: 42})}>
      {(t) => <Snake spec={spec} spine={slither(path, t, {len: spec.len, speed: 5, amp: 0.45, wl: 1.2, rate: 12, n: 70})} t={t} flat={ramp(t, 0.6, 1.5)} tongue={0.6 + 0.4 * Math.sin(t * 9)} />}
    </Sc>
  );
};

export const BusHook: React.FC = () => {
  const spec = TITAN;
  const path = gp([[0, -12, 1.3], [3.8, 4, 1.3]]);
  return (
    <Sc set="forest" flat={9} cam={(t) => ({pos: path3(t, [[0, [4, 3.0, 17]], [3.8, [0, 2.4, 15]]]), target: [-3, 1.0, 0.5], fov: 46})}>
      {(t) => (
        <>
          <Bus position={[0, 0, -2.6]} />
          <Snake spec={spec} spine={gs(path, t, spec, {speed: 4, amp: 0.6, wl: 3.4, rate: 3, n: 110})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} />
        </>
      )}
    </Sc>
  );
};

export const ReefHook: React.FC = () => {
  const spec = big(REEF, 2.8);
  const path = p3([[-1, -9, -1.2, -2], [0, -7, -1.1, -2.2], [2.8, -1.5, -0.6, -2.0], [5.8, 5.5, -1.0, -2.4]]);
  return (
    <Sc set="sea" seaK={0.2} cam={(t) => ({pos: path3(t, [[0, [-2, -0.6, 3.4]], [5.6, [2.5, -0.4, 3.0]]]), target: path3(t, [[0, [-5, -1, -2]], [5.6, [4, -1, -2]]]), fov: 42})}>
      {(t) => (
        <Snake spec={spec} spine={slither(path, t, {len: spec.len, speed: 2.4, amp: 0.28, wl: 1.1, rate: 9, n: 80})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 6)} glow={t > 2.9 ? '#46e6d0' : undefined} />
      )}
    </Sc>
  );
};

export const EaterHook: React.FC = () => {
  const prey = big(CORN, 2.4);
  const eater = big(EATER, 1.7);
  const pp = gp([[-2, -5, -0.5], [0, -3, -0.3], [1.5, 0.6, 0.4], [4, 3, 0.2]]);
  const ep = gp([[-2, -9, 0.6], [0, -6.4, 0.4], [1.4, -2.2, 0.35], [2.2, 0.2, 0.3], [4, 1.5, 0.25]]);
  return (
    <Sc set="dusk" flat={14} exposure={0.9} cam={(t) => ({pos: path3(t, [[0, [-2, 0.9, 4.6]], [3.2, [0, 0.8, 3.8]]]), target: path3(t, [[0, [-4, 0.2, 0]], [3.2, [0.3, 0.2, 0.2]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={prey} spine={gs(pp, t, prey, {speed: 2.4, amp: 0.14, rate: 14})} t={t} />
          <Snake spec={eater} spine={gs(ep, t, eater, {speed: 3.4, amp: 0.2, rate: 12})} t={t} mouth={t > 2.1 ? smooth((t - 2.1) / 0.4) : 0} tongue={0.8} />
        </>
      )}
    </Sc>
  );
};

export const RattleHook: React.FC = () => {
  const spec = big(RATTLE, 1.8);
  return (
    <Sc set="dusk" flat={14} exposure={0.95} cam={(t) => ({pos: path3(t, [[0, [2.5, 0.6, 4.6]], [4.1, [1.6, 0.9, 3.6]]]), target: [0, 0.35, 0], fov: 40, shake: 0.01})}>
      {(t) => (
        <>
          <Snake spec={spec} spine={coil(0, 0, {len: spec.len, R: 0.38, turns: 1.4, r: spec.r, headUp: 0.9, yaw: 0.4 + Math.sin(t * 1.2) * 0.1, t, tighten: 0.03, n: 100})} t={t} rattle={1} tongue={0.5 + 0.5 * Math.sin(t * 7)} mouth={0.1} headLift={0.2} />
          <Rings position={[0, 0.4, 0]} t={t} from={0.3} to={4} color="#ffe9a0" />
        </>
      )}
    </Sc>
  );
};

/** two snakes on the beach: male then female */
export const PairHook: React.FC = () => {
  const pm = gp([[-1, -2.6, 0.6], [0, -2.4, 0.6], [4, -0.9, 0.7], [10.9, -0.65, 0.75]]);
  const pf = gp([[-1, 2.6, 0.8], [0, 2.4, 0.8], [4, 0.9, 0.85], [10.9, 0.65, 0.85]]);
  return (
    <Sc set="beach" flat={8} cam={(t) => ({pos: path3(t, [[0, [0, 0.9, 4.8]], [4, [-0.8, 0.8, 4.4]], [6.5, [0.8, 0.7, 4.0]], [10.9, [0, 0.7, 4.2]]]), target: path3(t, [[0, [0, 0.2, 0.7]], [4, [-0.8, 0.2, 0.7]], [6.5, [0.8, 0.2, 0.8]], [10.9, [0, 0.25, 0.8]]]), fov: 40})}>
      {(t) => (
        <>
          <Snake spec={MALE} spine={gs(pm, t, MALE, {speed: 0.7, amp: 0.1, rate: 4})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} />
          <Snake spec={FEMALE} spine={gs(pf, t, FEMALE, {speed: 0.7, amp: 0.1, rate: 4})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5 + 1.5)} />
        </>
      )}
    </Sc>
  );
};
