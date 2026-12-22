import React, {useEffect, useMemo, useState} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {continueRender, delayRender, staticFile} from 'remotion';

/** Load a texture from public/ with delayRender so every frame waits for it. */
export const useTex = (
  file: string,
  repeat: number | [number, number] = 1,
  srgb = true,
): THREE.Texture => {
  const [handle] = useState(() => delayRender('tex ' + file));
  const advance = useThree((s) => s.advance);
  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load(
      staticFile(file),
      () => {
        // ThreeCanvas only draws on frame change: redraw now that the image is here
        advance(performance.now());
        continueRender(handle);
      },
      undefined,
      () => continueRender(handle),
    );
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const r = typeof repeat === 'number' ? [repeat, repeat] : repeat;
    t.repeat.set(r[0], r[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);
  return tex;
};

/** Real HDRI environment lighting (and optionally the visible sky). */
export const Hdri: React.FC<{
  file: string;
  background?: boolean;
  intensity?: number;
  blur?: number;
  rotation?: number;
}> = ({file, background = true, intensity = 1, blur = 0, rotation = 0}) => {
  const {gl, scene, advance} = useThree();
  const [handle] = useState(() => delayRender('hdri ' + file));
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    new RGBELoader().load(
      staticFile(file),
      (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const env = pmrem.fromEquirectangular(tex).texture;
        scene.environment = env;
        scene.environmentIntensity = intensity;
        scene.environmentRotation.y = rotation;
        if (background) {
          scene.background = tex;
          scene.backgroundBlurriness = blur;
          scene.backgroundRotation.y = rotation;
        }
        advance(performance.now());
        continueRender(handle);
      },
      undefined,
      () => continueRender(handle),
    );
    return () => pmrem.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};

/** Sun: shadow-casting directional light */
export const Sun: React.FC<{
  pos: [number, number, number];
  color?: string;
  intensity?: number;
  size?: number;
  target?: [number, number, number];
}> = ({pos, color = '#fff4e0', intensity = 2.5, size = 12, target = [0, 0, 0]}) => {
  const light = useMemo(() => new THREE.DirectionalLight(color, intensity), [color, intensity]);
  light.position.set(...pos);
  light.target.position.set(...target);
  light.target.updateMatrixWorld();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
  const c = light.shadow.camera as THREE.OrthographicCamera;
  c.left = -size; c.right = size; c.top = size; c.bottom = -size;
  c.near = 0.5; c.far = 400;
  c.updateProjectionMatrix();
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
