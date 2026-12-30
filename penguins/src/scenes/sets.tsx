import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {Hdri, Sun, useTex} from '../lib/assets';
import {Bird, BirdSpec, DUCK_F, DUCK_M} from '../components/Bird';
import {BrokenCrate, Bush, GrassTufts, Ground, Ocean, PalmTree, Rock, Sky} from '../components/Env';
import {Forest} from './S2Titan';
import {makeLabelTexture} from './common';
import {V3, clamp, rng} from '../lib/util';

/** Dawn beach with palms and sea (the old chicken beach, bigger flat area for flocks). */
export const BeachSet: React.FC<{t: number; crate?: boolean; flat?: number; dusk?: boolean; beachZ?: number}> = ({t, crate = false, flat = 12, dusk = false, beachZ = -2.6}) => (
  <>
    <Hdri file="textures/hdri/blouberg_sunrise_2_1k.hdr" background={false} intensity={dusk ? 0.5 : 0.9} rotation={3.6} />
    <Sky
      top={dusk ? '#3c5f8f' : '#4a86c8'}
      horizon={dusk ? '#f2b98a' : '#f6dcb8'}
      sunDir={dusk ? [-0.6, 0.12, -1] : [-0.6, 0.25, -1]}
      sunColor={dusk ? '#ffb070' : '#ffd9a0'}
      glow={0.8}
    />
    <fog attach="fog" args={[dusk ? '#c9a88e' : '#e9d9c4', 40, 400]} />
    <Sun pos={[-10, dusk ? 5 : 7, -14]} intensity={dusk ? 2.1 : 2.6} size={flat + 8} color={dusk ? '#ffb070' : '#ffd8a8'} />
    <ambientLight intensity={0.12} />
    <Ground tex="sand" size={140} flatR={flat} amp={0.45} tint="#ffffff" repeat={14} seed={3} beachZ={beachZ} />
    <Ocean t={t} y={-0.12} />
    {crate && <BrokenCrate position={[0.05, 0, -1.05]} rotation={[0, 0.25, 0]} />}
    <PalmTree position={[-4.2 - flat * 0.3, 0, beachZ + 1.4]} h={6.5} lean={0.3} rotY={0.4} t={t} />
    <PalmTree position={[5.0 + flat * 0.3, 0, beachZ + 2]} h={7.2} lean={0.35} rotY={2.6} t={t} />
    <PalmTree position={[-7.5 - flat * 0.3, 0, beachZ + 5.6]} h={5.8} lean={0.2} rotY={-0.5} t={t} />
    <PalmTree position={[9 + flat * 0.3, 0, beachZ + 6.6]} h={6.2} lean={0.3} rotY={3.2} t={t} />
    <Rock position={[2.3 + flat * 0.4, 0.05, beachZ + 3.5]} s={0.28} seed={41} />
    <Rock position={[-2.0 - flat * 0.4, 0.05, beachZ + 2.4]} s={0.2} seed={42} />
  </>
);

/** Green forest floor with trees all round (from the old giant-bird shot). */
export const ForestSet: React.FC<{flat?: number; seed?: number; dusk?: boolean}> = ({flat = 5, seed = 2, dusk = false}) => (
  <>
    <Hdri file="textures/hdri/spruit_sunrise_1k.hdr" background={false} intensity={dusk ? 0.45 : 0.7} />
    <Sky top={dusk ? '#3c5f8f' : '#5d9bd0'} horizon={dusk ? '#f2b98a' : '#e3eedc'} sunDir={[1, 0.6, 0.5]} glow={0.3} />
    <fog attach="fog" args={[dusk ? '#c9a88e' : '#d6e4d2', 18, 70]} />
    <Sun pos={[-9, dusk ? 8 : 14, 8]} intensity={dusk ? 1.8 : 2.4} size={flat + 12} color={dusk ? '#ffb070' : '#fff1d8'} />
    <ambientLight intensity={0.15} color="#9fd28a" />
    <Ground size={160} flatR={flat} amp={1.6} tint="#cfe0b0" repeat={40} seed={seed} />
    <GrassTufts count={3000} area={flat + 22} clearR={0} h={0.14} seed={seed + 3} color="#3f6b22" />
    <Forest seed={seed} inner={flat + 6} count={26} />
    <Bush position={[-3.5 - flat * 0.4, 0, -2.5 - flat * 0.3]} s={1.4} seed={3} />
    <Bush position={[4.2 + flat * 0.4, 0, -3.2 - flat * 0.3]} s={1.1} seed={5} />
    <Bush position={[-5.5 - flat * 0.4, 0, 1.5]} s={1.2} seed={8} />
    <Rock position={[2.8 + flat * 0.3, 0.1, -1.8]} s={0.5} seed={2} />
  </>
);

/** Grass plain, warm low sun — the tense scenes. */
export const DuskSet: React.FC<{flat?: number; seed?: number}> = ({flat = 16, seed = 9}) => (
  <>
    <Hdri file="textures/hdri/venice_sunset_1k.hdr" background={false} intensity={0.55} />
    <Sky top="#3c5f8f" horizon="#f2b98a" sunDir={[-1, 0.15, 0.3]} sunColor="#ffb070" glow={0.7} />
    <fog attach="fog" args={['#c9a88e', 20, 80]} />
    <Sun pos={[-12, 6, 6]} intensity={2.2} size={flat + 6} color="#ffb070" />
    <Ground size={200} flatR={flat} amp={2.0} tint="#a8a070" repeat={50} seed={seed} />
    <GrassTufts count={4500} area={flat + 24} clearR={0} h={0.2} seed={seed + 3} color="#6b6a2a" />
    <Forest seed={11} inner={flat + 4} count={30} />
    <Bush position={[3, 0, -4 - flat * 0.3]} s={1.4} seed={21} color="#3d4f22" />
    <Bush position={[-3, 0, -5 - flat * 0.3]} s={1.2} seed={22} color="#3d4f22" />
    <Rock position={[1.5, 0.1, -2.4]} s={0.45} seed={31} />
  </>
);

/** Text sign texture that waits for the font before the frame renders. */
export const useLabel = (text: string, color = '#ffffff', bg = 'rgba(0,0,0,0)') => {
  const [handle] = useState(() => delayRender('label ' + text));
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const done = () => {
      setTex(makeLabelTexture(text, color, bg));
      continueRender(handle);
    };
    document.fonts.load("150px 'Lilita One'").then(done, done);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return tex;
};

export const Sign: React.FC<{text: string; position: V3; w?: number; color?: string; bg?: string; rotY?: number}> = ({text, position, w = 1.6, color = '#fff', bg = '#1c2b36', rotY = 0}) => {
  const tex = useLabel(text, color, bg);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, -0.7, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        <meshStandardMaterial color="#5a4330" />
      </mesh>
      {tex && (
        <mesh castShadow>
          <planeGeometry args={[w, w / 2]} />
          <meshBasicMaterial map={tex} transparent side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

/* ---------- a wandering flock ---------- */
const wrap = (x: number) => x;
export type FlockProps = {
  t: number;
  n: number; // fractional: birds pop in one by one
  seed?: number;
  radius?: number;
  center?: [number, number];
  tight?: number; // 1 = normal spread, <1 = crowded
  brawl?: number; // 0..1: pairs square up and fight
  speed?: number;
  scale?: number;
  specM?: BirdSpec;
  specF?: BirdSpec;
};
export const Flock: React.FC<FlockProps> = ({t, n, seed = 1, radius = 6, center = [0, 0], tight = 1, brawl = 0, speed = 1, scale = 1, specM = DUCK_M, specF = DUCK_F}) => {
  const agents = useMemo(() => {
    const r = rng(seed * 101);
    return Array.from({length: 60}).map((_, i) => ({
      a: r() * 6.28, d: Math.sqrt(r()) * radius * tight, w1: 0.12 + r() * 0.16, w2: 0.1 + r() * 0.15, p1: r() * 6.28, p2: r() * 6.28, A: 0.5 + r() * 1.3,
      peck: r() * 6, male: r() > 0.5, s: 0.9 + r() * 0.2,
    }));
  }, [seed, radius, tight]);
  const pos = (g: (typeof agents)[number], tt: number): [number, number] => {
    const bx = center[0] + Math.cos(g.a) * g.d, bz = center[1] + Math.sin(g.a) * g.d * 0.7;
    return [bx + g.A * Math.sin(tt * g.w1 * speed + g.p1) * 1.2, bz + g.A * Math.cos(tt * g.w2 * speed + g.p2) * 0.9];
  };
  return (
    <>
      {agents.map((g, i) => {
        const k = clamp(n - i);
        if (k <= 0) return null;
        const [x, z] = pos(g, t);
        const [x2, z2] = pos(g, t + 0.1);
        const vx = x2 - x, vz = z2 - z;
        const moving = Math.hypot(vx, vz) * 10;
        let head = Math.atan2(-vz, vx);
        const pk = Math.sin(t * 5 + g.peck);
        let px = x, pz = z;
        let beak = 0, flap = 0, neck = 0, pitch = 0;
        const fight = brawl > 0 && i < 16;
        if (fight) {
          const j = Math.floor(i / 2), side = i % 2 ? 1 : -1;
          const cx = center[0] + Math.cos(j * 2.4) * radius * 0.6 * tight, cz = center[1] + Math.sin(j * 2.4) * radius * 0.4 * tight;
          const lunge = Math.max(0, Math.sin(t * 3 + j)) * brawl;
          px = x + (cx + side * (0.3 - lunge * 0.12) - x) * brawl;
          pz = z + (cz - z) * brawl;
          head = side > 0 ? Math.PI : 0;
          beak = lunge; neck = lunge * 0.5; flap = lunge > 0.6 ? 1 : 0; pitch = lunge * 0.1;
        }
        return (
          <Bird
            key={i}
            spec={g.male ? specM : specF}
            scale={scale * g.s * (0.3 + 0.7 * k)}
            position={[px, 0, pz]}
            rotation={[0, head, 0]}
            pose={{
              t: t + i * 0.37,
              walk: fight && brawl > 0.5 ? 0 : moving > 0.12 ? 0.6 : 0,
              walkRate: 2.2,
              headPitch: moving < 0.12 ? 0.55 + 0.4 * pk : 0.1 * pk,
              beakOpen: beak, neckExtra: neck, flap, flapRate: 7, bodyPitch: pitch,
            }}
          />
        );
      })}
    </>
  );
};
void wrap;

/** a stylised 1.75 m person for scale */
export const Mannequin: React.FC<{position: V3; rotY?: number}> = ({position, rotY = 0}) => {
  const m = <meshStandardMaterial color="#d9d3c4" roughness={0.8} />;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[-0.09, 0.45, 0]} castShadow><cylinderGeometry args={[0.07, 0.055, 0.9, 12]} />{m}</mesh>
      <mesh position={[0.09, 0.45, 0]} castShadow><cylinderGeometry args={[0.07, 0.055, 0.9, 12]} />{m}</mesh>
      <mesh position={[0, 1.17, 0]} castShadow><cylinderGeometry args={[0.17, 0.14, 0.6, 14]} />{m}</mesh>
      <mesh position={[-0.24, 1.15, 0]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.6, 10]} />{m}</mesh>
      <mesh position={[0.24, 1.15, 0]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.6, 10]} />{m}</mesh>
      <mesh position={[0, 1.62, 0]} castShadow><sphereGeometry args={[0.115, 20, 16]} />{m}</mesh>
    </group>
  );
};

/** small rain streaks that fall around the camera area */
export const Rain: React.FC<{t: number; center?: V3; n?: number}> = ({t, center = [0, 0, 0], n = 500}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.7, 0.012), new THREE.MeshBasicMaterial({color: '#cfe0ea', transparent: true, opacity: 0.35}), n);
    m.frustumCulled = false;
    return m;
  }, [n]);
  const r = rng(5);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 36, z = (r() - 0.5) * 36, y0 = r() * 16, sp = 16 + r() * 6;
    o.position.set(center[0] + x - t * 2, center[1] + ((((y0 - t * sp) % 16) + 16) % 16), center[2] + z);
    o.rotation.set(0, 0, 0.12);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Whole shipping crate with an openable lid (ducks ride inside). */
export const Crate: React.FC<{position: V3; rotation?: V3; lid?: number}> = ({position, rotation = [0, 0, 0], lid = 0}) => {
  const wood = useTex('textures/wood/hardwood2_diffuse.jpg', 1);
  const bump = useTex('textures/wood/hardwood2_bump.jpg', 1, false);
  const M = <meshStandardMaterial map={wood} bumpMap={bump} bumpScale={0.02} color="#c9a274" roughness={0.9} />;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow><boxGeometry args={[1.2, 0.06, 0.8]} />{M}</mesh>
      <mesh position={[0, 0.2, 0.39]} castShadow><boxGeometry args={[1.2, 0.34, 0.04]} />{M}</mesh>
      <mesh position={[0, 0.2, -0.39]} castShadow><boxGeometry args={[1.2, 0.34, 0.04]} />{M}</mesh>
      <mesh position={[0.59, 0.2, 0]} castShadow><boxGeometry args={[0.04, 0.34, 0.8]} />{M}</mesh>
      <mesh position={[-0.59, 0.2, 0]} castShadow><boxGeometry args={[0.04, 0.34, 0.8]} />{M}</mesh>
      <group position={[-0.6, 0.38, 0]} rotation={[0, 0, lid * 2.0]}>
        <mesh position={[0.6, 0.02, 0]} castShadow><boxGeometry args={[1.22, 0.04, 0.82]} />{M}</mesh>
      </group>
    </group>
  );
};

/** simple grain ship that rolls on the swell */
export const Ship: React.FC<{position: V3; t: number}> = ({position, t}) => (
  <group position={position} rotation={[Math.sin(t * 0.9) * 0.07, 0.2, Math.sin(t * 0.7) * 0.05]}>
    <mesh position={[0, 3, 0]} castShadow><boxGeometry args={[46, 7, 11]} /><meshStandardMaterial color="#3b2a2a" roughness={0.7} /></mesh>
    <mesh position={[0, 0.9, 0]}><boxGeometry args={[46.2, 1.8, 11.1]} /><meshStandardMaterial color="#7a1f1f" roughness={0.7} /></mesh>
    <mesh position={[-15, 9, 0]} castShadow><boxGeometry args={[8, 6, 8]} /><meshStandardMaterial color="#e6e2da" roughness={0.6} /></mesh>
    <mesh position={[-17, 13.5, 0]} castShadow><cylinderGeometry args={[1.3, 1.5, 4, 14]} /><meshStandardMaterial color="#b83a2a" roughness={0.6} /></mesh>
    {[-4, 4, 12].map((x, i) => (
      <mesh key={i} position={[x, 7.4, 0]} castShadow><boxGeometry args={[5, 1.6, 8]} /><meshStandardMaterial color={i % 2 ? '#2e5a7a' : '#a8542a'} roughness={0.7} /></mesh>
    ))}
    <pointLight position={[-15, 13, 4]} intensity={30} distance={40} color="#ffd9a0" />
  </group>
);

/** reeds: bundles of thin tapered stems */
export const Reeds: React.FC<{position: V3; n?: number; spread?: number; seed?: number; t?: number}> = ({position, n = 60, spread = 1.2, seed = 3, t = 0}) => {
  const r = rng(seed);
  return (
    <group position={position}>
      {Array.from({length: n}).map((_, i) => {
        const x = (r() - 0.5) * spread * 2, z = (r() - 0.5) * spread, h = 0.7 + r() * 0.8, lean = (r() - 0.5) * 0.25 + Math.sin(t * 1.2 + i) * 0.03;
        return (
          <mesh key={i} position={[x, h / 2, z]} rotation={[0, 0, lean]} castShadow>
            <coneGeometry args={[0.012, h, 5]} />
            <meshStandardMaterial color={i % 3 ? '#8a9a4a' : '#a8a860'} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Expanding sound rings (screams / calls). */
export const Rings: React.FC<{position: V3; t: number; from: number; to: number; color?: string; rotY?: number}> = ({position, t, from, to, color = '#fff6c8', rotY = 0}) => {
  if (t < from || t > to + 0.8) return null;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[0, 1, 2].map((i) => {
        const age = ((t - from) * 1.6 + i * 0.33) % 1;
        return (
          <mesh key={i} rotation={[0, Math.PI / 2, 0]} position={[age * 0.8, 0, 0]} scale={0.1 + age * 1.0}>
            <torusGeometry args={[1, 0.02, 8, 36]} />
            <meshBasicMaterial color={color} transparent opacity={0.6 * (1 - age)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** A simple raptor silhouette — a reminder that birds are dinosaurs. */
export const Raptor: React.FC<{position: V3; t: number; rotY?: number; scale?: number}> = ({position, t, rotY = 0, scale = 1}) => {
  const sw = Math.sin(t * 3.2) * 0.5;
  const M = <meshStandardMaterial color="#17120f" roughness={1} />;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <group position={[0, 0.9, 0]}>
        <mesh scale={[0.75, 0.4, 0.32]} castShadow><sphereGeometry args={[1, 24, 16]} />{M}</mesh>
        <mesh position={[-1.5, 0.1, 0]} rotation={[0, 0, Math.PI / 2 + 0.12]} castShadow><coneGeometry args={[0.2, 1.9, 12]} />{M}</mesh>
        <mesh position={[0.75, 0.42, 0]} rotation={[0, 0, -0.55]} castShadow><cylinderGeometry args={[0.1, 0.17, 0.75, 12]} />{M}</mesh>
        <mesh position={[1.05, 0.78, 0]} scale={[0.26, 0.13, 0.12]} castShadow><sphereGeometry args={[1, 16, 12]} />{M}</mesh>
        <mesh position={[1.3, 0.72, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.07, 0.3, 8]} />{M}</mesh>
        <mesh position={[0.5, -0.12, 0.2]} rotation={[0.4, 0, -0.9]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.3, 6]} />{M}</mesh>
        {[1, -1].map((side) => (
          <group key={side} position={[-0.1, -0.1, side * 0.18]} rotation={[0, 0, side > 0 ? sw : -sw]}>
            <mesh position={[0.05, -0.28, 0]} castShadow><cylinderGeometry args={[0.1, 0.07, 0.6, 10]} />{M}</mesh>
            <mesh position={[0.05, -0.75, 0]} castShadow><cylinderGeometry args={[0.05, 0.035, 0.55, 8]} />{M}</mesh>
            <mesh position={[0.15, -1.03, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.05, 0.3, 8]} />{M}</mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export const Egg: React.FC<{position: V3; s?: number; color?: string}> = ({position, s = 1, color = '#f4f0e2'}) => (
  <mesh position={position} scale={[0.032 * s, 0.045 * s, 0.032 * s]} castShadow>
    <sphereGeometry args={[1, 20, 16]} />
    <meshStandardMaterial color={color} roughness={0.5} />
  </mesh>
);
