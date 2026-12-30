import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, random, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {TTFLoader} from 'three/examples/jsm/loaders/TTFLoader.js';
import {sfx as SFX} from '../generated/data';
import {C, FPS, H, W} from '../theme';
import type {PropSpec} from '../types';

// A real 3D Coptic letter (Avva key `k`): it drops in, bounces, turns to show its gold sides, can burst into
// blocks and build itself again, then opens its eyes. Its sounds come with it. Beats below are frames from `at`.
const LAND = 12, LAND2 = 28;
const TURN = 72; // one slow turn
const WIND = 42, SPIN = 26; // before the burst: wind up from -WIND, spin from -SPIN
const BACK = 40, SNAP = 58; // after the burst: blocks fly home, the letter is whole again

const TALL = 3.1; // world units; the widest letters are limited by WIDE instead
const WIDE = 3;
const DEPTH = 0.62;
const BEVEL = 0.1;
const CAM = {y: 3.1, z: 15.2, look: 2.2, fov: 30};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Where the eyes sit and how big they are: [x, y, radius], x and y as parts of the letter's box (0,0 = bottom left).
// Letters that aren't here get a spot worked out from their shape; `eyes` in video.json overrides both.
const EYES: Record<string, [number, number, number]> = {
  o: [0.5, 0.86, 0.3], O: [0.5, 0.86, 0.3], p: [0.5, 0.84, 0.3], P: [0.5, 0.84, 0.3], n: [0.5, 0.6, 0.3], N: [0.5, 0.62, 0.3],
  6: [0.32, 0.72, 0.3], '^': [0.32, 0.72, 0.3], j: [0.5, 0.86, 0.3], z: [0.5, 0.85, 0.28], Z: [0.5, 0.85, 0.28], 7: [0.5, 0.85, 0.28], '&': [0.5, 0.85, 0.28],
  I: [0.5, 0.84, 0.2], r: [0.5, 0.8, 0.25], 2: [0.5, 0.47, 0.3], '@': [0.5, 0.5, 0.3], 5: [0.5, 0.68, 0.25],
};

let cached: Font | null = null;
const useFont = () => {
  const [font, setFont] = useState(cached);
  const [handle] = useState(() => (cached ? null : delayRender('Coptic 3D font')));
  useEffect(() => {
    if (handle === null) return;
    new TTFLoader().load(staticFile('app/fonts/Avva_Shenouda.ttf'), (json) => {
      cached = new Font(json as never);
      setFont(cached);
      continueRender(handle);
    });
  }, [handle]);
  return font;
};

export const Env: React.FC = () => {
  const {gl, scene} = useThree();
  useMemo(() => {
    const p = new THREE.PMREMGenerator(gl);
    scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.38;
  }, [gl, scene]);
  return null;
};

type Cell = {home: THREE.Vector3; out: THREE.Vector3; spin: THREE.Vector3; delay: number; color: string};
const inRing = (x: number, y: number, ring: THREE.Vector2[]) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    if (ring[i].y > y !== ring[j].y > y && x < ((ring[j].x - ring[i].x) * (y - ring[i].y)) / (ring[j].y - ring[i].y) + ring[i].x) hit = !hit;
  return hit;
};

const buildLetter = (font: Font, key: string) => {
  const shapes = font.generateShapes(key, 10);
  const polys = shapes.map((s) => s.extractPoints(16));
  const box = new THREE.Box2();
  polys.forEach((p) => p.shape.forEach((v) => box.expandByPoint(v)));
  const k = Math.min(TALL / (box.max.y - box.min.y), WIDE / (box.max.x - box.min.x));
  const w = (box.max.x - box.min.x) * k;
  const h = (box.max.y - box.min.y) * k;
  const geo = new THREE.ExtrudeGeometry(shapes, {depth: DEPTH / k, bevelSize: BEVEL / k, bevelThickness: BEVEL / k, bevelSegments: 8, curveSegments: 24});
  geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y + BEVEL / k, -DEPTH / k / 2);
  geo.scale(k, k, k);
  // x from the middle, y from the floor (world units)
  const inside = (x: number, y: number) => {
    const u = x / k + (box.min.x + box.max.x) / 2, v = y / k + box.min.y;
    return polys.some((p) => inRing(u, v, p.shape) && !p.holes.some((q) => inRing(u, v, q)));
  };

  const cells: Cell[] = [];
  const g = 0.165;
  const colors = [C.coral, C.coral, C.sunYellow, C.leafGreen, C.deepTeal, C.cream];
  for (let x = -w / 2 + g / 2; x < w / 2; x += g)
    for (let y = g / 2; y < h; y += g)
      if (inside(x, y))
        for (const z of [-0.26, 0, 0.26]) {
          const r = (n: string) => random(`${key}${cells.length}${n}`);
          const a = Math.atan2(y - h / 2, x) + (r('a') - 0.5) * 0.9;
          const d = 1.1 + r('d') * 1.9;
          cells.push({
            home: new THREE.Vector3(x, y + BEVEL, z),
            out: new THREE.Vector3(Math.cos(a) * d * 0.8, h / 2 + 0.5 + Math.sin(a) * d * 1.25, (r('z') - 0.45) * 4),
            spin: new THREE.Vector3(r('x') - 0.5, r('y') - 0.5, r('w') - 0.5).multiplyScalar(16),
            delay: r('t') * 7,
            color: colors[Math.floor(r('c') * colors.length)],
          });
        }

  // eyes: the spot where both of them rest on the most letter, a little above the middle when it's a tie
  const auto = (): [number, number, number] => {
    const r = Math.min(0.3, Math.max(0.2, w * 0.13));
    let best = -1e9;
    let at: [number, number] = [0, h * 0.6];
    for (let y = r * 1.2; y <= h - r * 1.1; y += 0.08)
      for (let x = -w / 2 + r; x <= w / 2 - r; x += 0.08) {
        let s = 0;
        for (const e of [-1.12, 1.12]) for (const [dx, dy] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) s += inside(x + (e + dx) * r, y + dy * r) ? (dx || dy ? 1 : 2) : 0;
        s -= Math.abs(y / h - 0.62) * 5 + (Math.abs(x) / w) * 5;
        if (s > best) [best, at] = [s, [x, y]];
      }
    return [at[0] / w + 0.5, at[1] / h, r];
  };
  return {geo, cells, w, h, auto};
};

const Blocks: React.FC<{cells: Cell[]; f: number}> = ({cells, f}) => {
  const box = useMemo(() => new RoundedBoxGeometry(0.175, 0.175, 0.25, 3, 0.04), []);
  const mats = useMemo(() => Object.fromEntries([...new Set(cells.map((c) => c.color))].map((c) => [c, new THREE.MeshPhysicalMaterial({color: c, roughness: 0.35, clearcoat: 0.7})])), [cells]);
  const fly = f / BACK;
  const away = 1 - Math.pow(1 - Math.min(1, Math.max(0, fly) * 1.9), 4);
  return (
    // the whole cloud keeps turning on the leftover spin
    <group rotation={[0, interpolate(f, [0, SNAP], [0, Math.PI * 2], {...clamp, easing: Easing.out(Easing.quad)}), 0]}>
      {cells.map((c, i) => {
        const home = interpolate(f, [BACK - 7 + c.delay, SNAP - 7 + c.delay], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
        const o = away * (1 - home);
        const p = c.home.clone().lerp(c.out.clone().multiplyScalar(1 + Math.max(0, fly) * 0.12), o);
        p.y = Math.max(0.14, p.y);
        const q = 0.5 + fly * 0.4;
        return <mesh key={i} geometry={box} material={mats[c.color]} position={p} scale={1 + o * 0.25} rotation={[c.spin.x * o * q, c.spin.y * o * q, c.spin.z * o * 0.6]} castShadow receiveShadow />;
      })}
    </group>
  );
};

const Puffs: React.FC<{f: number; at: number; n: number; size: number}> = ({f, at, n, size}) => {
  const p = (f - at) / 16;
  if (p < 0 || p >= 1) return null;
  return <>{Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.2;
    const d = 1.1 + (1 - (1 - p) ** 3) * 1.5 * size;
    return (
      <mesh key={i} position={[Math.cos(a) * d, 0.12 + p * 0.35 * size, Math.sin(a) * d * 0.8]} scale={size * 0.27 * (0.7 + random(`p${at}${i}`) * 0.6) * (1 - p) * Math.min(1, p * 8)}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={C.cream} roughness={1} />
      </mesh>
    );
  })}</>;
};

// f = frames since they opened: a look to one side, the other, then a blink, over and over
export const Eyes: React.FC<{r: number; f: number}> = ({r, f}) => {
  const c = f % 75;
  const lx = interpolate(c, [12, 16, 25, 29, 38, 41], [0, -0.9, -0.9, 0.9, 0.9, 0], clamp);
  const ly = interpolate(c, [12, 16, 38, 41], [0, 0.35, 0.35, 0], clamp);
  const lid = interpolate(c, [44, 46, 47, 49], [1, 0.08, 0.08, 1], clamp);
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * r * 1.12, 0, 0]} scale={[1, lid, 1]}>
          <mesh scale={[r, r * 1.14, r * 0.62]} castShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={0.5} /></mesh>
          <mesh scale={[r * 0.58, r * 0.66, r * 0.34]} position={[lx * r * 0.38, ly * r * 0.42, r * 0.42]}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color={C.ink} roughness={0.12} clearcoat={1} /></mesh>
          <mesh scale={r * 0.2} position={[lx * r * 0.38 - r * 0.2, ly * r * 0.42 + r * 0.26, r * 0.72]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </>
  );
};

type Beats = {turn: number; burst: number | null; eyes: number; out: number | null};
type Look = {k: string; x: number; y: number; size: number; front: string; side: string; eyes?: [number, number, number] | false};

const Stage: React.FC<{font: Font; f: number; b: Beats; look: Look}> = ({font, f, b, look}) => {
  const {geo, cells, w, h, auto} = useMemo(() => buildLetter(font, look.k), [font, look.k]);
  const [ex, ey, er] = useMemo(() => look.eyes || EYES[look.k] || auto(), [look.eyes, look.k, auto]);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const {burst} = b;
  const snap = burst === null ? null : burst + SNAP;
  const solid = burst === null || f < burst || f >= snap!;
  const before = burst === null || f < burst;

  let y = 0; // height above the floor
  if (f < LAND) y = interpolate(f, [0, LAND], [1, 0], {easing: Easing.in(Easing.quad)}) * ((look.y / look.size) * 0.0043 + 0.6); // starts just above the top edge
  else if (f < LAND2) { const q = (f - LAND) / (LAND2 - LAND); y = 4.2 * q * (1 - q); }
  if (burst !== null && f >= burst - SPIN && f < burst) y = interpolate(f, [burst - SPIN, burst], [0, 0.55], {easing: Easing.out(Easing.quad)});
  if (snap !== null && f >= snap) y = Math.max(0, 0.18 * (1 - ((f - snap) / 6) ** 2));

  // squash (+) and stretch (-): each landing rings and dies out
  const ring = (at: number, amp: number) => (f < at ? 0 : amp * Math.exp(-(f - at) / 5) * Math.cos((f - at) / 2.1));
  let sq = ring(LAND, 0.3) + ring(LAND2, 0.17) + (snap === null ? 0 : ring(snap + 5, 0.22));
  if (f < LAND) sq = -0.14 * (f / LAND);
  if (burst !== null && f < burst) sq += interpolate(f, [burst - WIND, burst - SPIN - 2, burst - SPIN + 5, burst], [0, 0.2, -0.12, -0.08], clamp);

  let ry = interpolate(f, [b.turn, b.turn + TURN], [0, Math.PI * 2], {...clamp, easing: Easing.inOut(Easing.cubic)});
  if (f < LAND) ry -= (1 - f / LAND) * 0.8;
  if (burst !== null) {
    ry += interpolate(f, [burst - WIND, burst - SPIN], [0, -0.7], {...clamp, easing: Easing.out(Easing.quad)});
    ry += interpolate(f, [burst - SPIN, burst], [0, Math.PI * 6 + 0.7], {...clamp, easing: Easing.in(Easing.quad)});
  }
  if (!before) ry = 0;
  const alive = interpolate(f, [b.eyes, b.eyes + 12], [0, 1], clamp);
  ry += Math.sin((f - b.eyes) / 11) * 0.16 * alive;
  const rz = Math.sin((f - b.eyes) / 8) * 0.045 * alive;

  const kick = burst === null ? 0 : interpolate(f, [burst - 2, burst + 9, burst + BACK, snap!], [0, 2.4, 2, 0], {...clamp, easing: Easing.inOut(Easing.quad)});
  camera.position.set(0, CAM.y, CAM.z + kick);
  camera.lookAt(0, CAM.look, 0);
  camera.zoom = look.size;
  camera.clearViewOffset();
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // slide the picture so the letter's feet stand on x, y
  const feet = new THREE.Vector3(0, 0, 0).project(camera);
  camera.setViewOffset(W, H, ((feet.x + 1) / 2) * W - look.x, ((1 - feet.y) / 2) * H - look.y, W, H);
  camera.updateProjectionMatrix();

  const flash = snap !== null && f >= snap ? Math.exp(-(f - snap) / 4) * 0.8 : 0;
  const eye = f < b.eyes ? 0 : spring({frame: f - b.eyes, fps: FPS, config: {damping: 9, stiffness: 220, mass: 0.6}});
  return (
    <>
      <Env />
      <ambientLight intensity={0.6} />
      <directionalLight position={[-2.6, 11, 5]} intensity={1.7} color="#fff0d2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={8} shadow-camera-bottom={-4} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={7} />
      <directionalLight position={[6, 3, -4]} intensity={1} color={C.mistBlue} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><shadowMaterial opacity={0.3} color={C.deepTeal} /></mesh>
      {solid ? (
        <group position={[0, y, 0]} rotation={[0, ry, rz]} scale={[1 + sq * 0.55, 1 - sq, 1 + sq * 0.55]}>
          <mesh geometry={geo} castShadow receiveShadow>
            <meshPhysicalMaterial attach="material-0" color={look.front} emissive="#ffffff" emissiveIntensity={flash} roughness={0.32} clearcoat={0.9} clearcoatRoughness={0.18} />
            <meshPhysicalMaterial attach="material-1" color={look.side} emissive="#ffffff" emissiveIntensity={flash} roughness={0.35} clearcoat={0.7} />
          </mesh>
          {look.eyes !== false && eye > 0 && <group scale={eye} position={[(ex - 0.5) * w, ey * h + BEVEL, DEPTH / 2 + BEVEL]}><Eyes r={er} f={f - b.eyes} /></group>}
        </group>
      ) : <group position={[0, interpolate(f - burst!, [0, 14], [0.55, 0.18], clamp), 0]}><Blocks cells={cells} f={f - burst!} /></group>}
      <Puffs f={f} at={LAND} n={12} size={1.1} />
      <Puffs f={f} at={LAND2} n={9} size={0.7} />
      {snap !== null && <Puffs f={f} at={snap + 5} n={12} size={0.9} />}
    </>
  );
};

type Props = Extract<PropSpec, {kind: 'letter3d'}> & {t: number; fps: number};
export const Letter3D: React.FC<Props> = ({k, at, turnAt, burstAt, eyesAt, outAt, x = 540, y = 1330, size = 1, front = 'coral', side = 'sunYellow', eyes, volume = 1, t, fps}) => {
  const font = useFont();
  const frame = useCurrentFrame();
  const f = Math.round((t - at) * fps);
  const rel = (s: number) => Math.round((s - at) * fps);
  const turn = turnAt === undefined ? 44 : rel(turnAt);
  const burst = burstAt === undefined ? null : rel(burstAt);
  const b: Beats = {turn, burst, eyes: eyesAt !== undefined ? rel(eyesAt) : burst === null ? turn + TURN + 4 : burst + SNAP + 10, out: outAt === undefined ? null : rel(outAt)};
  const start = frame - f; // the frame of the scene it drops in
  const sounds: [string, number, number][] = [['mg_slide_down', 1, 0.35], ['mg_slam', LAND, 0.6], ['mg_boing', LAND2, 0.45], ['mg_sparkle', turn + 26, 0.3]];
  if (burst !== null) sounds.push(['mg_slide_up', burst - SPIN, 0.4], ['mg_boom', burst, 0.75], ['mg_whoosh_out', burst + BACK + 4, 0.6], ['mg_ta_da', burst + SNAP, 0.65]);
  if (eyes !== false) sounds.push(['mg_keyword_pop', b.eyes, 0.45]);
  if (b.out !== null) sounds.push(['mg_whoosh_out', b.out, 0.5]);
  const gone = b.out === null ? 0 : interpolate(f, [b.out, b.out + 9], [0, 1], {...clamp, easing: Easing.in(Easing.back(1.7))});
  const visible = f >= 0 && gone < 1;
  return (
    <>
      {sounds.map(([id, from, v], i) => SFX[id] && <Sequence key={i} from={start + from} layout="none"><Audio src={staticFile(SFX[id])} volume={v * volume} /></Sequence>)}
      {font && visible && (
        <AbsoluteFill style={{width: W, height: H, transform: gone ? `scale(${1 - gone})` : undefined, transformOrigin: `${x}px ${y - 300 * size}px`}}>
          <ThreeCanvas width={W} height={H} flat shadows="soft" camera={{fov: CAM.fov, position: [0, CAM.y, CAM.z]}} gl={{antialias: true}}>
            <Stage font={font} f={f} b={b} look={{k, x, y, size, front: C[front] ?? front, side: C[side] ?? side, eyes}} />
          </ThreeCanvas>
        </AbsoluteFill>
      )}
    </>
  );
};
