import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Post} from './post';

export const Stage: React.FC<{children: React.ReactNode; exposure?: number; ao?: number; bloom?: number}> = ({children, exposure = 1, ao = 1.6, bloom = 0.25}) => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure, preserveDrawingBuffer: true}}
      camera={{fov: 40, near: 0.05, far: 3000, position: [0, 2, 6]}}
    >
      {children}
      <Post ao={ao} bloom={bloom} />
    </ThreeCanvas>
  );
};

/** In-world sign text drawn on a canvas, with padding so nothing is cut at the edges. */
export const makeLabelTexture = (text: string, color = '#ffffff', bg = 'rgba(0,0,0,0)') => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  const r = 40;
  g.beginPath();
  g.moveTo(r, 0); g.arcTo(512, 0, 512, 256, r); g.arcTo(512, 256, 0, 256, r); g.arcTo(0, 256, 0, 0, r); g.arcTo(0, 0, 512, 0, r);
  g.fill();
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 150;
  const F = (n: number) => `${n}px 'Lilita One', 'Arial Black', sans-serif`;
  g.font = F(size);
  while (g.measureText(text).width > 400 && size > 30) {
    size -= 6;
    g.font = F(size);
  }
  g.lineJoin = 'round';
  g.lineWidth = 18;
  g.strokeStyle = '#000';
  g.strokeText(text, 256, 134);
  g.fillText(text, 256, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
