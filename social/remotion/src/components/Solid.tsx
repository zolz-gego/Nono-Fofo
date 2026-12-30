import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, Img, interpolate, random, spring, staticFile} from 'remotion';
import * as THREE from 'three';
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {TTFLoader} from 'three/examples/jsm/loaders/TTFLoader.js';
import {images} from '../generated/data';
import {color, FONT_EN} from '../theme';
import type {PropSpec} from '../types';
import arabic from './arabic3d.json';
import {Env, Eyes} from './Letter3D';

// Solid 3D letters, words and fireworks for the story props (`solid: true`, `fireworks3d`). Everything is
// placed in the same pixels as the flat props: on the z = 0 plane one unit is one pixel, y down like the screen.

type P<K extends PropSpec['kind']> = Extract<PropSpec, {kind: K}> & {t: number; fps: number; clock: number};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const pop = (sec: number, fps: number, damping = 9, stiffness = 180) => (sec < 0 ? 0 : spring({frame: sec * fps, fps, config: {damping, stiffness}}));
const FOV = 24;
const DEPTH = 0.17, BEVEL = 0.026; // parts of the letter size

export type Tint = {front: string; side: string};
const GOLD: Tint = {front: '#FFB90F', side: '#C9431F'};
const WHITE: Tint = {front: '#FFFFFF', side: '#3E8FA3'};
const CORAL: Tint = {front: '#FF6B4F', side: '#8E2417'};
const SUN: Tint = {front: '#FFC845', side: '#8A4312'};

// ---------------------------------------------------------------- shapes

let avva: Font | null = null;
export const useAvva = () => {
  const [font, setFont] = useState(avva);
  const [handle] = useState(() => (avva ? null : delayRender('Coptic 3D font')));
  useEffect(() => {
    if (handle === null) return;
    new TTFLoader().load(staticFile('app/fonts/Avva_Shenouda.ttf'), (json) => {
      avva = new Font(json as never);
      setFont(avva);
      continueRender(handle);
    });
  }, [handle]);
  return font;
};

type Geo = {geo: THREE.BufferGeometry; cx: number; cy: number; w: number; h: number};
const cache = new Map<string, Geo>();
const extrude = (id: string, shapes: () => THREE.Shape[]): Geo => {
  const hit = cache.get(id);
  if (hit) return hit;
  const geo = new THREE.ExtrudeGeometry(shapes(), {depth: DEPTH, bevelSize: BEVEL, bevelThickness: BEVEL, bevelOffset: -BEVEL * 0.35, bevelSegments: 5, curveSegments: 14});
  geo.translate(0, 0, -DEPTH / 2);
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  const out = {geo, cx: (b.min.x + b.max.x) / 2, cy: (b.min.y + b.max.y) / 2, w: b.max.x - b.min.x, h: b.max.y - b.min.y};
  cache.set(id, out);
  return out;
};
const coptic = (font: Font, k: string) => extrude(`c${k}`, () => font.generateShapes(k, 1));
type Cmd = [string, ...number[]];
const AR = arabic as unknown as {em: number; glyphs: Record<string, {w: number; d: Cmd[]}>};
const arab = (id: string) => extrude(`a${id}`, () => {
  const e = AR.em;
  const path = new THREE.ShapePath();
  for (const [op, ...v] of AR.glyphs[id].d) {
    const n = v.map((x) => x / e);
    if (op === 'M') path.moveTo(n[0], n[1]);
    if (op === 'L') path.lineTo(n[0], n[1]);
    if (op === 'Q') path.quadraticCurveTo(n[0], n[1], n[2], n[3]);
    if (op === 'C') path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
  }
  return path.toShapes(false);
});

// ---------------------------------------------------------------- stage

const Rig: React.FC<{w: number; h: number}> = ({w, h}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const d = h / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
  camera.fov = FOV;
  camera.aspect = w / h;
  camera.near = d / 20;
  camera.far = d * 6;
  camera.position.set(0, 0, d);
  camera.rotation.set(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return null;
};

// A see-through 3D picture of w x h px with its middle at (x, y). `sharp` = drawn bigger, for close-ups.
const Stage: React.FC<{x: number; y: number; w: number; h: number; sharp?: number; lights?: boolean; edge?: number; children: React.ReactNode}> = ({x, y, w, h, sharp = 1, lights = true, edge = 0, children}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, pointerEvents: 'none', filter: edge ? [[edge, 0], [-edge, 0], [0, edge], [0, -edge]].map(([a, b]) => `drop-shadow(${a}px ${b}px 0 ${color('cocoa')})`).join(' ') : undefined}}>
    <div style={{width: w * sharp, height: h * sharp, transform: `scale(${1 / sharp})`, transformOrigin: '0 0'}}>
      <ThreeCanvas width={Math.round(w * sharp)} height={Math.round(h * sharp)} flat dpr={1} gl={{antialias: true}} resize={{scroll: false, offsetSize: true}}>
        <Rig w={w} h={h} />
        {lights && (
          <>
            <Env />
            <ambientLight intensity={0.55} />
            <directionalLight position={[-0.5, 1.2, 1.4]} intensity={1.55} color="#fff3dc" />
            <directionalLight position={[1.4, 0.2, -0.4]} intensity={1.3} color={color('mistBlue')} />
          </>
        )}
        {children}
      </ThreeCanvas>
    </div>
  </div>
);

const Paint: React.FC<{tint: Tint; lit?: number}> = ({tint, lit = 0}) => (
  <>
    <meshPhysicalMaterial attach="material-0" color={tint.front} emissive={tint.front} emissiveIntensity={0.05 + lit} roughness={0.3} clearcoat={0.9} clearcoatRoughness={0.16} />
    <meshPhysicalMaterial attach="material-1" color={tint.side} emissive={tint.side} emissiveIntensity={0.1 + lit * 0.5} roughness={0.38} clearcoat={0.6} />
  </>
);

type Turn = {rx?: number; ry?: number; rz?: number};
// A Coptic letter whose middle sits at (x, y), y up. `line` keeps it on the same baseline as another letter.
const Solid: React.FC<{font: Font; k: string; x?: number; y?: number; z?: number; size: number; tint: Tint; lit?: number; line?: string; children?: React.ReactNode} & Turn> = ({font, k, x = 0, y = 0, z = 0, size, tint, lit, line, rx = 0, ry = 0, rz = 0, children}) => {
  const g = coptic(font, k);
  const cy = coptic(font, line ?? k).cy;
  return (
    <group position={[x, y, z]} rotation={[rx, ry, rz]} scale={Math.max(0.001, size)}>
      <mesh geometry={g.geo} position={[-g.cx, -cy, 0]}><Paint tint={tint} lit={lit} /></mesh>
      {children}
    </group>
  );
};

// An Arabic word pre + ووو + post, joined like handwriting. `n` can be 2.4: the third و is still growing.
// `flip(i)` turns each و over into the Coptic letter `turnK`.
const Word: React.FC<{font: Font; pre: string; post: string; n: number; size: number; tint: Tint; mid?: Tint; x?: number; y?: number; z?: number; wave?: (i: number) => number; flip?: (i: number) => number; turnK?: string} & Turn> = ({font, pre, post, n, size, tint, mid = CORAL, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wave, flip, turnK = 'w'}) => {
  const joins = !'اودذرزآ'.includes(pre);
  const parts = [
    {id: `${pre}.${joins ? 'init' : 'isol'}`, s: 1, o: false, i: 0},
    ...Array.from({length: Math.ceil(n)}, (_, i) => ({id: `و.${i === 0 && joins ? 'fina' : 'isol'}`, s: Math.min(1, n - i), o: true, i})),
    {id: `${post}.isol`, s: 1, o: false, i: Math.ceil(n)},
  ];
  const wide = parts.reduce((m, p) => m + (AR.glyphs[p.id].w / AR.em) * p.s, 0);
  let right = wide / 2;
  return (
    <group position={[x, y, z]} rotation={[rx, ry, rz]} scale={Math.max(0.001, size)}>
      {parts.map((p, i) => {
        const adv = (AR.glyphs[p.id].w / AR.em) * p.s;
        right -= adv;
        const f = p.o && flip ? flip(p.i) : 0;
        const up = wave?.(i) ?? 0;
        const c = right + adv / 2;
        const g = f > 0.5 ? coptic(font, turnK) : arab(p.id);
        const sc = f > 0.5 ? 0.86 : p.s;
        const mx = f > 0.5 ? g.cx : AR.glyphs[p.id].w / AR.em / 2;
        return (
          <group key={i} position={[c, up - 0.14, p.o ? 0.004 * (i + 1) : 0]} rotation={[0, f > 0.5 ? (f - 1) * Math.PI : f * Math.PI, 0]} scale={sc}>
            <mesh geometry={g.geo} position={[-mx, f > 0.5 ? 0.12 - g.cy * 0.4 : 0, 0]}><Paint tint={p.o ? (f > 0.5 ? GOLD : mid) : tint} lit={f > 0 && f < 1 ? 0.5 : 0} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- one letter, for the rope, the fall and the card

export const SolidLetter: React.FC<{k: string; x?: number; y?: number; size: number; ry?: number; rx?: number; rz?: number; s?: number; plain?: number; lit?: number; eyes?: number; eyesFrame?: number; sharp?: number}> = ({k, x = 0, y = 0, size, ry = 0, rx = 0, rz = 0, s = 1, plain = 0, lit = 0, eyes = 0, eyesFrame = 0, sharp = 1.5}) => {
  const font = useAvva();
  const tint = useMemo(() => {
    const mix = (a: string, b: string) => `#${new THREE.Color(a).lerp(new THREE.Color(b), plain).getHexString()}`;
    return {front: mix(GOLD.front, color('cream')), side: mix(GOLD.side, color('slateTeal'))};
  }, [plain]);
  if (!font) return null;
  const side = size * 1.9;
  return (
    <Stage x={x} y={y} w={side} h={side} sharp={sharp}>
      <Solid font={font} k={k} size={size * s} tint={tint} lit={lit} rx={rx} ry={ry} rz={rz}>
        {eyes > 0 && <group position={[0, 0.03, DEPTH / 2 + BEVEL]} scale={eyes}><Eyes r={0.098} f={eyesFrame} /></group>}
      </Solid>
    </Stage>
  );
};

// ---------------------------------------------------------------- the stretched words of the story

export const Oo3D: React.FC<P<'oo'>> = ({t, fps, pre, post, at, dur = 0.9, outAt, x, y, size = 150, count = 6, drift = 0, rot = -4, turnAt, turnK = 'w'}) => {
  const font = useAvva();
  const k = t - at;
  const out = outAt === undefined ? 1 : interpolate(t - outAt, [0, 0.2], [1, 0], clamp);
  if (!font || k < 0 || out <= 0) return null;
  const n = Math.max(1, Math.min(count, 1 + (k / dur) * count));
  const saying = k < dur + 0.1;
  const s = pop(k, fps, 10, 220) * out;
  const flip = turnAt === undefined ? undefined : (i: number) => interpolate(t, [turnAt + i * 0.07, turnAt + i * 0.07 + 0.3], [0, 1], clamp);
  return (
    <Stage x={x + drift * k} y={y + Math.sin(k * 2.2) * 14} w={size * (count * 0.62 + 3)} h={size * 3} sharp={1.4} edge={Math.max(2, size * 0.022)}>
      <Word font={font} pre={pre} post={post} n={n} size={size * 1.06 * s} tint={SUN} rx={-0.12} ry={(1 - Math.min(1, s)) * -1.4 + Math.sin(k * 2.4) * 0.3} rz={(-rot * Math.PI) / 180}
        wave={(i) => (saying ? Math.sin(k * 16 - i * 0.9) * 0.06 : Math.sin(k * 4 - i * 0.8) * 0.025)} flip={flip} turnK={turnK} />
    </Stage>
  );
};

// ---------------------------------------------------------------- three words in the sky

// Same idea as SkyWords, in 3D: the taught letter stays in the middle, the letters around it change.
export const SkyWords3D: React.FC<P<'skywords'>> = ({t, fps, clock, at, outAt, from, fromSize, k, fromK, words, recapAt, y = 640, size = 330}) => {
  const font = useAvva();
  if (!font || t < at || t > outAt + 0.6) return null;
  const inn = ease(interpolate(t, [at, at + 0.6], [0, 1], clamp));
  const back = ease(interpolate(t, [outAt, outAt + 0.55], [0, 1], clamp));
  const re = ease(interpolate(t, [recapAt, recapAt + 0.5], [0, 1], clamp));
  const cur = words.findLastIndex((w) => t >= w.at - 0.24);
  const RS = 0.56;
  const rowY = (i: number) => 400 + i * 215;
  const say = cur >= 0 ? t - words[cur].at : -1;
  const talk = say > 0 && !re ? Math.sin(Math.min(1, say / 1.1) * Math.PI) : 0;
  const dim = inn * (1 - back);
  const WW = 1080, HH = 1240;
  const X = (x: number) => x - WW / 2, Y = (v: number) => HH / 2 - v;
  const big = fromK ?? k;
  // the letter turns edge-on halfway, and comes round again as the other form
  const half = (p: number) => (p < 0.5 ? p * Math.PI : (p - 1) * Math.PI);
  const mix = (a: number, b: number, p: number) => a + (b - a) * p;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, opacity: dim, background: 'linear-gradient(to bottom, rgba(27,26,78,0.97) 0px, rgba(32,30,88,0.9) 800px, rgba(32,30,88,0) 1120px)'}} />
      <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', opacity: dim}}>
        {Array.from({length: 46}, (_, i) => <circle key={i} cx={random(`sx${i}`) * 1080} cy={250 + random(`sy${i}`) * 730} r={2.5 + random(`sr${i}`) * 4} fill="#FFF6D8" opacity={Math.pow(0.5 + 0.5 * Math.sin(clock * (1.5 + random(`ss${i}`) * 2) + i), 2) * 0.8} />)}
      </svg>
      <div style={{position: 'absolute', left: 540 - size * 1.2, top: y - size * 1.2, width: size * 2.4, height: size * 2.4, borderRadius: '50%', background: `radial-gradient(circle, ${color('foundGlow')} 0%, transparent 62%)`, opacity: dim * (1 - re) * (0.5 + 0.35 * talk)}} />
      <Stage x={WW / 2} y={HH / 2} w={WW} h={HH} sharp={1.25}>
        {words.map((w, i) => {
          if (i > cur) return null;
          const next = words[i + 1];
          const gone = next ? ease(interpolate(t, [next.at - 0.3, next.at - 0.04], [0, 1], clamp)) : 0;
          if (gone >= 1 && re <= 0) return null;
          const act = t - w.at;
          const a = Math.min(1.04, pop(act + 0.24, fps, 15, 200));
          const off = gone * (1 - re);
          const sz = 1 + (RS - 1) * re;
          const cy = mix(y, rowY(i), re);
          const live = 1 - back;
          const hop = (d: number) => { const q = act - 0.05 - d; return q > 0 && q < 0.34 && !re ? Math.sin((q / 0.34) * Math.PI) * 46 : 0; };
          const sx = (s: number) => X(540 + s * ((w.gap ?? 300) * sz + (1 - a) * 700 + off * 800));
          const n = 1 + 4 * interpolate(act, [0.12, 0.55, w.dur - 0.15, w.dur + 0.15], [0, 1, 1, 0], clamp) * (1 - re);
          const cheer = re >= 1 ? Math.sin(Math.max(0, t - recapAt - 0.55 - i * 0.18) * 9) * Math.exp(-Math.max(0, t - recapAt - 0.55 - i * 0.18) * 2.4) : 0;
          const sway = (p: number) => Math.sin(clock * 1.7 + i * 1.3 + p) * 0.3 + cheer * 0.7;
          return (
            <React.Fragment key={i}>
              {live > 0.02 && ([[w.pre, -1], [w.post, 1]] as const).map(([g, s]) => (
                <Solid key={s} font={font} k={g} line={k} x={sx(s)} y={Y(cy) + hop(s < 0 ? 0 : 0.2)} z={(1 - a) * 500 + off * 300} size={size * 0.94 * sz * live} tint={WHITE} ry={s * (1 - a) * 5 + s * off * 3 + sway(s)} rx={-0.08} />
              ))}
              {re > 0 && <Solid font={font} k={back > 0.5 ? big : k} x={mix(X(540), X(from[0]), back)} y={mix(Y(cy), Y(from[1]), back)} z={-i * 2 * back} size={mix(size * sz, fromSize, back) * (1 + cheer * 0.08)} tint={GOLD} ry={half(back) + sway(0) * live} rx={-0.08 * live} />}
              {live > 0.02 && off < 1 && (
                <Word font={font} pre={w.ar[0]} post={w.ar[1]} n={n} x={X(540 + 395 * re)} y={Y(mix(y + 235, rowY(i) - 18, re))} z={(1 - a) * -300} size={mix(148, 112, re) * Math.max(0, a) * (1 - off) * live} tint={WHITE} ry={(1 - a) * 2.4 + Math.sin(clock * 1.5 + i) * 0.16 * (1 - re * 0.4)} rx={-0.1}
                  wave={(j) => (act > 0 && act < w.dur + 0.1 && !re ? Math.sin(act * 15 - j * 0.9) * 0.07 : 0)} />
              )}
            </React.Fragment>
          );
        })}
        {/* the letter that never leaves */}
        {re <= 0 && (() => {
          const form = inn < 0.5 ? big : k;
          return <Solid font={font} k={form} x={mix(X(from[0]), X(540), inn)} y={mix(Y(from[1]), Y(y), inn)} z={talk * 90} size={mix(fromSize, size, inn) * (1 + 0.1 * talk)} tint={GOLD} lit={talk * 0.12} ry={half(inn) + (Math.sin(clock * 1.7) * 0.28 + talk * 0.35 * Math.sin(say * 9)) * inn} rx={-0.08 * inn} />;
        })()}
      </Stage>
      {words.map((w, i) => {
        if (i > cur) return null;
        const next = words[i + 1];
        const off = (next ? ease(interpolate(t, [next.at - 0.3, next.at - 0.04], [0, 1], clamp)) : 0) * (1 - re);
        const act = t - w.at;
        const drop = i === cur && !re ? interpolate(act, [0, 0.3], [0, 1], clamp) : 1;
        const bounce = i === cur ? Math.abs(Math.sin(Math.max(0, act - 0.3) * 7)) * 80 * Math.exp(-Math.max(0, act - 0.3) * 2.4) : 0;
        const o = (1 - back) * (1 - off) * interpolate(act, [-0.1, 0.1], [0, 1], clamp);
        const ox = mix(540 + (i % 2 ? 1 : -1) * 395, 145, re), oy = mix(y + 235 - bounce * (1 - re) - (1 - drop) * 900, rowY(i), re);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: 540 + 395 * re, top: mix(y + 345, rowY(i) + 66, re), width: 0, height: 0, opacity: o}}>
              <div style={{position: 'absolute', transform: 'translate(-50%,-50%)', whiteSpace: 'nowrap', fontFamily: FONT_EN, fontWeight: 800, fontSize: mix(60, 44, re), lineHeight: 1, color: color('sunYellow')}}>{w.en}</div>
            </div>
            <div style={{position: 'absolute', left: ox, top: oy, width: 0, height: 0, opacity: o, transform: `scale(${1 - 0.2 * re}) rotate(${re ? 0 : (1 - drop) * 300 + bounce * 0.25}deg)`}}>
              {w.obj === 'ball' ? <Img src={staticFile(images.football)} style={{position: 'absolute', left: -78, top: -78, width: 156, height: 156}} /> : <div style={{position: 'absolute', transform: 'translate(-50%,-50%)', fontSize: 150, lineHeight: 1}}>{w.obj}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- fireworks

const VERT = `attribute float aSize; attribute vec4 aColor; varying vec4 vC; uniform float uD;
void main(){ vC = aColor; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uD / -m.z; gl_Position = projectionMatrix * m; }`;
const FRAG = `varying vec4 vC;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float core = smoothstep(0.42, 0.0, d); float halo = pow(1.0 - d, 2.4);
  vec3 c = mix(vC.rgb, vec3(1.0), core * 0.8); float a = (core + halo * 0.75) * vC.a; gl_FragColor = vec4(c * a, a * 0.6); }`;
const UP = 0.6, LIFE = 2.7, TAIL = 9;
type Burst = Extract<PropSpec, {kind: 'fireworks3d'}>['bursts'][number];
type Spark = {dir: [number, number, number]; d: number; c: THREE.Color; s: number; w: number; fall: number};

const sparksOf = (font: Font, b: Burst, id: string): Spark[] => {
  const main = new THREE.Color(color(b.tint ?? 'sunYellow')), other = new THREE.Color(color(b.tint2 ?? 'cream'));
  const r = (n: string) => random(`${id}${n}`);
  if (b.k) {
    const g = coptic(font, b.k);
    const out: Spark[] = [];
    // two outlines, one behind the other, joined by the sparks between them: a letter with real thickness
    for (const [j, shape] of font.generateShapes(b.k, 1).entries())
      for (const [m, path] of [shape as THREE.Path, ...shape.holes].entries()) {
        const len = path.getLength();
        const n = Math.max(8, Math.round(len / 0.023));
        path.getSpacedPoints(n).forEach((p, i) => {
          for (const z of [-0.1, 0.1]) out.push({dir: [p.x - g.cx, p.y - g.cy, z], d: 1, c: z > 0 ? main : other, s: z > 0 ? 1 : 0.55, w: r(`w${j}${m}${i}${z}`), fall: r(`f${j}${m}${i}${z}`)});
        });
      }
    return out;
  }
  const n = b.n ?? 230;
  return Array.from({length: n}, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996;
    const inner = i % 3 === 0;
    return {dir: [Math.cos(a) * q, y, Math.sin(a) * q], d: (inner ? 0.55 : 0.94 + r(`d${i}`) * 0.12) * 0.5, c: inner ? other : main, s: inner ? 0.8 : 1, w: r(`w${i}`), fall: r(`f${i}`)};
  });
};

const Sparks: React.FC<{font: Font; b: Burst; id: string; t: number; w: number; h: number; ox: number; oy: number}> = ({font, b, id, t, w, h, ox, oy}) => {
  const sparks = useMemo(() => sparksOf(font, b, id), [font, b, id]);
  const N = sparks.length * TAIL + 60;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(N), 1));
    return g;
  }, [N]);
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, uniforms: {uD: {value: h / 2 / Math.tan(((FOV / 2) * Math.PI) / 180)}}, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor}), [h]);
  const a = t - b.at;
  if (a < 0 || a > UP + LIFE) return null;
  const pos = geo.attributes.position.array as Float32Array, col = geo.attributes.aColor.array as Float32Array, siz = geo.attributes.aSize.array as Float32Array;
  siz.fill(0); col.fill(0);
  const size = b.size ?? 420, z0 = b.z ?? 0, from = b.from ?? 1000;
  const cx = b.x - ox - w / 2, cy = h / 2 - (b.y - oy), fy = h / 2 - (from - oy);
  let q = 0;
  const put = (x: number, y: number, z: number, c: THREE.Color, o: number, s: number) => {
    if (q >= N || o <= 0.004) return;
    pos.set([x, y, z], q * 3); col.set([c.r, c.g, c.b, o], q * 4); siz[q] = s; q++;
  };
  const warm = new THREE.Color('#FFD68A');
  if (a < UP) {
    for (let i = 0; i < 44; i++) {
      const p = Math.max(0, a - i * 0.009) / UP;
      const e = 1 - (1 - p) ** 2;
      put(cx + Math.sin(p * 13 + i) * i * 0.32, fy + (cy - fy) * e - i * 1.5, z0, warm, (1 - i / 44) * 0.8, i ? 30 - i * 0.5 : 60);
    }
  } else {
    const at = (s: Spark, b0: number) => {
      const g = 1 - Math.pow(1 - Math.min(1, Math.max(0, b0) / 1.05), 4.2);
      // a letter swings round to face us; a flower keeps turning slowly
      const ry = b.k ? interpolate(b0, [0, 1.0, LIFE], [-1.9, 0.12, 0.42], {...clamp, easing: (p) => 1 - (1 - p) ** 2}) : b0 * 0.35 + s.w * 0.02;
      const c = Math.cos(ry), n = Math.sin(ry), d = size * s.d * g;
      const hold = b.k ? 1.15 : 0.35;
      const f = Math.max(0, b0 - hold);
      return [cx + (s.dir[0] * c + s.dir[2] * n) * d, cy + s.dir[1] * d - f * f * size * (0.07 + s.fall * 0.16), z0 + (s.dir[2] * c - s.dir[0] * n) * d] as const;
    };
    const b0 = a - UP;
    const flash = Math.exp(-b0 * 9);
    if (flash > 0.01) put(cx, cy, z0, warm, flash, size * 1.5);
    for (const s of sparks) {
      const end = LIFE * (0.68 + s.w * 0.32);
      const life = interpolate(b0, [0, end * 0.55, end], [1, 0.95, 0], clamp);
      const tw = b0 > 0.8 ? 0.55 + 0.45 * Math.sin(b0 * 34 + s.w * 40) : 1;
      for (let j = 0; j < TAIL; j++) {
        const bt = b0 - j * 0.024;
        if (bt < 0) break;
        const [x, y, z] = at(s, bt);
        put(x, y, z, s.c, life * tw * (j ? (b.k ? 0.22 : 0.5) * (1 - j / TAIL) : 1), (b.k ? size * 0.075 : 30 + size * 0.024) * s.s * (j ? 0.72 * (1 - j / TAIL / 1.4) : 1));
      }
    }
  }
  geo.attributes.position.needsUpdate = geo.attributes.aColor.needsUpdate = geo.attributes.aSize.needsUpdate = true;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};

// All the rockets of a show in one 3D sky. Bursts are balls and letters with depth: sparks fly towards us too.
export const Fireworks3D: React.FC<P<'fireworks3d'>> = ({t, bursts, box = [-420, -520, 2100, 1700]}) => {
  const font = useAvva();
  const live = bursts.some((b) => t >= b.at && t <= b.at + UP + LIFE);
  if (!font || !live) return null;
  const [ox, oy, w, h] = box;
  return (
    <>
      {/* each burst lights up the street in its colour */}
      {bursts.map((b, i) => {
        const o = t < b.at + UP ? 0 : Math.exp(-(t - b.at - UP) * 2.6) * 0.3;
        return o < 0.01 ? null : <div key={i} style={{position: 'absolute', left: b.x - 1100, top: b.y - 900, width: 2200, height: 2200, borderRadius: '50%', background: `radial-gradient(circle, ${color(b.tint ?? 'sunYellow')} 0%, transparent 65%)`, opacity: o, mixBlendMode: 'screen'}} />;
      })}
      <Stage x={ox + w / 2} y={oy + h / 2} w={w} h={h} lights={false}>
        {bursts.map((b, i) => <Sparks key={i} font={font} b={b} id={`fw${i}`} t={t} w={w} h={h} ox={ox} oy={oy} />)}
      </Stage>
    </>
  );
};
