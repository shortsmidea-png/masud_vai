import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage} from './common';
import {Hdri, Sun, useTex} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Bird, DUCK_F, DUCK_M} from '../components/Bird';
import {BrokenCrate, Ocean, PalmTree, Sky} from '../components/Env';
import {fbm, path3, rng, smooth} from '../lib/util';

/** Island height: an old, big island with a volcano (like a small New Zealand). */
export const islandH = (x: number, z: number) => {
  const a = Math.atan2(z, x);
  const r = Math.hypot(x, z) * (1 + 0.16 * fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 1, 3));
  const land = 18 * (1 - Math.pow(r / 100, 1.5));
  const hills = 5 * fbm(x * 0.03, z * 0.03, 4) * smooth((80 - r) / 40);
  const volcano = 52 * Math.exp(-Math.pow(r / 26, 2));
  const crater = -14 * Math.exp(-Math.pow(r / 5.5, 2));
  const h = land + hills + volcano + crater;
  return h > 0 ? h : Math.max(-12, h * 0.6);
};

// the beach spot where the crate landed: on the +z side, where height ~0.35
export const BEACH = (() => {
  let z = 60;
  for (; z < 140; z += 0.05) if (islandH(0, z) < 0.35) break;
  return {x: 0, z, y: islandH(0, z)};
})();

export const Terrain: React.FC = () => {
  const detail = useTex('textures/soil/detail_grey.jpg', 60);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(300, 300, 260, 260);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const sand = new THREE.Color('#e6cf9a'), g1 = new THREE.Color('#4c8a2c'), g2 = new THREE.Color('#2c5f20');
    const rock = new THREE.Color('#6e655b'), dark = new THREE.Color('#3b302a'), wet = new THREE.Color('#c9b27e');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = islandH(x, z);
      pos.setY(i, h);
      const n = fbm(x * 0.05, z * 0.05, 3);
      if (h < 0) c.copy(wet);
      else if (h < 1.4 + n) c.copy(sand);
      else if (h < 30 + n * 6) c.copy(g1).lerp(g2, smooth(0.5 + n));
      else if (h < 44) c.copy(rock);
      else c.copy(rock).lerp(dark, smooth((h - 44) / 8));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors map={detail} roughness={1} />
    </mesh>
  );
};

/** Thousands of trees as two instanced meshes. */
export const IslandForest: React.FC = () => {
  const {trunks, crowns} = useMemo(() => {
    const N = 3200;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 6), new THREE.MeshStandardMaterial({color: '#5a4330', roughness: 1}), N);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({roughness: 0.95, flatShading: true}), N);
    const r = rng(77);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let n = 0, guard = 0;
    while (n < N && guard++ < 60000) {
      const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220;
      const h = islandH(x, z);
      if (h < 2.2 || h > 31) continue;
      if (Math.hypot(x - BEACH.x, z - BEACH.z) < 30) continue;
      const th = 3 + r() * 4;
      o.position.set(x, h + th / 2 - 0.3, z); o.rotation.set(0, r() * 6, 0); o.scale.set(1, th, 1); o.updateMatrix();
      trunks.setMatrixAt(n, o.matrix);
      const cs = 2.6 + r() * 2.2;
      o.position.set(x, h + th + cs * 0.4, z); o.scale.set(cs, cs * 0.8, cs); o.updateMatrix();
      crowns.setMatrixAt(n, o.matrix);
      c.set(r() > 0.5 ? '#24501a' : '#33622a').offsetHSL((r() - 0.5) * 0.04, -0.1, (r() - 0.5) * 0.08);
      crowns.setColorAt(n, c);
      n++;
    }
    trunks.count = n; crowns.count = n;
    trunks.castShadow = crowns.castShadow = true;
    crowns.receiveShadow = true;
    return {trunks, crowns};
  }, []);
  return (
    <>
      <primitive object={trunks} />
      <primitive object={crowns} />
    </>
  );
};

export const Lagoon: React.FC = () => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const g = cv.getContext('2d')!;
    const grd = g.createRadialGradient(256, 256, 120, 256, 256, 256);
    grd.addColorStop(0, 'rgba(70,215,210,0.9)');
    grd.addColorStop(0.55, 'rgba(60,200,205,0.6)');
    grd.addColorStop(1, 'rgba(30,140,170,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
      <planeGeometry args={[290, 290]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};

export const Clouds: React.FC<{t: number}> = ({t}) => {
  const r = rng(91);
  return (
    <>
      {Array.from({length: 14}).map((_, i) => {
        const a = r() * 6.28, d = 60 + r() * 160;
        return (
          <group key={i} position={[Math.cos(a) * d + t * 1.5, 85 + r() * 30, Math.sin(a) * d]}>
            {[0, 1, 2, 3].map((j) => (
              <mesh key={j} position={[(r() - 0.5) * 26, (r() - 0.5) * 4, (r() - 0.5) * 12]} scale={[10 + r() * 8, 4 + r() * 3, 7 + r() * 5]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshStandardMaterial color="#ffffff" roughness={1} transparent opacity={0.92} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};

export const Smoke: React.FC<{t: number}> = ({t}) => (
  <>
    {Array.from({length: 10}).map((_, i) => {
      const age = (t * 0.25 + i / 10) % 1;
      return (
        <mesh key={i} position={[Math.sin(i * 3.1) * 2 + age * 10, 45 + age * 40, Math.cos(i * 2.3) * 2]} scale={3 + age * 9}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#d9d4cc" transparent opacity={0.55 * (1 - age)} roughness={1} depthWrite={false} />
        </mesh>
      );
    })}
  </>
);

// local (scene starts 24.3 s): "alone on an island" 2.1–3.1, "fifty million years" 3.5–5.3
export const S6Island: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const B: [number, number, number] = [BEACH.x, BEACH.y, BEACH.z];
  const orbit = t * 0.05;
  const far: [number, number, number] = [Math.sin(0.35 + orbit) * 230, 125, Math.cos(0.35 + orbit) * 230];
  const pos = path3(t, [
    [0, [B[0] + 0.6, B[1] + 1.6, B[2] + 4.2]],
    [0.9, [B[0] + 2, B[1] + 6, B[2] + 16]],
    [3.2, far],
    [6.7, far],
  ]);
  const target = path3(t, [
    [0, [B[0], B[1] + 0.3, B[2]]],
    [0.9, [B[0], B[1] + 0.5, B[2] - 1]],
    [3.2, [0, 10, 0]],
    [6.7, [0, 10, 0]],
  ]);
  return (
    <Stage exposure={1.0}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={0.85} />
      <Sky top="#3f80c4" horizon="#cfe6f3" sunDir={[0.6, 0.7, 0.45]} glow={0.4} />
      <fog attach="fog" args={['#b9dcf2', 250, 700]} />
      <Sun pos={[120, 160, 90]} intensity={2.6} size={160} />
      <Terrain />
      <Lagoon />
      <Ocean t={t} size={4000} y={0} repeat={260} color="#167f9e" />
      <IslandForest />
      <Smoke t={t} />
      <BrokenCrate position={[B[0] + 0.05, Math.max(B[1], islandH(B[0], B[2] - 1.05)) + 0.02, B[2] - 1.05]} rotation={[0, 0.25, 0]} />
      <PalmTree position={[B[0] - 4.2, islandH(B[0] - 4.2, B[2] - 1.5), B[2] - 1.5]} h={6.5} lean={0.3} rotY={0.4} t={t} />
      <PalmTree position={[B[0] + 5, islandH(B[0] + 5, B[2] - 1.2), B[2] - 1.2]} h={7.2} lean={0.35} rotY={2.6} t={t} />
      <PalmTree position={[B[0] + -10, islandH(B[0] + -10, B[2] + -6), B[2] + -6]} h={7} lean={0.3} rotY={1.0} t={t} />
      <PalmTree position={[B[0] + 12, islandH(B[0] + 12, B[2] + -5), B[2] + -5]} h={6.5} lean={0.35} rotY={2.2} t={t} />
      <PalmTree position={[B[0] + -16, islandH(B[0] + -16, B[2] + -3), B[2] + -3]} h={6} lean={0.25} rotY={0.3} t={t} />
      <PalmTree position={[B[0] + 18, islandH(B[0] + 18, B[2] + -8), B[2] + -8]} h={7.5} lean={0.3} rotY={2.9} t={t} />
      <PalmTree position={[B[0] + 4, islandH(B[0] + 4, B[2] + -9), B[2] + -9]} h={6.8} lean={0.2} rotY={1.7} t={t} />
      <PalmTree position={[B[0] + -6, islandH(B[0] + -6, B[2] + -12), B[2] + -12]} h={7.2} lean={0.3} rotY={0.8} t={t} />
      <Bird spec={DUCK_F} position={[B[0] - 0.42, B[1], B[2] + 0.25]} rotation={[0, -0.1, 0]} pose={{t, headPitch: 0.4 + 0.3 * Math.sin(t * 5)}} />
      <Bird spec={DUCK_M} position={[B[0] + 0.45, B[1], B[2] + 0.25]} rotation={[0, Math.PI + 0.1, 0]} pose={{t, headPitch: Math.sin(t * 1.7) * 0.08}} />
      <Cam t={t} pos={pos} target={target} fov={42} />
    </Stage>
  );
};

const SkyColor: React.FC = () => {
  return <color attach="background" args={['#8cc8ee']} />;
};
