import React from 'react';
import {Sc} from '../lib/sc';
import {Capy, CAPY_M, CAPY_F, TITAN_GRAZER} from '../components/Capy';

export const CThumb: React.FC = () => (
  <Sc set="beach" flat={14} exposure={1.05} cam={() => ({pos: [-0.6, 0.9, 7.4], target: [1.25, 1.55, 0], fov: 30})}>
    {(t) => (
      <group>
        <Capy spec={TITAN_GRAZER} pose={{t: 0.2, walk: 0, headPitch: 0.1, headYaw: 0.25}} position={[4.1, 0, -2.6]} rotY={-2.45} scale={0.95} />
        <Capy spec={CAPY_M} pose={{t: 0.4, walk: 0, headYaw: -0.3, headPitch: -0.1}} position={[3.3, 0, 1.4]} rotY={2.4} scale={1.1} />
        <Capy spec={CAPY_F} pose={{t: 0.9, walk: 0, headYaw: -0.2, headPitch: -0.1}} position={[1.4, 0, 2.3]} rotY={2.7} scale={1.1} />
      </group>
    )}
  </Sc>
);
