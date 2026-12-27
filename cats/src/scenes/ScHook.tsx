import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {BeachSet, DuskSet, Rings} from './sets';
import {Cam} from '../lib/Cam';
import {Bird, DUCKLING, DUCK_F, DUCK_M, FANG_BILL, SPUR_DUCK} from '../components/Bird';
import {V3, path3, prog} from '../lib/util';

/** "hunts its own cousins": the dark tension beat. local = 3.3 s */
export const FangChase: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chickX = -0.5 + 1.4 * t;
  const hunterX = -3.0 + 1.8 * t;
  const lunge = prog(t, 1.5, 2.2) * (1 - prog(t, 2.7, 3.2));
  const camX = (chickX + hunterX) / 2 + 0.3;
  return (
    <Stage exposure={0.85}>
      <DuskSet flat={16} />
      <Bird spec={DUCKLING} scale={1.5} position={[chickX, 0, 0.25]} pose={{t, walk: 1, walkRate: 7, flap: 1, flapRate: 9, headPitch: -0.2}} />
      <Bird spec={DUCK_F} position={[chickX - 0.9 + 0.3 * t, 0, -0.5]} pose={{t, walk: 1, walkRate: 6, flap: 1, flapRate: 8, headPitch: -0.2}} />
      <Bird
        spec={FANG_BILL}
        position={[hunterX, 0, 0]}
        pose={{t, walk: 1, walkRate: 2.6, neckExtra: 0.25 + lunge * 0.7, headPitch: 0.15 + lunge * 0.25, beakOpen: lunge, bodyPitch: 0.18 + lunge * 0.15}}
      />
      <Cam t={t} pos={[camX + 0.6, 0.55, 3.2]} target={[camX, 0.25, 0]} fov={40} />
    </Stage>
  );
};

/**
 * A spur duck screams a warning, then the whole flock charges the hunter.
 * Events are in "story time" tau = t0 + t*rate, so the same shot plays short in the hook and long at the end.
 */
export const SpurCharge: React.FC<{t0?: number; rate?: number}> = ({t0 = 0, rate = 1}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tau = t0 + (frame / fps) * rate;
  const scream = prog(tau, 1.8, 2.1) * (1 - prog(tau, 3.2, 3.5));
  const hunterX = tau < 4.8 ? 8 - 4.9 * prog(tau, 0, 2.2) : 3.1 + 9 * prog(tau, 4.8, 7.2);
  const flinch = prog(tau, 4.2, 4.5) * (1 - prog(tau, 4.6, 5.0));
  const hit = prog(tau, 4.1, 4.3) * (1 - prog(tau, 4.5, 4.9));
  const flockRun = prog(tau, 3.0, 4.2);
  const camX = path3(tau, [[0, [1.6, 0, 0]], [3, [1.6, 0, 0]], [4.4, [2.0, 0, 0]], [7, [4.5, 0, 0]]])[0];
  return (
    <Stage exposure={0.95}>
      <DuskSet flat={16} seed={4} />
      <pointLight position={[3.0, 0.6, 0.6]} intensity={hit * 3} distance={2.5} color="#ffe9a8" />
      {/* the one who screams */}
      <Bird
        spec={SPUR_DUCK}
        position={[0.2, 0, 0]}
        pose={{t: tau, beakOpen: scream * (0.7 + 0.3 * Math.sin(tau * 24)), neckExtra: scream * 0.35, headPitch: -scream * 0.45, flap: scream > 0.5 ? 1 : 0, flapRate: 6, bodyPitch: -scream * 0.12}}
      />
      <Rings position={[0.55, 0.38, 0]} t={tau} from={1.8} to={3.2} />
      {/* the flock */}
      {Array.from({length: 11}).map((_, i) => {
        const z = ((i % 4) - 1.5) * 0.45 + (i > 7 ? 0.3 : 0);
        const x = -9 - (i % 5) * 0.55 + (-9 + 8.6 + (i % 3) * 0.6 - -9 - (i % 5) * 0.55) * flockRun;
        return (
          <Bird
            key={i}
            spec={SPUR_DUCK}
            position={[x, 0, z - 0.2]}
            pose={{t: tau + i, walk: flockRun > 0 && flockRun < 1 ? 1 : 0, walkRate: 4, flap: flockRun > 0 && flockRun < 1 ? 1 : 0, flapRate: 8, beakOpen: flockRun > 0 && flockRun < 1 ? 0.6 : 0, headPitch: flockRun >= 1 ? 0.3 * Math.sin(tau * 5 + i) : -0.1}}
          />
        );
      })}
      {/* the hunter */}
      <Bird
        spec={FANG_BILL}
        position={[hunterX, 0, 0.05]}
        rotation={[0, tau < 4.8 ? Math.PI : 0.0 + Math.PI * (1 - prog(tau, 4.8, 5.3)), 0]}
        pose={{t: tau, walk: hunterX > 3.2 && (tau < 2.2 || tau > 5) ? 1 : 0, walkRate: 2.6, neckExtra: -flinch * 0.7, headPitch: flinch * 0.5, beakOpen: flinch, flap: flinch > 0.5 ? 1 : 0, flapRate: 7, bodyPitch: -flinch * 0.25}}
      />
      <Cam t={tau} pos={[camX + 0.8, 0.6, 3.6]} target={[camX, 0.28, 0]} fov={40} />
    </Stage>
  );
};

/** The first pair: "One male. One female." local from 22.0 s (9.6 s long) */
export const PairHook: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const look = prog(t, 2.5, 3.5);
  return (
    <Stage exposure={1.0}>
      <BeachSet t={t} crate flat={6} />
      <Bird spec={DUCK_F} position={[-0.42, 0, 0.25]} rotation={[0, -0.1, 0]} pose={{t, headPitch: (1 - look) * (0.5 + 0.35 * Math.sin(t * 6)) - look * 0.15 + Math.sin(t * 2.3) * 0.05}} />
      <Bird spec={DUCK_M} position={[0.45, 0, 0.25]} rotation={[0, Math.PI + 0.1, 0]} pose={{t, headPitch: Math.sin(t * 1.7) * 0.08 + 0.15 * Math.sin(t * 5) * (1 - look), beakOpen: 0}} />
      <Cam
        t={t}
        {...(() => {
          const pos = path3(t, [[0, [0.3, 1.25, 4.0]], [1.0, [0.2, 1.1, 3.4]], [1.6, [0.62, 0.62, 2.0]], [2.5, [0.62, 0.62, 2.0]], [3.3, [-0.62, 0.62, 2.0]], [5.6, [-0.4, 0.66, 2.3]], [7.2, [0.1, 0.9, 3.0]], [9.4, [0.5, 1.6, 6.5]]]) as V3;
          const target = path3(t, [[0, [0, 0.35, 0]], [1.0, [0, 0.3, 0]], [1.6, [0.45, 0.33, 0.25]], [2.5, [0.45, 0.33, 0.25]], [3.3, [-0.42, 0.33, 0.25]], [5.6, [-0.4, 0.33, 0.25]], [7.2, [0, 0.3, 0]], [9.4, [0, 0.4, 0]]]) as V3;
          return {pos, target};
        })()}
        fov={40}
      />
    </Stage>
  );
};
