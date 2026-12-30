import React from 'react';
import {Sc} from '../lib/sc';
import {Penguin, PEN_COLD, PEN_GAL, PEN_ANC, PEN_GIANT, PEN_CHICK, PenSpec, Egg} from '../components/Penguin';
import {V3} from '../lib/util';
const LIST: Record<string, PenSpec> = {PEN_COLD, PEN_GAL, PEN_ANC, PEN_GIANT, PEN_CHICK};
export const PenGallery: React.FC<{which?: string; cam?: V3; target?: V3; rot?: number; pose?: any}> = ({which = 'ALL', cam = [0, 1.4, 9], target = [0, 0.6, 0], rot = 0.6, pose = {}}) => (
  <Sc set="beach" flat={14} cam={() => ({pos: cam, target, fov: 36})}>
    {(t) => which === 'ALL'
      ? <>{Object.values(LIST).map((sp, i) => <Penguin key={i} spec={sp} pose={{t, ...pose}} position={[-4 + i * 2.1 + (i === 3 ? 0.8 : 0), 0, 0]} rotY={rot} />)}<Egg p={[3.5, 0.05, 1]} /></>
      : <Penguin spec={LIST[which]} pose={{t, ...pose}} rotY={rot} />}
  </Sc>
);
