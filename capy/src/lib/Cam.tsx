import React from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3} from './util';

/** Sets the default camera every frame from frame-driven values (deterministic). */
export const Cam: React.FC<{pos: V3; target: V3; fov?: number; shake?: number; t?: number}> = ({
  pos,
  target,
  fov = 40,
  shake = 0,
  t = 0,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const sx = shake * (Math.sin(t * 61.3) * 0.6 + Math.sin(t * 23.7) * 0.4);
  const sy = shake * (Math.sin(t * 47.1 + 1.3) * 0.6 + Math.sin(t * 19.9) * 0.4);
  camera.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  camera.lookAt(target[0] + sx * 0.5, target[1] + sy * 0.5, target[2]);
  camera.fov = fov;
  camera.near = 0.05;
  camera.far = 3000;
  camera.updateProjectionMatrix();
  return null;
};
