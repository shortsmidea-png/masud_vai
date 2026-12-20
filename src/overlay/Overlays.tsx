import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/lilita-one';
import words from '../words.json';

const FONT = "'Lilita One', 'Arial Black', sans-serif";
type W = {text: string; start: number; end: number};
const W: W[] = words as W[];

// caption chunks: break on sentence ends, max 5 words
const chunks: W[][] = (() => {
  const out: W[][] = [];
  let cur: W[] = [];
  W.forEach((w) => {
    cur.push(w);
    if (/[.,]$/.test(w.text) || cur.length >= 5) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
})();

const thin = '0 0 0 #000, 2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 3px 0 #000, 0 5px 10px rgba(0,0,0,0.5)';
const outline = '0 0 0 #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 4px 0 #000, 0 7px 14px rgba(0,0,0,0.55)';

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const idx = chunks.findIndex((c, i) => t >= c[0].start - 0.05 && (i === chunks.length - 1 ? t <= c[c.length - 1].end + 0.6 : t < chunks[i + 1][0].start - 0.05));
  if (idx < 0) return null;
  const c = chunks[idx];
  const pop = spring({frame: frame - Math.round(c[0].start * fps), fps, config: {damping: 14, stiffness: 220}});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 90}}>
      <div style={{fontFamily: FONT, fontSize: 74, color: 'white', textShadow: outline, letterSpacing: 1, transform: `scale(${0.85 + 0.15 * pop})`, textAlign: 'center', maxWidth: 1500}}>
        {c.map((w, i) => {
          const on = t >= w.start && t < (c[i + 1]?.start ?? w.end + 0.6);
          return (
            <span key={i} style={{color: on ? '#ffd21a' : 'white', margin: '0 12px', display: 'inline-block', transform: on ? 'translateY(-4px) scale(1.06)' : 'none'}}>
              {w.text.replace(/[.,]$/, '').toUpperCase()}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export type Cue = {from: number; to: number; a: string; b: string};
/** Top-left corner chip: "YEAR 1,000 / OVERCROWDING". Slides in whenever the cue changes. */
export const YearCounter: React.FC<{cues: Cue[]}> = ({cues}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const cue = cues.find((c) => t >= c.from && t < c.to);
  if (!cue) return null;
  const appear = spring({frame: frame - Math.round(cue.from * fps), fps, config: {damping: 16}});
  const out = interpolate(t, [cue.to - 0.2, cue.to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <AbsoluteFill style={{padding: 46, opacity: out}}>
      <div style={{alignSelf: 'flex-start', transform: `translateY(${(1 - appear) * -80}px)`, fontFamily: FONT, lineHeight: 0.92, whiteSpace: 'nowrap', textShadow: thin}}>
        <div style={{color: 'white', fontSize: 50}}>{cue.a}</div>
        <div style={{color: '#ffb31a', fontSize: 36}}>{cue.b}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Species / place name tag (bottom-left), slides in on its beat. */
export const SpeciesTag: React.FC<{name: string; color: string; from: number; to: number; sub?: string}> = ({name, color, from, to, sub}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const inn = spring({frame: frame - Math.round(from * fps), fps, config: {damping: 15}});
  const out = interpolate(t, [to - 0.25, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <AbsoluteFill style={{padding: 46, justifyContent: 'flex-end', alignItems: 'flex-start'}}>
      <div style={{transform: `translateX(${(1 - inn) * -520}px)`, opacity: out, fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 14, color: 'white', fontSize: 46, whiteSpace: 'nowrap', textShadow: thin}}>
        <div style={{width: 10, height: sub ? 82 : 46, borderRadius: 5, background: color, boxShadow: '0 0 0 2px #000'}} />
        <div style={{lineHeight: 0.95}}>
          {name}
          {sub && <div style={{fontSize: 28, color}}>{sub}</div>}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** "REAL ANIMAL: PENGUIN" proof card (top-right). */
export const ProofTag: React.FC<{name: string; from: number; to: number; note?: string}> = ({name, from, to, note}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const inn = spring({frame: frame - Math.round(from * fps), fps, config: {damping: 15}});
  const out = interpolate(t, [to - 0.25, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <AbsoluteFill style={{padding: 46, justifyContent: 'flex-start', alignItems: 'flex-end'}}>
      <div style={{transform: `translateX(${(1 - inn) * 520}px)`, opacity: out, fontFamily: FONT, textAlign: 'right', textShadow: thin, lineHeight: 0.95}}>
        <div style={{fontSize: 28, color: '#ffb31a'}}>REAL ANIMAL</div>
        <div style={{fontSize: 56, color: 'white'}}>{name}</div>
        {note && <div style={{fontSize: 28, color: '#d8e6ee'}}>{note}</div>}
      </div>
    </AbsoluteFill>
  );
};

/** Depth gauge for the dives */
export const DepthMeter: React.FC<{from: number; to: number; max: number}> = ({from, to, max}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const d = interpolate(t, [from + 0.6, to - 0.8], [0, max], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => x * x * (3 - 2 * x)});
  const fade = interpolate(t, [from + 0.3, from + 0.7, to - 0.3, to], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'flex-end', paddingRight: 60, opacity: fade}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{fontFamily: FONT, color: 'white', fontSize: 44, textShadow: thin, textAlign: 'right', minWidth: 200}}>
          {fmt(d)} m
          <div style={{fontSize: 26, color: '#8ff3ff'}}>DEPTH</div>
        </div>
        <div style={{width: 14, height: 420, borderRadius: 7, background: 'rgba(255,255,255,0.18)', position: 'relative', overflow: 'hidden'}}>
          <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: `${(d / max) * 100}%`, background: 'linear-gradient(#5fe8ff, #1a4d8a)'}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Big title at the end, thumbnail style */
export const EndTitle: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const k = Math.min(width, height) / 1080;
  const t = frame / fps;
  if (t < from) return null;
  const s = spring({frame: frame - Math.round(from * fps), fps, config: {damping: 11, stiffness: 160}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 140}}>
      <div style={{transform: `scale(${s})`, textAlign: 'center', fontFamily: FONT, lineHeight: 0.95}}>
        <div style={{fontSize: 150 * k, color: 'white', textShadow: outline}}>
          {fmt(interpolate(t, [from + 0.1, from + 1.8], [0, 50_000_000], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3)}))}
        </div>
        <div style={{fontSize: 112 * k, color: '#ffb31a', textShadow: outline}}>YEARS ALONE</div>
      </div>
    </AbsoluteFill>
  );
};
