import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Fluffy, sphereGeo} from './Fluffy';

/** Every descendant is built from the same capybara body plan: barrel body, blocky head, short legs. +x is forward. */
export type CapySpec = {
  s: number; // overall scale (1 = 1.2 m long capybara)
  bodyLen: number;
  bodyH: number;
  bodyW: number;
  legLen: number;
  legR: number;
  headL: number;
  headH: number;
  headW: number;
  snout: number; // snout length multiplier
  color: string;
  bellyColor?: string;
  headColor?: string;
  legColor?: string;
  fur: number; // fur length (m), 0 = sleek wet skin
  rough?: number;
  eye: number;
  eyeFwd?: number; // 0 = side eyes, 1 = forward-facing hunter eyes
  iris?: string;
  glowEyes?: boolean;
  ear: number;
  incisor?: number; // visible front-teeth length multiplier
  fangs?: boolean; // sharp hunting teeth
  limbs: 'legs' | 'flippers' | 'glide';
  tail?: 'none' | 'paddle' | 'flat' | 'bushy';
  tailColor?: string;
  nostrilsTop?: boolean;
  spines?: string; // spine colour (Thorn Guard)
  spineTip?: string;
  spineLen?: number;
  membrane?: string; // glide skin colour
  stripe?: string; // dark stripe along back
};

export type CapyPose = {
  t: number;
  walk?: number; // stride amplitude 0..1
  rate?: number; // stride cycles per second
  mouth?: number; // 0..1
  chew?: number; // 0..1 chewing speed amount
  headPitch?: number; // + looks down
  headYaw?: number;
  bodyPitch?: number; // + nose down
  swim?: number; // 0..1 legs/flippers paddling
  spread?: number; // glide: limbs spread 0..1
  bob?: number;
  glow?: number;
  erect?: number; // spines raised 0..1 (1 = fully)
  crouch?: number; // 0..1 body lowered
};

const Mat: React.FC<{c: string; r?: number; e?: string; ei?: number; cc?: number}> = ({c, r = 0.8, e, ei = 0, cc = 0}) => (
  <meshPhysicalMaterial color={c} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} clearcoat={cc} clearcoatRoughness={0.35} />
);

const sg = () => sphereGeo(24, 16);

export const Capy: React.FC<{spec: CapySpec; pose: CapyPose; position?: [number, number, number]; rotY?: number; scale?: number; lod?: 'hi' | 'lo'}> = ({spec: S, pose: P, position = [0, 0, 0], rotY = 0, scale = 1, lod = 'hi'}) => {
  const t = P.t;
  const walk = P.walk ?? 0;
  const rate = P.rate ?? 1.4;
  const ph = t * rate * Math.PI * 2;
  const swim = P.swim ?? 0;
  const spread = P.spread ?? 0;
  const crouch = P.crouch ?? 0;
  const bob = (P.bob ?? 1) * (Math.sin(t * 2.2) * 0.006 + Math.abs(Math.sin(ph)) * 0.012 * walk);
  const legLen = S.legLen * (1 - 0.35 * crouch);
  const bodyY = legLen + S.bodyH * 0.55 + bob;
  const Lh = legLen + S.bodyH * 0.27; // pivot to ground
  const mouth = P.mouth ?? 0;
  const chew = (P.chew ?? 0) * (0.5 + 0.5 * Math.sin(t * 11));
  const jaw = Math.max(mouth, chew * 0.5);
  const flip = S.limbs === 'flippers';
  const glide = S.limbs === 'glide';
  const fur = S.fur;
  const headColor = S.headColor ?? S.color;
  const legColor = S.legColor ?? S.color;
  const belly = S.bellyColor ?? S.color;
  const bl = S.bodyLen;
  const hipX = bl * 0.33;
  const spineN = S.spines ? 14 : 0;
  const erect = P.erect ?? 0.6;
  const sleek = fur <= 0.0005 || lod === 'lo';
  const spreadNow = glide ? Math.max(spread, 0) : 0;

  const matte = lod === 'lo' && fur > 0.0005;
  const bodyMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: matte ? new THREE.Color(S.color).multiplyScalar(0.78) : S.color, roughness: matte ? 0.95 : S.rough ?? 0.45, clearcoat: matte ? 0 : 0.6, clearcoatRoughness: 0.3}), [S.color, S.rough, matte]);
  const headMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: matte ? new THREE.Color(headColor).multiplyScalar(0.78) : headColor, roughness: matte ? 0.95 : S.rough ?? 0.45, clearcoat: matte ? 0 : 0.6, clearcoatRoughness: 0.3}), [headColor, S.rough, matte]);

  const BodyPart = ({scale, position, rotation, color, mat}: {scale: [number, number, number]; position?: [number, number, number]; rotation?: [number, number, number]; color: string; mat: THREE.Material}) =>
    sleek ? (
      <mesh geometry={sg()} material={mat} scale={scale} position={position} rotation={rotation} castShadow receiveShadow />
    ) : (
      <Fluffy geo={sg()} color={color} len={fur} scale={scale} position={position} rotation={rotation} rep={[4, 3]} rough={0.9} />
    );

  const legPos: [number, number, number, number][] = [
    [hipX, 1, 0, 0],
    [hipX, -1, 0, 1],
    [-hipX, 1, 0, 1],
    [-hipX, -1, 0, 0],
  ];

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={S.s * scale}>
      <group position={[0, bodyY, 0]} rotation={[0, 0, -(P.bodyPitch ?? 0)]}>
        {/* body */}
        <BodyPart scale={[bl / 2, S.bodyH / 2, S.bodyW / 2]} color={S.color} mat={bodyMat} />
        <BodyPart scale={[bl * 0.4, S.bodyH * 0.4, S.bodyW * 0.42]} position={[-bl * 0.06, -S.bodyH * 0.18, 0]} color={belly} mat={bodyMat} />
        {S.stripe && <mesh position={[-bl * 0.02, S.bodyH * 0.46, 0]} scale={[bl * 0.42, S.bodyH * 0.07, S.bodyW * 0.12]} geometry={sg()}><Mat c={S.stripe} r={0.9} /></mesh>}

        {/* head */}
        <group position={[bl * 0.46, S.bodyH * 0.12, 0]} rotation={[0, P.headYaw ?? 0, -(P.headPitch ?? 0)]}>
          <BodyPart scale={[S.headL * 0.5, S.headH * 0.5, S.headW * 0.5]} position={[S.headL * 0.3, 0, 0]} color={headColor} mat={headMat} />
          <BodyPart scale={[S.headL * 0.36 * S.snout, S.headH * 0.44, S.headW * 0.46]} position={[S.headL * (0.55 + 0.12 * S.snout), -S.headH * 0.06, 0]} color={headColor} mat={headMat} />
          {/* nose */}
          <mesh geometry={sg()} position={[S.headL * (0.55 + 0.12 * S.snout + 0.34 * S.snout), S.headH * (S.nostrilsTop ? 0.18 : -0.02), 0]} scale={[S.headL * 0.06, S.headH * 0.2, S.headW * 0.3]}><Mat c="#1e1512" r={0.4} /></mesh>
          {/* nostrils */}
          {[-1, 1].map((sd) => (
            <mesh key={'n' + sd} geometry={sg()} position={[S.headL * (0.55 + 0.12 * S.snout + 0.3 * S.snout), S.headH * (S.nostrilsTop ? 0.3 : 0.08), sd * S.headW * 0.12]} scale={[S.headL * 0.03, S.headH * 0.04, S.headW * 0.04]}><Mat c="#050302" r={0.5} /></mesh>
          ))}
          {/* lower jaw */}
          <group position={[S.headL * 0.45, -S.headH * 0.28, 0]} rotation={[0, 0, -jaw * 0.6]}>
            <mesh geometry={sg()} position={[S.headL * 0.16 * S.snout, -S.headH * 0.02, 0]} scale={[S.headL * 0.26 * S.snout, S.headH * 0.14, S.headW * 0.36]} castShadow>
              <Mat c={headColor} r={0.8} />
            </mesh>
            {S.fangs && [-1, 1].map((sd) => (
              <mesh key={'lf' + sd} position={[S.headL * 0.34 * S.snout, S.headH * 0.1, sd * S.headW * 0.18]} rotation={[0, 0, 0]} scale={[0.012, 0.05, 0.012]}>
                <coneGeometry args={[1, 1, 6]} />
                <Mat c="#f3efe0" r={0.3} />
              </mesh>
            ))}
          </group>
          {/* incisors */}
          {[-1, 1].map((sd) => (
            <mesh key={'in' + sd} position={[S.headL * (0.55 + 0.12 * S.snout + 0.3 * S.snout), -S.headH * (0.12 + jaw * 0.04), sd * S.headW * 0.07]} scale={[S.headL * 0.03, S.headH * 0.11 * (S.incisor ?? 1), S.headW * 0.05]} castShadow>
              <boxGeometry args={[1, 1, 1]} />
              <Mat c={S.fangs ? '#f6f0dc' : '#d9b46a'} r={0.35} />
            </mesh>
          ))}
          {S.fangs && [-1, 1].map((sd) => (
            <mesh key={'uf' + sd} position={[S.headL * (0.55 + 0.12 * S.snout + 0.22 * S.snout), -S.headH * 0.2, sd * S.headW * 0.22]} rotation={[Math.PI, 0, 0]} scale={[0.014, 0.06, 0.014]}>
              <coneGeometry args={[1, 1, 6]} />
              <Mat c="#f6f0dc" r={0.3} />
            </mesh>
          ))}
          {/* eyes */}
          {[-1, 1].map((sd) => {
            const fwd = S.eyeFwd ?? 0;
            return (
              <group key={'e' + sd} position={[S.headL * (0.34 + fwd * 0.2), S.headH * 0.2, sd * S.headW * (0.42 - fwd * 0.12)]} rotation={[0, sd * (1 - fwd * 0.7) * -0.15, 0]}>
                <mesh geometry={sg()} scale={[S.eye * 1.1, S.eye * 1.05, S.eye * 0.6]} position={[0, 0, sd * 0.003]}><Mat c="#f4efe4" r={0.25} /></mesh>
                <mesh geometry={sg()} scale={[S.eye * 0.72, S.eye * 0.72, S.eye * 0.4]} position={[S.eye * 0.2, 0, sd * S.eye * 0.35]}><Mat c={S.iris ?? '#2a1a10'} r={0.2} e={S.glowEyes ? '#ffcf30' : '#000'} ei={S.glowEyes ? 1.6 : 0} /></mesh>
                {!S.glowEyes && <mesh geometry={sg()} scale={[S.eye * 0.3, S.eye * 0.3, S.eye * 0.2]} position={[S.eye * 0.35, S.eye * 0.2, sd * S.eye * 0.55]}><meshBasicMaterial color="#ffffff" /></mesh>}
              </group>
            );
          })}
          {/* ears */}
          {[-1, 1].map((sd) => (
            <mesh key={'ear' + sd} geometry={sg()} position={[S.headL * 0.1, S.headH * 0.5, sd * S.headW * 0.3]} rotation={[sd * 0.5, 0, sd * 0.2]} scale={[S.ear * 0.6, S.ear, S.ear * 0.35]} castShadow>
              <Mat c={headColor} r={0.8} />
            </mesh>
          ))}
        </group>

        {/* limbs */}
        {!glide && !flip &&
          legPos.map(([x, side, , g], i) => {
            const sw = Math.sin(ph + g * Math.PI) * 0.55 * walk + Math.sin(t * 9 + g * 3) * 0.5 * swim;
            const trail = swim * 0.9;
            return (
              <group key={i} position={[x, -S.bodyH * 0.28, side * S.bodyW * 0.32]} rotation={[0, 0, sw - trail * (x > 0 ? 0.6 : 1.0)]}>
                <mesh geometry={sg()} position={[0, -Lh * 0.12, 0]} scale={[S.legR * 1.35, Lh * 0.26, S.legR * 1.25]} castShadow>
                  <Mat c={legColor} r={0.8} />
                </mesh>
                <mesh position={[0, -Lh * 0.48, 0]} scale={[S.legR, Lh * 0.92, S.legR]} castShadow>
                  <cylinderGeometry args={[1, 0.85, 1, 12]} />
                  <Mat c={legColor} r={0.8} />
                </mesh>
                <mesh geometry={sg()} position={[S.legR * 0.8, -Lh * 0.94, 0]} scale={[S.legR * 1.4, Lh * 0.05 + S.legR * 0.22, S.legR * 1.1]} castShadow>
                  <Mat c="#2a1d16" r={0.8} />
                </mesh>
              </group>
            );
          })}
        {flip &&
          legPos.map(([x, side, , g], i) => {
            const sw = Math.sin(t * 5 + g * Math.PI) * 0.45 * (0.3 + swim);
            return (
              <group key={i} position={[x * 1.05, -S.bodyH * 0.2, side * S.bodyW * 0.42]} rotation={[side * (0.9 + sw), 0, -0.3 + sw * 0.4]}>
                <mesh geometry={sg()} position={[0.02, -legLen * 0.55, 0]} scale={[S.legR * 3.2, legLen * 0.9, S.legR * 0.5]} castShadow>
                  <Mat c={headColor} r={0.35} cc={0.6} />
                </mesh>
              </group>
            );
          })}
        {glide && (
          <>
            {legPos.map(([x, side, , g], i) => {
              const k = spreadNow;
              return (
                <group key={i} position={[x, -S.bodyH * 0.2, side * S.bodyW * 0.38]} rotation={[side * (0.2 + k * 1.15), 0, 0]}>
                  <mesh position={[0, -Lh * 0.45, 0]} scale={[S.legR, Lh * 0.85, S.legR]} castShadow>
                    <cylinderGeometry args={[1, 0.8, 1, 10]} />
                    <Mat c={legColor} r={0.8} />
                  </mesh>
                </group>
              );
            })}
            {[-1, 1].map((sd) => (
              <Membrane key={'m' + sd} side={sd} bl={bl} bw={S.bodyW} span={(0.22 + 0.9 * spreadNow) * S.bodyLen} y={-S.bodyH * 0.12} color={S.membrane ?? S.color} k={spreadNow} t={t} />
            ))}
          </>
        )}

        {/* tail */}
        {S.tail === 'paddle' && <mesh geometry={sg()} position={[-bl * 0.58, -S.bodyH * 0.05, 0]} rotation={[0, 0, Math.sin(t * 3) * 0.3]} scale={[bl * 0.24, S.bodyH * 0.07, S.bodyW * 0.55]} castShadow><Mat c={headColor} r={0.4} cc={0.5} /></mesh>}
        {S.tail === 'flat' && <mesh geometry={sg()} position={[-bl * 0.62, 0, 0]} rotation={[0, 0, 0.1 + Math.sin(t * 1.5) * 0.1]} scale={[bl * 0.34, S.bodyH * 0.07, S.bodyW * 0.42]} castShadow><Mat c={S.tailColor ?? S.color} r={0.8} /></mesh>}
        {S.tail === 'bushy' && <mesh geometry={sg()} position={[-bl * 0.66, S.bodyH * 0.05, 0]} rotation={[0, 0, 0.2]} scale={[bl * 0.3, S.bodyH * 0.2, S.bodyW * 0.28]} castShadow><Mat c={S.tailColor ?? S.color} r={0.9} /></mesh>}

        {/* spines */}
        {Array.from({length: spineN}).map((_, i) => {
          const u = i / (spineN - 1);
          const x = (0.4 - u * 0.95) * bl;
          const rowZ = [-0.55, -0.2, 0.2, 0.55];
          return rowZ.map((z, j) => {
            const L = (S.spineLen ?? 0.2) * (0.7 + 0.5 * Math.sin(u * 3.0 + j)) * (0.35 + 0.65 * erect);
            const bz = z * S.bodyW * 0.5;
            const by = S.bodyH * 0.5 * Math.sqrt(Math.max(0.05, 1 - z * z * 0.55 - Math.pow((x / (bl / 2)), 2) * 0.7));
            return (
              <group key={i + '_' + j} position={[x, by * 0.9, bz]} rotation={[z * 0.6, 0, -0.7 + u * 0.5 - 0.2 * erect]}>
                <mesh position={[0, L / 2, 0]} scale={[0.017, L, 0.017]} castShadow>
                  <coneGeometry args={[1, 1, 6]} />
                  <Mat c={S.spines ?? '#e8dcc0'} r={0.5} />
                </mesh>
                <mesh position={[0, L * 0.9, 0]} scale={[0.0105, L * 0.22, 0.0105]}>
                  <coneGeometry args={[1, 1, 6]} />
                  <Mat c={S.spineTip ?? '#8cff5a'} r={0.3} e={S.spineTip ?? '#8cff5a'} ei={0.5 + (P.glow ?? 0) * 2} />
                </mesh>
              </group>
            );
          });
        })}
      </group>
    </group>
  );
};

/** Skin wing between wrists and ankles. */
const Membrane: React.FC<{side: number; bl: number; bw: number; span: number; y: number; color: string; k: number; t: number}> = ({side, bl, bw, span, y, color, k, t}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v = new Float32Array(12);
    g.setAttribute('position', new THREE.BufferAttribute(v, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }, []);
  const flutter = Math.sin(t * 9) * 0.02 * k;
  const a = bw * 0.45;
  const pts = [
    [bl * 0.33, y, side * a],
    [bl * 0.36, y - 0.02 + flutter, side * (a + span)],
    [-bl * 0.34, y - 0.03 - flutter, side * (a + span * 0.9)],
    [-bl * 0.34, y, side * a],
  ];
  const arr = geo.attributes.position.array as Float32Array;
  pts.forEach((p, i) => p.forEach((c, j) => (arr[i * 3 + j] = c)));
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  if (k < 0.02) return null;
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={color} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
};

/* ---------- specs ---------- */
const BASE: CapySpec = {
  s: 1,
  bodyLen: 1.1,
  bodyH: 0.5,
  bodyW: 0.46,
  legLen: 0.26,
  legR: 0.085,
  headL: 0.5,
  headH: 0.34,
  headW: 0.34,
  snout: 1,
  color: '#8d6140',
  bellyColor: '#a9784f',
  headColor: '#7d5436',
  legColor: '#6e4a2e',
  fur: 0.035,
  eye: 0.026,
  ear: 0.05,
  limbs: 'legs',
  tail: 'none',
};
export const CAPY_M: CapySpec = {...BASE};
export const CAPY_F: CapySpec = {...BASE, s: 0.93, color: '#9b6c46', bellyColor: '#b98757', headColor: '#8a5d3d'};
export const CAPY_PUP: CapySpec = {...BASE, s: 0.38, color: '#a87a4c', bellyColor: '#c79864', headColor: '#a07046', eye: 0.032, headL: 0.46, headH: 0.34, headW: 0.34};
export const KELP_DRIFTER: CapySpec = {
  ...BASE,
  bodyLen: 1.7,
  bodyH: 0.44,
  bodyW: 0.4,
  color: '#3f6677',
  bellyColor: '#8fb0b8',
  headColor: '#3a5e70',
  legColor: '#3a5e70',
  fur: 0,
  rough: 0.32,
  headL: 0.46,
  headH: 0.26,
  headW: 0.28,
  snout: 0.75,
  eye: 0.03,
  ear: 0.0,
  limbs: 'flippers',
  tail: 'paddle',
  nostrilsTop: true,
  legR: 0.07,
  legLen: 0.22,
};
export const CLOUD_GLIDER: CapySpec = {
  ...BASE,
  s: 0.34,
  bodyLen: 0.85,
  bodyH: 0.36,
  bodyW: 0.3,
  color: '#c79868',
  bellyColor: '#f0dcc0',
  headColor: '#bb8a5c',
  legColor: '#a8784c',
  legR: 0.04,
  legLen: 0.16,
  headL: 0.34,
  headH: 0.28,
  headW: 0.27,
  snout: 0.6,
  eye: 0.05,
  ear: 0.07,
  fur: 0.03,
  limbs: 'glide',
  tail: 'flat',
  tailColor: '#7a5636',
  membrane: '#b88655',
};
export const TITAN_GRAZER: CapySpec = {
  ...BASE,
  s: 2.9,
  bodyLen: 1.35,
  bodyH: 0.66,
  bodyW: 0.6,
  legLen: 0.4,
  legR: 0.12,
  color: '#6a4a30',
  bellyColor: '#7c583a',
  headColor: '#5c3f28',
  legColor: '#52371f',
  headL: 0.52,
  headH: 0.4,
  headW: 0.38,
  snout: 1.05,
  eye: 0.03,
  ear: 0.06,
  fur: 0.05,
  incisor: 3.6,
};
export const HOLLOW_FANG: CapySpec = {
  ...BASE,
  s: 1.25,
  bodyLen: 1.2,
  bodyH: 0.44,
  bodyW: 0.34,
  legLen: 0.4,
  legR: 0.05,
  color: '#3a3844',
  bellyColor: '#555162',
  headColor: '#2f2d38',
  legColor: '#2a2832',
  headL: 0.46,
  headH: 0.24,
  headW: 0.22,
  snout: 1.0,
  eye: 0.035,
  eyeFwd: 0.9,
  glowEyes: true,
  ear: 0.07,
  fur: 0.03,
  fangs: true,
  incisor: 1.2,
  tail: 'flat',
  tailColor: '#2a2832',
};
export const THORN_GUARD: CapySpec = {
  ...BASE,
  s: 1.55,
  bodyLen: 1.2,
  bodyH: 0.58,
  bodyW: 0.54,
  legLen: 0.3,
  legR: 0.09,
  color: '#5a4a3a',
  bellyColor: '#7a6650',
  headColor: '#4a3c2e',
  legColor: '#40342a',
  headL: 0.4,
  headH: 0.3,
  headW: 0.3,
  fur: 0.03,
  eye: 0.028,
  ear: 0.05,
  spines: '#efe6cf',
  spineTip: '#8cff5a',
  spineLen: 0.3,
};

const mixHex = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const lerpCapy = (a: CapySpec, b: CapySpec, k: number): CapySpec => {
  const out: any = {};
  (Object.keys(a) as (keyof CapySpec)[]).forEach((key) => {
    const av: any = a[key];
    const bv: any = b[key];
    if (typeof av === 'number' && typeof bv === 'number') out[key] = av + (bv - av) * k;
    else if (typeof av === 'string' && typeof bv === 'string' && av.startsWith('#') && bv.startsWith('#')) out[key] = mixHex(av, bv, k);
    else out[key] = k < 0.5 ? av : bv;
  });
  (Object.keys(b) as (keyof CapySpec)[]).forEach((key) => {
    if (!(key in out)) out[key] = k < 0.5 ? a[key] : b[key];
  });
  return out as CapySpec;
};
