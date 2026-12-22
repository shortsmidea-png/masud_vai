import React from 'react';
import * as THREE from 'three';
import {Fluffy, neckGeo, sphereGeo} from './Fluffy';

/** All descendants are built from the same chicken body plan — same family, new shapes. */
export type BirdSpec = {
  legLen: number;
  legR: number;
  bodyLen: number;
  bodyH: number;
  bodyW: number;
  neckLen: number;
  neckR: number;
  neckTilt: number; // rad forward from vertical
  headR: number;
  beakLen: number;
  beakR: number;
  hookBeak?: boolean;
  eyeR: number;
  color: string;
  neckColor?: string;
  bellyColor?: string;
  headColor?: string;
  legColor: string;
  beakColor: string;
  irisColor?: string;
  glowEyes?: boolean;
  wing: 'chicken' | 'flipper' | 'stub' | 'none';
  wingColor?: string;
  tail: 'hen' | 'rooster' | 'short' | 'none' | 'fan';
  tailColor?: string;
  comb?: number; // comb size multiplier (0 = none)
  combColor?: string;
  crest?: string; // colour of head spikes
  ridge?: string; // colour of back fur ridge
  roughness?: number;
  feather?: number; // feather length in metres (0 = sleek)
  primaries?: string; // colour of wing-tip flight feathers
  billFlat?: boolean; // duck bill: wide and flat
  saw?: boolean; // saw-edged bill teeth
  wingSpan?: number; // multiplier on wing length
  wingChord?: number; // multiplier on wing width
  spur?: string; // colour of the bony wing spur
  throat?: string; // colour of an inflatable throat pouch
};

export type BirdPose = {
  t: number;
  walk?: number; // stride amplitude 0..1
  walkRate?: number; // steps cycles per second
  flap?: number; // 0 folded, 1 flapping
  flapRate?: number;
  beakOpen?: number; // 0..1
  headPitch?: number; // + looks down
  neckExtra?: number; // extra forward tilt of neck
  bodyPitch?: number; // + nose down
  legTrail?: number; // rad, legs swept back (swimming)
  glow?: number; // body emissive glow 0..1
  bob?: number;
};

const Mat: React.FC<{c: string; r?: number; e?: string; ei?: number}> = ({c, r = 0.75, e, ei = 0}) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0} emissive={e ?? '#000'} emissiveIntensity={ei} />
);

export const Bird: React.FC<
  {spec: BirdSpec; pose: BirdPose; scale?: number; beakItem?: React.ReactNode} & React.JSX.IntrinsicElements['group']
> = ({spec: s, pose: p, scale = 1, beakItem, ...rest}) => {
  const t = p.t;
  const walk = p.walk ?? 0;
  const ph = t * (p.walkRate ?? 2) * Math.PI * 2;
  const legA = Math.sin(ph) * 0.55 * walk;
  const bob = Math.abs(Math.cos(ph)) * 0.04 * walk * s.legLen * 4 + (p.bob ?? 0);
  const rough = s.roughness ?? 0.8;
  const bodyY = s.legLen + s.bodyH * 0.32;
  const glow = p.glow ?? 0;
  const flap = p.flap ?? 0;
  const fph = t * (p.flapRate ?? 3) * Math.PI * 2;
  const fl = s.feather ?? s.bodyH * 0.07;
  const sh = fl > 0;

  const leg = (side: number, ang: number) => {
    const L = s.legLen;
    const a = ang - (p.legTrail ?? 0);
    return (
      <group position={[-s.bodyLen * 0.04, L, side * s.bodyW * 0.22]} rotation={[0, 0, a]}>
        <mesh position={[0, -L * 0.2, 0]} castShadow>
          <cylinderGeometry args={[s.legR * 2.2, s.legR * 1.6, L * 0.45, 12]} />
          <Mat c={s.color} r={rough} />
        </mesh>
        <mesh position={[0, -L * 0.68, 0]} castShadow>
          <cylinderGeometry args={[s.legR, s.legR * 0.9, L * 0.62, 10]} />
          <Mat c={s.legColor} r={0.55} />
        </mesh>
        {/* toes: lie on the ground plane (y = -L) */}
        <group position={[0, -L + s.legR * 0.6, 0]} rotation={[0, 0, -a]}>
          {[-0.45, 0, 0.45].map((yaw, i) => (
            <mesh key={i} rotation={[0, yaw, -Math.PI / 2]} position={[Math.cos(yaw) * L * 0.16, 0, -Math.sin(yaw) * L * 0.16]} castShadow>
              <cylinderGeometry args={[s.legR * 0.55, s.legR * 0.75, L * 0.34, 8]} />
              <Mat c={s.legColor} r={0.55} />
            </mesh>
          ))}
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-L * 0.08, 0, 0]} castShadow>
            <cylinderGeometry args={[s.legR * 0.5, s.legR * 0.7, L * 0.16, 8]} />
            <Mat c={s.legColor} r={0.55} />
          </mesh>
        </group>
      </group>
    );
  };

  const wing = (side: number) => {
    if (s.wing === 'none') return null;
    const flipper = s.wing === 'flipper';
    const stub = s.wing === 'stub';
    const chord = s.bodyLen * (flipper ? 0.15 : stub ? 0.2 : 0.8) * (s.wingChord ?? 1);
    const span = s.bodyH * (flipper ? 1.25 : stub ? 0.35 : 0.6) * (s.wingSpan ?? 1);
    const thick = flipper ? s.bodyH * 0.06 : s.bodyH * 0.12;
    const folded = flipper ? 0.9 : 1.32;
    const ang = folded * (1 - flap) + flap * (flipper ? 0.25 + 0.75 * Math.sin(fph) : 0.15 + 0.85 * Math.sin(fph));
    return (
      <group
        position={[s.bodyLen * 0.05, bodyY + s.bodyH * 0.22, side * s.bodyW * (flipper ? 0.4 : 0.3)]}
        rotation={[side * ang, side * (flipper ? -0.95 : -0.12), flipper ? 0 : 0.18]}
      >
        {flipper || !sh ? (
          <mesh scale={[chord / 2, thick / 2, span / 2]} position={[-chord * 0.18, 0, side * span * 0.48]} castShadow>
            <sphereGeometry args={[1, 32, 20]} />
            <meshPhysicalMaterial color={s.wingColor ?? s.color} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.25} />
          </mesh>
        ) : (
          <Fluffy geo={sphereGeo(32, 20)} color={s.wingColor ?? s.color} len={fl * 0.6} scale={[chord / 2, thick / 2, span / 2]} position={[-chord * 0.18, 0, side * span * 0.48]} rough={rough} rep={[3, 2]} />
        )}
        {s.spur && !flipper && (
          <mesh position={[-chord * 0.05, thick * 1.4, side * span * 0.16]} rotation={[0, 0, 0.5]} castShadow>
            <coneGeometry args={[Math.max(0.006, span * 0.045), Math.max(0.03, span * 0.3), 8]} />
            <meshStandardMaterial color={s.spur} roughness={0.35} emissive={s.spur} emissiveIntensity={0.25} />
          </mesh>
        )}
        {!flipper && !stub &&
          [0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[-chord * (0.35 + i * 0.07), -thick * 0.1, side * span * (0.55 + i * 0.05)]} rotation={[0, side * (0.5 + i * 0.12), 0]} scale={[chord * 0.42, thick * 0.12, span * 0.09]} castShadow>
              <sphereGeometry args={[1, 16, 8]} />
              <meshStandardMaterial color={s.primaries ?? '#3a2414'} roughness={0.7} />
            </mesh>
          ))}
      </group>
    );
  };

  const tail = () => {
    const back = -s.bodyLen * 0.42;
    const y = bodyY + s.bodyH * 0.18;
    const c = s.tailColor ?? s.color;
    switch (s.tail) {
      case 'hen':
      case 'short':
        return (
          <Fluffy geo={sphereGeo(28, 18)} color={c} len={fl * 0.7} shells={sh} position={[back - s.bodyH * 0.05, y + s.bodyH * 0.2, 0]} rotation={[0, 0, s.tail === 'hen' ? 0.75 : 1.75]} scale={[s.bodyH * 0.13, s.bodyH * (s.tail === 'hen' ? 0.34 : 0.22), s.bodyW * 0.3]} rough={rough} rep={[2, 2]} />
        );
      case 'fan':
        return (
          <Fluffy geo={sphereGeo(28, 18)} color={c} len={fl * 0.8} shells={sh} position={[back - s.bodyH * 0.1, y + s.bodyH * 0.2, 0]} rotation={[0, 0, 1.2]} scale={[s.bodyH * 0.12, s.bodyH * 0.45, s.bodyW * 0.5]} rough={rough} rep={[2, 2]} />
        );
      case 'rooster':
        return (
          <group position={[back + s.bodyH * 0.05, y, 0]}>
            {[0, 1, 2, 3, 4].map((i) => {
              const R = s.bodyH * (0.42 - i * 0.05);
              const z = (i - 2) * s.bodyW * 0.07;
              return (
                <mesh key={i} position={[-R, s.bodyH * 0.05 * i, z]} rotation={[0, (i - 2) * 0.12, 0]} castShadow>
                  <torusGeometry args={[R, s.bodyH * 0.035, 8, 28, Math.PI * 0.95]} />
                  <meshStandardMaterial color={c} roughness={0.35} metalness={0.15} />
                </mesh>
              );
            })}
          </group>
        );
      default:
        return null;
    }
  };

  const neckBase: [number, number, number] = [s.bodyLen * 0.36, bodyY + s.bodyH * 0.12, 0];
  const tilt = s.neckTilt + (p.neckExtra ?? 0);
  const hp = p.headPitch ?? 0;
  const bo = p.beakOpen ?? 0;

  return (
    <group scale={scale} {...rest}>
      <group position={[0, bob, 0]}>
        {leg(1, legA)}
        {leg(-1, -legA)}
        {/* upper body pitches around the hip */}
        <group position={[0, s.legLen, 0]} rotation={[0, 0, -(p.bodyPitch ?? 0)]}>
          <group position={[0, -s.legLen, 0]}>
            {sh ? (
              <>
                <Fluffy geo={sphereGeo()} color={s.color} len={fl} position={[0, bodyY, 0]} scale={[s.bodyLen / 2, s.bodyH / 2, s.bodyW / 2]} rough={rough} glow={glow} />
                {/* rump: tapers the body into the tail like a real bird */}
                <Fluffy geo={sphereGeo(32, 20)} color={s.color} len={fl} position={[-s.bodyLen * 0.3, bodyY + s.bodyH * 0.1, 0]} rotation={[0, 0, 0.5]} scale={[s.bodyLen * 0.26, s.bodyH * 0.3, s.bodyW * 0.36]} rough={rough} glow={glow} />
                {/* breast */}
                <Fluffy geo={sphereGeo(32, 20)} color={s.neckColor && s.neckColor !== '#141414' ? s.color : s.color} len={fl} position={[s.bodyLen * 0.22, bodyY + s.bodyH * 0.02, 0]} scale={[s.bodyLen * 0.28, s.bodyH * 0.42, s.bodyW * 0.42]} rough={rough} glow={glow} />
              </>
            ) : (
              <mesh position={[0, bodyY, 0]} scale={[s.bodyLen / 2, s.bodyH / 2, s.bodyW / 2]} castShadow receiveShadow>
                <sphereGeometry args={[1, 48, 32]} />
                <meshPhysicalMaterial color={s.color} roughness={0.32} clearcoat={0.9} clearcoatRoughness={0.2} />
              </mesh>
            )}
            {s.bellyColor && (
              <mesh position={[s.bodyLen * 0.04, bodyY - s.bodyH * 0.1, 0]} scale={[s.bodyLen * 0.45, s.bodyH * 0.4, s.bodyW * 0.47]} castShadow>
                <sphereGeometry args={[1, 40, 24]} />
                <meshPhysicalMaterial color={s.bellyColor} roughness={0.35} clearcoat={0.7} clearcoatRoughness={0.25} />
              </mesh>
            )}
            {s.ridge &&
              Array.from({length: 9}).map((_, i) => {
                const x = s.bodyLen * (0.3 - i * 0.075);
                const yy = bodyY + s.bodyH * 0.47 * Math.sqrt(Math.max(0, 1 - (x / (s.bodyLen / 2)) ** 2));
                return (
                  <mesh key={i} position={[x, yy, 0]} rotation={[0, 0, 0.9]} castShadow>
                    <coneGeometry args={[s.bodyH * 0.08, s.bodyH * 0.22, 8]} />
                    <Mat c={s.ridge} r={0.9} />
                  </mesh>
                );
              })}
            {wing(1)}
            {wing(-1)}
            {tail()}
            {/* neck + head */}
            <group position={neckBase} rotation={[0, 0, -tilt]}>
              {sh ? (
                <Fluffy geo={neckGeo(s.neckR, s.neckR * 1.6, s.neckLen)} color={s.neckColor ?? s.color} len={fl * 0.8} position={[0, s.neckLen / 2, 0]} rough={rough} rep={[2, 1]} />
              ) : (
                <mesh position={[0, s.neckLen / 2, 0]} castShadow>
                  <cylinderGeometry args={[s.neckR, s.neckR * 1.5, s.neckLen, 24]} />
                  <meshPhysicalMaterial color={s.neckColor ?? s.color} roughness={0.32} clearcoat={0.9} />
                </mesh>
              )}
              <group position={[0, s.neckLen, 0]} rotation={[0, 0, tilt - hp]}>
                {sh ? (
                  <Fluffy geo={sphereGeo(32, 24)} color={s.headColor ?? s.neckColor ?? s.color} len={fl * 0.35} scale={[s.headR * 1.15, s.headR, s.headR * 0.92]} rough={rough} rep={[3, 2]} />
                ) : (
                  <mesh scale={[s.headR * 1.15, s.headR, s.headR * 0.92]} castShadow>
                    <sphereGeometry args={[1, 32, 24]} />
                    <meshPhysicalMaterial color={s.headColor ?? s.neckColor ?? s.color} roughness={0.32} clearcoat={0.9} />
                  </mesh>
                )}
                {/* eyes */}
                {[1, -1].map((side) => (
                  <group key={side} position={[s.headR * 0.42, s.headR * 0.22, side * s.headR * 0.74]}>
                    <mesh>
                      <sphereGeometry args={[s.eyeR, 16, 12]} />
                      <meshStandardMaterial
                        color={s.irisColor ?? '#e8a316'}
                        roughness={0.2}
                        emissive={s.glowEyes ? '#5fe8ff' : '#000'}
                        emissiveIntensity={s.glowEyes ? 2.2 : 0}
                      />
                    </mesh>
                    <mesh position={[s.eyeR * 0.25, 0, side * s.eyeR * 0.62]}>
                      <sphereGeometry args={[s.eyeR * 0.5, 12, 10]} />
                      <meshStandardMaterial color="#080808" roughness={0.1} />
                    </mesh>
                  </group>
                ))}
                {/* beak: upper + hinged lower jaw */}
                <group position={[s.headR * 0.92, -s.headR * 0.12, 0]}>
                  <mesh position={[s.beakLen / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2 - (s.hookBeak ? 0.12 : 0)]} scale={s.billFlat ? [0.4, 1, 2.1] : [1, 1, 0.8]} castShadow>
                    <coneGeometry args={[s.beakR, s.beakLen, 16]} />
                    <Mat c={s.beakColor} r={0.45} />
                  </mesh>
                  {s.hookBeak && (
                    <mesh position={[s.beakLen * 0.95, -s.beakR * 0.75, 0]} rotation={[0, 0, Math.PI * 0.85]} castShadow>
                      <coneGeometry args={[s.beakR * 0.45, s.beakLen * 0.35, 12]} />
                      <Mat c={s.beakColor} r={0.45} />
                    </mesh>
                  )}
                  {s.saw &&
                    [0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <mesh key={i} position={[s.beakLen * (0.2 + i * 0.1), -s.beakR * (0.62 - i * 0.04), 0]} rotation={[0, 0, Math.PI]}>
                        <coneGeometry args={[s.beakR * 0.16, s.beakR * 0.55, 6]} />
                        <Mat c="#f4f0e4" r={0.3} />
                      </mesh>
                    ))}
                  {s.throat && (
                    <mesh position={[s.beakLen * 0.1, -s.beakR * 1.6, 0]} scale={[1.2, 1.5, 1]}>
                      <sphereGeometry args={[s.beakR * 2.4, 16, 12]} />
                      <Mat c={s.throat} r={0.5} />
                    </mesh>
                  )}
                  {beakItem && <group position={[s.beakLen * 0.55, -s.beakR * 0.5, 0]}>{beakItem}</group>}
                  <group position={[0, -s.beakR * 0.55, 0]} rotation={[0, 0, -bo * 0.55]}>
                    <mesh position={[s.beakLen * 0.36, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={s.billFlat ? [0.4, 1, 1.9] : [1, 1, 0.75]} castShadow>
                      <coneGeometry args={[s.beakR * 0.65, s.beakLen * 0.72, 14]} />
                      <Mat c={s.beakColor} r={0.45} />
                    </mesh>
                  </group>
                </group>
                {/* comb + wattles */}
                {(s.comb ?? 0) > 0 && (
                  <>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <mesh key={i} position={[s.headR * (0.55 - i * 0.28), s.headR * (0.95 + 0.1 * Math.sin(i * 1.3)), 0]} scale={[0.8, 1.2, 0.45]} castShadow>
                        <sphereGeometry args={[s.headR * 0.28 * (s.comb ?? 1) * (1 - Math.abs(i - 1.6) * 0.12), 12, 10]} />
                        <Mat c={s.combColor ?? '#d11a1a'} r={0.5} />
                      </mesh>
                    ))}
                    {[1, -1].map((side) => (
                      <mesh key={side} position={[s.headR * 0.78, -s.headR * 0.62, side * s.headR * 0.12]} scale={[0.55, 1, 0.35]} castShadow>
                        <sphereGeometry args={[s.headR * 0.32 * (s.comb ?? 1), 12, 10]} />
                        <Mat c={s.combColor ?? '#d11a1a'} r={0.5} />
                      </mesh>
                    ))}
                  </>
                )}
                {s.crest &&
                  [0, 1, 2, 3].map((i) => (
                    <mesh key={i} position={[-s.headR * (0.4 + i * 0.12), s.headR * (0.7 - i * 0.15), 0]} rotation={[0, 0, 1.1 + i * 0.15]} castShadow>
                      <coneGeometry args={[s.headR * 0.16, s.headR * (0.9 - i * 0.12), 8]} />
                      <Mat c={s.crest} r={0.8} />
                    </mesh>
                  ))}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/* ---------- the family ---------- */

export const HEN: BirdSpec = {
  legLen: 0.14, legR: 0.011, bodyLen: 0.36, bodyH: 0.27, bodyW: 0.23,
  neckLen: 0.12, neckR: 0.04, neckTilt: 0.35, headR: 0.055, beakLen: 0.04, beakR: 0.016,
  eyeR: 0.011, color: '#9c4a1e', neckColor: '#b86a2c', legColor: '#d9a630', beakColor: '#e0b347',
  wing: 'chicken', wingColor: '#7f3815', tail: 'hen', tailColor: '#5a2610', comb: 0.75, feather: 0.03, primaries: '#4a1f0c',
};

export const ROOSTER: BirdSpec = {
  ...HEN,
  legLen: 0.17, bodyLen: 0.4, bodyH: 0.29, bodyW: 0.24, neckLen: 0.15, neckTilt: 0.22, headR: 0.06,
  color: '#a3361a', neckColor: '#c9692a', headColor: '#d07a2c', wingColor: '#7a2010',
  tail: 'rooster', tailColor: '#123d2c', comb: 1.35, primaries: '#2a0d06',
};

export const ABYSS_FOWL: BirdSpec = {
  legLen: 0.22, legR: 0.03, bodyLen: 1.25, bodyH: 0.48, bodyW: 0.46,
  neckLen: 0.06, neckR: 0.15, neckTilt: 1.2, headR: 0.17, beakLen: 0.22, beakR: 0.04,
  eyeR: 0.045, color: '#1d2a36', bellyColor: '#e9eef2', legColor: '#2f3a44', beakColor: '#1a1f24',
  irisColor: '#8ff3ff', glowEyes: true, wing: 'flipper', wingColor: '#16212b', tail: 'none',
  tailColor: '#16212b', roughness: 0.35, feather: 0,
};

export const TITAN_STRIDER: BirdSpec = {
  legLen: 1.25, legR: 0.075, bodyLen: 1.55, bodyH: 1.05, bodyW: 0.95,
  neckLen: 0.95, neckR: 0.13, neckTilt: 0.12, headR: 0.17, beakLen: 0.22, beakR: 0.07,
  eyeR: 0.03, color: '#6b4a2e', neckColor: '#7d5a38', headColor: '#5a3c24', legColor: '#8a7f62',
  beakColor: '#cbb27a', wing: 'none', tail: 'fan', tailColor: '#4d331f', roughness: 0.95, feather: 0.13,
};

export const VENOM_FOWL: BirdSpec = {
  ...HEN,
  legLen: 0.12, bodyLen: 0.3, bodyH: 0.22, bodyW: 0.19, neckLen: 0.09, headR: 0.05,
  color: '#ff6a10', neckColor: '#141414', headColor: '#141414', wingColor: '#141414',
  legColor: '#141414', beakColor: '#1d1d1d', tail: 'fan', tailColor: '#141414', comb: 0,
  irisColor: '#ffd21a', crest: '#ff6a10', roughness: 0.6, feather: 0.014, primaries: '#0d0d0d',
};

export const TERROR_CHICK: BirdSpec = {
  legLen: 0.85, legR: 0.045, bodyLen: 0.95, bodyH: 0.62, bodyW: 0.5,
  neckLen: 0.42, neckR: 0.09, neckTilt: 0.45, headR: 0.17, beakLen: 0.34, beakR: 0.085, hookBeak: true,
  eyeR: 0.03, color: '#5b5a4c', neckColor: '#6d6a58', headColor: '#4a4a3e', legColor: '#b8a24a',
  beakColor: '#e2c25a', irisColor: '#ffcc00', wing: 'none', wingColor: '#55544a', tail: 'fan',
  tailColor: '#3a392f', crest: '#2a2a24', roughness: 0.85, feather: 0.06,
};

export const CHICK: BirdSpec = {
  ...HEN,
  legLen: 0.07, bodyLen: 0.16, bodyH: 0.14, bodyW: 0.13, neckLen: 0.03, neckR: 0.035, headR: 0.045,
  beakLen: 0.02, beakR: 0.01, eyeR: 0.009, color: '#f2d36b', neckColor: '#f2d36b', wingColor: '#e6c35a',
  tail: 'none', comb: 0, legColor: '#e5a53a', feather: 0.014,
};


/* ---------- the ducks ---------- */

export const DUCK_F: BirdSpec = {
  legLen: 0.07, legR: 0.009, bodyLen: 0.4, bodyH: 0.2, bodyW: 0.22,
  neckLen: 0.16, neckR: 0.032, neckTilt: 0.5, headR: 0.048, beakLen: 0.07, beakR: 0.026, billFlat: true,
  eyeR: 0.009, color: '#8a6a45', neckColor: '#9b7a52', legColor: '#e8892a', beakColor: '#e0a23a', irisColor: '#2a1a0a',
  wing: 'chicken', wingColor: '#6f5236', tail: 'short', tailColor: '#7a5c3a', feather: 0.022, primaries: '#5a4128',
};
export const DUCK_M: BirdSpec = {
  ...DUCK_F,
  color: '#8f8c88', neckColor: '#1f6b3f', headColor: '#1f6b3f', wingColor: '#716e6a', tailColor: '#6a6764', beakColor: '#d8c43a', primaries: '#5a5753',
};
export const DUCKLING: BirdSpec = {
  ...DUCK_F,
  legLen: 0.035, legR: 0.006, bodyLen: 0.15, bodyH: 0.1, bodyW: 0.09, neckLen: 0.04, neckR: 0.025, neckTilt: 0.4, headR: 0.03,
  beakLen: 0.025, beakR: 0.013, eyeR: 0.006, color: '#f2d04a', neckColor: '#f2d04a', wingColor: '#e8c23c', tailColor: '#e8c23c', wing: 'stub',
  legColor: '#e5892a', beakColor: '#e5892a', feather: 0.01, primaries: '#e8c23c',
};
export const REEF_DIVER: BirdSpec = {
  legLen: 0.15, legR: 0.025, bodyLen: 0.95, bodyH: 0.4, bodyW: 0.36,
  neckLen: 0.06, neckR: 0.12, neckTilt: 1.2, headR: 0.13, beakLen: 0.18, beakR: 0.034,
  eyeR: 0.034, color: '#1b2a38', bellyColor: '#eef2f4', legColor: '#2f3a44', beakColor: '#e8a22a',
  irisColor: '#ffd24a', wing: 'flipper', wingColor: '#16212b', tail: 'none', tailColor: '#16212b', roughness: 0.35, feather: 0,
};
export const PENGUIN: BirdSpec = {...REEF_DIVER, bodyLen: 0.7, bodyH: 0.34, bodyW: 0.3, beakColor: '#e86a1a', headR: 0.1, beakLen: 0.14, legLen: 0.1, irisColor: '#3a2a1a'};
export const STORM_SKIMMER: BirdSpec = {
  legLen: 0.08, legR: 0.01, bodyLen: 0.6, bodyH: 0.22, bodyW: 0.2,
  neckLen: 0.16, neckR: 0.04, neckTilt: 0.6, headR: 0.05, beakLen: 0.16, beakR: 0.022, hookBeak: true,
  eyeR: 0.01, color: '#eef1f3', neckColor: '#f2f4f5', legColor: '#d9857a', beakColor: '#f0b34a', irisColor: '#1a1a1a',
  wing: 'chicken', wingColor: '#d4dade', tail: 'fan', tailColor: '#2b3138', feather: 0.02, primaries: '#2b3138', wingSpan: 7, wingChord: 0.38,
};
export const FRIGATEBIRD: BirdSpec = {
  ...STORM_SKIMMER, color: '#1c1c20', neckColor: '#1c1c20', wingColor: '#141416', primaries: '#0a0a0b', tailColor: '#0a0a0b',
  beakColor: '#9aa3a8', throat: '#e0301e', legColor: '#6a4a3a',
};
export const GIANT_WADDLER: BirdSpec = {
  legLen: 0.95, legR: 0.07, bodyLen: 1.5, bodyH: 0.95, bodyW: 0.85,
  neckLen: 0.75, neckR: 0.11, neckTilt: 0.3, headR: 0.17, beakLen: 0.3, beakR: 0.09, billFlat: true,
  eyeR: 0.03, color: '#7a5d3c', neckColor: '#6a4f33', headColor: '#5e452c', legColor: '#c9772a', beakColor: '#d9a441',
  irisColor: '#2a1a0a', wing: 'stub', wingColor: '#5e452c', tail: 'short', tailColor: '#4a3622', roughness: 0.95, feather: 0.1,
};
export const FANG_BILL: BirdSpec = {
  legLen: 0.16, legR: 0.016, bodyLen: 0.5, bodyH: 0.27, bodyW: 0.22,
  neckLen: 0.2, neckR: 0.048, neckTilt: 0.5, headR: 0.062, beakLen: 0.15, beakR: 0.032, hookBeak: true, saw: true,
  eyeR: 0.014, color: '#2e2b2a', neckColor: '#3a2f2c', legColor: '#7a2b1a', beakColor: '#d9d2c2', irisColor: '#ff4a2a',
  crest: '#1a1716', wing: 'chicken', wingColor: '#222020', tail: 'short', tailColor: '#1a1818', feather: 0.02, primaries: '#111',
};
export const SPUR_DUCK: BirdSpec = {
  ...DUCK_F,
  legLen: 0.1, bodyLen: 0.5, bodyH: 0.27, bodyW: 0.25, neckLen: 0.17, neckR: 0.04, headR: 0.055, beakLen: 0.07, beakR: 0.026,
  color: '#f0eee6', neckColor: '#1d7a4a', headColor: '#1d7a4a', wingColor: '#2c4f2f', beakColor: '#e03a2a', legColor: '#e03a2a',
  crest: '#e03a2a', spur: '#f6efd2', primaries: '#17331e', tailColor: '#1d3a22', feather: 0.025,
};

/** Blend two specs for the "slow change over millions of years" shots. */
export const lerpSpec = (a: BirdSpec, b: BirdSpec, k: number): BirdSpec => {
  const out: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const A = a as unknown as Record<string, unknown>;
  const B = b as unknown as Record<string, unknown>;
  keys.forEach((key) => {
    const x = A[key], y = B[key];
    if (typeof x === 'number' && typeof y === 'number') out[key] = x + (y - x) * k;
    else if (typeof x === 'string' && typeof y === 'string' && x.startsWith('#') && y.startsWith('#')) out[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else out[key] = k >= 0.5 ? (y !== undefined ? y : x) : (x !== undefined ? x : y);
  });
  // numbers present on one side only (wingSpan, comb...) fade from/to 1 or 0
  (['wingSpan', 'wingChord'] as const).forEach((key) => {
    out[key] = ((A[key] as number) ?? 1) + (((B[key] as number) ?? 1) - ((A[key] as number) ?? 1)) * k;
  });
  return out as unknown as BirdSpec;
};

export const birdHeight = (s: BirdSpec) =>
  s.legLen + s.bodyH * 0.32 + s.bodyH * 0.12 + s.neckLen * Math.cos(s.neckTilt) + s.headR;

// unused helper kept for typing
export type _T = THREE.Object3D;
