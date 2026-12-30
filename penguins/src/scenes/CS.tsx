import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Sc, p3} from '../lib/sc';
import {Capy, CapySpec, CapyPose} from '../components/Capy';
import {V3, clamp, path3, rng} from '../lib/util';
import {SetName} from '../lib/sc';
import {Bird, STORM_SKIMMER} from '../components/Bird';
import {Cat, CatSpec} from '../components/Cat';
import {Penguin, PenSpec} from '../components/Penguin';

/** keys: [t, x, z, y?] -> position over time */
export const P = (keys: [number, number, number, number?][]) => p3(keys.map((k) => [k[0], k[1], k[3] ?? 0, k[2]] as [number, number, number, number]));

export type ActorCfg = {
  spec: CapySpec | CatSpec | PenSpec | ((t: number) => CapySpec | CatSpec | PenSpec);
  keys?: [number, number, number, number?][];
  at?: [number, number, number?];
  yaw?: number;
  pose?: Partial<CapyPose> | ((t: number) => Partial<CapyPose>);
  lod?: 'hi' | 'lo';
  scale?: number | ((t: number) => number);
  show?: [number, number]; // visible between local seconds
};

export const Act: React.FC<{c: ActorCfg; t: number}> = ({c, t}) => {
  if (c.show && (t < c.show[0] || t > c.show[1])) return null;
  const spec = typeof c.spec === 'function' ? c.spec(t) : c.spec;
  const pf = typeof c.pose === 'function' ? c.pose(t) : c.pose ?? {};
  const sc = typeof c.scale === 'function' ? c.scale(t) : c.scale ?? 1;
  let pos: V3 = [c.at?.[0] ?? 0, c.at?.[2] ?? 0, c.at?.[1] ?? 0];
  let yaw = c.yaw ?? 0;
  let walk = 0;
  let rate = 1.4;
  if (c.keys) {
    const path = P(c.keys);
    pos = path(t);
    const a = path(t - 0.06);
    const b = path(t + 0.06);
    const vx = (b[0] - a[0]) / 0.12;
    const vz = (b[2] - a[2]) / 0.12;
    const sp = Math.hypot(vx, vz);
    if (sp > 0.05) yaw = Math.atan2(-vz, vx);
    walk = clamp(sp / 1.1);
    rate = clamp(sp * 0.75, 0.4, 3.2);
  }
  if ((spec as PenSpec).pen) return <Penguin spec={spec as PenSpec} pose={{t, walk, rate: rate * 1.1, ...(pf as object)}} position={pos} rotY={yaw} scale={sc} />;
  if ((spec as CatSpec).cat) return <Cat spec={spec as CatSpec} pose={{t, walk, rate: rate * 1.2, ...(pf as object)}} position={pos} rotY={yaw} scale={sc} lod={c.lod ?? 'hi'} />;
  return <Capy spec={spec as CapySpec} pose={{t, walk, rate, ...pf}} position={pos} rotY={yaw} scale={sc} lod={c.lod ?? 'hi'} />;
};

export type CamKey = [number, V3, V3, number?];
export const camAt = (keys: CamKey[], t: number) => ({
  pos: path3(t, keys.map((k) => [k[0], k[1]] as [number, V3])),
  target: path3(t, keys.map((k) => [k[0], k[2]] as [number, V3])),
  fov: keys.length > 1 ? keys.reduce((acc, k, i) => (i === 0 ? k[3] ?? 40 : acc), 40) : keys[0][3] ?? 40,
});

export type ShotCfg = {
  set: SetName;
  cam: CamKey[];
  actors?: ActorCfg[];
  extra?: (t: number) => React.ReactNode;
  flat?: number;
  exposure?: number;
  speed?: number;
  seaK?: number;
  floorY?: number;
  seed?: number;
  shake?: number | ((t: number) => number);
  dusk?: boolean;
  fov?: number;
};

export const Shot: React.FC<ShotCfg> = ({set, cam, actors = [], extra, flat = 8, exposure = 1, speed = 1, seaK = 0.15, floorY = -6, seed = 2, shake = 0, dusk = false, fov = 40}) => (
  <Sc
    set={set}
    flat={flat}
    exposure={exposure}
    speed={speed}
    seaK={seaK}
    floorY={floorY}
    seed={seed}
    dusk={dusk}
    cam={(t) => {
      const c = camAt(cam, t);
      return {pos: c.pos, target: c.target, fov: cam[0][3] ?? fov, shake: typeof shake === 'function' ? shake(t) : shake};
    }}
  >
    {(t) => (
      <>
        {actors.map((a, i) => (
          <Act key={i} c={a} t={t} />
        ))}
        {extra?.(t)}
      </>
    )}
  </Sc>
);

/* ---------- props ---------- */
export const Pond: React.FC<{pos?: V3; r?: number}> = ({pos = [0, 0, 0], r = 3}) => (
  <group position={pos}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
      <ringGeometry args={[r * 0.9, r * 1.45, 48]} />
      <meshStandardMaterial color="#5d4631" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <circleGeometry args={[r, 48]} />
      <meshPhysicalMaterial color="#3d94a8" roughness={0.08} clearcoat={1} transparent opacity={0.9} />
    </mesh>
  </group>
);

export const Herd: React.FC<{t: number; n: number; spec: CapySpec; seed?: number; center?: [number, number]; rad?: number; lod?: 'hi' | 'lo'; graze?: number; walk?: number; hole?: number; fight?: number; scale?: number; scaleVar?: number; face?: number}> = ({
  t,
  n,
  spec,
  seed = 5,
  center = [0, 0],
  rad = 8,
  lod = 'lo',
  graze = 1,
  walk = 0,
  hole = 0,
  fight = 0,
  scale = 1,
  scaleVar = 0.2,
  face,
}) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}).map(() => {
      const a = r() * Math.PI * 2;
      const d = hole + Math.sqrt(r()) * (rad - hole);
      return {x: center[0] + Math.cos(a) * d, z: center[1] + Math.sin(a) * d, yaw: r() * 6.28, ph: r() * 6.28, sc: 1 - scaleVar / 2 + r() * scaleVar, spd: 0.3 + r() * 0.5};
    });
  }, [n, seed, rad, hole, center[0], center[1], scaleVar]);
  return (
    <>
      {items.map((it, i) => {
        const wob = walk > 0 ? Math.sin(t * it.spd + it.ph) : 0;
        const fx = it.x + Math.cos(it.yaw) * walk * t * 0.3 * (i % 2 ? 1 : -1) * 0;
        const butt = fight > 0 ? Math.max(0, Math.sin(t * 5 + it.ph)) * fight : 0;
        return (
          <Capy
            key={i}
            spec={spec}
            lod={lod}
            scale={scale * it.sc}
            position={[fx, 0, it.z]}
            rotY={face !== undefined ? face + wob * 0.2 : it.yaw + wob * 0.3}
            pose={{t: t + it.ph, walk: 0, headPitch: graze * (0.35 + 0.3 * Math.sin(t * 0.9 + it.ph)) - butt * 0.2, chew: graze * 0.6, mouth: butt * 0.5, bodyPitch: butt * 0.15}}
          />
        );
      })}
    </>
  );
};

export const KelpForest: React.FC<{t: number; floorY?: number; n?: number; seed?: number; area?: [number, number, number, number]}> = ({t, floorY = -6, n = 60, seed = 7, area = [-14, 14, -10, 6]}) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), h: 4.5 + r() * 3.5, ph: r() * 6.28}));
  }, [n, seed]);
  return (
    <>
      {items.map((k, i) => {
        const sw = Math.sin(t * 0.9 + k.ph) * 0.12;
        return (
          <group key={i} position={[k.x, floorY, k.z]} rotation={[0, 0, sw]}>
            <mesh position={[0, k.h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.025, 0.045, k.h, 6]} />
              <meshStandardMaterial color="#6d7a2e" roughness={0.8} />
            </mesh>
            {[0.25, 0.45, 0.65, 0.85].map((u, j) => (
              <mesh key={j} position={[(j % 2 ? 0.28 : -0.28), k.h * u, 0]} rotation={[0, 0, (j % 2 ? -1 : 1) * (0.7 + sw * 2)]} scale={[0.5, 0.02, 0.2]}>
                <sphereGeometry args={[1, 10, 6]} />
                <meshStandardMaterial color="#8a9a2c" roughness={0.7} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};

export const Raft: React.FC<{position?: V3; rotY?: number; t?: number; bob?: number}> = ({position = [0, 0, 0], rotY = 0, t = 0, bob = 1}) => {
  const reeds = useMemo(() => {
    const r = rng(33);
    return Array.from({length: 70}).map(() => ({x: (r() - 0.5) * 2.6, z: (r() - 0.5) * 1.9, a: (r() - 0.5) * 0.25, l: 2.2 + r() * 0.8}));
  }, []);
  return (
    <group position={[position[0], position[1] + Math.sin(t * 1.6) * 0.04 * bob, position[2]]} rotation={[Math.sin(t * 1.3) * 0.03 * bob, rotY, Math.sin(t * 1.1) * 0.04 * bob]}>
      <mesh position={[0, 0.05, 0]} scale={[1.5, 0.1, 1.05]} castShadow receiveShadow>
        <sphereGeometry args={[1, 18, 10]} />
        <meshStandardMaterial color="#8a7a3a" roughness={1} />
      </mesh>
      {reeds.map((q, i) => (
        <mesh key={i} position={[q.x, 0.12, q.z]} rotation={[Math.PI / 2, 0, q.a + (i % 3) * 0.5]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, q.l * 0.5, 5]} />
          <meshStandardMaterial color={i % 3 ? '#a8985a' : '#7e8c3c'} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

export const FruitTree: React.FC<{position: V3; h?: number; t?: number}> = ({position, h = 5, t = 0}) => (
  <group position={position}>
    <mesh position={[0, h / 2, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.3, h, 10]} />
      <meshStandardMaterial color="#6b4a2e" roughness={1} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[Math.cos(i * 1.3) * 1.2, h + Math.sin(i * 2) * 0.4, Math.sin(i * 1.3) * 1.2]} scale={[1.6, 1.0, 1.6]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#3f7a2a" roughness={1} />
      </mesh>
    ))}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <mesh key={'f' + i} position={[Math.cos(i * 0.95) * 1.3, h - 0.5 - (i % 3) * 0.3, Math.sin(i * 0.95) * 1.3]} scale={0.13}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={i % 2 ? '#e8452a' : '#f2b01c'} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

export const Stall: React.FC<{position: V3; label: string; color: string; rotY?: number}> = ({position, label, color, rotY = 0}) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = color;
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = '#fff';
    g.font = "100px 'Lilita One', 'Arial Black', sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 12;
    g.strokeStyle = '#000';
    g.strokeText(label, 256, 86);
    g.fillText(label, 256, 86);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [label, color]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[2.2, 1, 1.2]} />
        <meshStandardMaterial color="#8a6a46" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.95, 0.55]} castShadow>
        <boxGeometry args={[2.2, 0.7, 0.08]} />
        <meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, 1.0, 0.55]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 2, 8]} />
          <meshStandardMaterial color="#5a4630" />
        </mesh>
      ))}
    </group>
  );
};

export const Seaweed: React.FC<{n?: number; seed?: number; z?: number}> = ({n = 30, seed = 4, z = -1}) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}).map(() => ({x: (r() - 0.5) * 14, z: z + (r() - 0.5) * 2, a: r() * 3}));
  }, [n, seed, z]);
  return (
    <>
      {items.map((q, i) => (
        <mesh key={i} position={[q.x, 0.04, q.z]} rotation={[-Math.PI / 2, 0, q.a]} scale={[0.5, 0.12, 1]}>
          <sphereGeometry args={[1, 10, 6]} />
          <meshStandardMaterial color={i % 2 ? '#2f6a2a' : '#4f7a1e'} roughness={0.8} />
        </mesh>
      ))}
    </>
  );
};

export const BirdsUp: React.FC<{t: number; from: number; origin: V3}> = ({t, from, origin}) => {
  if (t < from) return null;
  const u = t - from;
  return (
    <>
      {Array.from({length: 7}).map((_, i) => (
        <Bird key={i} spec={STORM_SKIMMER} position={[origin[0] + Math.sin(i * 2.3) * 2 + u * 1.5, origin[1] + u * (2 + (i % 3) * 0.8), origin[2] + Math.cos(i * 1.7) * 2 - u * 1]} rotation={[0, 0.8 + i * 0.3, 0.2]} pose={{t: t + i * 0.2, flap: 1, flapRate: 7}} />
      ))}
    </>
  );
};

export const Moon: React.FC = () => (
  <>
    <mesh position={[-40, 38, -80]}>
      <sphereGeometry args={[5, 24, 18]} />
      <meshBasicMaterial color="#f3f0e0" />
    </mesh>
    <ambientLight intensity={0.35} color="#5a78b8" />
    <directionalLight position={[-20, 30, -30]} intensity={0.9} color="#a8c0ff" />
  </>
);
