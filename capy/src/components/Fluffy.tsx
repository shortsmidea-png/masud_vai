import React, {useMemo} from 'react';
import * as THREE from 'three';

/**
 * Shell-rendered feathers: the surface is drawn N times, each shell pushed out along
 * the normal and combed back/down, with a strand mask that thins out toward the tips.
 * Gives soft, real-looking plumage without any downloaded model.
 */

let STRAND: THREE.Texture | null = null;
const strandTex = () => {
  if (STRAND) return STRAND;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const img = g.createImageData(64, 64);
  let seed = 1234567;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // elongated strands: values vary slowly along v, quickly along u
  const col = new Float32Array(64);
  for (let x = 0; x < 64; x++) col[x] = r();
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const v = Math.max(0, Math.min(1, col[x] * 0.75 + r() * 0.25));
      const i = (y * 64 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v * 255;
      img.data[i + 3] = 255;
    }
    if (y % 3 === 2) for (let x = 0; x < 64; x++) col[x] = col[x] * 0.4 + r() * 0.6;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  STRAND = t;
  return t;
};

const SHELLS = 12;
const matCache = new Map<string, THREE.MeshStandardMaterial>();

export const shellMaterial = (color: string, layer: number, len: number, rep: [number, number], rough: number, glow = 0) => {
  const key = [color, layer, len.toFixed(4), rep.join('x'), rough, glow.toFixed(2)].join('|');
  const hit = matCache.get(key);
  if (hit) return hit;
  const f = layer / SHELLS;
  const tex = strandTex().clone();
  tex.needsUpdate = true;
  tex.repeat.set(rep[0], rep[1]);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.55 + 0.5 * f),
    roughness: rough,
    alphaMap: tex,
    alphaTest: 0.25 + f * 0.6,
    emissive: new THREE.Color('#ff6a00'),
    emissiveIntensity: glow * (0.4 + f),
  });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float fOff = ${(f * len).toFixed(5)};
       transformed += normal * fOff + vec3(-0.55, -0.45, 0.0) * fOff * ${(f * 0.9).toFixed(3)};`,
    );
  };
  matCache.set(key, m);
  return m;
};

const geoCache = new Map<string, THREE.BufferGeometry>();
export const sphereGeo = (ws = 48, hs = 32) => {
  const k = 's' + ws + 'x' + hs;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(1, ws, hs));
  return geoCache.get(k)!;
};
export const neckGeo = (top: number, bot: number, h: number) => {
  const k = ['n', top, bot, h].join('|');
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CylinderGeometry(top, bot, h, 28, 6, false));
  return geoCache.get(k)!;
};

/** A feathered mesh: solid base + shells. `len` = feather length in metres. */
export const Fluffy: React.FC<{
  geo: THREE.BufferGeometry;
  color: string;
  len: number;
  scale?: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  rep?: [number, number];
  rough?: number;
  glow?: number;
  shells?: boolean;
}> = ({geo, color, len, scale = [1, 1, 1], position, rotation, rep = [3, 2], rough = 0.85, glow = 0, shells = true}) => {
  const avg = (scale[0] + scale[1] + scale[2]) / 3;
  const local = len / Math.max(1e-4, avg);
  const base = useMemo(
    () => new THREE.MeshStandardMaterial({color: new THREE.Color(color).multiplyScalar(0.5), roughness: rough}),
    [color, rough],
  );
  base.emissive.set('#ff6a00');
  base.emissiveIntensity = glow * 0.5;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={base} castShadow receiveShadow />
      {shells &&
        Array.from({length: SHELLS}).map((_, i) => (
          <mesh key={i} geometry={geo} material={shellMaterial(color, i + 1, local, rep, rough, glow > 0 ? Math.round(glow * 20) / 20 : 0)} castShadow={i < 4} receiveShadow />
        ))}
    </group>
  );
};
