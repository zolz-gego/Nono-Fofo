import React from 'react';
import {interpolate, random, spring} from 'remotion';
import {color, FONT_AR, FONT_COPTIC} from '../theme';
import type {PropSpec} from '../types';
import {SolidLetter} from './Solid';

// Street party props (video 011): paper flags with a hanging letter, stretched
// "ooo" words and quiz-show lights. `t` = seconds from the voice start, `clock` =
// story seconds, so the flags keep swaying smoothly across cuts.

type P<K extends PropSpec['kind']> = Extract<PropSpec, {kind: K}> & {t: number; fps: number; clock: number};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const COCOA = color('cocoa');
const FLAGS = ['coral', 'sunYellow', 'leafGreen', 'cream', 'slateTeal'];
const pop = (sec: number, fps: number, damping = 9, stiffness = 180) => (sec < 0 ? 0 : spring({frame: sec * fps, fps, config: {damping, stiffness}}));

// ropes repeat over the street so the camera can pan along it
const SPAN = 1480;
const ROPES = [
  {y0: 205, y1: 160, sag: 70, n: 13, size: 58, phase: 1.7},
  {y0: 40, y1: 75, sag: 130, n: 11, size: 84, phase: 0},
];

export const Festoon: React.FC<P<'festoon'>> = ({t, fps, clock, at = -99, letter, x = 540, y = 345, size = 300, wobbleAt, dropAt, minis, shineAt, beats, hide, liftAt, solid}) => {
  const k = t - at;
  if (k < 0) return null;
  const wob = wobbleAt !== undefined && t >= wobbleAt ? interpolate(t, [wobbleAt, wobbleAt + 0.7], [0, 1], clamp) : 0;
  const gone = dropAt !== undefined && t >= dropAt;
  // when the letter falls the rope springs up
  const twang = gone ? Math.sin((t - dropAt!) * 22) * 46 * Math.exp(-(t - dropAt!) * 3.5) : 0;
  // a plain ornament until shineAt, then it lights up with a little pulse
  const lit = shineAt === undefined ? 1 : interpolate(t, [shineAt, shineAt + 0.35], [0, 1], clamp);
  const pulse = shineAt !== undefined && t >= shineAt ? Math.sin(Math.min(1, (t - shineAt) / 0.7) * Math.PI) * 0.3 : 0;
  // among the small ornaments it is one of them, and grows when it lights up
  const hang = pop(k - 0.1, fps) * (minis && shineAt !== undefined ? interpolate(t, [shineAt, shineAt + 0.5], [0.42, 1], clamp) : 1);
  const beat = (beats ?? []).reduce((m, b) => (t >= b && t < b + 0.3 ? Math.max(m, Math.sin(((t - b) / 0.3) * Math.PI) * 0.16) : m), 0);
  const night = shineAt === undefined ? 0 : lit; // the bulbs light up with the letter
  const swing = Math.sin(clock * 1.7) * 3.5 + wob * Math.sin(t * 26) * 9;
  // the ropes are pulled up out of the picture, to free the sky
  const lift = liftAt === undefined ? 0 : Math.pow(interpolate(t, [liftAt, liftAt + 0.8], [0, 1], clamp), 2) * -900;
  if (lift <= -900) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: lift, width: 0, height: 0}}>
      {[-1, 0, 1].flatMap((n) =>
        ROPES.map((r, ri) => {
          const x0 = -200 + n * SPAN;
          const pt = (u: number): [number, number] => [x0 + u * SPAN, r.y0 + (r.y1 - r.y0) * u + 4 * u * (1 - u) * (r.sag + (n === 0 && ri === 1 ? twang : 0)) + Math.sin(clock * 1.3 + r.phase + u * 5) * 6];
          const line = Array.from({length: 41}, (_, i) => pt(i / 40).join(',')).join(' ');
          return (
            <svg key={`${n}-${ri}`} width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
              <polyline points={line} fill="none" stroke={COCOA} strokeWidth={6} opacity={Math.min(1, k * 6)} />
              {Array.from({length: r.n}, (_, i) => {
                const [fx, fy] = pt((i + 0.5) / r.n);
                const s = pop(k - 0.03 * Math.abs(i - r.n / 2), fps);
                const a = Math.sin(clock * 2.4 + i * 0.9 + r.phase) * 9;
                const c = color(FLAGS[(i + ri * 2 + (n + 1)) % FLAGS.length]);
                const w = r.size;
                // every fourth flag is a small letter ornament instead
                // (those right behind the big letter fade out while it glows, so its shape stays clean)
                if (minis && i % 4 === (ri ? 1 : 2))
                  return (
                    <g key={i} opacity={shineAt !== undefined && !gone && Math.abs(fx - x) < size * 0.75 ? 1 - lit : 1} transform={`translate(${fx} ${fy}) rotate(${a}) scale(${s})`}>
                      <path d={`M0 0 L0 ${w * 0.35}`} stroke={COCOA} strokeWidth={5} />
                      <text x={0} y={w * 1.45} textAnchor="middle" fontFamily={FONT_COPTIC} fontSize={w * 1.55} fill={c} stroke={COCOA} strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">
                        {minis}
                      </text>
                    </g>
                  );
                return (
                  <g key={i} transform={`translate(${fx} ${fy}) rotate(${a}) scale(${s})`}>
                    <path d={`M${-w / 2} 0 L${w / 2} 0 L0 ${w * 1.15} Z`} fill={c} stroke={COCOA} strokeWidth={5} strokeLinejoin="round" />
                    <path d={`M${-w * 0.2} ${w * 0.22} L${w * 0.2} ${w * 0.22}`} stroke="white" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
                  </g>
                );
              })}
              {/* little bulbs between the flags */}
              {Array.from({length: r.n - 1}, (_, i) => {
                const [bx, by] = pt((i + 1) / r.n);
                const on = 0.55 + 0.45 * Math.sin(clock * 5 + i * 2.1 + ri);
                return (
                  <g key={`b${i}`} transform={`translate(${bx} ${by + 10}) scale(${pop(k - 0.2, fps)})`}>
                    <circle r={30 + night * 26} fill={color('foundGlow')} opacity={on * (0.55 - night * 0.1)} />
                    {night > 0 && <circle r={24} fill={color('sunYellow')} opacity={on * 0.5 * night} />}
                    <circle r={11} fill={color('sunYellow')} stroke={COCOA} strokeWidth={4} />
                  </g>
                );
              })}
            </svg>
          );
        }),
      )}
      {/* the letter, tied to the rope like a Ramadan lantern */}
      {letter && !gone && !(hide && t >= hide[0] && t < hide[1]) && (
        <div style={{position: 'absolute', left: x, top: 150, width: 0, height: 0, transform: `rotate(${swing}deg) scale(${hang})`}}>
          <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
            <circle cx={0} cy={y - 150} r={size * 1.05} fill={color('foundGlow')} opacity={lit * (0.35 + 0.12 * Math.sin(clock * 4))} style={{filter: 'blur(38px)'}} />
            {Array.from({length: 14}, (_, i) => {
              const a = (i / 14) * Math.PI * 2 + clock * 0.35;
              const r0 = size * 0.72;
              const r1 = size * (0.95 + 0.12 * Math.sin(clock * 5 + i * 2));
              return <line key={i} x1={Math.cos(a) * r0} y1={y - 150 + Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={y - 150 + Math.sin(a) * r1} stroke={color('sunYellow')} strokeWidth={11} strokeLinecap="round" opacity={0.85 * lit} />;
            })}
            <path d={`M${-size * 0.3} 0 L${-size * 0.3} ${y - 150} M${size * 0.3} 0 L${size * 0.3} ${y - 150}`} stroke={COCOA} strokeWidth={6} />
          </svg>
          {solid ? (
            <SolidLetter k={letter} y={y - 150} size={size} s={1 + pulse * 0.6 + beat} plain={1 - lit} lit={pulse + beat} sharp={1.6}
              ry={Math.sin(clock * 1.5) * 0.34 + (shineAt !== undefined && t >= shineAt ? Math.PI * 4 * (1 - Math.pow(1 - Math.min(1, (t - shineAt) / 1.7), 3)) : 0) + beat * 2.2 + wob * Math.sin(t * 19) * 0.3} />
          ) : (
          <div style={{position: 'absolute', left: -size, top: y - 150 - size / 2, width: size * 2, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_COPTIC, fontSize: size, lineHeight: 1, transform: `scale(${1 + pulse + beat})`, color: lit > 0.5 ? color('letterGold') : color('cream'), textShadow: [...Array.from({length: 14}, (_, n) => `${Math.cos((n / 14) * Math.PI * 2) * 8}px ${Math.sin((n / 14) * Math.PI * 2) * 8}px 0 ${COCOA}`), ...(lit > 0 ? [`0 0 ${60 * lit}px ${color('foundGlow')}`] : [])].join(', ')}}>
            {letter}
          </div>
          )}
        </div>
      )}
    </div>
  );
};

// A word whose long "ooo" grows while it is said: جـ + ووووو + ن, the و in coral.
export const Oo: React.FC<P<'oo'>> = ({t, fps, pre, post, at, dur = 0.9, outAt, x, y, size = 150, count = 6, drift = 0, rot = -4, turnAt, turnK = 'w'}) => {
  const k = t - at;
  if (k < 0) return null;
  const out = outAt === undefined ? 1 : interpolate(t - outAt, [0, 0.2], [1, 0], clamp);
  if (out <= 0) return null;
  const n = Math.max(1, Math.min(count, 1 + Math.floor((k / dur) * count)));
  const saying = k < dur;
  const wave = saying ? Math.sin(k * 30) * 2 : Math.sin(k * 3) * 1.5;
  const base: React.CSSProperties = {fontFamily: FONT_AR, fontWeight: 800, fontSize: size, lineHeight: 1.3, whiteSpace: 'nowrap'};
  const oo = 'و'.repeat(n);
  return (
    <div style={{position: 'absolute', left: x + drift * k, top: y + Math.sin(k * 2.2) * 14, width: 0, height: 0, opacity: out, transform: `rotate(${rot + wave}deg) scale(${pop(k, fps, 10, 220)})`}}>
      {[0, 1].map((layer) => (
        <div key={layer} dir="rtl" style={{...base, position: 'absolute', transform: 'translate(-50%, -50%)', color: layer ? color('sunYellow') : COCOA, WebkitTextStroke: layer ? undefined : `${size * 0.17}px ${COCOA}`, textShadow: layer ? undefined : `0 ${size * 0.07}px 0 ${COCOA}`, strokeLinejoin: 'round'}}>
          {pre}
          <span style={{color: layer ? color('coral') : COCOA}}>
            {turnAt === undefined ? oo : Array.from({length: n}, (_, i) => {
              const p = interpolate(t, [turnAt + i * 0.07, turnAt + i * 0.07 + 0.26], [0, 1], clamp);
              return (
                <span key={i} style={{display: 'inline-block', transform: `scaleX(${Math.abs(1 - 2 * p)}) translateY(${-Math.sin(p * Math.PI) * 26}px)`, ...(p > 0.5 ? {fontFamily: FONT_COPTIC, color: layer ? color('letterGold') : COCOA} : {})}}>{p > 0.5 ? turnK : 'و'}</span>
              );
            })}
          </span>
          {post}
        </div>
      ))}
    </div>
  );
};

// Quiz-show lights: the street dims, two beams sweep and settle on `x`, question marks float.
export const Quiz: React.FC<P<'quiz'>> = ({t, at, until = 99, x = 540, y = 1300}) => {
  const k = t - at;
  if (k < 0) return null;
  const o = Math.min(interpolate(k, [0, 0.25], [0, 1], clamp), interpolate(t, [until, until + 0.25], [1, 0], clamp));
  if (o <= 0) return null;
  const settle = Math.exp(-k * 1.6);
  return (
    <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', opacity: o}}>
      <rect x={-1200} y={-400} width={3600} height={2900} fill={color('deepTeal')} opacity={0.62} />
      {[-1, 1].map((s) => {
        const tx = x + Math.sin(k * 6 + s) * 420 * settle;
        const sx = x + s * 620;
        return <path key={s} d={`M${sx - 20} -200 L${sx + 20} -200 L${tx + 190} ${y} L${tx - 190} ${y} Z`} fill={color('sunYellow')} opacity={0.34} />;
      })}
      <ellipse cx={x} cy={y} rx={270} ry={46} fill={color('sunYellow')} opacity={0.6} />
      {Array.from({length: 9}, (_, i) => {
        const p = (k * 0.22 + random(`q${i}`)) % 1;
        return (
          <text key={i} x={x - 620 + random(`qx${i}`) * 1240} y={y - 100 - p * 900} textAnchor="middle" fontFamily={FONT_AR} fontWeight={800} fontSize={90 + random(`qs${i}`) * 80} fill={color(FLAGS[i % 3])} opacity={Math.sin(p * Math.PI) * 0.75} transform={`rotate(${Math.sin(k * 2 + i) * 14} ${x - 620 + random(`qx${i}`) * 1240} ${y - 100 - p * 900})`}>
            ؟
          </text>
        );
      })}
    </svg>
  );
};

// Darkens the scene so a card can stand out, without cutting away from it.
export const Dim: React.FC<P<'dim'>> = ({t, at, outAt = 1e6, opacity = 0.6}) => {
  const o = Math.min(interpolate(t, [at, at + 0.3], [0, opacity], clamp), interpolate(t, [outAt, outAt + 0.3], [opacity, 0], clamp));
  return o <= 0 ? null : <div style={{position: 'absolute', left: -1500, top: -700, width: 4100, height: 3400, background: color('deepTeal'), opacity: o}} />;
};
