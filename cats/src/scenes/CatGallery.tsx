import React from 'react';
import {Sc} from '../lib/sc';
import {Cat, HOUSE_M, HOUSE_F, SURF_CAT, CANOPY_CAT, PEAK_STALKER, CatSpec} from '../components/Cat';
import {V3} from '../lib/util';

const LIST: Record<string, CatSpec> = {HOUSE_M, HOUSE_F, SURF_CAT, CANOPY_CAT, PEAK_STALKER};
export const CatGallery: React.FC<{which?: string; cam?: V3; target?: V3; rot?: number}> = ({which = 'ALL', cam = [0, 1.6, 8], target = [0, 0.5, 0], rot = 0.5}) => (
  <Sc set="forest" flat={14} cam={() => ({pos: cam, target, fov: 36})}>
    {(t) => which === 'ALL'
      ? Object.values(LIST).map((sp, i) => <Cat key={i} spec={sp} pose={{t, walk: 0}} position={[-4 + i * 2.1, 0, 0]} rotY={rot} />)
      : <Cat spec={LIST[which]} pose={{t, walk: 0}} rotY={rot} />}
  </Sc>
);
