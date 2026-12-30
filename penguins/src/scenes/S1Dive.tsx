import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage} from './common';
import {Hdri, useTex} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Bird, BirdSpec, REEF_DIVER, lerpSpec} from '../components/Bird';
import {V3, lerp, rng, smooth} from '../lib/util';

// "a bird with flippers dives five hundred metres into the dark sea"
const DIR = new THREE.Vector2(Math.cos(-0.62), Math.sin(-0.62));
export const divePos = (t: number): V3 => {
  const d = 3.2 * t + 0.22 * t * t;
  return [-2 + DIR.x * d, -1.6 + DIR.y * d, 0];
};
export const darkness = (t: number) => smooth((-divePos(t)[1] - 2) / 12);

const SeaColor: React.FC<{t: number}> = ({t}) => {
  const scene = useThree((s) => s.scene);
  const k = darkness(t);
  const c = new THREE.Color('#2f9fd2').lerp(new THREE.Color('#020d18'), k);
  scene.background = c;
  scene.fog = new THREE.FogExp2(c.getHex(), lerp(0.045, 0.09, k));
  scene.environmentIntensity = lerp(0.9, 0.12, k);
  return null;
};

const Bubbles: React.FC<{t: number}> = ({t}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshStandardMaterial({color: '#dff6ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.55}),
      120,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const r = rng(7);
  const o = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    const ti = i * 0.055;
    const age = t - ti;
    const s0 = 0.012 + r() * 0.035;
    const ox = (r() - 0.5) * 0.4, oz = (r() - 0.5) * 0.4, wob = r() * 6;
    const base = divePos(Math.max(0, ti));
    if (age < 0 || age > 2.6) {
      o.scale.setScalar(0.00001);
    } else {
      o.position.set(base[0] - 0.6 + ox + Math.sin(age * 5 + wob) * 0.05, base[1] + 0.1 + age * 0.75, base[2] + oz);
      o.scale.setScalar(s0 * (1 + age * 0.3));
    }
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const Snow: React.FC<{t: number}> = ({t}) => {
  const geo = useMemo(() => {
    const r = rng(11);
    const n = 1500;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = -6 + r() * 40;
      a[i * 3 + 1] = -30 + r() * 30;
      a[i * 3 + 2] = -10 + r() * 16;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  return (
    <points geometry={geo} position={[0, -t * 0.05, 0]}>
      <pointsMaterial color="#cfe9f5" size={0.035} transparent opacity={0.7} sizeAttenuation />
    </points>
  );
};

const GlowFish: React.FC<{t: number}> = ({t}) => {
  const fish = useMemo(() => {
    const r = rng(21);
    return Array.from({length: 40}).map(() => {
      const c = divePos(4.2 + r() * 2.6);
      return {
        p: [c[0] + (r() - 0.2) * 9, c[1] + (r() - 0.5) * 5, -3 - r() * 8] as V3,
        col: r() > 0.5 ? '#3ef0ff' : '#c45bff',
        ph: r() * 6,
        s: 0.035 + r() * 0.04,
      };
    });
  }, []);
  const k = darkness(t);
  return (
    <>
      {fish.map((f, i) => (
        <mesh key={i} position={[f.p[0] + Math.sin(t * 0.8 + f.ph) * 0.6, f.p[1] + Math.sin(t * 1.3 + f.ph) * 0.15, f.p[2]]} scale={[f.s * 2.4, f.s, f.s]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#000" emissive={f.col} emissiveIntensity={6 * k} fog={false} transparent opacity={smooth((k - 0.3) / 0.4)} />
        </mesh>
      ))}
    </>
  );
};

const Surface: React.FC<{t: number}> = ({t}) => {
  const n = useTex('textures/water/waternormals.jpg', 12, false);
  n.offset.set(t * 0.03, t * 0.02);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, 0, 0]}>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#9fe8ff" emissive="#5ccff5" emissiveIntensity={0.9} normalMap={n} roughness={0.1} side={THREE.DoubleSide} transparent opacity={0.9} />
    </mesh>
  );
};

const Shafts: React.FC<{t: number}> = ({t}) => {
  const k = 1 - darkness(t);
  const r = rng(5);
  return (
    <>
      {Array.from({length: 9}).map((_, i) => {
        const x = -4 + i * 2.2 + r() * 1.5;
        const z = -2 - r() * 5;
        return (
          <mesh key={i} position={[x, -20, z]} rotation={[0, 0, 0.25 + Math.sin(t * 0.5 + i) * 0.03]}>
            <coneGeometry args={[2.2 + r() * 2, 40, 24, 1, true]} />
            <meshBasicMaterial color="#c9f3ff" transparent opacity={0.05 * k} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
          </mesh>
        );
      })}
    </>
  );
};

export const S1Dive: React.FC<{spec?: BirdSpec; morphTo?: BirdSpec; dur?: number}> = ({spec = REEF_DIVER, morphTo, dur = 8}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const p = divePos(t);
  const k = darkness(t);
  const camOff: V3 = [lerp(-1.4, -0.6, smooth(t / 6)), lerp(0.9, 0.5, smooth(t / 6)), lerp(4.4, 3.6, smooth(t / 6))];
  return (
    <Stage exposure={1.05}>
      <SeaColor t={t} />
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.9} />
      <directionalLight position={[2, 20, 4]} intensity={lerp(2.4, 0.15, k)} color="#bfefff" />
      <ambientLight intensity={lerp(0.25, 0.05, k)} color="#7fc7ff" />
      <pointLight position={[p[0] + 1.2, p[1] + 0.4, p[2] + 1.5]} intensity={6 * k} distance={6} color="#6fe6ff" />
      <Surface t={t} />
      <Shafts t={t} />
      <Snow t={t} />
      <Bubbles t={t} />
      <GlowFish t={t} />
      <Bird
        spec={morphTo ? lerpSpec(spec, morphTo, smooth(t / dur)) : spec}
        position={p}
        rotation={[0, 0, 0]}
        pose={{t, flap: 1, flapRate: 1.4, bodyPitch: 0.62, legTrail: 1.25, headPitch: -0.1, bob: 0}}
      />
      <Cam t={t} pos={[p[0] + camOff[0], p[1] + camOff[1], p[2] + camOff[2]]} target={[p[0] + 0.5, p[1] + 0.1, 0]} fov={42} />
    </Stage>
  );
};
