import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Bird, BirdSpec, lerpSpec} from '../components/Bird';
import {Ocean, Rock, Sky} from '../components/Env';
import {V3, lerp, path3, prog, rng, smooth} from '../lib/util';

type Mode = 'hook' | 'cliff' | 'open' | 'frigate';

/** A bird flying past, tracked by the camera: parallax rocks give the speed. */
export const FlyScene: React.FC<{spec: BirdSpec; morphTo?: BirdSpec; dur?: number; mode: Mode; sipAt?: number}> = ({spec, morphTo, dur = 10, mode, sipAt}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const k = morphTo ? smooth(t / dur) : 0;
  const sp = morphTo ? lerpSpec(spec, morphTo, k) : spec;
  const speed = 3.2;
  const sip = sipAt !== undefined ? Math.sin(Math.PI * prog(t, sipAt, sipAt + 1.8, (x) => x)) : 0;
  const bx = speed * t;
  const by = 4 + Math.sin(t * 0.9) * 0.25 - sip * 3.5;
  const r = rng(12);
  const rocks = Array.from({length: 22}).map((_, i) => ({x: i * 4 - 6 + r() * 3, z: mode === 'cliff' ? -26 - r() * 24 : -9 - r() * 22, s: mode === 'cliff' ? 2 + r() * 3 : 0.6 + r() * 1.4}));
  const camPos: V3 =
    mode === 'hook'
      ? [bx + 2.4, by - 0.5, lerp(6.4, 4.6, t / 4)]
      : mode === 'cliff'
        ? path3(t, [[0, [bx - 1, by + 0.5, 4.8]], [5, [bx + 1.6, by - 0.4, 4.2]], [10, [bx - 1.4, by + 0.7, 4.6]]])
        : mode === 'frigate'
          ? path3(t, [[0, [bx + 3, by - 1.2, 5]], [5, [bx - 1.5, by - 0.4, 4.2]]])
          : path3(t, [[0, [bx + 1.5, by + 0.4, 6.5]], [2, [bx + 0.9, by + 0.1, 2.6]], [4, [bx + 1.5, by + 0.4, 6.5]], [6, [bx + 2, by - 1.6, 5]], [9, [bx, by - 1, 7]], [14, [bx + 1, by + 0.8, 9]]]);
  return (
    <Stage exposure={1.0}>
      <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={0.9} rotation={3.6} />
      <Sky top="#4a86c8" horizon="#f6dcb8" sunDir={[-0.6, 0.25, -1]} sunColor="#ffd9a0" glow={0.8} />
      <fog attach="fog" args={['#e9d9c4', 40, 420]} />
      <Sun pos={[bx - 10, 9, -14]} target={[bx, 0, 0]} intensity={2.6} size={22} color="#ffd8a8" />
      <ambientLight intensity={0.15} />
      <Ocean t={t} y={0} repeat={90} />
      {rocks.map((o, i) => (
        <Rock key={i} position={[o.x, mode === 'cliff' ? o.s * 0.25 : 0.05, o.z]} s={o.s} seed={i + 3} />
      ))}
      <Bird
        spec={sp}
        position={[bx, by, 0]}
        rotation={[0, 0, 0]}
        pose={{t, flap: 1, flapRate: morphTo ? lerp(4.5, 0.7, k) : sp.wingSpan && sp.wingSpan > 3 ? 0.7 : 4.5, legTrail: 1.25, bodyPitch: sip > 0.1 ? 0.25 : 0.03, headPitch: -0.1, beakOpen: sip > 0.3 ? 0.6 : 0, bob: 0}}
      />
      {/* sipping wake */}
      {sip > 0.2 && (
        <mesh position={[bx + 0.3, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2 + sip * 0.3, 0.26 + sip * 0.4, 32]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5 * sip} />
        </mesh>
      )}
      <Cam t={t} pos={camPos} target={[bx + 0.3, by, 0]} fov={40} />
    </Stage>
  );
};
