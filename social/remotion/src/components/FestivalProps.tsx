import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile} from 'remotion';
import {images} from '../generated/data';
import {color, FONT_AR, FONT_COPTIC} from '../theme';
import type {PropSpec, SceneSpec} from '../types';

// Video 011, draft 3: the football, letters that slip out of long "ooo" words, comic impact,
// letter-shaped fireworks, the time of day and the felucca sail that wipes to the next scene.

type P<K extends PropSpec['kind']> = Extract<PropSpec, {kind: K}> & {t: number; fps: number; clock: number};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const COCOA = color('cocoa');
const GOLD = color('letterGold');
const outline = (r: number, c: string) => Array.from({length: 12}, (_, n) => `${Math.cos((n / 12) * Math.PI * 2) * r}px ${Math.sin((n / 12) * Math.PI * 2) * r}px 0 ${c}`).join(', ');

// ---------------------------------------------------------------- football

type BallKey = {at: number; x: number; y: number; hop?: number; size?: number; spin?: number};

// where the ball is at time t. It rolls by the distance it covers, so a ball that lies still never turns.
const ballAt = (path: BallKey[], size: number, t: number) => {
  let rot = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const sa = a.size ?? size;
    if (!b || t < a.at) return {x: a.x, y: a.y, s: sa, rot, air: 0, speed: 0};
    const p = Math.min(1, (t - a.at) / (b.at - a.at));
    const sb = b.size ?? size;
    const turn = b.spin ?? ((b.x - a.x) / ((sa + sb) / 4)) * (180 / Math.PI);
    if (p < 1) {
      const hop = Math.sin(p * Math.PI) * (b.hop ?? 0);
      return {x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - hop, s: sa + (sb - sa) * p, rot: rot + turn * p, air: hop, speed: Math.hypot(b.x - a.x, b.y - a.y, (sb - sa) * 2) / (b.at - a.at)};
    }
    rot += turn;
  }
  return {x: 0, y: 0, s: size, rot, air: 0, speed: 0};
};

export const Football: React.FC<{t: number; at: number; size?: number; path: BallKey[]; groundFrom?: number; hitAt?: number}> = ({t, at, size = 112, path, groundFrom, hitAt}) => {
  if (t < at) return null;
  const now = ballAt(path, size, t);
  const hit = hitAt === undefined || t < hitAt || t > hitAt + 0.16 ? 0 : Math.sin(((t - hitAt) / 0.16) * Math.PI);
  const ground = groundFrom !== undefined && t >= groundFrom;
  return (
    <>
      {ground && now.s < size * 1.6 && (
        <div style={{position: 'absolute', left: now.x - now.s * 0.5, top: now.y + now.air + now.s * 0.36, width: now.s, height: now.s * 0.24, borderRadius: '50%', background: 'rgba(60,30,10,0.32)', transform: `scale(${1 / (1 + now.air / 160)})`, filter: 'blur(3px)'}} />
      )}
      {/* a fast ball leaves a short trail */}
      {now.speed > 500 &&
        [3, 2, 1].map((n) => {
          const g = ballAt(path, size, Math.max(at, t - n * 0.028));
          return <div key={n} style={{position: 'absolute', left: g.x - g.s / 2, top: g.y - g.s / 2, width: g.s, height: g.s, borderRadius: '50%', background: 'white', opacity: 0.3 - n * 0.07}} />;
        })}
      <Img src={staticFile(images.football)} style={{position: 'absolute', left: now.x - now.s / 2, top: now.y - now.s / 2, width: now.s, height: now.s, transform: `scale(${1 - hit * 0.34}, ${1 + hit * 0.22}) rotate(${now.rot}deg)`}} />
    </>
  );
};

// ---------------------------------------------------------------- letters in the air

// Small gold letters slip out of a long "ooo": they rise from (x, y) and fade, or fly on to `to`.
export const Omegas: React.FC<P<'omegas'>> = ({t, at, x, y, n = 5, dur = 0.8, k = 'w', size = 74, to, toAt, spread = 170, rise = 430}) => (
  <>
    {Array.from({length: n}, (_, i) => {
      const s0 = at + (i / Math.max(1, n)) * dur;
      const age = t - s0;
      if (age < 0) return null;
      const side = (random(`om${at}${i}`) - 0.5) * 2;
      const life = to && toAt !== undefined ? toAt + i * 0.07 - s0 : 2.3;
      const p = age / life;
      if (p >= 1) return null;
      const up = 1 - Math.pow(1 - Math.min(1, age / 2), 2);
      let px = x + side * spread * up + Math.sin(age * 4 + i * 2) * 18;
      let py = y - rise * up * (0.75 + random(`oy${at}${i}`) * 0.5);
      let sc = spring({frame: age * 30, fps: 30, config: {damping: 9, stiffness: 190}}) * (0.75 + random(`os${at}${i}`) * 0.5);
      let o = 1;
      if (to) {
        const q = Math.pow(p, 2.4);
        px += (to[0] - px) * q;
        py += (to[1] - py) * q;
        sc *= 1 - 0.45 * q;
      } else o = interpolate(p, [0.62, 1], [1, 0], clamp);
      return (
        <div key={i} style={{position: 'absolute', left: px, top: py, width: 0, height: 0, opacity: o, transform: `rotate(${Math.sin(age * 3 + i) * 16}deg) scale(${sc})`}}>
          <div style={{position: 'absolute', left: -size, top: -size, width: size * 2, height: size * 2, borderRadius: '50%', background: `radial-gradient(circle, ${color('foundGlow')} 0%, transparent 60%)`, opacity: 0.75}} />
          <div style={{position: 'absolute', left: -size, top: -size * 0.6, width: size * 2, textAlign: 'center', fontFamily: FONT_COPTIC, fontSize: size, lineHeight: 1.2, color: GOLD, textShadow: `${outline(4.5, COCOA)}, 0 5px 0 ${COCOA}`}}>{k}</div>
        </div>
      );
    })}
  </>
);

// ---------------------------------------------------------------- comic impact

export const Impact: React.FC<P<'impact'>> = ({t, fps, at, x, y, size = 1, word}) => {
  const k = t - at;
  if (k < 0 || k > 0.75) return null;
  const s = spring({frame: k * fps, fps, config: {damping: 8, stiffness: 260, mass: 0.6}}) * interpolate(k, [0.5, 0.75], [1, 0], clamp);
  const star = (r1: number, r2: number, n: number, off: number) => Array.from({length: n * 2}, (_, i) => {
    const r = (i % 2 ? r2 : r1) * (0.86 + 0.28 * random(`im${n}${i}`));
    const a = (i / (n * 2)) * Math.PI * 2 + off;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(' ');
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0}}>
      <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', transform: `scale(${size})`}}>
        {Array.from({length: 18}, (_, i) => {
          const a = (i / 18) * Math.PI * 2 + 0.1;
          const r = interpolate(k, [0, 0.35], [170, 420], clamp);
          return <line key={i} x1={Math.cos(a) * r} y1={Math.sin(a) * r} x2={Math.cos(a) * (r + 130)} y2={Math.sin(a) * (r + 130)} stroke="white" strokeWidth={13} strokeLinecap="round" opacity={interpolate(k, [0.05, 0.4], [1, 0], clamp)} />;
        })}
        <g transform={`scale(${s}) rotate(${-8 + k * 10})`}>
          <polygon points={star(235, 135, 11, 0)} fill={color('coral')} stroke={COCOA} strokeWidth={10} strokeLinejoin="round" />
          <polygon points={star(180, 105, 11, 0.1)} fill={color('sunYellow')} />
          <polygon points={star(125, 78, 11, 0.2)} fill="white" />
        </g>
      </svg>
      {word && (
        <div dir="rtl" style={{position: 'absolute', transform: `translate(-50%, -50%) scale(${s * size}) rotate(-8deg)`, fontFamily: FONT_AR, fontWeight: 800, fontSize: 118, lineHeight: 1.2, whiteSpace: 'nowrap', color: color('coral'), textShadow: `${outline(8, 'white')}, ${outline(13, COCOA)}`}}>{word}</div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- fireworks

// A rocket climbs and bursts into dots: a letter (`k`) or a round flower.
export const Firework: React.FC<P<'firework'>> = ({t, at, x, y, k, size = 420, tint = 'sunYellow', from = 900}) => {
  const up = 0.55;
  const a = t - at;
  if (a < 0 || a > up + 2.4) return null;
  const c = color(tint);
  if (a < up) {
    const p = 1 - Math.pow(1 - a / up, 2);
    return (
      <svg width={1} height={1} style={{position: 'absolute', left: x, top: from + (y - from) * p, overflow: 'visible'}}>
        <line x1={0} y1={0} x2={Math.sin(a * 30) * 4} y2={130 * (1 - p) + 20} stroke={c} strokeWidth={9} strokeLinecap="round" opacity={0.8} />
        <circle r={10} fill="white" />
      </svg>
    );
  }
  const b = a - up;
  const g = 1 - Math.pow(1 - Math.min(1, b / 0.55), 3);
  const o = interpolate(b, [0, 1.3, 2.4], [1, 1, 0], clamp);
  const fall = b * b * 16;
  const tw = (i: number) => 0.65 + 0.35 * Math.sin(b * 22 + i * 1.7);
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: x, top: y + fall, overflow: 'visible', opacity: o}}>
      <circle r={size * 0.95 * g} fill={c} opacity={0.32 * interpolate(b, [0, 0.8], [1, 0.25], clamp)} style={{filter: 'blur(50px)'}} />
      {k ? (
        <g transform={`scale(${0.12 + 0.88 * g})`} fontFamily={FONT_COPTIC} fontSize={size} textAnchor="middle" fill="none" strokeLinecap="round">
          <text y={size * 0.34} stroke={c} strokeWidth={size * 0.05} strokeDasharray={`0.1 ${size * 0.072}`} opacity={tw(0)}>{k}</text>
          <text y={size * 0.34} stroke="white" strokeWidth={size * 0.022} strokeDasharray={`0.1 ${size * 0.072}`}>{k}</text>
        </g>
      ) : (
        [1, 0.68, 0.38].flatMap((r, ri) =>
          Array.from({length: 18 - ri * 4}, (_, i) => {
            const an = (i / (18 - ri * 4)) * Math.PI * 2 + ri * 0.2;
            const d = size * 0.5 * r * g;
            return <circle key={`${ri}${i}`} cx={Math.cos(an) * d} cy={Math.sin(an) * d} r={size * (0.026 - ri * 0.004)} fill={ri === 1 ? 'white' : c} opacity={tw(i + ri)} />;
          }),
        )
      )}
    </svg>
  );
};

// ---------------------------------------------------------------- time of day

const LOOK = {day: [1, 1, 0], sunset: [0.99, 1.08, 0.14], night: [0.87, 0.95, 0.05]} as const;

// `tod` keyframes at scene second `sec`: which backdrops show (and how much), and the light on the characters
export const timeOfDay = (tod: SceneSpec['tod'], sec: number) => {
  let [br, sat, sep] = LOOK.day as readonly number[];
  let night = 0;
  let sky = 1;
  const layers: {id: string; o: number; clip?: string; r?: number; from?: [number, number]}[] = [];
  for (const k of tod ?? []) {
    const p = Math.min(1, Math.max(0, (sec - k.at) / k.dur));
    if (p <= 0) continue;
    const L = LOOK[k.look];
    br += (L[0] - br) * p; sat += (L[1] - sat) * p; sep += (L[2] - sep) * p;
    night += ((k.look === 'night' ? 1 : 0) - night) * p;
    sky += ((k.look === 'day' ? 1 : k.look === 'sunset' ? 0.25 : 0) - sky) * p;
    const r = 40 + Math.pow(p, 1.6) * 2700;
    layers.push({id: k.backdrop, o: k.from ? 1 : p, clip: k.from && p < 1 ? `circle(${r}px at ${k.from[0]}px ${k.from[1]}px)` : undefined, r: k.from && p < 1 ? r : undefined, from: k.from});
  }
  return {filter: `brightness(${br.toFixed(3)}) saturate(${sat.toFixed(3)}) sepia(${sep.toFixed(3)})`, night, sky, layers};
};

// lanterns on nubia-street-night (world px)
const LAMPS: [number, number, number][] = [[-119, 602, 1], [160, 622, 0.85], [483, 766, 0.45], [874, 703, 0.65], [1170, 631, 1]];

export const NightLife: React.FC<{clock: number; o: number}> = ({clock, o}) => {
  if (o <= 0) return null;
  const t = clock / 30;
  const shoot = (t % 7) / 0.7; // a shooting star every 7 s
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, opacity: o}}>
      {LAMPS.map(([x, y, s], i) => (
        <div key={i} style={{position: 'absolute', left: x - 170 * s, top: y - 170 * s, width: 340 * s, height: 340 * s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,214,120,0.75) 0%, rgba(255,170,60,0.28) 38%, transparent 68%)', opacity: 0.62 + 0.2 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3.1 + i), transform: `scale(${1 + 0.05 * Math.sin(t * 9 + i)})`}} />
      ))}
      <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
        {Array.from({length: 34}, (_, i) => {
          const x = -700 + random(`nx${i}`) * 2500;
          const y = -170 + random(`ny${i}`) * 560;
          const r = 5 + random(`nr${i}`) * 9;
          const a = Math.pow(0.5 + 0.5 * Math.sin(t * (1.4 + random(`nt${i}`) * 2) + i), 2);
          return <path key={i} d={`M0 ${-r} Q0 0 ${r} 0 Q0 0 0 ${r} Q0 0 ${-r} 0 Q0 0 0 ${-r}Z`} transform={`translate(${x} ${y}) scale(${0.5 + a})`} fill="#FFF6D8" opacity={a} />;
        })}
        {shoot < 1 && <line x1={1000 - shoot * 700} y1={-60 + shoot * 260} x2={1000 - shoot * 700 + 150} y2={-60 + shoot * 260 - 56} stroke="white" strokeWidth={6} strokeLinecap="round" opacity={Math.sin(shoot * Math.PI)} />}
        {/* fireflies over the sand */}
        {Array.from({length: 14}, (_, i) => {
          const x = -250 + random(`fx${i}`) * 1700 + Math.sin(t * 0.7 + i * 2) * 60;
          const y = 840 + random(`fy${i}`) * 420 + Math.cos(t * 0.9 + i) * 40;
          return <circle key={`f${i}`} cx={x} cy={y} r={6} fill="#FFE58A" opacity={0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3), 2)} style={{filter: 'drop-shadow(0 0 9px #FFD24A)'}} />;
        })}
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------- felucca sail wipe

export const SAIL = 34; // frames
const sailX = (f: number) => {
  const p = Math.min(1, f / SAIL);
  return 1500 - 3500 * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
};
// the new scene shows to the right of the middle of the sail
export const sailClip = (f: number) => (f >= SAIL ? undefined : `polygon(${sailX(f) + 800}px 0px, 1080px 0px, 1080px 1920px, ${sailX(f) + 800}px 1920px)`);

export const Sail: React.FC<{frame: number}> = ({frame}) => {
  if (frame >= SAIL) return null;
  const x = sailX(frame);
  const wob = Math.sin(frame / 3) * 26;
  const teal = color('slateTeal');
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <svg width={1} height={1} style={{position: 'absolute', left: x, top: 0, overflow: 'visible', filter: 'drop-shadow(-14px 0 26px rgba(0,0,0,0.28))'}}>
        <defs>
          <linearGradient id="sail" x1="0" x2="1">
            <stop offset="0" stopColor="#EADFC4" /><stop offset="0.25" stopColor="#FFFBEF" /><stop offset="0.55" stopColor="#F3E9D0" /><stop offset="0.8" stopColor="#FFFDF6" /><stop offset="1" stopColor="#DCCDAA" />
          </linearGradient>
          <clipPath id="sailc"><path d={`M130 -80 C${40 + wob} 500 ${10 + wob} 1300 60 2020 L1560 2020 C${1640 + wob} 1300 ${1600 + wob} 500 1480 -80 Z`} /></clipPath>
        </defs>
        <g clipPath="url(#sailc)">
          <rect x={-100} y={-100} width={1900} height={2150} fill="url(#sail)" />
          {[330, 1390].map((y, b) => (
            <g key={b}>
              <rect x={-100} y={y} width={1900} height={190} fill={b ? color('coral') : teal} />
              {Array.from({length: 14}, (_, i) => <path key={i} d={`M${i * 140 - 100} ${y + 165} L${i * 140 - 30} ${y + 25} L${i * 140 + 40} ${y + 165} Z`} fill={color('cream')} />)}
            </g>
          ))}
          {[260, 620, 980, 1330].map((fx) => <path key={fx} d={`M${fx} -80 C${fx - 60 + wob} 600 ${fx - 50} 1300 ${fx} 2020`} fill="none" stroke="rgba(120,90,40,0.16)" strokeWidth={16} />)}
        </g>
        <path d={`M130 -80 C${40 + wob} 500 ${10 + wob} 1300 60 2020 L1560 2020 C${1640 + wob} 1300 ${1600 + wob} 500 1480 -80 Z`} fill="none" stroke={COCOA} strokeWidth={14} />
      </svg>
    </AbsoluteFill>
  );
};
