import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useTex} from '../lib/assets';
import {fbm, rng, smooth} from '../lib/util';

/** Uneven textured ground; exactly flat (y=0) inside flatR so characters stand on it. */
export const Ground: React.FC<{
  size?: number;
  flatR?: number;
  amp?: number;
  tint?: string;
  tex?: 'grass' | 'sand';
  repeat?: number;
  seed?: number;
  beachZ?: number; // below this z the ground slopes down into the sea
}> = ({size = 120, flatR = 6, amp = 1.2, tint = '#ffffff', tex = 'grass', repeat = 30, seed = 1, beachZ}) => {
  const map = useTex(tex === 'grass' ? 'textures/grass/grasslight-big.jpg' : 'textures/sand/sand_albedo.jpg', repeat);
  const bump = useTex(tex === 'grass' ? 'textures/grass/grasslight-big.jpg' : 'textures/sand/sand_bump.jpg', repeat, false);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 160, 160);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const base = new THREE.Color('#ffffff');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const k = smooth((r - flatR) / Math.max(1, flatR));
      const n = fbm(x * 0.06 + seed, z * 0.06 - seed, 4);
      pos.setY(i, n * amp * k + (beachZ !== undefined && z < beachZ ? -(beachZ - z) * 0.09 : 0));
      const v = 0.85 + 0.15 * fbm(x * 0.2, z * 0.2, 2);
      col[i * 3] = base.r * v; col[i * 3 + 1] = base.g * v; col[i * 3 + 2] = base.b * v;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [size, flatR, amp, seed, tex, beachZ]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={map} bumpMap={bump} bumpScale={tex === 'sand' ? 0.6 : 0.3} color={tint} vertexColors roughness={1} />
    </mesh>
  );
};

/** Real grass: thin curved blades, dark at the root and light at the tip. */
const bladeGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const segs = 4;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const v = i / segs;
      const w = 0.035 * (1 - v * 0.92);
      const bend = v * v * 0.35;
      pos.push(-w / 2, v, bend, w / 2, v, bend);
      const c = 0.35 + 0.65 * v;
      col.push(c, c, c, c, c, c);
      if (i < segs) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
})();

export const GrassTufts: React.FC<{count?: number; area?: number; clearR?: number; h?: number; seed?: number; color?: string; center?: [number, number]}> = ({
  count = 2500, area = 30, clearR = 1.2, h = 0.18, seed = 3, color = '#4f7d2a', center = [0, 0],
}) => {
  const mesh = useMemo(() => {
    const N = count * 6;
    const mat = new THREE.MeshStandardMaterial({roughness: 0.85, vertexColors: true, side: THREE.DoubleSide});
    const m = new THREE.InstancedMesh(bladeGeo(), mat, N);
    const r = rng(seed);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const base = new THREE.Color(color);
    let n = 0;
    while (n < N) {
      // clumps
      const cx = center[0] + (r() - 0.5) * area, cz = center[1] + (r() - 0.5) * area;
      if (Math.hypot(cx - center[0], cz - center[1]) < clearR) continue;
      const k = 4 + Math.floor(r() * 8);
      for (let j = 0; j < k && n < N; j++) {
        o.position.set(cx + (r() - 0.5) * 0.12, -0.01, cz + (r() - 0.5) * 0.12);
        o.rotation.set((r() - 0.5) * 0.3, r() * 6.28, 0);
        const hh = h * (0.45 + r() * 0.9);
        o.scale.set(0.8 + r() * 0.6, hh, hh);
        o.updateMatrix();
        m.setMatrixAt(n, o.matrix);
        c.copy(base).offsetHSL((r() - 0.5) * 0.06, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
        m.setColorAt(n, c);
        n++;
      }
    }
    m.receiveShadow = true;
    m.castShadow = false;
    return m;
  }, [count, area, clearR, h, seed, color, center[0], center[1]]);
  return <primitive object={mesh} />;
};

/** A leaf-cluster alpha card drawn once on a canvas */
let LEAF: THREE.Texture | null = null;
const leafTex = () => {
  if (LEAF) return LEAF;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  let seed = 99;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) {
    const x = 50 + r() * 156, y = 50 + r() * 156, a = r() * 6.28, L = 46 + r() * 40;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const sh = 150 + Math.floor(r() * 90);
    g.fillStyle = `rgb(${sh},${sh},${sh})`;
    g.beginPath();
    g.ellipse(0, 0, L, L * 0.36, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `rgba(80,80,80,0.6)`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-L, 0);
    g.lineTo(L, 0);
    g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  LEAF = t;
  return t;
};

type Cluster = {c: [number, number, number]; r: number};
/** Foliage: many leaf cards scattered through canopy clusters, one draw call. */
export const Foliage: React.FC<{clusters: Cluster[]; perCluster?: number; size?: number; colors?: string[]; seed?: number}> = ({
  clusters, perCluster = 220, size = 0.9, colors = ['#3d6e25', '#4c7f2c', '#2f5a1e', '#5a8a33'], seed = 5,
}) => {
  const mesh = useMemo(() => {
    const N = clusters.length * perCluster;
    const mat = new THREE.MeshStandardMaterial({map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75});
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, N);
    const r = rng(seed);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    let n = 0;
    clusters.forEach((cl) => {
      for (let i = 0; i < perCluster; i++) {
        const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = cl.r * Math.pow(0.35 + 0.65 * r(), 0.5);
        const sxy = Math.sqrt(1 - u * u);
        o.position.set(cl.c[0] + rad * sxy * Math.cos(th), cl.c[1] + rad * u * 0.8, cl.c[2] + rad * sxy * Math.sin(th));
        o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28);
        o.scale.setScalar(size * (0.7 + r() * 0.6));
        o.updateMatrix();
        m.setMatrixAt(n, o.matrix);
        // lighter on top, darker inside/below
        const shade = 0.7 + 0.3 * ((u + 1) / 2) * (rad / cl.r);
        col.set(colors[Math.floor(r() * colors.length)]).multiplyScalar(shade);
        m.setColorAt(n, col);
        n++;
      }
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [clusters, perCluster, size, colors, seed]);
  return <primitive object={mesh} />;
};

const barkMat = () => new THREE.MeshStandardMaterial({color: '#6a5140', roughness: 1});

export const JungleTree: React.FC<{position: [number, number, number]; h?: number; seed?: number; sway?: number}> = ({
  position, h = 8, seed = 1, sway = 0,
}) => {
  const bark = useTex('textures/bark/bark_albedo.jpg', [1, 3]);
  const barkB = useTex('textures/bark/bark_bump.jpg', [1, 3], false);
  const data = useMemo(() => {
    const r = rng(seed);
    const clusters: Cluster[] = [];
    const branches: {a: number; tilt: number; len: number; y: number}[] = [];
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, d = h * (0.12 + r() * 0.18), y = h * (0.72 + r() * 0.25);
      clusters.push({c: [Math.cos(a) * d, y, Math.sin(a) * d], r: h * (0.16 + r() * 0.1)});
      branches.push({a, tilt: 0.7 + r() * 0.3, len: d * 1.3, y: y - h * 0.12});
    }
    clusters.push({c: [0, h * 1.0, 0], r: h * 0.2});
    return {clusters, branches};
  }, [h, seed]);
  const mat = useMemo(barkMat, []);
  mat.map = bark;
  mat.bumpMap = barkB;
  mat.bumpScale = 1.5;
  mat.color.set('#ffffff');
  return (
    <group position={position} rotation={[0, 0, sway]}>
      <mesh position={[0, h * 0.45, 0]} material={mat} castShadow receiveShadow>
        <cylinderGeometry args={[h * 0.022, h * 0.04, h * 0.9, 16]} />
      </mesh>
      {data.branches.map((b, i) => (
        <group key={i} position={[0, b.y, 0]} rotation={[0, -b.a, 0]}>
          <mesh position={[b.len / 2 * Math.sin(b.tilt), b.len / 2 * Math.cos(b.tilt), 0]} rotation={[0, 0, -b.tilt]} material={mat} castShadow>
            <cylinderGeometry args={[h * 0.008, h * 0.016, b.len, 8]} />
          </mesh>
        </group>
      ))}
      <Foliage clusters={data.clusters} perCluster={230} size={h * 0.13} seed={seed} />
    </group>
  );
};

export const PalmTree: React.FC<{position: [number, number, number]; h?: number; lean?: number; rotY?: number; t?: number}> = ({
  position, h = 6, lean = 0.25, rotY = 0, t = 0,
}) => {
  const segs = 7;
  const fronds = 8;
  let x = 0, y = 0;
  const trunk: React.ReactNode[] = [];
  for (let i = 0; i < segs; i++) {
    const a = lean * (i / segs) * 1.4;
    const len = h / segs;
    const cx = x + Math.sin(a) * len * 0.5, cy = y + Math.cos(a) * len * 0.5;
    trunk.push(
      <mesh key={i} position={[cx, cy, 0]} rotation={[0, 0, -a]} castShadow>
        <cylinderGeometry args={[0.13 - i * 0.008, 0.16 - i * 0.008, len * 1.05, 8]} />
        <meshStandardMaterial color={i % 2 ? '#8a6a45' : '#7a5c3a'} roughness={1} />
      </mesh>,
    );
    x += Math.sin(a) * len;
    y += Math.cos(a) * len;
  }
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {trunk}
      <group position={[x, y, 0]}>
        {Array.from({length: fronds}).map((_, i) => {
          const yaw = (i / fronds) * Math.PI * 2;
          const droop = 0.5 + 0.08 * Math.sin(t * 1.7 + i);
          return (
            <group key={i} rotation={[0, yaw, 0]}>
              <group rotation={[0, 0, -droop]}>
                <mesh position={[1.2, 0, 0]} scale={[1.3, 0.04, 0.32]} castShadow>
                  <sphereGeometry args={[1, 16, 8]} />
                  <meshStandardMaterial color={i % 2 ? '#3f7d2b' : '#4b8f33'} roughness={0.8} side={THREE.DoubleSide} />
                </mesh>
              </group>
            </group>
          );
        })}
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.22, 10, 8]} />
          <meshStandardMaterial color="#5b4a2a" roughness={1} />
        </mesh>
      </group>
    </group>
  );
};

const rockGeoCache = new Map<number, THREE.BufferGeometry>();
const rockGeo = (seed: number) => {
  if (rockGeoCache.has(seed)) return rockGeoCache.get(seed)!;
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.6 + seed, v.y * 1.6 + v.z * 1.3 - seed, 5);
    v.multiplyScalar(1 + n * 0.35);
    if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.3; // flat-ish bottom that sits in the ground
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  rockGeoCache.set(seed, g);
  return g;
};

export const Rock: React.FC<{position: [number, number, number]; s?: number; seed?: number; color?: string}> = ({
  position, s = 1, seed = 1, color = '#ffffff',
}) => {
  const detail = useTex('textures/rock/rock_albedo.jpg', 1);
  const bumpR = useTex('textures/rock/rock_bump.jpg', 1, false);
  const r = rng(seed);
  return (
    <mesh geometry={rockGeo(seed % 6)} position={position} scale={[s * (0.9 + r() * 0.5), s * (0.6 + r() * 0.3), s * (0.8 + r() * 0.4)]} rotation={[0, r() * 6, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={color} map={detail} bumpMap={bumpR} bumpScale={2} roughness={0.92} />
    </mesh>
  );
};

export const Bush: React.FC<{position: [number, number, number]; s?: number; seed?: number; color?: string}> = ({
  position, s = 1, seed = 1, color = '#35632a',
}) => {
  const clusters = useMemo(() => {
    const r = rng(seed);
    return [0, 1, 2, 3].map(() => ({c: [position[0] + (r() - 0.5) * s, position[1] + s * 0.4 + r() * s * 0.25, position[2] + (r() - 0.5) * s] as [number, number, number], r: s * (0.35 + r() * 0.2)}));
  }, [position[0], position[1], position[2], s, seed]);
  const cols = useMemo(() => {
    const b = new THREE.Color(color);
    return [b.clone().offsetHSL(0, 0, 0.05).getStyle(), b.getStyle(), b.clone().offsetHSL(0.02, 0, -0.06).getStyle()];
  }, [color]);
  return <Foliage clusters={clusters} perCluster={160} size={s * 0.32} colors={cols} seed={seed + 50} />;
};

export const Ocean: React.FC<{t: number; size?: number; y?: number; color?: string; repeat?: number}> = ({
  t, size = 3000, y = 0, color = '#1b86a3', repeat = 120,
}) => {
  const n = useTex('textures/water/waternormals.jpg', repeat, false);
  n.offset.set(t * 0.012, t * 0.008);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={color} normalMap={n} normalScale={new THREE.Vector2(0.6, 0.6)} roughness={0.06} metalness={0.15} />
    </mesh>
  );
};

/** The broken shipping crate the two chickens arrived in */
export const BrokenCrate: React.FC<React.JSX.IntrinsicElements['group']> = (props) => {
  const wood = useTex('textures/wood/hardwood2_diffuse.jpg', 1);
  const bump = useTex('textures/wood/hardwood2_bump.jpg', 1, false);
  const plank = (pos: [number, number, number], rot: [number, number, number], sz: [number, number, number], k: number) => (
    <mesh key={k} position={pos} rotation={rot} castShadow receiveShadow>
      <boxGeometry args={sz} />
      <meshStandardMaterial map={wood} bumpMap={bump} bumpScale={0.02} color="#c9a274" roughness={0.9} />
    </mesh>
  );
  return (
    <group {...props}>
      {plank([0, 0.03, 0], [0, 0, 0], [0.9, 0.06, 0.7], 0)}
      {plank([0, 0.3, -0.34], [0, 0, 0], [0.9, 0.55, 0.05], 1)}
      {plank([-0.44, 0.3, 0], [0, 0, 0], [0.05, 0.55, 0.7], 2)}
      {plank([0.2, 0.18, 0.36], [0, 0, 0.35], [0.5, 0.3, 0.05], 3)}
      {plank([0.75, 0.04, 0.55], [0, 0.6, 0], [0.7, 0.05, 0.14], 4)}
      {plank([1.1, 0.03, -0.3], [0, -0.3, 0.05], [0.6, 0.05, 0.14], 5)}
      {plank([-0.9, 0.03, 0.5], [0, 1.1, 0], [0.55, 0.05, 0.14], 6)}
    </group>
  );
};

/** Clean gradient sky with a soft sun glow (no buildings or props from a photo). */
export const Sky: React.FC<{top?: string; horizon?: string; sunDir?: [number, number, number]; sunColor?: string; glow?: number}> = ({
  top = '#4f93d6', horizon = '#d8ecf7', sunDir = [0.4, 0.25, -1], sunColor = '#fff1d0', glow = 0.6,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: {value: new THREE.Color(top)},
          uHor: {value: new THREE.Color(horizon)},
          uSun: {value: new THREE.Vector3(...sunDir).normalize()},
          uSunC: {value: new THREE.Color(sunColor)},
          uGlow: {value: glow},
        },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
        fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunC; uniform float uGlow; varying vec3 vDir;
          void main(){ float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(uHor, uTop, pow(h, 0.55));
            float s = max(dot(normalize(vDir), uSun), 0.0);
            c += uSunC * (pow(s, 12.0) * 0.35 + pow(s, 400.0) * 1.5) * uGlow;
            if (vDir.y < 0.0) c = uHor;
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [top, horizon, sunDir[0], sunDir[1], sunDir[2], sunColor, glow],
  );
  return (
    <mesh material={mat} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[2500, 32, 16]} />
    </mesh>
  );
};
