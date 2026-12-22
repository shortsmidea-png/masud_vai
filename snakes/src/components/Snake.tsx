import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3, clamp, smooth} from '../lib/util';

export type Pattern = 'saddle' | 'band' | 'diamond' | 'stripe' | 'plain' | 'blotch';
export type SnakeSpec = {
  len: number; // metres
  r: number; // max body radius (metres)
  base: string;
  belly: string;
  accent: string; // pattern colour
  edge?: string; // pattern border colour
  pattern: Pattern;
  period: number; // pattern period along the body (metres)
  head: {w: number; l: number; h: number; viper?: boolean; pits?: boolean; eye: string; slit?: boolean};
  tail: 'taper' | 'paddle' | 'rattle';
  rough?: number;
  coat?: number;
};

export const CORN: SnakeSpec = {
  len: 1.25, r: 0.032, base: '#d86a18', belly: '#efdcaa', accent: '#a82014', edge: '#1a1008', pattern: 'saddle', period: 0.1,
  head: {w: 0.032, l: 0.06, h: 0.024, eye: '#111111'}, tail: 'taper',
};
export const REEF: SnakeSpec = {
  len: 1.7, r: 0.042, base: '#5fb8d6', belly: '#e8f6fa', accent: '#10233a', pattern: 'band', period: 0.17,
  head: {w: 0.034, l: 0.07, h: 0.027, eye: '#0a0a0a'}, tail: 'paddle', rough: 0.25, coat: 0.6,
};
export const SKY: SnakeSpec = {
  len: 1.35, r: 0.026, base: '#2f9a40', belly: '#d8f0a8', accent: '#111611', edge: '#ff8a1a', pattern: 'band', period: 0.1,
  head: {w: 0.026, l: 0.06, h: 0.02, eye: '#ffcc33'}, tail: 'taper', rough: 0.3, coat: 0.5,
};
export const TITAN: SnakeSpec = {
  len: 12, r: 0.44, base: '#5c6630', belly: '#d9cfa0', accent: '#2a2412', edge: '#c9b46a', pattern: 'blotch', period: 1.1,
  head: {w: 0.36, l: 0.7, h: 0.26, eye: '#1a1208'}, tail: 'taper', rough: 0.55,
};
export const EATER: SnakeSpec = {
  len: 3.0, r: 0.07, base: '#101012', belly: '#f2efe0', accent: '#f4f0e0', pattern: 'band', period: 0.22,
  head: {w: 0.045, l: 0.14, h: 0.04, eye: '#e6c85a'}, tail: 'taper', rough: 0.22, coat: 0.7,
};
export const RATTLE: SnakeSpec = {
  len: 1.9, r: 0.06, base: '#8f7a4c', belly: '#e6d9b4', accent: '#2c1c10', edge: '#d9ccaa', pattern: 'diamond', period: 0.2,
  head: {w: 0.075, l: 0.12, h: 0.04, viper: true, pits: true, eye: '#d8b020', slit: true}, tail: 'rattle', rough: 0.6,
};
export const MOUSE_SNAKE: SnakeSpec = {...CORN, len: 0.5, r: 0.014};

// ---------- procedural scale bump ----------
let _bump: THREE.CanvasTexture | null = null;
const scaleBump = () => {
  if (_bump) return _bump;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 64, 64);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * 16 + (row % 2 ? 8 : 0);
      const y = row * 16;
      const gr = g.createRadialGradient(x + 8, y + 8, 1, x + 8, y + 8, 10);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(1, '#303030');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(x + 8, y + 8, 7.5, 9, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x + 8 - 16, y + 8, 7.5, 9, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _bump = t;
  return t;
};

// ---------- body profile ----------
const radiusAt = (spec: SnakeSpec, s: number) => {
  const neck = 0.55 + 0.45 * smooth(s / 0.09);
  const tailK = s > 0.55 ? Math.pow((s - 0.55) / 0.45, 1.35) : 0;
  const belly = 1 - tailK * 0.96;
  return neck * belly;
};

const cols = (spec: SnakeSpec) => ({
  base: new THREE.Color(spec.base),
  belly: new THREE.Color(spec.belly),
  accent: new THREE.Color(spec.accent),
  edge: new THREE.Color(spec.edge ?? spec.accent),
});

const patColor = (spec: SnakeSpec, C: ReturnType<typeof cols>, d: number, phi: number, out: THREE.Color) => {
  const sinp = Math.sin(phi);
  const cosp = Math.cos(phi);
  const u = (((d / spec.period) % 1) + 1) % 1;
  const isBelly = sinp < -0.55;
  out.copy(isBelly ? C.belly : C.base);
  switch (spec.pattern) {
    case 'saddle': {
      if (isBelly) {
        // checkerboard belly
        if (((Math.floor(d / (spec.period * 0.5)) + (cosp > 0 ? 1 : 0)) & 1) === 0) out.copy(C.accent).multiplyScalar(0.3);
        break;
      }
      const du = Math.abs(u - 0.5);
      if (sinp > 0.1 && du < 0.17) out.copy(C.accent);
      else if (sinp > 0.1 && du < 0.22) out.copy(C.edge);
      break;
    }
    case 'band': {
      if (u < 0.33) out.copy(C.accent);
      else if (spec.edge && u < 0.4 && !isBelly) out.copy(C.edge);
      break;
    }
    case 'diamond':
    case 'blotch': {
      if (isBelly) break;
      const du = Math.abs(u - 0.5) * 2;
      const dv = Math.abs(cosp) * (spec.pattern === 'blotch' ? 1.15 : 1.5);
      const k = du + dv * (sinp > -0.1 ? 1 : 2.5);
      if (k < 0.95) out.copy(C.accent);
      else if (k < 1.15 && sinp > 0) out.copy(C.edge);
      break;
    }
    case 'stripe': {
      if (Math.abs(cosp) > 0.8 && sinp > -0.3 && sinp < 0.5) out.copy(C.accent);
      break;
    }
    default:
      break;
  }
};

export type SnakeProps = {
  spec: SnakeSpec;
  spine: V3[]; // head first
  t: number;
  scale?: number;
  flat?: number; // 0..1 body flattening (gliding)
  mouth?: number; // 0..1
  tongue?: number; // 0..1 extension
  rattle?: number; // 0..1 shake amount
  glow?: string;
  lod?: 'hi' | 'lo';
  headLift?: number; // extra head pitch (rad) for rearing
  bulge?: [number, number]; // [position 0..1 along body, radius factor] a swallowed meal
  paddle?: number; // 0..1 overrides tail paddle strength
  rattleSize?: number; // 0..1 how developed the rattle is
  pitGlow?: string;
};

const Y: V3 = [0, 1, 0];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const frameAt = (spine: V3[], i: number) => {
  const a = spine[Math.max(0, i - 1)];
  const b = spine[Math.min(spine.length - 1, i + 1)];
  const F = norm(sub(a, b)); // toward the head
  let X = cross(Y, F);
  if (Math.hypot(...X) < 1e-3) X = [1, 0, 0];
  X = norm(X);
  const U = cross(F, X);
  return {F, X, U};
};

export const Snake: React.FC<SnakeProps> = ({spec, spine, t, scale = 1, flat = 0, mouth = 0, tongue = 0, rattle = 0, glow, lod = 'hi', headLift = 0, bulge, paddle, rattleSize = 1, pitGlow}) => {
  const N = spine.length - 1;
  const RAD = lod === 'hi' ? 20 : 8;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const nv = (N + 1) * (RAD + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
    const idx: number[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = i * (RAD + 1) + j;
        const b = (i + 1) * (RAD + 1) + j;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    g.setIndex(idx);
    return g;
  }, [N, RAD]);

  const C = useMemo(() => cols(spec), [spec]);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const col = geo.getAttribute('color') as THREE.BufferAttribute;
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const tmp = new THREE.Color();
  const seg = spec.len / N;
  const rattleTip = spec.tail === 'rattle';
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const {X, U} = frameAt(spine, i);
    let k = radiusAt(spec, s) * spec.r;
    let rx = k;
    let ry = k;
    if (flat > 0) {
      const f = flat * smooth(1 - Math.abs(s - 0.45) * 1.2);
      rx *= 1 + f * 1.9;
      ry *= 1 - f * 0.72;
    }
    const pk = paddle ?? (spec.tail === 'paddle' ? 1 : 0);
    if (pk > 0 && s > 0.72) {
      const p = smooth((s - 0.72) / 0.18) * (1 - smooth((s - 0.97) / 0.03));
      ry *= 1 + p * 2.4 * pk;
      rx *= 1 - p * 0.35 * pk;
      if (s > 0.9) {
        ry = Math.max(ry, spec.r * 0.5 * pk * (1 - (s - 0.9) * 8));
      }
    }
    if (bulge) {
      const b = Math.exp(-Math.pow((s - bulge[0]) / 0.045, 2));
      rx *= 1 + (bulge[1] - 1) * b;
      ry *= 1 + (bulge[1] - 1) * b;
    }
    const d = s * spec.len;
    const P = spine[i];
    for (let j = 0; j <= RAD; j++) {
      const phi = (j / RAD) * Math.PI * 2;
      const cx = Math.cos(phi) * rx;
      const cy = Math.sin(phi) * ry;
      const idx = i * (RAD + 1) + j;
      pos.setXYZ(idx, P[0] + X[0] * cx + U[0] * cy, P[1] + X[1] * cx + U[1] * cy, P[2] + X[2] * cx + U[2] * cy);
      patColor(spec, C, d, phi, tmp);
      if (i === 0) tmp.multiplyScalar(0.9);
      col.setXYZ(idx, tmp.r, tmp.g, tmp.b);
      uv.setXY(idx, (j / RAD) * Math.max(4, Math.round((spec.r * 2 * Math.PI) / 0.011)) , d / 0.011);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  // head frame
  const hf = frameAt(spine, 0);
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(...hf.X), new THREE.Vector3(...hf.U), new THREE.Vector3(...hf.F));
  const q = new THREE.Quaternion().setFromRotationMatrix(basis);
  if (headLift) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -headLift));
  const H = spec.head;
  const bump = lod === 'hi' ? scaleBump() : undefined;
  const flick = tongue;
  const tailF = frameAt(spine, N);
  const tailP = spine[N];
  const hw = H.w;
  const hh = H.h;
  const hl = H.l;

  return (
    <group scale={scale}>
      <mesh geometry={geo} castShadow receiveShadow frustumCulled={false}>
        <meshPhysicalMaterial
          vertexColors
          roughness={spec.rough ?? 0.42}
          clearcoat={spec.coat ?? 0.25}
          clearcoatRoughness={0.35}
          bumpMap={bump}
          bumpScale={lod === 'hi' ? 0.5 : 0}
          emissive={glow ?? '#000000'}
          emissiveIntensity={glow ? 0.6 : 0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {lod === 'lo' && (
        <group position={spine[0]} quaternion={q}>
          <mesh position={[0, 0, hl * 0.3]} scale={[hw, hh, hl * 0.7]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={spec.base} roughness={0.5} />
          </mesh>
        </group>
      )}
      {lod === 'hi' && (
      <group position={spine[0]} quaternion={q}>
        <mesh position={[0, 0, hl * 0.28]} scale={[hw, hh, hl * 0.62]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshPhysicalMaterial color={spec.base} roughness={spec.rough ?? 0.42} clearcoat={spec.coat ?? 0.25} />
        </mesh>
        {H.viper && (
          <mesh position={[0, 0.002, -hl * 0.02]} scale={[hw * 1.18, hh * 0.9, hl * 0.4]} castShadow>
            <sphereGeometry args={[1, 20, 14]} />
            <meshPhysicalMaterial color={spec.base} roughness={spec.rough ?? 0.5} />
          </mesh>
        )}
        {/* snout */}
        <mesh position={[0, -hh * 0.1, hl * 0.78]} scale={[hw * 0.62, hh * 0.62, hl * 0.3]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshPhysicalMaterial color={spec.base} roughness={spec.rough ?? 0.42} clearcoat={spec.coat ?? 0.25} />
        </mesh>
        {/* lower jaw (belly colour) */}
        <group position={[0, -hh * 0.55, hl * 0.12]} rotation={[mouth * 0.55, 0, 0]}>
          <mesh position={[0, 0, hl * 0.4]} scale={[hw * 0.78, hh * 0.35, hl * 0.52]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshPhysicalMaterial color={spec.belly} roughness={0.5} />
          </mesh>
          {mouth > 0.2 && (
            <mesh position={[0, hh * 0.3, hl * 0.4]} scale={[hw * 0.6, hh * 0.1, hl * 0.42]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshBasicMaterial color="#8a1830" />
            </mesh>
          )}
        </group>
        {/* eyes */}
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * hw * 0.82, hh * 0.3, hl * (H.viper ? 0.42 : 0.5)]}>
            <mesh scale={[hh * 0.3, hh * 0.3, hh * 0.3]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color={H.eye} roughness={0.2} />
            </mesh>
            <mesh position={[sd * hh * 0.1, 0, hh * 0.12]} scale={H.slit ? [hh * 0.05, hh * 0.24, hh * 0.1] : [hh * 0.17, hh * 0.17, hh * 0.17]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#050505" roughness={0.1} />
            </mesh>
          </group>
        ))}
        {H.pits &&
          [-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * hw * 0.78, -hh * 0.05, hl * 0.68]} scale={[hh * 0.09, hh * 0.09, hh * 0.09]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color={pitGlow ?? '#120808'} />
            </mesh>
          ))}
        {/* tongue */}
        {flick > 0.02 && (
          <group position={[0, -hh * 0.45, hl * 0.95]}>
            <mesh position={[0, 0, hl * 0.35 * flick]} scale={[hw * 0.04, hw * 0.04, hl * 0.7 * flick]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshBasicMaterial color="#d0102a" />
            </mesh>
            {[-1, 1].map((sd) => (
              <mesh key={sd} position={[sd * hw * 0.1 * flick, 0, hl * 0.78 * flick]} rotation={[0, sd * 0.35, 0]} scale={[hw * 0.035, hw * 0.035, hl * 0.3 * flick]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#d0102a" />
              </mesh>
            ))}
          </group>
        )}
      </group>
      )}
      {/* rattle */}
      {lod === 'hi' && (rattleTip || rattleSize < 1) && rattleSize > 0.05 && (
        <group position={tailP} quaternion={new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...tailF.X), new THREE.Vector3(...tailF.U), new THREE.Vector3(...tailF.F)))}>
          {Array.from({length: 7}).map((_, i) => {
            const sh = rattle * Math.sin(t * 55 + i * 1.7) * 0.02;
            const sz = spec.r * (0.5 + i * 0.1) * rattleSize;
            return (
              <mesh key={i} position={[sh * 0.5, sh * 0.5, -(0.015 + i * 0.03)]} scale={[sz * 0.8, sz * 0.8, 0.02]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#d9c89a" roughness={0.5} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};

const mixC = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
/** Blend two species (for morph shots). Pattern/tail switch at the halfway point. */
export const lerpSnake = (a: SnakeSpec, b: SnakeSpec, k: number): SnakeSpec => {
  const m = (x: number, y: number) => x + (y - x) * k;
  const far = k > 0.5 ? b : a;
  return {
    len: m(a.len, b.len),
    r: m(a.r, b.r),
    base: mixC(a.base, b.base, k),
    belly: mixC(a.belly, b.belly, k),
    accent: mixC(a.accent, b.accent, k),
    edge: mixC(a.edge ?? a.accent, b.edge ?? b.accent, k),
    pattern: far.pattern,
    period: m(a.period, b.period),
    head: {w: m(a.head.w, b.head.w), l: m(a.head.l, b.head.l), h: m(a.head.h, b.head.h), viper: far.head.viper, pits: far.head.pits, eye: far.head.eye, slit: far.head.slit},
    tail: far.tail,
    rough: m(a.rough ?? 0.42, b.rough ?? 0.42),
    coat: m(a.coat ?? 0.25, b.coat ?? 0.25),
  };
};

/** scale a species (length, thickness, head, pattern period) */
export const big = (s: SnakeSpec, k: number): SnakeSpec => ({
  ...s,
  len: s.len * k,
  r: s.r * k,
  period: s.period * k,
  head: {...s.head, w: s.head.w * k, l: s.head.l * k, h: s.head.h * k},
});
