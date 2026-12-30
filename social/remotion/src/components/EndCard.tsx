import {faGlobe} from '@fortawesome/free-solid-svg-icons';
import {FontAwesomeIcon} from '@fortawesome/react-fontawesome';
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {characters, images} from '../generated/data';
import {color, END_SETTLE, FONT_AR, FONT_EN, SAFE} from '../theme';
import {Background} from './Background';

// Last seconds: logo sting + "Follow us!" with both brothers cheering.
// Everything stays inside SAFE (clear of the TikTok/Reels buttons and caption,
// and of Instagram's 3:4 grid crop), and the brothers land and stand still
// for the last END_SETTLE seconds so the video never ends mid-jump.
// `link` (tutorials) adds the website address under the text.
export const EndCard: React.FC<{ar: string; en: string; frames: number; link?: string; ball?: boolean}> = ({ar, en, frames, link, ball}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const logo = spring({frame, fps, config: {damping: 8, stiffness: 150}});
  const text = spring({frame: frame - 12, fps, config: {damping: 11, stiffness: 160}});
  const bros = spring({frame: frame - 6, fps, config: {damping: 12, stiffness: 120}});
  const settle = interpolate(frame, [frames - END_SETTLE * fps - 12, frames - END_SETTLE * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const bounce = (o: number) => Math.abs(Math.sin((frame + o) / 6)) * -30 * settle;
  const nono = characters.nono.cheer;
  const fofo = characters.fofo.cheer;
  const h = 520;
  const feet = SAFE.bottom - 20;

  return (
    <AbsoluteFill>
      <Background bg="deepTeal" bg2="slateTeal" seed="end" />
      <Img
        src={staticFile('app/brand/logo.png')}
        style={{position: 'absolute', left: 540 - 200, top: SAFE.top + 100, width: 400, height: 400, transform: `scale(${logo}) rotate(${interpolate(logo, [0, 1], [-25, 0])}deg)`}}
      />
      <div style={{position: 'absolute', top: SAFE.top + 520, left: SAFE.left, width: SAFE.right - SAFE.left, textAlign: 'center', transform: `scale(${text})`}}>
        <div dir="rtl" style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 118, color: color('sunYellow'), lineHeight: 1.1, textShadow: `0 8px 0 ${color('cocoa')}`}}>
          {ar}
        </div>
        <div style={{fontFamily: FONT_EN, fontWeight: 800, fontSize: 74, color: 'white', lineHeight: 1.1}}>{en}</div>
        {link && (
          <div style={{display: 'inline-flex', alignItems: 'center', gap: 16, marginTop: 22, padding: '12px 30px', borderRadius: 60, background: color('cream'), border: `5px solid ${color('sunYellow')}`, fontFamily: FONT_EN, fontWeight: 800, fontSize: 40, color: color('deepTeal')}}>
            <FontAwesomeIcon icon={faGlobe} style={{width: 38, height: 38}} />
            {link}
          </div>
        )}
      </div>
      <Img
        src={staticFile(nono.file!)}
        style={{position: 'absolute', left: SAFE.left + 20, top: feet - h + bounce(0) + (1 - bros) * 900, height: h, width: (nono.width / nono.height) * h}}
      />
      <Img
        src={staticFile(fofo.file!)}
        style={{position: 'absolute', right: 1080 - SAFE.right + 20, top: feet - h * 0.9 + bounce(3) + (1 - bros) * 900, height: h * 0.9, width: (fofo.width / fofo.height) * h * 0.9}}
      />
      {/* the ball that filled the screen falls back, bounces and lies still between the brothers */}
      {ball && images.football && (() => {
        const k = frame / fps;
        const p = Math.min(1, k / 0.55);
        const size = 3000 * Math.pow(1 - p, 2.2) + 170;
        const b = Math.max(0, k - 0.55);
        const hop = Math.abs(Math.sin(b * 6.5)) * 210 * Math.exp(-b * 3) * (b < 1.9 ? 1 : 0);
        const y = 900 + (feet - 70 - 900) * p * p - hop;
        return <Img src={staticFile(images.football)} style={{position: 'absolute', left: 505 - size / 2, top: y - size / 2, width: size, height: size, transform: `rotate(${-220 * (1 - Math.pow(1 - Math.min(1, k / 1.6), 2))}deg)`}} />;
      })()}
    </AbsoluteFill>
  );
};
