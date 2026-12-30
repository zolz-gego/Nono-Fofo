import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {EndCard} from './components/EndCard';
import {SAIL} from './components/FestivalProps';
import {Scene, Sfx} from './components/Scene';
import {music} from './generated/data';
import {INTROS} from './generated/local';
import {END_VOICE_AT, PUSH, WIPE} from './theme';
import type {Timing, VideoSpec} from './types';

export type VideoProps = {spec: VideoSpec; timing: Timing | null; release?: boolean; noCaptions?: boolean}; // noCaptions: hide the subtitle box (e.g. a clean thumbnail)

export const Video: React.FC<VideoProps> = ({spec, timing, noCaptions}) => {
  if (!timing) return null;
  const Intro = timing.intro ? INTROS[spec.intro!]?.component : undefined;
  // The intro plays first; the story (and its music) starts when it ends.
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {Intro && (
        <Sequence durationInFrames={timing.intro} name="intro">
          <Intro volume={spec.introVolume ?? 1} />
        </Sequence>
      )}
      <Sequence from={timing.intro} name="story">
        <Story spec={spec} timing={timing} noCaptions={noCaptions} />
      </Sequence>
    </AbsoluteFill>
  );
};

const Story: React.FC<{spec: VideoSpec; timing: Timing; noCaptions?: boolean}> = ({spec, timing, noCaptions}) => {
  const frame = useCurrentFrame();
  const total = timing.total - timing.intro;

  // Background music sits low and dips further while someone talks.
  const talking = (f: number) =>
    timing.scenes.some((s) => (s.voices ?? [{from: s.voiceFrom, frames: s.voiceFrames}]).some((v) => f >= s.from + v.from - 4 && f < s.from + v.from + v.frames + 4));
  const baseVol = spec.music?.volume ?? 0.16;
  // louder parts (a party) rise and fall over half a second
  const vol = (f: number) => (spec.music?.swells ?? []).reduce((v, s) => v + (s.volume - v) * interpolate(f / timing.fps, [s.from, s.from + 0.6, s.until - 0.4, s.until], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), baseVol);
  const musicVol = (f: number) =>
    vol(f) * (talking(f) ? 0.55 : 1) *
    interpolate(f, [0, 8, total - 20, total], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {spec.scenes.map((scene, i) => {
        const t = timing.scenes[i];
        const last = i === spec.scenes.length - 1 && !spec.endCard;
        return (
          <Sequence key={scene.id} from={t.from} durationInFrames={t.duration + (last ? 0 : spec.scenes[i + 1]?.transition === 'pushUp' ? PUSH : spec.scenes[i + 1]?.transition === 'sail' ? SAIL : WIPE)} name={scene.id}>
            <Scene scene={scene} index={i} clock={t.from} duration={t.duration} exitPush={spec.scenes[i + 1]?.transition === 'pushUp'} voiceFrom={t.voiceFrom} voiceFrames={t.voiceFrames} voices={t.voices} captionSize={spec.captionSize} noCaptions={noCaptions} />
          </Sequence>
        );
      })}
      {spec.endCard && (
        <Sequence from={timing.endFrom} name="end card">
          <EndCard ball={spec.endCard.ball} ar={spec.endCard.ar} en={spec.endCard.en} frames={timing.total - timing.intro - timing.endFrom} />
          <Sfx id="mg_logo_sting" at={0} volume={0.9} />
          {spec.endCard.voice && (
            <Sequence from={Math.round(END_VOICE_AT * timing.fps)} layout="none">
              <Audio src={staticFile(spec.endCard.voice)} />
            </Sequence>
          )}
        </Sequence>
      )}
      {/* small logo watermark, hidden on the end card */}
      {frame < timing.endFrom && (
        <Img src={staticFile('app/brand/logo.png')} style={{position: 'absolute', left: 46, top: 112, width: 108, height: 108, opacity: 0.9}} />
      )}
      {spec.music && music[spec.music.track] && <Audio src={staticFile(music[spec.music.track])} volume={musicVol} loop />}
    </AbsoluteFill>
  );
};
