import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './common';
import {Hdri, Sun} from '../lib/assets';
import {Cam} from '../lib/Cam';
import {Ocean, Sky} from '../components/Env';
import {BEACH, Clouds, IslandForest, Lagoon, Smoke, Terrain, islandH} from './S6Island';
import {Capy, CapySpec, CAPY_F, CAPY_M} from '../components/Capy';
import {CamKey, camAt} from './CS';
import {V3} from '../lib/util';

export type Dot = {x: number; z: number; spec?: CapySpec; scale?: number; yaw?: number; n?: number};

/** Island from the air (the old/huge island). Camera keys are in island units. */
export const Aerial: React.FC<{cam: CamKey[]; dots?: Dot[]; glow?: number; smoke?: boolean; speed?: number; dusk?: boolean; night?: boolean; beachPair?: boolean; fov?: number}> = ({cam, dots = [], glow = 0, smoke = true, speed = 1, dusk = false, night = false, beachPair = false, fov = 42}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame / fps) * speed;
  const c = camAt(cam, t);
  const B: V3 = [BEACH.x, BEACH.y, BEACH.z];
  return (
    <Stage exposure={night ? 0.7 : 1.0}>
      <Hdri file="textures/hdri/quarry_01_1k.hdr" background={false} intensity={night ? 0.25 : dusk ? 0.55 : 0.85} />
      <Sky top={night ? '#0a1430' : dusk ? '#3c5f8f' : '#3f80c4'} horizon={night ? '#1a2a50' : dusk ? '#f2b98a' : '#cfe6f3'} sunDir={dusk ? [-0.8, 0.2, 0.4] : [0.6, 0.7, 0.45]} glow={dusk ? 0.8 : 0.4} />
      <fog attach="fog" args={[night ? '#1a2a50' : dusk ? '#d9b08e' : '#b9dcf2', 250, 700]} />
      <Sun pos={dusk ? [-160, 60, 90] : [120, 160, 90]} intensity={night ? 0.5 : dusk ? 2.0 : 2.6} size={160} color={dusk ? '#ffb070' : '#ffffff'} />
      {night && <ambientLight intensity={0.3} color="#5a78b8" />}
      <Terrain />
      <Lagoon />
      <Ocean t={t} size={4000} y={0} repeat={260} color={night ? '#0e2a44' : '#167f9e'} />
      <IslandForest />
      {smoke && <Smoke t={t} />}
      {glow > 0 && (
        <>
          <mesh position={[0, 50, 0]} scale={4 + glow * 3}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshBasicMaterial color="#ff5a14" />
          </mesh>
          <pointLight position={[0, 60, 0]} intensity={glow * 8000} color="#ff6a2a" distance={300} />
        </>
      )}
      <Clouds t={t} />
      {dots.map((d, i) =>
        Array.from({length: d.n ?? 1}).map((_, j) => {
          const x = d.x + Math.sin(j * 2.1 + i) * (d.n ? 2 + j * 0.3 : 0);
          const z = d.z + Math.cos(j * 1.7 + i) * (d.n ? 2 + j * 0.3 : 0);
          return <Capy key={i + '_' + j} spec={d.spec ?? CAPY_M} lod="lo" scale={d.scale ?? 6} position={[x, islandH(x, z), z]} rotY={(d.yaw ?? 0) + j} pose={{t, walk: 0, headPitch: 0.5}} />;
        }),
      )}
      {beachPair && (
        <>
          <Capy spec={CAPY_M} position={[B[0] - 0.6, B[1], B[2] + 0.25]} rotY={0.3} pose={{t, walk: 0}} />
          <Capy spec={CAPY_F} position={[B[0] + 0.6, B[1], B[2] + 0.25]} rotY={Math.PI - 0.3} pose={{t, walk: 0, headPitch: 0.4}} />
        </>
      )}
      <Cam t={t} pos={c.pos} target={c.target} fov={fov} />
    </Stage>
  );
};

export {BEACH, islandH};
