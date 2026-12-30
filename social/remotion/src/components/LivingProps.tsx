import React from 'react';
import {Img, interpolate, random, spring, staticFile} from 'remotion';
import {images} from '../generated/data';
import {color, FONT_AR, FONT_COPTIC, FONT_EN} from '../theme';
import type {PropSpec} from '../types';

// Video 011, draft 6: paper lanterns that catch the sound the children should listen for,
// and words spelled in the night sky around one letter that never moves.

type P<K extends PropSpec['kind']> = Extract<PropSpec, {kind: K}> & {t: number; fps: number; clock: number};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const COCOA = color('cocoa');
const GOLD = color('letterGold');
const pop = (sec: number, fps: number, damping = 10, stiffness = 190) => (sec < 0 ? 0 : spring({frame: sec * fps, fps, config: {damping, stiffness}}));
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const edge = (r: number, c: string) => Array.from({length: 14}, (_, n) => `${Math.cos((n / 14) * Math.PI * 2) * r}px ${Math.sin((n / 14) * Math.PI * 2) * r}px 0 ${c}`).join(', ');

// ---------------------------------------------------------------- lanterns

const TINT = ['coral', 'leafGreen', 'sunYellow'];

// one lantern, 100 wide, hanging from (0, 0). lit 0..1
const Lantern: React.FC<{tint: string; lit: number; glow: number}> = ({tint, lit, glow}) => (
  <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
    {lit > 0 && <circle cx={0} cy={66} r={104} fill={color('foundGlow')} opacity={lit * glow * 0.6} style={{filter: 'blur(17px)'}} />}
    <path d="M0 0 L0 18" stroke={COCOA} strokeWidth={5} />
    <path d="M-30 26 Q-62 66 -30 106 L30 106 Q62 66 30 26 Z" fill={lit > 0 ? '#FFE9A6' : color('cream')} stroke={COCOA} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-30 26 Q-62 66 -30 106 L30 106 Q62 66 30 26 Z" fill={color(tint)} opacity={lit > 0 ? 0.42 : 0.2} />
    <path d="M-12 28 Q-26 66 -12 104 M12 28 Q26 66 12 104" fill="none" stroke={COCOA} strokeWidth={2.5} opacity={0.3} />
    <rect x={-34} y={15} width={68} height={15} rx={6} fill={color(tint)} stroke={COCOA} strokeWidth={5} />
    <rect x={-34} y={101} width={68} height={13} rx={6} fill={color(tint)} stroke={COCOA} strokeWidth={5} />
    <path d="M0 114 L0 124 M-7 122 L-9 140 M0 122 L0 144 M7 122 L9 140" stroke={color(tint)} strokeWidth={5} strokeLinecap="round" />
  </svg>
);

// Three lanterns. They open big in the middle with the question (`hook`), hang up at the top, and each one
// catches the «و» that fly out of a long word. At `release` each floats back out and lets its word go.
export const Lanterns: React.FC<P<'lanterns'>> = ({t, fps, clock, hook, catches, lit = 0, release, nudges, away, outAt}) => {
  const k0 = hook ? t - hook.at : 99;
  if (k0 < 0 || (outAt !== undefined && t > outAt)) return null;
  const move = hook ? ease(interpolate(t, [hook.until - 0.25, hook.until + 0.45], [0, 1], clamp)) : 1;
  const home = [812, 908, 1004];
  // out of the way (up) while a card needs the space
  const up = away ? -230 * ease(interpolate(t, [away[0], away[0] + 0.4, away[1], away[1] + 0.4], [0, 1, 1, 0], clamp)) : 0;
  const cord = interpolate(move, [0.6, 1], [0, 1], clamp) * (release ? interpolate(t, [release[0].at - 0.3, release[0].at], [1, 0], clamp) : 1);
  return (
    <>
      <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', opacity: cord, transform: `translateY(${up}px)`}}>
        <path d="M735 84 Q908 114 1100 78" fill="none" stroke={COCOA} strokeWidth={6} strokeLinecap="round" />
      </svg>
      {hook && k0 >= 0 && t < hook.until + 0.25 && (
        <div style={{position: 'absolute', left: 540, top: 300, width: 0, height: 0, transform: `scale(${pop(k0, fps) * interpolate(t, [hook.until - 0.1, hook.until + 0.2], [1, 0], clamp)}) rotate(${-2 + Math.sin(clock * 3) * 0.8}deg)`}}>
          <div style={{position: 'absolute', transform: 'translate(-50%, -50%)', background: color('cream'), border: `8px solid ${COCOA}`, borderRadius: 46, boxShadow: `0 14px 0 ${color('coral')}`, padding: '18px 44px 20px', whiteSpace: 'nowrap', textAlign: 'center'}}>
            <div dir="rtl" style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 74, lineHeight: 1.25, color: color('deepTeal')}}>{hook.ar}</div>
            <div style={{fontFamily: FONT_EN, fontWeight: 800, fontSize: 44, lineHeight: 1.1, color: color('coral')}}>{hook.en}</div>
          </div>
        </div>
      )}
      {home.map((hx, i) => {
        const c = catches?.[i];
        const arrive = c ? c.at + 0.62 : 1e9;
        const on = i < lit ? 1 : interpolate(t, [arrive, arrive + 0.18], [0, 1], clamp);
        const s0 = pop(k0 - 0.25 - i * 0.13, fps);
        if (s0 <= 0) return null;
        let x = 540 + (i - 1) * 215 + (hx - 540 - (i - 1) * 215) * move;
        let y = 420 + (90 + (i === 1 ? 7 : 0) - 420) * move + up;
        let sc = (1.75 + (0.78 - 1.75) * move) * s0;
        const hit = c ? t - arrive : -1;
        if (hit > 0) sc *= 1 + 0.42 * Math.exp(-hit * 5) * Math.cos(hit * 16);
        let swing = Math.sin(clock * 2.1 + i * 1.4) * 5 + (hit > 0 ? Math.sin(hit * 13) * 24 * Math.exp(-hit * 2.2) : 0);
        for (const n of nudges ?? []) {
          const q = t - n - i * 0.1;
          if (q > 0 && q < 1.6) { swing += Math.sin(q * 15) * 17 * Math.exp(-q * 2.2); sc *= 1 + 0.2 * Math.exp(-q * 4) * Math.abs(Math.sin(q * 9)); }
        }
        const r = release?.[i];
        let o = 1;
        if (r) {
          const p = interpolate(t, [r.at - 0.42, r.at], [0, 1], clamp);
          const e = ease(p);
          x += (r.to[0] - x) * e; y += (r.to[1] - 70 - y) * e - Math.sin(p * Math.PI) * 40; sc *= 1 + 0.7 * e;
          if (t > r.at) { const b = (t - r.at) / 0.3; if (b >= 1) return null; o = 1 - b; sc *= 1 + b * 0.9; }
        }
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: o, transform: `scale(${sc}) rotate(${swing}deg)`, transformOrigin: '0 0'}}>
              <Lantern tint={TINT[i]} lit={on} glow={0.8 + 0.2 * Math.sin(clock * 6 + i * 2)} />
              <div style={{position: 'absolute', left: -50, top: on ? 24 : 32, width: 100, textAlign: 'center', fontFamily: FONT_AR, fontWeight: 800, fontSize: on ? 58 : 50, lineHeight: 1.2, color: on ? color('coral') : COCOA, opacity: on ? 1 : 0.55, textShadow: on ? edge(4, COCOA) : undefined}}>{on ? 'و' : '؟'}</div>
            </div>
            {/* ring of light when it catches */}
            {hit > 0 && hit < 0.5 && <div style={{position: 'absolute', left: x - 130, top: y + 60 - 130, width: 260, height: 260, borderRadius: '50%', border: `10px solid ${color('sunYellow')}`, opacity: 1 - hit * 2, transform: `scale(${0.3 + hit * 2})`}} />}
            {/* the sound flies in */}
            {c && Array.from({length: 5}, (_, n) => {
              const p = (t - c.at - n * 0.07) / 0.62;
              if (p <= 0 || p >= 1) return null;
              const e = p * p * (1.6 - 0.6 * p);
              const fx = c.from[0] + (n - 2) * 62, fy = c.from[1];
              const px = fx + (x - fx) * e + Math.sin(p * Math.PI) * (n - 2) * 34;
              const py = fy + (y + 66 - fy) * e - Math.sin(p * Math.PI) * 130;
              return <div key={n} style={{position: 'absolute', left: px, top: py, width: 0, height: 0, transform: `scale(${interpolate(p, [0, 0.18, 1], [0.4, 1.15, 0.5])}) rotate(${Math.sin(p * 9 + n) * 24}deg)`}}><div style={{position: 'absolute', transform: 'translate(-50%,-50%)', fontFamily: FONT_AR, fontWeight: 800, fontSize: 118, lineHeight: 1.2, color: color('coral'), textShadow: `${edge(7, COCOA)}, 0 0 40px ${color('foundGlow')}`}}>و</div></div>;
            })}
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- words in the sky

const Glyph: React.FC<{k: string; x: number; y: number; size: number; tint?: string; s?: number; rot?: number; o?: number; glow?: number}> = ({k, x, y, size, tint = 'white', s = 1, rot = 0, o = 1, glow = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: o, transform: `scale(${s}) rotate(${rot}deg)`}}>
    {glow > 0 && <div style={{position: 'absolute', left: -size, top: -size, width: size * 2, height: size * 2, borderRadius: '50%', background: `radial-gradient(circle, ${color('foundGlow')} 0%, transparent 62%)`, opacity: glow}} />}
    <div style={{position: 'absolute', left: -size * 1.5, top: -size * 0.6, width: size * 3, textAlign: 'center', fontFamily: FONT_COPTIC, fontSize: size, lineHeight: 1.2, color: tint, textShadow: `${edge(size * 0.03, COCOA)}, 0 ${size * 0.035}px 0 ${COCOA}`}}>{k}</div>
  </div>
);

// The taught letter grows out of the rope and stays in the middle while the letters on both sides change:
// the same shape is the same sound in every word. At `recapAt` the words line up under each other.
export const SkyWords: React.FC<P<'skywords'>> = ({t, fps, clock, at, outAt, from, fromSize, k, words, recapAt, y = 640, size = 330}) => {
  if (t < at || t > outAt + 0.6) return null;
  const inn = ease(interpolate(t, [at, at + 0.6], [0, 1], clamp));
  const back = ease(interpolate(t, [outAt, outAt + 0.55], [0, 1], clamp));
  const re = ease(interpolate(t, [recapAt, recapAt + 0.45], [0, 1], clamp)) * (1 - back);
  const cur = words.findLastIndex((w) => t >= w.at - 0.24);
  const rowY = (i: number) => 400 + i * 215;
  const RS = 0.56; // rows are this much smaller
  const say = cur >= 0 ? t - words[cur].at : -1;
  const pulse = say > 0 && !re ? 0.11 * Math.sin(Math.min(1, say / 1.1) * Math.PI) + 0.03 * Math.sin(say * 26) * Math.exp(-say * 1.4) : 0;
  const lx = from[0] + (540 - from[0]) * inn * (1 - back) - (0) + (from[0] - from[0]) * back;
  const ly0 = from[1] + (y - from[1]) * inn * (1 - back);
  const ls = (fromSize + (size - fromSize) * inn * (1 - back)) / size;
  const dimO = inn * (1 - back);
  return (
    <>
      <div style={{position: 'absolute', inset: 0, opacity: dimO, background: `linear-gradient(to bottom, rgba(27,26,78,0.97) 0px, rgba(32,30,88,0.9) 800px, rgba(32,30,88,0) 1120px)`}} />
      {/* stars drift behind the words */}
      <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', opacity: dimO}}>
        {Array.from({length: 46}, (_, i) => {
          const a = Math.pow(0.5 + 0.5 * Math.sin(clock * (1.5 + random(`ss${i}`) * 2) + i), 2);
          return <circle key={i} cx={random(`sx${i}`) * 1080} cy={250 + random(`sy${i}`) * 730} r={2.5 + random(`sr${i}`) * 4} fill="#FFF6D8" opacity={a * 0.8} />;
        })}
      </svg>
      {words.map((w, i) => {
        if (i > cur) return null;
        const next = words[i + 1];
        const gone = next ? ease(interpolate(t, [next.at - 0.3, next.at - 0.04], [0, 1], clamp)) : 0;
        const live = i === cur || gone < 1;
        const a = Math.min(1.03, pop(t - w.at + 0.24, fps, 15, 200));
        const row = re;
        // while the next word is said, this one waits off to the sides and returns for the line-up
        const off = gone * (1 - row);
        if (!live && row <= 0) return null;
        const sz = 1 + (RS - 1) * row;
        const cy = y + (rowY(i) - y) * row;
        const side = (s: number) => 540 + s * ((w.gap ?? 265) * sz + (1 - a) * 620 + off * 760);
        const n = 1 + Math.round(4 * interpolate(t - w.at, [0.12, 0.5, w.dur - 0.15, w.dur + 0.1], [0, 1, 1, 0], clamp));
        const o = 1 - back;
        const act = t - w.at;
        const ob = row > 0 ? {x: 540 - 395 * row + (w.obj === 'ball' ? -150 : 0) * (1 - row), y: y + 262 + (cy - y - 262) * row, r: 0} : {x: 540, y: y + 262, r: 0};
        const drop = i === cur && !row ? interpolate(act, [0, 0.3], [0, 1], clamp) : 1;
        const bounce = i === cur ? Math.abs(Math.sin(Math.max(0, act - 0.3) * 7)) * 80 * Math.exp(-Math.max(0, act - 0.3) * 2.4) : 0;
        return (
          <React.Fragment key={i}>
            <Glyph k={w.pre} x={side(-1)} y={cy} size={size * 0.94 * sz} o={o} rot={(1 - a) * -40 + Math.sin(clock * 2 + i) * 1.5} />
            <Glyph k={w.post} x={side(1)} y={cy} size={size * 0.94 * sz} o={o} rot={(1 - a) * 40 + Math.sin(clock * 2 + i + 1) * 1.5} />
            {row > 0 && <Glyph k={k} x={540} y={y + (cy - y) * 1} size={size * sz} tint={GOLD} o={o} glow={0.5} s={1 + 0.07 * Math.sin(Math.max(0, t - recapAt - 0.5 - i * 0.16) * 9) * Math.exp(-Math.max(0, t - recapAt - 0.5 - i * 0.16) * 2)} />}
            {/* the Arabic word: its و stretches while it is said */}
            <div dir="rtl" style={{position: 'absolute', left: 540 + 395 * row + off * 0, top: y + 262 + (cy - y - 262) * row, width: 0, height: 0, opacity: o * (1 - off) * a, transform: `scale(${(row ? 1 - 0.26 * row : 1) * (0.4 + 0.6 * a)})`}}>
              <div style={{position: 'absolute', right: 0, transform: 'translate(50%, -50%)', whiteSpace: 'nowrap', textAlign: 'center'}}>
                <div style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 138, lineHeight: 1.15, color: 'white', textShadow: `${edge(7, COCOA)}, 0 8px 0 ${COCOA}`}}>{w.ar[0]}<span style={{color: color('coral')}}>{'و'.repeat(row ? 1 : n)}</span>{w.ar[1]}</div>
                <div dir="ltr" style={{fontFamily: FONT_EN, fontWeight: 800, fontSize: 56, lineHeight: 1, color: color('sunYellow'), textShadow: edge(4, COCOA)}}>{w.en}</div>
              </div>
            </div>
            {/* the thing itself */}
            <div style={{position: 'absolute', left: (row ? 540 - 395 * row : 0) + (row ? 0 : 540 + (i % 2 ? 1 : -1) * 355), top: (row ? y + 262 + (cy - y - 262) * row : y + 262 - bounce - (1 - drop) * 900), width: 0, height: 0, opacity: o * (1 - off), transform: `scale(${1 - 0.2 * row}) rotate(${row ? 0 : (1 - drop) * 300 + bounce * 0.25}deg)`}}>
              {w.obj === 'ball' ? <Img src={staticFile(images.football)} style={{position: 'absolute', left: -78, top: -78, width: 156, height: 156}} /> : <div style={{position: 'absolute', transform: 'translate(-50%,-50%)', fontSize: 150, lineHeight: 1}}>{w.obj}</div>}
            </div>
          </React.Fragment>
        );
      })}
      {/* the letter that never moves */}
      <Glyph k={k} x={lx} y={ly0} size={size} tint={GOLD} s={ls * (1 + pulse)} o={re > 0 ? interpolate(re, [0, 0.25], [1, 0], clamp) : 1} glow={0.8} />
    </>
  );
};
