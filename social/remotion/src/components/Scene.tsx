import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {images, sfx} from '../generated/data';
import {PUSH, WIPE} from '../theme';
import type {SceneSpec} from '../types';
import {Background} from './Background';
import {Captions} from './Captions';
import {Character, mouthShape} from './Character';
import {KeywordCard} from './KeywordCard';
import {NileLife, SkyLife} from './Ambient';
import {NightLife, Sail, sailClip, timeOfDay} from './FestivalProps';
import {Props, shakeOffset} from './Props';
import {VoiceAmp} from './VoiceAmp';

export const Sfx: React.FC<{id: string; at: number; volume?: number}> = ({id, at, volume = 1}) =>
  sfx[id] ? (
    <Sequence from={at} layout="none">
      <Audio src={staticFile(sfx[id])} volume={volume} />
    </Sequence>
  ) : null;

// One scene: background, brother(s), captions, keyword pops and their sounds.
// Entrances, pose swaps, keywords and the wipe-in get their sound automatically;
// `sfx` in video.json adds more.
// Camera state at a frame: eased between keyframes (scene seconds).
// pushUp: the new scene slides up over PUSH frames while the one before slides off the top
const pushE = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

export function cameraAt(cam: SceneSpec['camera'], sec: number) {
  const c = {x: 0, y: 0, zoom: 1, rot: 0};
  for (const k of cam ?? []) {
    if (sec < k.at) break;
    const d = k.dur ?? 0.6;
    const p = d <= 0 ? 1 : Math.min(1, (sec - k.at) / d);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    c.x += ((k.x ?? c.x) - c.x) * e;
    c.y += ((k.y ?? c.y) - c.y) * e;
    c.zoom += ((k.zoom ?? c.zoom) - c.zoom) * e;
    c.rot += ((k.rot ?? c.rot) - c.rot) * e;
  }
  return c;
}

export const Scene: React.FC<{scene: SceneSpec; index: number; clock?: number; duration?: number; exitPush?: boolean; voiceFrom: number; voiceFrames: number; voices?: {from: number; frames: number}[]; captionSize?: 'normal' | 'large'; noCaptions?: boolean}> = ({noCaptions, scene, index, clock = 0, duration = 0, exitPush = false, voiceFrom: voiceFrom0, voiceFrames: voiceFrames0, voices, captionSize}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = (s: number) => Math.round(s * fps);
  const wipe = index === 0 ? 150 : interpolate(frame, [0, WIPE], [0, 150], {extrapolateRight: 'clamp'});
  const whip = scene.transition === 'whip' && index > 0 ? interpolate(frame, [0, WIPE + 2], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  const cam = cameraAt(scene.camera, frame / fps);
  // `lines`: one long shot; the newest line that has started is the current one
  const cur = scene.lines ? Math.max(0, voices!.findLastIndex((v) => frame >= v.from - 4)) : -1;
  const line = scene.lines ? scene.lines[cur].line : scene.line;
  const voiceFrames = scene.lines ? voices![cur].frames : voiceFrames0;
  const lineFrom = scene.lines ? voices![cur].from : voiceFrom0;
  const voiceFrom = voiceFrom0; // props and keywords count from here
  // a caption leaves shortly after its line in a long shot
  const showCaption = !scene.lines || (frame >= lineFrom - 4 && frame < lineFrom + voiceFrames + 10);
  const chars = scene.characters ?? [];

  const tod = timeOfDay(scene.tod, frame / fps);
  const light = scene.tod ? tod.filter : undefined;
  const soft = scene.dof ? Math.min(3.2, Math.max(0, (cam.zoom - 1.2) * 6)) : 0;
  const world = `scale(${cam.zoom}) rotate(${cam.rot}deg) translate(${-cam.x}px, ${-cam.y}px)`;
  // the same camera for something further away (f < 1) or nearer (f > 1) than the street
  const plane = (f: number) => {
    const z = 1 + (cam.zoom - 1) * f;
    return {z, x: cam.x * f, y: cam.y * f, css: `scale(${z}) rotate(${cam.rot}deg) translate(${-cam.x * f}px, ${-cam.y * f}px)`};
  };
  const far = plane(scene.depth ?? 1);
  const split = scene.depth !== undefined && scene.backdrop && images[`${scene.backdrop}-town`];
  // a spreading circle has to be the same circle on screen in both planes
  const farLayers = tod.layers.map((l) => {
    if (l.r === undefined || !l.from) return {...l, id: `${l.id}-sky`, r: undefined};
    const p = [0, 1].map((a) => ((l.from![a] - [cam.x, cam.y][a] - [540, 960][a]) * cam.zoom) / far.z + [540, 960][a] + [far.x, far.y][a]);
    return {...l, id: `${l.id}-sky`, r: undefined, clip: `circle(${(l.r * cam.zoom) / far.z}px at ${p[0]}px ${p[1]}px)`};
  });
  const [sx, sy] = shakeOffset(scene.props, (frame - voiceFrom) / fps);

  return (
    <>
    <AbsoluteFill
      style={
        exitPush && frame >= duration
          ? {transform: `translateY(${-pushE(Math.min(1, (frame - duration) / PUSH)) * 1920}px)`}
          : scene.transition === 'pushUp' && index > 0
          ? {transform: `translateY(${(1 - pushE(Math.min(1, frame / PUSH))) * 1920}px)`}
          : scene.transition === 'whip' && index > 0
          ? {transform: `translateX(${whip * 1080}px)`, filter: whip > 0.02 ? `blur(${whip * 18}px)` : undefined}
          : scene.transition === 'sail'
            ? {clipPath: sailClip(frame)}
          : scene.transition === 'cut'
            ? {}
            : {clipPath: `circle(${wipe}% at 50% 55%)`}
      }
    >
      <AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px) scale(${sx || sy ? 1.04 : 1})`}}>
        {/* an illustrated backdrop is part of the world (characters stand on its floor), so it moves with the
            camera exactly; patterns only follow with parallax */}
        {split && (
          <AbsoluteFill style={{transform: far.css, filter: soft > 0.05 ? `blur(${(soft * 1.25).toFixed(2)}px)` : undefined}}>
            <Background bg={scene.bg} seed={scene.id} backdrop={`${scene.backdrop}-sky`} layers={farLayers} />
            {scene.ambient === 'sky' && tod.sky > 0 && <div style={{opacity: tod.sky}}><SkyLife clock={clock + frame} /></div>}
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{transform: scene.backdrop ? world : `scale(${1 + (cam.zoom - 1) * 0.5}) rotate(${cam.rot * 0.5}deg)`, filter: soft > 0.05 ? `blur(${soft.toFixed(2)}px)` : undefined}}>
          <Background
            bg={scene.bg}
            bg2={scene.bg2}
            pattern={scene.pattern}
            seed={scene.id}
            icons={scene.icons}
            camX={scene.backdrop ? 0 : cam.x}
            from={scene.patternAt !== undefined ? voiceFrom + sec(scene.patternAt) : 0}
            before={scene.before}
            backdrop={split ? `${scene.backdrop}-town` : scene.backdrop}
            layers={split ? tod.layers.map((l) => ({...l, id: `${l.id}-town`})) : tod.layers}
            clear={!!split}
          />
          {scene.ambient === 'nile' && <NileLife clock={clock + frame} />}
          {!split && scene.ambient === 'sky' && tod.sky > 0 && <div style={{opacity: tod.sky}}><SkyLife clock={clock + frame} /></div>}
          <NightLife clock={clock + frame} o={tod.night} />
        </AbsoluteFill>
        <AbsoluteFill style={{transform: world}}>
          <Props props={scene.props} voiceFrom={voiceFrom} clock={clock} layer="back" light={light} />
          <VoiceAmp voice={line?.voice} from={lineFrom} frames={voiceFrames}>
            {(amp, level) => <div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, filter: light}}>{chars.map((c, i) => {
              const speaks = line?.speaker === c.who || (line?.speaker === 'both' && (c.who === 'nono' || c.who === 'fofo'));
              const s = (frame - lineFrom) / fps;
              const on = speaks && s >= 0 && s < voiceFrames / fps;
              return <Character key={i} spec={c} amp={speaks ? amp : 0} alive={scene.alive} mouth={on ? mouthShape(level, (line?.oo ?? []).some(([a, b]) => s >= a && s < b)) : -1} />;
            })}</div>}
          </VoiceAmp>
          <Props props={scene.props} voiceFrom={voiceFrom} clock={clock} layer="front" light={light} />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* close to the lens, out of focus, moving faster than the street */}
      {(scene.props ?? []).map((p, i) => {
        if (p.kind !== 'fore' || !images[p.id]) return null;
        const t = (frame - voiceFrom) / fps;
        if (t < (p.at ?? 0) || (p.outAt !== undefined && t > p.outAt + 0.8)) return null;
        const leave = p.outAt === undefined ? 0 : Math.pow(Math.min(1, Math.max(0, (t - p.outAt) / 0.8)), 2) * 900;
        return (
          <AbsoluteFill key={`f${i}`} style={{transform: plane(1.7).css, filter: `${light ?? ''} blur(${p.blur ?? 5}px)`}}>
            <Img src={staticFile(images[p.id])} style={{position: 'absolute', left: p.x, top: p.y + (p.y > 900 ? leave : -leave), height: p.height, width: 'auto', maxWidth: 'none', transformOrigin: p.y > 900 ? '50% 100%' : '50% 0%', transform: `rotate(${(p.rot ?? 0) + Math.sin((clock + frame) / 30 * 1.3 + i) * (p.sway ?? 1.2)}deg) ${p.flip ? 'scaleX(-1)' : ''}`}} />
          </AbsoluteFill>
        );
      })}
      {/* screen props stay put while the camera moves */}
      <Props props={scene.props} voiceFrom={voiceFrom} clock={clock} layer="screen" />
      {(scene.keywords ?? []).map((kw, i) => (
        <KeywordCard key={i} kw={kw} index={i} count={scene.keywords!.length} startFrame={voiceFrom + sec(kw.at)} />
      ))}
      {line && line.ar && showCaption && scene.captions !== false && !noCaptions && <Captions line={line} voiceFrom={lineFrom} voiceFrames={voiceFrames} size={captionSize} />}

      {(scene.lines ? scene.lines.map((l, i) => ({voice: l.line.voice, from: voices![i].from})) : [{voice: scene.line?.voice, from: voiceFrom0}]).map(
        (v, i) =>
          v.voice && (
            <Sequence key={`v${i}`} from={v.from} layout="none">
              <Audio src={staticFile(v.voice)} />
            </Sequence>
          ),
      )}
      {index > 0 && scene.transition !== 'cut' && <Sfx id={scene.transition === 'whip' || scene.transition === 'pushUp' || scene.transition === 'sail' ? 'mg_whoosh_out' : 'mg_scene_swipe'} at={0} volume={0.8} />}
      {chars.map((c, i) => (c.enter ?? 'left') !== 'none' && <Sfx key={`e${i}`} id={c.enter === 'pop' ? 'mg_boing' : c.enter === 'top' ? 'mg_slide_down' : 'mg_whoosh_in'} at={1 + sec(c.delay ?? 0)} volume={0.7} />)}
      {/* a drop from the sky ends with a thump on the ground */}
      {chars.map((c, i) => c.enter === 'top' && <Sfx key={`l${i}`} id="mg_slam" at={sec((c.delay ?? 0) + 0.6)} volume={0.6} />)}
      {chars.flatMap((c, i) => (c.swaps ?? []).map((s, j) => !s.fade && !s.quiet && <Sfx key={`p${i}-${j}`} id="mg_pose_swap" at={sec(s.at)} volume={0.8} />))}
      {(scene.keywords ?? []).map((kw, i) => (
        <Sfx key={`k${i}`} id={i % 2 ? 'mg_keyword_pop_2' : 'mg_keyword_pop'} at={voiceFrom + sec(kw.at)} volume={0.75} />
      ))}
      {(scene.sfx ?? []).map((s, i) => (
        <Sfx key={`x${i}`} id={s.id} at={sec(s.at)} volume={s.volume} />
      ))}
    </AbsoluteFill>
    {scene.transition === 'sail' && index > 0 && <Sail frame={frame} />}
    </>
  );
};
