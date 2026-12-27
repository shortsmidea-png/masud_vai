import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, makeLabelTexture} from './common';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Bird, DUCK_F, GIANT_WADDLER} from '../components/Bird';
import {Bush, GrassTufts, Ground, JungleTree, Rock} from '../components/Env';
import {path1, path3, prog, rng} from '../lib/util';

// local times (scene starts at 6.4 s): "stands three metres tall" 1.0–2.8, "calls" 3.36, "ground shakes" 4.2–5.6
const CALL = 3.0;
const SHAKE0 = 3.9;

export const Forest: React.FC<{seed?: number; inner?: number; count?: number}> = ({seed = 2, inner = 9, count = 26}) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: count}).map((_, i) => {
      const a = (i / count) * Math.PI * 2 + r() * 0.2;
      const d = inner + r() * 16;
      return {p: [Math.cos(a) * d, 0, Math.sin(a) * d] as [number, number, number], h: 7 + r() * 6, s: i + seed * 10};
    });
  }, [seed, inner, count]);
  return (
    <>
      {items.map((it, i) => (
        <JungleTree key={i} position={it.p} h={it.h} seed={it.s} />
      ))}
    </>
  );
};

export const HeightMarker: React.FC<{position: [number, number, number]; h: number; show: number; label?: string}> = ({position, h, show, label = '2 m'}) => {
  const [handle] = useState(() => delayRender('label font'));
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    document.fonts.load("150px 'Lilita One'").then(() => {
      setTex(makeLabelTexture(label, '#ffd23a'));
      continueRender(handle);
    }, () => {
      setTex(makeLabelTexture(label, '#ffd23a'));
      continueRender(handle);
    });
  }, [handle]);
  const hh = h * show;
  return (
    <group position={position}>
      <mesh position={[0, hh / 2, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, Math.max(0.001, hh), 8]} />
        <meshStandardMaterial color="#ffd23a" emissive="#ffb400" emissiveIntensity={0.4} />
      </mesh>
      {[1, 2].map((m) =>
        m <= hh + 0.001 ? (
          <mesh key={m} position={[0, m, 0]}>
            <boxGeometry args={[0.28, 0.035, 0.035]} />
            <meshStandardMaterial color="#ffd23a" emissive="#ffb400" emissiveIntensity={0.4} />
          </mesh>
        ) : null,
      )}
      {show > 0.98 && tex && (
        <sprite position={[0, h + 0.38, 0]} scale={[0.9, 0.45, 1]}>
          <spriteMaterial map={tex} transparent depthTest={false} />
        </sprite>
      )}
    </group>
  );
};

const Dust: React.FC<{t: number; at: number; center: [number, number, number]}> = ({t, at, center}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({color: '#d8c7a4', roughness: 1, transparent: true, opacity: 0.35, depthWrite: false}), 70);
    m.frustumCulled = false;
    return m;
  }, []);
  const r = rng(9);
  const o = new THREE.Object3D();
  const age = t - at;
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, sp = 1.2 + r() * 2.2, rise = 0.2 + r() * 0.6, s0 = 0.05 + r() * 0.09;
    if (age < 0) o.scale.setScalar(0.00001);
    else {
      const d = sp * (1 - Math.exp(-age * 1.8));
      o.position.set(center[0] + Math.cos(a) * (0.6 + d), 0.08 + rise * d * 0.35, center[2] + Math.sin(a) * (0.6 + d));
      o.scale.setScalar(s0 * (1 + age * 1.2) * Math.max(0, 1 - age / 2.2));
    }
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const Leaves: React.FC<{t: number; at: number}> = ({t, at}) => {
  const r = rng(4);
  const age = t - at;
  if (age < 0) return null;
  return (
    <>
      {Array.from({length: 26}).map((_, i) => {
        const x = -3 + r() * 9, z = -3 + r() * 4, y0 = 4 + r() * 3, ph = r() * 6;
        const y = y0 - age * (0.8 + r() * 0.5);
        if (y < 0.05) return null;
        return (
          <mesh key={i} position={[x + Math.sin(age * 2 + ph) * 0.4, y, z]} rotation={[age * 3 + ph, ph, age * 2]} scale={[0.09, 0.01, 0.05]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={i % 2 ? '#4f7a26' : '#6c8f2e'} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </>
  );
};

export const S2Titan: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const call = prog(t, CALL - 0.3, CALL + 0.3) * (1 - prog(t, 5.0, 5.6));
  const shake = 0.07 * prog(t, SHAKE0, SHAKE0 + 0.15) * (1 - prog(t, 5.2, 5.8));
  const henHop = t > SHAKE0 && t < SHAKE0 + 0.5 ? Math.sin(((t - SHAKE0) / 0.5) * Math.PI) * 0.25 : 0;
  const henFlee = prog(t, SHAKE0 + 0.2, 5.8);
  return (
    <Stage exposure={1.0}>
      <Hdri file="textures/hdri/spruit_sunrise_1k.hdr" intensity={0.8} blur={0.05} rotation={1.2} />
      <Sun pos={[-9, 14, 8]} intensity={2.6} size={14} />
      <Ground size={160} flatR={5} amp={1.6} tint="#cfe0b0" repeat={40} />
      <GrassTufts count={3000} area={26} clearR={1.4} h={0.16} />
      <Forest />
      <Bush position={[-3.5, 0, -2.5]} s={1.4} seed={3} />
      <Bush position={[4.2, 0, -3.2]} s={1.1} seed={5} />
      <Bush position={[-5.5, 0, 1.5]} s={1.2} seed={8} />
      <Rock position={[2.8, 0.1, -1.8]} s={0.5} seed={2} />
      <Rock position={[-2.4, 0.1, 1.2]} s={0.35} seed={6} />
      <Leaves t={t} at={SHAKE0 + 0.1} />
      <Dust t={t} at={SHAKE0} center={[0, 0, 0]} />
      <Bird
        spec={GIANT_WADDLER}
        scale={1.0}
        position={[0, 0, 0]}
        rotation={[0, -0.25, 0]}
        pose={{
          t,
          bob: Math.sin(t * 1.6) * 0.02,
          headPitch: path1(t, [[0, 0.15], [1.2, -0.05], [2.4, 0.25], [CALL - 0.3, 0.1]]) - call * 0.85,
          neckExtra: Math.sin(t * 0.9) * 0.05 - call * 0.15,
          beakOpen: call * (0.8 + 0.2 * Math.sin(t * 30)),
          bodyPitch: -call * 0.08,
        }}
      />
      {/* an ordinary hen for scale */}
      <Bird
        spec={DUCK_F}
        scale={1}
        position={[1.25 + henFlee * 1.6, henHop, 0.9 + henFlee * 0.8]}
        rotation={[0, Math.PI - 0.3 - prog(t, SHAKE0 + 0.1, SHAKE0 + 0.5) * 3.3, 0]}
        pose={{t, headPitch: t < SHAKE0 ? 0.6 + 0.3 * Math.sin(t * 7) : -0.1, flap: t > SHAKE0 && t < SHAKE0 + 0.8 ? 1 : 0, flapRate: 5, walk: henFlee > 0 && henFlee < 1 ? 1 : 0, walkRate: 4}}
      />
      <HeightMarker position={[-1.2, 0, -0.9]} h={2} show={prog(t, 1.2, 2.6)} />
      <Cam
        t={t}
        shake={shake}
        {...(() => {
          const pos = path3(t, [[0, [3.4, 0.7, 6.4]], [2.6, [4.8, 2.1, 8.0]], [5.8, [4.2, 2.2, 7.2]]]);
          const target = path3(t, [[0, [0.4, 0.8, 0]], [2.6, [0.2, 1.9, 0]], [5.8, [0.2, 2.0, 0]]]);
          return {pos, target};
        })()}
        fov={40}
      />
    </Stage>
  );
};
