import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {GliderHook, BusHook, ReefHook, EaterHook, RattleHook, PairHook} from './scenes/SnA';
import {SnIsland, SnStorm, SnCrateBeach} from './scenes/SnIsland';
import {SnakesOut, Fauna, Crawl, ShadeRest, Drink, FrogHunt, Swallow} from './scenes/SnB';
import {Eggs, Doubling, Siblings, WeakStrong, Selection, OverPile, Scatter, Market, Branches, TimePass} from './scenes/SnC';
import {ReefMorph, ReefHunt, SkyMorph, SkyGlide, Grow, TitanBus, Squeeze, RiverPatches, Kingdoms} from './scenes/SnD';
import {Buffet, EaterScent, EaterVenom, Afraid, RattleMorph, RattleShake, Standoff, Lineup, NoBreed, SnCrateEnd} from './scenes/SnE';
import {Cue, DepthMeter, EndTitle, ProofTag, SpeciesTag, YearCounter} from './overlay/Overlays';
import {CountUp} from './overlay/Extra';
import {FPS} from './config';

export const DURATION = 702.12;
export const SCENES: {from: number; to: number; C: React.FC}[] = [
  {from: 0, to: 4.5, C: GliderHook},
  {from: 4.5, to: 8.4, C: BusHook},
  {from: 8.4, to: 14.0, C: ReefHook},
  {from: 14.0, to: 17.1, C: EaterHook},
  {from: 17.1, to: 21.3, C: RattleHook},
  {from: 21.3, to: 32.1, C: PairHook},
  {from: 32.1, to: 35.5, C: () => <SnIsland speed={3.4} />},
  {from: 35.5, to: 44.6, C: () => <SnStorm speed={0.64} />},
  {from: 44.6, to: 49.6, C: () => <SnCrateBeach speed={0.88} />},
  {from: 49.6, to: 60.6, C: SnakesOut},
  {from: 60.6, to: 69.0, C: () => <SnIsland speed={1.38} />},
  {from: 69.0, to: 85.6, C: Fauna},
  {from: 85.6, to: 92.5, C: Crawl},
  {from: 92.5, to: 100.5, C: ShadeRest},
  {from: 100.5, to: 105.5, C: Drink},
  {from: 105.5, to: 115.6, C: FrogHunt},
  {from: 115.6, to: 128.1, C: Swallow},
  {from: 128.1, to: 144.3, C: Eggs},
  {from: 144.3, to: 162.1, C: Doubling},
  {from: 162.1, to: 176.2, C: Siblings},
  {from: 176.2, to: 199.3, C: WeakStrong},
  {from: 199.3, to: 222.6, C: Selection},
  {from: 222.6, to: 243.4, C: OverPile},
  {from: 243.4, to: 261.0, C: Scatter},
  {from: 261.0, to: 294.1, C: Market},
  {from: 294.1, to: 302.7, C: Branches},
  {from: 302.7, to: 313.7, C: TimePass},
  {from: 313.7, to: 332.7, C: ReefMorph},
  {from: 332.7, to: 358.1, C: ReefHunt},
  {from: 358.1, to: 383.9, C: SkyMorph},
  {from: 383.9, to: 405.5, C: SkyGlide},
  {from: 405.5, to: 427.3, C: Grow},
  {from: 427.3, to: 434.3, C: TitanBus},
  {from: 434.3, to: 444.6, C: Squeeze},
  {from: 444.6, to: 459.9, C: RiverPatches},
  {from: 459.9, to: 472.4, C: Kingdoms},
  {from: 472.4, to: 494.0, C: Buffet},
  {from: 494.0, to: 509.0, C: EaterScent},
  {from: 509.0, to: 524.7, C: EaterVenom},
  {from: 524.7, to: 548.6, C: Afraid},
  {from: 548.6, to: 568.2, C: RattleMorph},
  {from: 568.2, to: 594.0, C: RattleShake},
  {from: 594.0, to: 628.9, C: Standoff},
  {from: 628.9, to: 645.7, C: Lineup},
  {from: 645.7, to: 664.6, C: Lineup},
  {from: 664.6, to: 680.8, C: NoBreed},
  {from: 680.8, to: 688.8, C: SnCrateEnd},
  {from: 688.8, to: DURATION, C: () => <SnIsland end />},
];
export const TOTAL = Math.round(DURATION * FPS);

const CUES: Cue[] = [
  {from: 0, to: 32.0, a: '50,000,000', b: 'YEARS LATER'},
  {from: 35.6, to: 92.4, a: 'DAY 1', b: 'THE ARRIVAL'},
  {from: 92.6, to: 128.0, a: 'YEAR 0', b: 'THE FIRST DAYS'},
  {from: 128.2, to: 144.2, a: 'YEAR 1', b: 'THE EGGS'},
  {from: 144.4, to: 162.0, a: 'YEAR 10', b: 'HUNDREDS OF SNAKES'},
  {from: 162.2, to: 199.2, a: 'YEAR 10', b: 'SAME TWO PARENTS'},
  {from: 199.4, to: 222.5, a: 'YEAR 100', b: 'NO PLAN'},
  {from: 222.7, to: 260.9, a: 'YEAR 1,000', b: 'OVERCROWDING'},
  {from: 261.1, to: 302.6, a: 'YEAR 5,000', b: 'A NEW IDEA'},
  {from: 302.8, to: 313.6, a: 'YEAR 100,000', b: 'TIME PASSES'},
  {from: 313.8, to: 357.9, a: 'YEAR 1,000,000', b: 'THE SEA'},
  {from: 358.2, to: 405.4, a: 'YEAR 10,000,000', b: 'THE TREES'},
  {from: 405.6, to: 459.8, a: 'YEAR 20,000,000', b: 'THE GIANT'},
  {from: 460.0, to: 472.3, a: 'YEAR 30,000,000', b: 'THREE KINGDOMS'},
  {from: 472.5, to: 548.5, a: 'YEAR 40,000,000', b: 'THE HUNTER'},
  {from: 548.7, to: 628.8, a: 'YEAR 45,000,000', b: 'THE WARNING'},
  {from: 629.0, to: 688.7, a: 'YEAR 50,000,000', b: 'FIVE NEW SPECIES'},
];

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
      <YearCounter cues={CUES} />
      {/* hook */}
      <SpeciesTag name="SKY GLIDER" color="#7ee07a" from={0.6} to={4.3} />
      <SpeciesTag name="TITAN COIL" color="#c8b060" from={5.0} to={8.2} />
      <SpeciesTag name="REEF SWIMMER" color="#5fe8ff" from={8.8} to={13.8} />
      <SpeciesTag name="SNAKE EATER" color="#f4f0e0" from={14.3} to={16.9} />
      <SpeciesTag name="RATTLE GUARD" color="#ffb060" from={17.6} to={21.1} />
      <SpeciesTag name="MALE" color="#d86a18" from={24.3} to={26.3} />
      <SpeciesTag name="FEMALE" color="#e0b04a" from={26.6} to={31.8} />
      {/* arrival */}
      <SpeciesTag name="MALE" color="#d86a18" from={52.0} to={54.4} />
      <SpeciesTag name="FEMALE" color="#e0b04a" from={54.6} to={56.3} />
      <SpeciesTag name="NO OTHER SNAKES" color="#ff4a2a" from={71.4} to={73.6} />
      <SpeciesTag name="NO BIG HUNTERS" color="#ff4a2a" from={73.9} to={77.0} />
      {/* boom */}
      <CountUp from={133.9} to={144.2} v0={18} v1={18} label="EGGS" />
      <CountUp from={140.8} to={144.2} v0={16} v1={16} label="HATCHED" color="#5dff7a" />
      <CountUp from={145.9} to={162.0} v0={2} v1={200} label="SNAKES" doubling />
      <SpeciesTag name="BROTHER + SISTER" color="#ffb31a" from={169.4} to={176.0} />
      <SpeciesTag name="WEAK" color="#c9b88a" from={178.4} to={183.0} />
      <SpeciesTag name="STRONG" color="#5dff7a" from={183.3} to={199.0} />
      <SpeciesTag name="FAST: MORE BABIES" color="#5dff7a" from={209.4} to={211.6} />
      <SpeciesTag name="SLOW: FEWER" color="#ff8a4a" from={211.8} to={214.0} />
      <SpeciesTag name="SAME FROGS" color="#9bc46a" from={234.2} to={235.8} />
      <SpeciesTag name="SAME EGGS" color="#e6cf9a" from={236.0} to={239.6} />
      <SpeciesTag name="THE SEA" color="#5fe8ff" from={246.8} to={250.6} />
      <SpeciesTag name="THE TREES" color="#6fbf4a" from={250.9} to={255.2} />
      <SpeciesTag name="NEW FOOD, NEW HOME" color="#ffb31a" from={258.2} to={260.9} />
      <SpeciesTag name="BANANAS ONLY" color="#ffe14a" from={263.3} to={270.5} />
      <SpeciesTag name="ONE MANGO SHOP" color="#ff8a1a" from={270.8} to={278.0} />
      {/* branches */}
      <SpeciesTag name="PADDLE TAIL" color="#5fe8ff" from={320.6} to={322.2} />
      <SpeciesTag name="NOSTRILS ON TOP" color="#5fe8ff" from={322.4} to={326.7} />
      <SpeciesTag name="SALT GLAND" color="#5fe8ff" from={326.9} to={329.7} />
      <SpeciesTag name="REEF SWIMMER" color="#5fe8ff" sub="LIVES IN THE SEA" from={329.9} to={358.0} />
      <DepthMeter from={337.0} to={352.0} max={50} />
      <ProofTag name="SEA SNAKES" note="do all this today" from={347.5} to={358.0} />
      <SpeciesTag name="RIBS SPREAD WIDE" color="#7ee07a" from={371.2} to={373.3} />
      <SpeciesTag name="FLAT BELLY" color="#7ee07a" from={373.5} to={378.5} />
      <SpeciesTag name="SKY GLIDER" color="#7ee07a" sub="GLIDES 100 METRES" from={378.8} to={405.4} />
      <CountUp from={384.5} to={398.0} v0={0} v1={100} label="GLIDE" unit=" m" color="#7ee07a" />
      <ProofTag name="FLYING SNAKE" note="Chrysopelea, Southeast Asia" from={402.8} to={405.4} />
      <SpeciesTag name="PIGS AND DEER ARRIVE" color="#d99a8c" from={411.7} to={415.2} />
      <SpeciesTag name="TITAN COIL" color="#c8b060" sub="12 M LONG · ONE TONNE" from={424.0} to={459.8} />
      <ProofTag name="TITANOBOA" note="13 m · 60 million years ago · Colombia" from={453.7} to={459.8} />
      <SpeciesTag name="SEA" color="#5fe8ff" from={462.9} to={463.9} />
      <SpeciesTag name="SKY" color="#7ee07a" from={464.0} to={464.9} />
      <SpeciesTag name="GROUND" color="#c8b060" from={465.0} to={466.6} />
      {/* hunter */}
      <SpeciesTag name="SNAKE EATER" color="#f4f0e0" sub="HUNTS OTHER SNAKES" from={489.8} to={493.9} />
      <SpeciesTag name="SNAKE EATER" color="#f4f0e0" sub="HUNTS OTHER SNAKES" from={509.1} to={524.6} />
      <SpeciesTag name="NARROW HEAD" color="#f4f0e0" from={494.1} to={498.0} />
      <SpeciesTag name="TRACKS BY SCENT" color="#7dffb0" from={498.2} to={503.7} />
      <SpeciesTag name="IMMUNE TO VENOM" color="#58d8ff" from={503.9} to={509.0} />
      <ProofTag name="KING COBRA" note="Ophiophagus = snake eater" from={515.5} to={520.9} />
      <ProofTag name="KINGSNAKE" note="eats rattlesnakes" from={521.1} to={524.6} />
      <SpeciesTag name="EVERY CRACK HIDES ONE" color="#ff4a2a" from={532.3} to={538.6} />
      {/* defence */}
      <SpeciesTag name="RATTLE GUARD" color="#ffb060" sub="WARNS WITH ITS TAIL" from={563.9} to={581.3} />
      <SpeciesTag name="RATTLE GUARD" color="#ffb060" sub="WARNS WITH ITS TAIL" from={587.1} to={594.0} />
      <CountUp from={570.7} to={577.0} v0={0} v1={50} label="SHAKES PER SECOND" color="#ffb060" />
      <SpeciesTag name="HEAT PITS" color="#ff6a1a" from={581.4} to={587.0} />
      <ProofTag name="PIT VIPER" note="real heat sensors" from={588.5} to={594.0} />
      <ProofTag name="KINGSNAKE" note="still eats rattlesnakes" from={597.2} to={604.0} />
      {/* ending */}
      <SpeciesTag name="REEF SWIMMER" color="#5fe8ff" from={631.3} to={633.8} />
      <SpeciesTag name="SKY GLIDER" color="#7ee07a" from={634.0} to={636.3} />
      <SpeciesTag name="TITAN COIL" color="#c8b060" from={636.5} to={638.7} />
      <SpeciesTag name="SNAKE EATER" color="#f4f0e0" from={638.9} to={641.4} />
      <SpeciesTag name="RATTLE GUARD" color="#ffb060" from={641.6} to={645.5} />
      <SpeciesTag name="5 SPECIES" color="#ffb31a" from={645.8} to={651.0} />
      <SpeciesTag name="CANNOT BREED" color="#ff4a2a" from={653.4} to={664.0} />
      <EndTitle from={690.2} />
      <Audio src={staticFile('audio/voiceover.mp3')} />
    </AbsoluteFill>
  );
};
