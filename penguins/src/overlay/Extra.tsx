import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

const FONT = "'Lilita One', 'Arial Black', sans-serif";
const outline = '0 0 0 #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 4px 0 #000, 0 7px 14px rgba(0,0,0,0.55)';

/** Right-side number that counts from `v0` to `v1` between from..to seconds, with a label. */
export const CountUp: React.FC<{from: number; to: number; v0: number; v1: number; label: string; color?: string; unit?: string; doubling?: boolean}> = ({from, to, v0, v1, label, color = '#ffb31a', unit = '', doubling = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const k = interpolate(t, [from + 0.5, to - 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const v = doubling ? v0 * Math.pow(v1 / v0, k) : v0 + (v1 - v0) * k;
  const fade = interpolate(t, [from, from + 0.4, to - 0.4, to], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'flex-end', padding: '170px 60px 0 0', opacity: fade}}>
      <div style={{textAlign: 'right', fontFamily: FONT, lineHeight: 1}}>
        <div style={{fontSize: 96, color: 'white', textShadow: outline}}>{Math.round(v).toLocaleString('en-US')}{unit}</div>
        <div style={{fontSize: 42, color, textShadow: outline}}>{label}</div>
      </div>
    </AbsoluteFill>
  );
};
