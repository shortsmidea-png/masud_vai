import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {BeachSet, DuskSet, Egg, Flock, ForestSet, Mannequin, Raptor, Reeds, Rings} from './sets';
import {HeightMarker} from './S2Titan';
import {Cam} from '../lib/Cam';
import {Bird, DUCKLING, DUCK_F, DUCK_M, FANG_BILL, GIANT_WADDLER, PENGUIN, REEF_DIVER, SPUR_DUCK, STORM_SKIMMER, lerpSpec} from '../components/Bird';
import {V3, lerp, path1, path3, prog, rng, smooth} from '../lib/util';

const useT = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};

/** "This is not strange. Penguins did the same thing." local 0..12 */
export const Penguins: React.FC = () => {
  const t = useT();
  const P = useMemo(() => {
    const r = rng(8);
    return Array.from({length: 7}).map((_, i) => ({x: -2.6 + i * 0.9 + (r() - 0.5) * 0.4, z: (r() - 0.5) * 1.8, ph: r() * 6, rot: -0.6 + (r() - 0.5) * 1.2}));
  }, []);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={10} beachZ={-6} />
      {P.map((p, i) => (
        <Bird key={i} spec={PENGUIN} position={[p.x + Math.sin(t * 0.3 + p.ph) * 0.3, 0, p.z]} rotation={[0, p.rot + Math.sin(t * 0.4 + p.ph) * 0.4, 0]} pose={{t: t + p.ph, bodyPitch: -1.25, walk: 0.35, walkRate: 1.3, flap: 0.35, flapRate: 0.9, headPitch: -0.3 + 0.2 * Math.sin(t + p.ph)}} />
      ))}
      <Cam t={t} pos={path3(t, [[0, [-2.5, 0.7, 4.8]], [12, [2.5, 0.9, 4.4]]])} target={[0, 0.35, 0]} fov={42} />
    </Stage>
  );
};

/** Duck turns into a giant on the quiet forest floor. local 0..18.9 */
export const ForestMorph: React.FC = () => {
  const t = useT();
  const k = smooth(t / 17);
  const sp = lerpSpec(DUCK_F, GIANT_WADDLER, k);
  return (
    <Stage exposure={1.0}>
      <ForestSet flat={7} seed={5} />
      <Bird spec={sp} position={[0, 0, 0]} rotation={[0, -0.25, 0]} pose={{t, headPitch: 0.4 * Math.sin(t * 0.8) + 0.3, bob: Math.sin(t * 1.6) * 0.01 * (1 + k), walk: 0}} />
      {[[-1.6, 1.0, 0.6], [1.5, 1.6, -0.5], [-2.4, -0.8, 2.0]].map(([x, z, r], i) => (
        <Bird key={i} spec={i % 2 ? DUCK_M : DUCK_F} position={[x, 0, z]} rotation={[0, r, 0]} pose={{t: t + i, headPitch: 0.5 + 0.4 * Math.sin(t * 5 + i * 2), walk: 0}} />
      ))}
      <Cam t={t} pos={path3(t, [[0, [2.4, 0.5, 3.0]], [9, [4.4, 1.1, 6.6]], [18.9, [5.2, 1.5, 8.6]]])} target={[0, lerp(0.2, 1.0, k), 0]} fov={42} />
    </Stage>
  );
};

/** The Giant Waddler, a man for scale, the demon duck. local 0..17.8 */
export const WaddlerFull: React.FC = () => {
  const t = useT();
  const tryFly = prog(t, 7.2, 7.6) * (1 - prog(t, 8.8, 9.2));
  const duckIn = prog(t, 14.8, 17.0);
  return (
    <Stage exposure={1.0}>
      <ForestSet flat={7} seed={5} />
      <Bird spec={GIANT_WADDLER} position={[0, 0, 0]} rotation={[0, -0.25, 0]} pose={{t, headPitch: 0.15 * Math.sin(t * 0.8), neckExtra: Math.sin(t * 0.6) * 0.05, flap: tryFly, flapRate: 5, bob: Math.sin(t * 1.6) * 0.012, walk: 0}} />
      {t > 2.2 && <Mannequin position={[-1.9, 0, 0.5]} rotY={0.4} />}
      <HeightMarker position={[-1.3, 0, -1.0]} h={2} show={prog(t, 2.4, 3.4)} label="2 m" />
      {duckIn > 0 && <Bird spec={DUCK_F} position={[lerp(3.6, 1.7, duckIn), 0, 1.2]} rotation={[0, Math.PI + 0.3, 0]} pose={{t, walk: duckIn < 1 ? 0.7 : 0, walkRate: 2, headPitch: duckIn >= 1 ? 0.5 + 0.4 * Math.sin(t * 5) : 0}} />}
      <Cam t={t} pos={path3(t, [[0, [4.2, 1.2, 7.4]], [6, [3.0, 1.4, 6.4]], [11, [0.5, 1.6, 5.6]], [17.8, [3.6, 1.0, 6.6]]])} target={[0, 1.05, 0]} fov={42} />
    </Stage>
  );
};

/** Every bird alive today is a dinosaur. local 0..10.8 */
export const Dino: React.FC = () => {
  const t = useT();
  const rx = -6.5 + 13 * (t / 10.8);
  const dIn = prog(t, 5.2, 6.4);
  const strike = prog(t, 8.6, 9.2) * (1 - prog(t, 9.8, 10.4));
  return (
    <Stage exposure={0.85}>
      <BeachSet t={t} dusk flat={12} beachZ={-10} />
      <Raptor position={[rx, 0, 0]} t={t} />
      {dIn > 0 && (
        <Bird spec={DUCK_F} scale={1.6} position={[rx + 2.4 - (1 - dIn) * 1.2, 0, 0.35]} pose={{t, walk: 0.8, walkRate: 2.4, headPitch: -0.05 - strike * 0.4, neckExtra: strike * 0.5, beakOpen: strike}} />
      )}
      <Cam t={t} pos={path3(t, [[0, [rx - 1, 0.9, 6.4]], [5, [rx, 0.9, 6.0]], [10.8, [rx + 1.4, 0.7, 3.6]]])} target={[rx + 0.6, 0.75, 0]} fov={40} />
    </Stage>
  );
};

/** Soft, slow chicks: the island is full of them. local 0..10 */
export const Chicks: React.FC = () => {
  const t = useT();
  const kids = useMemo(() => {
    const r = rng(15);
    return Array.from({length: 16}).map((_, i) => ({x: (r() - 0.5) * 4.6, z: (r() - 0.3) * 2.6, ph: r() * 6, rot: r() * 6.28, tan: i % 2 === 0}));
  }, []);
  const dark = {...DUCKLING, color: '#2a3a4a', neckColor: '#2a3a4a', wingColor: '#22303c', tailColor: '#22303c'};
  const tan = {...DUCKLING, color: '#bd9a62', neckColor: '#bd9a62', wingColor: '#a98650', tailColor: '#a98650', bodyLen: 0.2, bodyH: 0.13, legLen: 0.045};
  const hx = 11 - 6 * prog(t, 5.5, 10);
  return (
    <Stage exposure={0.9}>
      <BeachSet t={t} dusk flat={10} beachZ={-8} />
      {kids.map((k, i) => (
        <Bird key={i} spec={k.tan ? tan : dark} scale={1.35} position={[k.x + Math.sin(t * 0.4 + k.ph) * 0.2, 0, k.z]} rotation={[0, k.rot + Math.sin(t * 0.3 + k.ph) * 0.5, 0]} pose={{t: t + k.ph, headPitch: 0.5 + 0.4 * Math.sin(t * 4 + k.ph), walk: 0}} />
      ))}
      {t > 5.5 && <Bird spec={FANG_BILL} position={[hx, 0, -0.4]} rotation={[0, Math.PI, 0]} pose={{t, walk: 0.6, walkRate: 1.6, headPitch: 0.1, neckExtra: 0.2}} />}
      <Cam t={t} pos={path3(t, [[0, [-3, 0.7, 5]], [5, [0, 1.0, 5.6]], [10, [2.4, 0.9, 5]]])} target={[0.4, 0.15, 0]} fov={42} />
    </Stage>
  );
};

/** Some ducks start to steal eggs, then chicks. local 0..8.7 */
export const Steal: React.FC = () => {
  const t = useT();
  const thiefSpec = lerpSpec(DUCK_F, FANG_BILL, prog(t, 0, 8.7) * 0.5);
  const goX = prog(t, 0.2, 1.7);
  const lunge = prog(t, 1.5, 1.9) * (1 - prog(t, 2.0, 2.4));
  const leave = prog(t, 2.6, 3.4);
  const chase = prog(t, 3.6, 6.0);
  const holdEgg = t > 1.9 && t < 3.6;
  const holdChick = t > 4.6;
  const thiefX = t < 2.6 ? lerp(5, 0.5, goX) : t < 3.6 ? lerp(0.5, 1.4, leave) : lerp(1.4, -1.6, chase);
  const thiefZ = t < 3.6 ? 0.1 : lerp(0.1, 0.7, chase);
  const heading = t < 2.6 ? Math.PI : t < 3.6 ? Math.PI : Math.PI + 0.1;
  return (
    <Stage exposure={0.9}>
      <BeachSet t={t} dusk flat={10} beachZ={-8} />
      <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.2, 0.045, 10, 28]} />
        <meshStandardMaterial color="#8a6a3a" roughness={1} />
      </mesh>
      {[[0.1, 0.045, 0], [0.04, 0.045, 0.09], [-0.08, 0.045, 0.05], [-0.09, 0.045, -0.06], [0.02, 0.045, -0.1], [0.06, 0.09, 0.0]].map((p, i) => (
        <React.Fragment key={i}>{!(i === 0 && t > 2.0) && !(i === 1 && t > 2.1) && <Egg position={p as V3} s={1.6} />}</React.Fragment>
      ))}
      {[[-1.1, 0.5], [-1.5, 0.1], [-0.8, 0.9]].map(([x, z], i) => {
        const run = prog(t, 3.0 + i * 0.4, 5.0 + i * 0.4);
        return <Bird key={i} spec={DUCKLING} scale={1.4} position={[x - run * 2.2, 0, z + run * 0.5]} rotation={[0, run > 0 ? Math.PI : 0.6, 0]} pose={{t: t + i, walk: run > 0 && run < 1 ? 1 : 0, walkRate: 7, flap: run > 0 && run < 1 ? 1 : 0, flapRate: 9, headPitch: 0.3 * Math.sin(t * 3 + i)}} />;
      })}
      <Bird
        spec={thiefSpec}
        position={[thiefX, 0, thiefZ]}
        rotation={[0, heading, 0]}
        pose={{t, walk: (goX > 0 && goX < 1) || (leave > 0 && leave < 1) || (chase > 0 && chase < 1) ? 0.9 : 0, walkRate: 3, neckExtra: lunge * 0.8, headPitch: lunge * 0.5, beakOpen: lunge}}
        beakItem={holdChick ? <mesh scale={0.045}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#f2d04a" roughness={0.9} /></mesh> : holdEgg ? <Egg position={[0, 0, 0]} s={1.2} /> : undefined}
      />
      <Cam t={t} pos={path3(t, [[0, [2.4, 0.6, 2.6]], [3, [1.0, 0.55, 1.7]], [8.7, [0.2, 0.7, 2.6]]])} target={[0.1, 0.12, 0.1]} fov={40} />
    </Stage>
  );
};

/** Bill hooks, edges turn to a saw, neck thickens, eyes move forward. local 0..8.6 */
export const BillMorph: React.FC = () => {
  const t = useT();
  const k = prog(t, 0.3, 7.6);
  const sp = lerpSpec(DUCK_F, FANG_BILL, k);
  return (
    <Stage exposure={0.9}>
      <BeachSet t={t} dusk flat={8} beachZ={-7} />
      <Bird spec={sp} position={[0, 0, 0]} rotation={[0, -0.25, 0]} pose={{t, headPitch: 0.12 * Math.sin(t * 0.9), beakOpen: 0.12 + 0.1 * Math.sin(t * 1.3), bob: Math.sin(t * 1.5) * 0.004}} />
      <Cam t={t} pos={path3(t, [[0, [0.5, 0.45, 1.6]], [4.5, [0.5, 0.4, 1.1]], [8.6, [0.55, 0.36, 0.95]]])} target={[0.2, 0.28, 0]} fov={38} />
    </Stage>
  );
};

const Fish: React.FC<{position: V3; rot?: V3}> = ({position, rot = [0, 0, 0]}) => (
  <mesh position={position} rotation={rot} scale={[0.1, 0.028, 0.02]} castShadow>
    <sphereGeometry args={[1, 16, 10]} />
    <meshStandardMaterial color="#c9d3d8" roughness={0.25} metalness={0.5} />
  </mesh>
);

/** Waits in the reeds, strikes fast. local 0..14.6 */
export const FangMeet: React.FC = () => {
  const t = useT();
  const strike = prog(t, 2.9, 3.3) * (1 - prog(t, 3.5, 4.1));
  const caught = t > 3.4;
  const jumpU = (t - 2.7) / 0.9;
  const fishY = jumpU > 0 && jumpU < 1 ? 0.05 + Math.sin(Math.PI * jumpU) * 0.35 : 0;
  const Z = -3.0;
  return (
    <Stage exposure={0.9}>
      <BeachSet t={t} dusk flat={8} beachZ={-3.2} />
      <Reeds position={[-1.4, 0, Z + 0.2]} n={70} spread={1.1} seed={4} t={t} />
      <Reeds position={[1.9, 0, Z - 0.3]} n={60} spread={1.0} seed={8} t={t} />
      <Reeds position={[0.2, 0, Z - 1.6]} n={50} spread={1.6} seed={12} t={t} />
      {!caught && jumpU > 0 && jumpU < 1 && <Fish position={[0.95, fishY, Z - 0.2]} rot={[0, 0, Math.PI * jumpU * 0.8]} />}
      <Bird
        spec={FANG_BILL}
        position={[0, 0, Z]}
        rotation={[0, -0.1, 0]}
        pose={{t, headPitch: 0.1 + 0.08 * Math.sin(t * 2), neckExtra: -0.15 + strike * 0.9 + (caught ? 0.0 : 0), beakOpen: strike, bodyPitch: strike * 0.2, bob: Math.sin(t) * 0.002}}
        beakItem={caught ? <Fish position={[0.05, -0.02, 0]} rot={[0, 0, 1.2]} /> : undefined}
      />
      <Cam
        t={t}
        {...(() => ({
          pos: path3(t, [[0, [2.6, 0.7, 2.2]], [3, [1.2, 0.5, 0.2]], [4.4, [1.1, 0.5, 0.6]], [6.2, [0.9, 0.42, -1.3]], [9, [0.8, 0.4, -1.3]], [14.6, [1.6, 0.6, 0.4]]]),
          target: path3(t, [[0, [0.3, 0.3, Z]], [5, [0.4, 0.33, Z]], [14.6, [0.3, 0.3, Z]]]),
        }))()}
        fov={40}
      />
    </Stage>
  );
};

/** "Now the island has a predator." The ducks scatter. local 0..12.6 */
export const Danger: React.FC = () => {
  const t = useT();
  const ducks = useMemo(() => {
    const r = rng(77);
    return Array.from({length: 14}).map(() => ({x: -1 + (r() - 0.5) * 4, z: 1.2 + (r() - 0.5) * 2.4, ph: r() * 6, male: r() > 0.5}));
  }, []);
  const fx = path1(t, [[0, 9], [2.4, 3.6], [12.6, -2.2]]);
  const pulse = 0.65 + 0.35 * Math.sin(t * 6);
  return (
    <Stage exposure={0.8}>
      <BeachSet t={t} dusk flat={12} beachZ={-10} />
      <pointLight position={[fx - 0.2, 0.6, 0.2]} intensity={5 * pulse} distance={5} color="#ff2a1a" />
      {ducks.map((d, i) => {
        const flee = prog(t, 1.5 + (i % 4) * 0.15, 4.0 + (i % 4) * 0.15);
        const run = flee > 0 && flee < 1;
        return (
          <Bird
            key={i}
            spec={d.male ? DUCK_M : DUCK_F}
            position={[d.x - flee * 6.5, 0, d.z + flee * (i % 2 ? 1.2 : -0.6)]}
            rotation={[0, flee > 0 ? Math.PI + (i % 2 ? 0.2 : -0.2) : d.ph, 0]}
            pose={{t: t + d.ph, walk: run ? 1 : 0, walkRate: 5, flap: run ? 1 : 0, flapRate: 9, headPitch: flee > 0 ? -0.1 : 0.5 + 0.4 * Math.sin(t * 5 + d.ph), beakOpen: run ? 0.7 : 0}}
          />
        );
      })}
      <Bird spec={FANG_BILL} position={[fx, 0, 0.2]} rotation={[0, Math.PI, 0]} pose={{t, walk: t > 0.5 ? 0.8 : 0, walkRate: 2, neckExtra: 0.3, headPitch: 0.1}} />
      <Cam t={t} pos={path3(t, [[0, [4.5, 0.9, 5.4]], [3, [2.0, 0.9, 4.4]], [8, [-0.5, 1.1, 5.2]], [12.6, [-2.5, 1.6, 6.6]]])} target={[path1(t, [[0, 2], [12.6, -2.4]]), 0.3, 0.6]} fov={42} />
    </Stage>
  );
};

/** Open ground: wings grow a spur, voices grow loud. local 0..10.5 */
export const SpurMorph: React.FC = () => {
  const t = useT();
  const k = prog(t, 0.8, 8.6);
  const sp = lerpSpec(DUCK_F, SPUR_DUCK, k);
  const spread = prog(t, 5.2, 5.8) * (1 - prog(t, 8.0, 8.4));
  const scream = prog(t, 8.3, 8.6);
  return (
    <Stage exposure={0.95}>
      <DuskSet flat={14} seed={4} />
      <Bird
        spec={sp}
        position={[0, 0, 0]}
        rotation={[0, 0, 0]}
        pose={{t, flap: spread, flapRate: 1.4, headPitch: 0.1 * Math.sin(t) - scream * 0.4, beakOpen: scream * (0.7 + 0.3 * Math.sin(t * 25)), neckExtra: scream * 0.35, bodyPitch: -scream * 0.1}}
      />
      <Rings position={[0.45, 0.4, 0]} t={t} from={8.3} to={10.4} />
      <Flock t={t} n={10} seed={9} radius={5} center={[-2, -1.5]} specM={DUCK_M} specF={DUCK_F} />
      <Cam t={t} pos={path3(t, [[0, [1.6, 0.8, 4.2]], [4.4, [1.2, 0.8, 3.0]], [5.6, [0.3, 0.6, 1.4]], [8.2, [0.1, 0.6, 1.5]], [9.0, [1.6, 0.7, 3.0]]])} target={path3(t, [[0, [0.1, 0.3, 0]], [5.6, [0, 0.35, 0]], [9.0, [0.2, 0.35, 0]]])} fov={40} />
    </Stage>
  );
};

/** All five, side by side. local 0..22.1 */
export const Lineup: React.FC = () => {
  const t = useT();
  const xs = [-6.2, -3.2, 0.4, 3.6, 6.4];
  const scream = prog(t, 8.2, 8.6) * (1 - prog(t, 10.0, 10.4));
  const camX = path1(t, [[0, -6.2], [1.6, -6.2], [2.6, -3.2], [4.0, -3.2], [4.6, 0.4], [6.0, 0.4], [6.4, 3.6], [7.6, 3.6], [8.0, 6.4], [9.6, 6.4], [11.4, 0.4], [22.1, 0.9]]);
  const wide = prog(t, 9.8, 11.6);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} flat={18} beachZ={-9} />
      <Bird spec={REEF_DIVER} position={[xs[0], 0, 0]} rotation={[0, -0.5, 0]} pose={{t, bodyPitch: -0.95, flap: 0.3, flapRate: 0.9, headPitch: -0.1 + 0.1 * Math.sin(t)}} />
      <Bird spec={STORM_SKIMMER} position={[xs[1], 2.0 + Math.sin(t * 0.8) * 0.15, 0]} rotation={[0, -0.3, 0]} pose={{t, flap: 1, flapRate: 0.7, legTrail: 1.2}} />
      <Bird spec={GIANT_WADDLER} position={[xs[2], 0, 0]} rotation={[0, -0.5, 0]} pose={{t, headPitch: 0.2 * Math.sin(t * 0.7), bob: Math.sin(t * 1.5) * 0.01}} />
      <Bird spec={FANG_BILL} position={[xs[3], 0, 0]} rotation={[0, -0.5, 0]} pose={{t, neckExtra: 0.3 + 0.1 * Math.sin(t * 1.2), headPitch: 0.1, beakOpen: 0.15 + 0.1 * Math.sin(t * 2)}} />
      <Bird spec={SPUR_DUCK} position={[xs[4], 0, 0]} rotation={[0, -0.5, 0]} pose={{t, flap: scream > 0.5 ? 1 : 0, flapRate: 6, beakOpen: scream * (0.7 + 0.3 * Math.sin(t * 24)), headPitch: -scream * 0.4, neckExtra: scream * 0.3}} />
      <Rings position={[xs[4] + 0.4, 0.45, 0]} t={t} from={8.2} to={10.2} rotY={-0.5} />
      <Cam
        t={t}
        pos={[camX + lerp(0.8, 0, wide), lerp(0.9, 4.5, wide) + (camX === xs[2] || Math.abs(camX - xs[2]) < 0.1 ? 0.6 : 0), lerp(5.2, 17, wide)]}
        target={[camX, lerp(0.7, 1.0, wide), 0]}
        fov={42}
      />
    </Stage>
  );
};

/** "two ducks in a broken crate" — back at the start. local 0..6.3 */
export const CrateEnd: React.FC = () => {
  const t = useT();
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} crate flat={6} />
      <Bird spec={DUCK_F} position={[-0.42, 0, 0.25]} rotation={[0, -0.1, 0]} pose={{t, headPitch: 0.4 + 0.3 * Math.sin(t * 5)}} />
      <Bird spec={DUCK_M} position={[0.45, 0, 0.25]} rotation={[0, Math.PI + 0.1, 0]} pose={{t, headPitch: Math.sin(t * 1.7) * 0.08}} />
      <Cam t={t} pos={path3(t, [[0, [0.3, 0.8, 2.6]], [6.3, [1.2, 1.0, 4.4]]])} target={[0, 0.3, -0.3]} fov={40} />
    </Stage>
  );
};
