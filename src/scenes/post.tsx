import React from 'react';
import {EffectComposer, N8AO, Bloom, SMAA, Vignette} from '@react-three/postprocessing';

/** Soft ambient occlusion + gentle bloom: the "clean 3D" look. */
export const Post: React.FC<{bloom?: number; ao?: number}> = ({bloom = 0.25, ao = 1.6}) => (
  <EffectComposer multisampling={0}>
    <N8AO aoRadius={0.6} intensity={ao} distanceFalloff={0.6} quality="high" halfRes={false} />
    <Bloom intensity={bloom} luminanceThreshold={0.85} mipmapBlur />
    <SMAA />
    <Vignette offset={0.25} darkness={0.45} />
  </EffectComposer>
);
