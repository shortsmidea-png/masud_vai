import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FPS} from './config';
import {S1Dive} from './scenes/S1Dive';
import {S2Titan} from './scenes/S2Titan';
import {FlyScene} from './scenes/Fly';
import {FangChase, PairHook, SpurCharge} from './scenes/ScHook';
import {CrateBeach, DucksOut, IslandAerial, StormShip} from './scenes/ScArrival';
import {FlockBoom, Inbreed, Nest, Overcrowd, Spread, Street} from './scenes/ScBoom';
import {BillMorph, Chicks, Danger, Dino, FangMeet, ForestMorph, Lineup, Penguins, SpurMorph, Steal, WaddlerFull, CrateEnd} from './scenes/ScBranch';
import {DUCK_F, FRIGATEBIRD, REEF_DIVER, STORM_SKIMMER} from './components/Bird';
import {Cue, DepthMeter, EndTitle, ProofTag, SpeciesTag, YearCounter} from './overlay/Overlays';

export const DURATION = 347.55;
// scene boundaries in seconds, cut on the gaps between the voice-over sentences
export const SCENES: {from: number; to: number; C: React.FC}[] = [
  {from: 0, to: 6.6, C: () => <S1Dive spec={REEF_DIVER} />},
  {from: 6.6, to: 12.1, C: S2Titan},
  {from: 12.1, to: 16.3, C: () => <FlyScene spec={STORM_SKIMMER} mode="hook" />},
  {from: 16.3, to: 19.6, C: FangChase},
  {from: 19.6, to: 22.0, C: () => <SpurCharge t0={1.6} rate={1} />},
  {from: 22.0, to: 31.6, C: PairHook},
  {from: 31.6, to: 37.4, C: StormShip},
  {from: 37.4, to: 41.8, C: CrateBeach},
  {from: 41.8, to: 46.0, C: DucksOut},
  {from: 46.0, to: 57.6, C: () => <IslandAerial />},
  {from: 57.6, to: 62.7, C: Nest},
  {from: 62.7, to: 70.4, C: FlockBoom},
  {from: 70.4, to: 84.6, C: Inbreed},
  {from: 84.6, to: 100.8, C: Overcrowd},
  {from: 100.8, to: 107.6, C: Street},
  {from: 107.6, to: 124.7, C: Spread},
  {from: 124.7, to: 135.0, C: () => <S1Dive spec={DUCK_F} morphTo={REEF_DIVER} dur={10} />},
  {from: 135.0, to: 146.0, C: () => <S1Dive spec={REEF_DIVER} />},
  {from: 146.0, to: 158.0, C: Penguins},
  {from: 158.0, to: 169.6, C: () => <FlyScene spec={DUCK_F} morphTo={STORM_SKIMMER} dur={10} mode="cliff" />},
  {from: 169.6, to: 183.6, C: () => <FlyScene spec={STORM_SKIMMER} mode="open" sipAt={5.8} />},
  {from: 183.6, to: 188.7, C: () => <FlyScene spec={FRIGATEBIRD} mode="frigate" />},
  {from: 188.7, to: 207.6, C: ForestMorph},
  {from: 207.6, to: 225.4, C: WaddlerFull},
  {from: 225.4, to: 236.3, C: Dino},
  {from: 236.3, to: 246.3, C: Chicks},
  {from: 246.3, to: 255.0, C: Steal},
  {from: 255.0, to: 263.6, C: BillMorph},
  {from: 263.6, to: 278.2, C: FangMeet},
  {from: 278.2, to: 290.8, C: Danger},
  {from: 290.8, to: 301.3, C: SpurMorph},
  {from: 301.3, to: 314.5, C: () => <SpurCharge t0={0} rate={0.55} />},
  {from: 314.5, to: 336.6, C: Lineup},
  {from: 336.6, to: 342.9, C: CrateEnd},
  {from: 342.9, to: DURATION, C: () => <IslandAerial end />},
];
export const TOTAL = Math.round(DURATION * FPS);

const CUES: Cue[] = [
  {from: 0, to: 31.4, a: '50,000,000', b: 'YEARS LATER'},
  {from: 31.8, to: 57.5, a: 'DAY 1', b: 'THE ARRIVAL'},
  {from: 57.7, to: 62.6, a: 'YEAR 1', b: 'THE BOOM'},
  {from: 62.8, to: 65.7, a: 'YEAR 5', b: 'THE BOOM'},
  {from: 65.8, to: 84.5, a: 'YEAR 10', b: 'SAME TWO PARENTS'},
  {from: 84.7, to: 107.5, a: 'YEAR 1,000', b: 'OVERCROWDING'},
  {from: 107.7, to: 124.6, a: 'YEAR 5,000', b: 'A NEW IDEA'},
  {from: 124.8, to: 157.9, a: 'YEAR 100,000', b: 'THE SEA'},
  {from: 158.0, to: 188.6, a: 'YEAR 1,000,000', b: 'THE CLIFFS'},
  {from: 188.8, to: 225.3, a: 'YEAR 10,000,000', b: 'THE FOREST'},
  {from: 225.5, to: 290.0, a: 'YEAR 20,000,000', b: 'THE HUNTER'},
  {from: 290.9, to: 314.4, a: 'YEAR 30,000,000', b: 'THE ANSWER'},
  {from: 314.6, to: 342.8, a: 'YEAR 50,000,000', b: 'FIVE NEW SPECIES'},
];

/** Fast whip with motion blur; the hard cut hides inside the blur. */
const Whip: React.FC<{children: React.ReactNode; dur: number; first: boolean; last: boolean; dir: number}> = ({children, dur, first, last, dir}) => {
  const f = useCurrentFrame();
  const W = 6;
  const inK = first ? 0 : interpolate(f, [0, W], [1, 0], {extrapolateRight: 'clamp'});
  const outK = last ? 0 : interpolate(f, [dur - W, dur], [0, 1], {extrapolateLeft: 'clamp'});
  const blur = (inK * inK + outK * outK) * 26;
  const x = (inK * inK * 9 - outK * outK * 9) * dir;
  return (
    <AbsoluteFill style={{filter: blur > 0.2 ? `blur(${blur}px)` : undefined, transform: `translateX(${x}%) scale(${1 + (inK + outK) * 0.06})`}}>
      {children}
    </AbsoluteFill>
  );
};


export const Hook: React.FC = () => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {SCENES.map((s, i) => {
        const from = Math.round(s.from * fps);
        const dur = Math.round(s.to * fps) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} premountFor={10}>
            <Whip dur={dur} first={i === 0} last={i === SCENES.length - 1} dir={i % 2 ? -1 : 1}>
              <s.C />
            </Whip>
          </Sequence>
        );
      })}
      <DepthMeter from={0} to={6.6} max={100} />
      <DepthMeter from={137.2} to={146} max={100} />
      <YearCounter cues={CUES} />
      {/* hook */}
      <SpeciesTag name="REEF DIVER" color="#5fe8ff" from={0.6} to={6.4} />
      <SpeciesTag name="GIANT WADDLER" color="#c8955a" from={7.0} to={12.0} />
      <SpeciesTag name="STORM SKIMMER" color="#d8e6ee" from={12.4} to={16.2} />
      <SpeciesTag name="FANG BILL" color="#ff4a2a" from={16.8} to={19.5} />
      <SpeciesTag name="SPUR DUCK" color="#2fcf7a" from={19.8} to={21.9} />
      <SpeciesTag name="MALE" color="#2fa36a" from={23.0} to={23.9} />
      <SpeciesTag name="FEMALE" color="#b8864a" from={24.0} to={27.5} />
      {/* story */}
      <SpeciesTag name="BROTHER + SISTER" color="#ffb31a" from={70.5} to={72.2} />
      <SpeciesTag name="SAME WEEDS" color="#9bc46a" from={92.6} to={93.1} />
      <SpeciesTag name="SAME SHALLOW WATER" color="#5fe8ff" from={93.2} to={94.7} />
      <SpeciesTag name="SAME BEACHES" color="#e6cf9a" from={95.1} to={96.6} />
      <SpeciesTag name="THE SEA" color="#5fe8ff" from={118.6} to={119.9} />
      <SpeciesTag name="THE CLIFFS" color="#c8c0b0" from={120.1} to={121.2} />
      <SpeciesTag name="THE DEEP FOREST" color="#6fbf4a" from={121.3} to={124.4} />
      {/* branches */}
      <SpeciesTag name="REEF DIVER" color="#5fe8ff" sub="WINGS ARE FLIPPERS" from={136.0} to={145.8} />
      <ProofTag name="PENGUIN" note="flying birds once, too" from={153.2} to={157.9} />
      <SpeciesTag name="STORM SKIMMER" color="#d8e6ee" sub="STAYS AT SEA FOR YEARS" from={170.0} to={188.4} />
      <ProofTag name="FRIGATEBIRD" note="does this today" from={183.6} to={188.6} />
      <SpeciesTag name="GIANT WADDLER" color="#c8955a" sub="TALLER THAN A MAN" from={208.0} to={224.8} />
      <ProofTag name="DEMON DUCK" note="Dromornithid, a real relative" from={217.1} to={224.9} />
      <ProofTag name="EVERY BIRD IS A DINOSAUR" from={227.7} to={235.8} />
      <SpeciesTag name="REEF DIVER CHICKS" color="#5fe8ff" from={238.7} to={240.0} />
      <SpeciesTag name="WADDLER CHICKS" color="#c8955a" from={240.1} to={243.2} />
      <SpeciesTag name="HOOKED BILL" color="#ff4a2a" from={255.1} to={256.7} />
      <SpeciesTag name="SAW EDGES" color="#ff4a2a" from={256.8} to={258.5} />
      <SpeciesTag name="THICK NECK" color="#ff4a2a" from={258.6} to={260.2} />
      <SpeciesTag name="EYES FORWARD" color="#ff4a2a" from={260.3} to={263.4} />
      <SpeciesTag name="FANG BILL" color="#ff4a2a" sub="HUNTS ITS OWN COUSINS" from={263.8} to={278.0} />
      <ProofTag name="MERGANSER" note="same saw-edged bill" from={273.3} to={275.3} />
      <ProofTag name="PELAGORNIS" note="seabird with bony teeth" from={275.5} to={278.1} />
      <SpeciesTag name="SPUR DUCK" color="#2fcf7a" sub="WING SPUR + LOUD ALARM" from={301.5} to={314.3} />
      <ProofTag name="HORNED SCREAMER" note="fights like this today" from={313.1} to={314.4} />
      <SpeciesTag name="REEF DIVER" color="#5fe8ff" from={316.3} to={317.5} />
      <SpeciesTag name="STORM SKIMMER" color="#d8e6ee" from={317.6} to={319.1} />
      <SpeciesTag name="GIANT WADDLER" color="#c8955a" from={319.2} to={320.7} />
      <SpeciesTag name="FANG BILL" color="#ff4a2a" from={320.8} to={322.3} />
      <SpeciesTag name="SPUR DUCK" color="#2fcf7a" from={322.4} to={324.2} />
      <EndTitle from={343.0} />
      <Audio src={staticFile('audio/voiceover.mp3')} />
      <Audio src={staticFile('audio/sfx.mp3')} volume={0.55} />
    </AbsoluteFill>
  );
};
