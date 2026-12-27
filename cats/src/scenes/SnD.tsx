import React from 'react';
import {Sc, gs, gp, p3, Beast, Bus, FishSchool, Swarm} from '../lib/sc';
import {Snake, CORN, SKY, TITAN, REEF, big, lerpSnake} from '../components/Snake';
import {rest, slither, coil, ramp, makePath} from '../lib/snakeMove';
import {path3, V3, smooth, lerp, prog, clamp} from '../lib/util';
import {PalmTree, Rock} from '../components/Env';
import {Sign} from './sets';
import {MALE, FEMALE} from './SnA';

/** corn snake enters the sea and turns into the Reef Swimmer (19s) */
export const ReefMorph: React.FC = () => {
  const path = p3([[-3, -1.5, 0, 3.4], [2, -0.6, 0, 1.2], [6, 0.2, 0, -1.4], [9, 0.5, 0, -3.2], [11.5, 0.7, -0.08, -4.6], [19, 1.8, -0.1, -9]]);
  return (
    <Sc set="beach" flat={8} cam={(t) => ({pos: path3(t, [[0, [-3, 1.2, 6.4]], [6, [-2, 0.9, 3.2]], [9, [-2, 1.0, -0.6]], [12, [-1.6, 0.8, -2.0]], [19, [0, 1.6, -6]]]), target: path3(t, [[0, [-1.5, 0.2, 2.8]], [6, [-0.2, 0.2, 0.3]], [9, [0.5, 0, -3.2]], [12, [0.7, -0.1, -4.6]], [19, [1.8, -0.1, -9]]]), fov: 40})}>
      {(t) => {
        const k = ramp(t, 2, 15);
        const sp = lerpSnake(big(CORN, 1.8), big(REEF, 1.8), k);
        return <Snake spec={sp} spine={slither(path, t, {len: sp.len, speed: 1.3, y0: sp.r * 0.95, amp: sp.len * 0.05, wl: sp.len * 0.3, rate: 7, n: 80})} t={t} paddle={k} tongue={0.5 + 0.5 * Math.sin(t * 5)} />;
      }}
    </Sc>
  );
};

/** Reef Swimmer hunts and dives (25.4s) */
export const ReefHunt: React.FC = () => {
  const spec = big(REEF, 2.0);
  const path = p3([[-3, -8, -0.4, -2], [3, -3, -1.0, -2.4], [8, 2, -2.4, -2.0], [12, 5, -4.6, -2.6], [16, 7, -6.2, -3], [20, 12, -7.4, -2.6], [25.4, 17, -7.2, -2.2]]);
  return (
    <Sc set="sea" seaK={0.1} floorY={-9} cam={(t) => ({pos: path3(t, [[0, [-4, -0.2, 5]], [12, [4, -3.8, 5]], [25.4, [14, -6.4, 4.6]]]), target: path3(t, [[0, [-6, -0.6, -2]], [12, [4, -3.0, -2.4]], [25.4, [16, -7, -2.2]]]), fov: 42})}>
      {(t) => (
        <>
          <ColorFog t={t} />
          <FishSchool t={t} floorY={-9} center={[2.5 + t * 0.2, -2.8, -3]} n={36} />
          <Snake spec={spec} spine={slither(path, t, {len: spec.len, speed: 1.8, amp: 0.26, wl: 1.2, rate: 8, n: 90})} t={t} tongue={0.4 + 0.4 * Math.sin(t * 6)} mouth={t > 5.2 && t < 6.1 ? 1 : 0} glow={t > 9 && t < 14 ? '#46e6d0' : undefined} />
        </>
      )}
    </Sc>
  );
};
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
const ColorFog: React.FC<{t: number}> = ({t}) => {
  const scene = useThree((s) => s.scene);
  const k = smooth(t / 25);
  const c = new THREE.Color('#2f9fd2').lerp(new THREE.Color('#03182a'), 0.15 + 0.7 * k);
  scene.background = c;
  scene.fog = new THREE.FogExp2(c.getHex(), lerp(0.05, 0.1, k));
  return null;
};

/** climbing up a tree, ribs spread, belly flattens (25.8s) */
export const SkyMorph: React.FC = () => {
  const keys: [number, number, number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const a = u * 3 * Math.PI * 2;
    keys.push([u * 17, Math.cos(a) * 0.55, 0.2 + u * 6.6, Math.sin(a) * 0.55 - 0.2]);
  }
  keys.push([19, 0.0, 7.0, -0.3]);
  keys.push([25.8, 0.2, 7.2, -0.3]);
  const path = makePath(keys);
  return (
    <Sc set="forest" flat={7} seed={3} cam={(t) => ({pos: path3(t, [[0, [1.8, 1.4, 3.2]], [10, [2.0, 3.8, 3.2]], [20, [2.0, 6.6, 3.2]]]), target: path3(t, [[0, [0, 0.9, -0.2]], [10, [0, 3.6, -0.2]], [20, [0, 6.8, -0.3]]]), fov: 44})}>
      {(t) => {
        const k = ramp(t, 2, 16);
        const sp = lerpSnake(big(CORN, 1.6), big(SKY, 1.6), k);
        const spine = slither(path, t, {len: sp.len, speed: 0.55, y0: 0, amp: 0.02, wl: 0.4, rate: 5, n: 80}).map((p) => {
          return [p[0], p[1], p[2]] as V3;
        });
        return (
          <>
            <mesh position={[0, 5, -0.2]} castShadow>
              <cylinderGeometry args={[0.28, 0.4, 10, 14]} />
              <meshStandardMaterial color="#5a4330" roughness={1} />
            </mesh>
            <Snake spec={sp} spine={spine} t={t} flat={ramp(t, 10, 18) * 0.6} tongue={0.5 + 0.5 * Math.sin(t * 5)} />
          </>
        );
      }}
    </Sc>
  );
};

/** long glide (21.6s) */
export const SkyGlide: React.FC = () => {
  const spec = big(SKY, 3.4);
  const path = p3([[-1.2, -36, 9.2, -1], [0, -33, 9.0, -1], [2, -26, 7.6, -0.6], [8, -4, 4.6, 0.2], [14, 18, 2.6, 0.4], [19, 40, 1.2, 0.6], [22, 50, 1.0, 0.6]]);
  return (
    <Sc set="forest" flat={34} seed={3} cam={(t) => ({pos: path3(t, [[0, [-30, 4.0, 9]], [8, [-5, 4.0, 9]], [14, [20, 3.4, 9]], [21.6, [40, 3.0, 9]]]), target: path3(t, [[0, [-32, 8, -1]], [8, [-3, 4.5, 0]], [14, [20, 2.6, 0.4]], [21.6, [44, 1.2, 0.6]]]), fov: 42})}>
      {(t) => (
        <Snake spec={spec} spine={slither(path, t, {len: spec.len, speed: 4.2, amp: 0.55, wl: 1.5, rate: 13, n: 80})} t={t} flat={ramp(t, 0.8, 2.0)} tongue={0.5 + 0.5 * Math.sin(t * 8)} />
      )}
    </Sc>
  );
};

/** drifting logs bring pigs and deer; the snakes grow (21.8s) */
export const Grow: React.FC = () => {
  const path = gp([[-3, -6, 2.2], [6, 0.8, 1.6], [21.8, 4, 2.4]]);
  return (
    <Sc set="beach" flat={16} cam={(t) => ({pos: path3(t, [[0, [-1, 1.6, 7]], [10, [-2, 3.4, 11]], [21.8, [-4, 6.5, 19]]]), target: path3(t, [[0, [-1, 0.5, 1]], [10, [1, 1, 1]], [21.8, [1, 1.6, 0.5]]]), fov: 42})}>
      {(t) => {
        const k = ramp(t, 4, 18);
        const sp = lerpSnake(big(CORN, 1.8), TITAN, k);
        return (
          <>
            <Beast position={[5, 0, -0.5]} rotY={-2.0} s={1.2} kind="pig" t={t} walk={t > 5 ? 0.6 : 0} />
            <Beast position={[7.5, 0, -1.5]} rotY={-1.5} s={1.6} kind="deer" t={t} />
            <Snake spec={sp} spine={gs(path, t, sp, {speed: 0.8 + k * 2, amp: sp.len * 0.05, rate: 4, n: 100})} t={t} tongue={0.4 + 0.4 * Math.sin(t * 5)} />
          </>
        );
      }}
    </Sc>
  );
};

/** 12 m and one tonne: next to the bus (7s) */
export const TitanBus: React.FC = () => {
  const path = gp([[0, 5.2, 1.6], [7, -4, 1.7]]);
  return (
    <Sc set="forest" flat={14} cam={(t) => ({pos: path3(t, [[0, [-4, 4.4, 14]], [7, [3, 3.4, 12]]]), target: [0, 1.0, 0], fov: 44})}>
      {(t) => (
        <>
          <Bus position={[0, 0, -2.2]} />
          <Snake spec={TITAN} spine={gs(path, t, TITAN, {speed: 2.2, amp: 0.45, wl: 3.4, rate: 2.4, n: 110})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 4)} />
          <Sign text="12 METRES" position={[-5, 4.4, 1.5]} w={3.2} color="#ffb31a" bg="#1c2b36" />
          {t > 3.2 && <Sign text="1 TONNE" position={[5.5, 4.4, 1.5]} w={3.0} color="#ffffff" bg="#8a1c1c" />}
        </>
      )}
    </Sc>
  );
};

/** constrictor coils tighter around a pig (10.3s) */
export const Squeeze: React.FC = () => {
  const spec = TITAN;
  return (
    <Sc set="forest" flat={12} seed={4} cam={(t) => ({pos: path3(t, [[0, [7, 3.6, 9.5]], [10.3, [5, 2.8, 7.5]]]), target: [0, 1.0, 0], fov: 44})}>
      {(t) => {
        const tight = prog(t, 2, 8);
        const R = lerp(2.2, 1.15, tight);
        const lift = 1 - prog(t, 8.4, 10);
        return (
          <>
            <Beast position={[0, 0, 0]} rotY={0.4} s={2.4} kind="pig" t={t} walk={0} />
            <Snake spec={spec} spine={coil(0, 0, {len: spec.len, n: 110, R, turns: 2.2, r: spec.r, headUp: 0.12, yaw: 0.6 + t * 0.12, t, headDir: [0.7, 0.3]})} t={t} tongue={0.5 + 0.5 * Math.sin(t * 5)} headLift={0.25} />
          </>
        );
      }}
    </Sc>
  );
};

/** pigs avoid the long dark patches by the river (15.3s) */
export const RiverPatches: React.FC = () => {
  const path = gp([[0, -12, -1.6], [7, -1.0, -1.6], [15.3, 0.2, -1.6]]);
  return (
    <Sc set="forest" flat={14} seed={9} cam={(t) => ({pos: path3(t, [[0, [3, 3.2, 10]], [15.3, [0, 4.6, 9]]]), target: [-1, 0.5, -0.8], fov: 46})}>
      {(t) => (
        <>
          <mesh position={[0, 0.02, -6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[40, 3.2]} />
            <meshStandardMaterial color="#2f7fa8" roughness={0.1} transparent opacity={0.9} />
          </mesh>
          <Snake spec={TITAN} spine={gs(path, t, TITAN, {speed: 1.0, amp: 0.3, wl: 4, rate: 0.3, n: 110})} t={t} />
          {[-1, 0, 1].map((i) => (
            <Beast key={i} position={[(t < 6 ? 9 - t * 1.0 : 3 + (t - 6) * 0.8) + i * 2.2, 0, 2.6 + i * 0.5]} rotY={t < 6 ? Math.PI : 0.2} s={1.0} kind={i === 0 ? 'deer' : 'pig'} t={t} walk={0.6} />
          ))}
        </>
      )}
    </Sc>
  );
};

/** three kingdoms: sea, sky, ground (12.5s) */
export const Kingdoms: React.FC = () => {
  const gl = p3([[-1, -9, 7.0, -3.5], [3, -4, 6.0, -3.4], [8, 4, 4.0, -3.2], [14, 11, 2.0, -3.0]]);
  const sw = p3([[-1, -5, -0.1, -7], [14, 5, -0.1, -8]]);
  const ti = gp([[-1, 8, 1.8], [14, -2, 2.4]]);
  const g = big(SKY, 2.0);
  const r = big(REEF, 3.0);
  return (
    <Sc set="beach" flat={12} cam={(t) => ({pos: path3(t, [[0, [0, 2.6, 11]], [12.5, [-1, 3.0, 9.5]]]), target: [0, 1.6, -3], fov: 50})}>
      {(t) => (
        <>
          <Snake spec={r} spine={slither(sw, t, {len: r.len, speed: 1.1, amp: 0.25, wl: 1.0, rate: 7, n: 80})} t={t} paddle={1} />
          <Snake spec={g} spine={slither(gl, t, {len: g.len, speed: 3, amp: 0.5, wl: 1.5, rate: 12, n: 80})} t={t} flat={1} />
          <Snake spec={big(TITAN, 0.6)} spine={gs(ti, t, big(TITAN, 0.6), {speed: 1.2, amp: 0.3, wl: 2, rate: 3, n: 100})} t={t} />
        </>
      )}
    </Sc>
  );
};
