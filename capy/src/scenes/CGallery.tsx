import React from 'react';
import {Sc} from '../lib/sc';
import {Capy, CAPY_M, CAPY_F, CAPY_PUP, KELP_DRIFTER, CLOUD_GLIDER, TITAN_GRAZER, HOLLOW_FANG, THORN_GUARD} from '../components/Capy';
import {V3} from '../lib/util';

const LIST = {CAPY_M, CAPY_F, CAPY_PUP, KELP_DRIFTER, CLOUD_GLIDER, TITAN_GRAZER, HOLLOW_FANG, THORN_GUARD};
export const CGallery: React.FC<{which: keyof typeof LIST; cam: V3; target: V3; rot?: number; spread?: number; swim?: number}> = ({which, cam, target, rot = 0.6, spread = 0, swim = 0}) => (
  <Sc set="forest" flat={14} cam={() => ({pos: cam, target, fov: 36})}>
    {(t) => <Capy spec={LIST[which]} pose={{t, walk: 0, spread, swim}} rotY={rot} position={[0, which === 'CLOUD_GLIDER' && spread > 0 ? 0.6 : 0, 0]} />}
  </Sc>
);
