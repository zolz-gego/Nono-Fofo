// Copies everything the videos use into public/ and writes src/generated/data.ts.
//
// The Flutter app stays the single source of truth for characters, colors,
// fonts, music and SFX: they are copied from app/assets on every run, never
// edited here. Social-only resources live in social/assets (see its
// manifest.json) and each video's voice lines in social/videos/<id>/voice.
//
// Run: npm run sync   (studio / still / render run it first automatically)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REMOTION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOCIAL = path.dirname(REMOTION);
const ROOT = path.dirname(SOCIAL);
const APP = path.join(ROOT, 'app', 'assets');
const PUB = path.join(REMOTION, 'public');
const GEN = path.join(REMOTION, 'src', 'generated');

const warnings = [];
const warn = (msg) => warnings.push(msg);

// Copy a folder, skipping files that are already up to date.
function sync(src, dst, skip = () => false) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, {recursive: true});
  for (const e of fs.readdirSync(src, {withFileTypes: true})) {
    if (e.name.startsWith('.') || skip(e.name)) continue;
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) {
      sync(s, d, skip);
    } else {
      const a = fs.statSync(s);
      const b = fs.existsSync(d) && fs.statSync(d);
      if (!b || b.size !== a.size || b.mtimeMs < a.mtimeMs) fs.copyFileSync(s, d);
    }
  }
}

sync(path.join(APP, 'characters'), path.join(PUB, 'app', 'characters'), (n) => n === 'small');
sync(path.join(APP, 'audio', 'music'), path.join(PUB, 'app', 'audio', 'music'));
sync(path.join(APP, 'audio', 'sfx'), path.join(PUB, 'app', 'audio', 'sfx'));
sync(path.join(APP, 'brand'), path.join(PUB, 'app', 'brand'));
// the app's screenshots (repo screenshots/), shown in teasers with the `screen` prop
sync(path.join(ROOT, 'screenshots'), path.join(PUB, 'app', 'screens'), (n) => !n.endsWith('.jpg'));
sync(path.join(APP, 'fonts'), path.join(PUB, 'app', 'fonts'), (n) => n.endsWith('.txt'));
sync(path.join(SOCIAL, 'assets'), path.join(PUB, 'social'), (n) => n === 'manifest.json');
sync(path.join(REMOTION, 'src', 'intro', 'media'), path.join(PUB, 'intro'), (n) => n.endsWith('.json'));

// ---------------------------------------------------------------- colors (app_colors.dart)
const dart = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'core', 'theme', 'app_colors.dart'), 'utf8');
const colors = {};
for (const m of dart.matchAll(/static const Color (\w+) = Color\(0x([0-9A-Fa-f]{8})\);/g)) {
  const [a, r, g, b] = m[2].match(/../g).map((h) => parseInt(h, 16));
  colors[m[1]] = a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}
for (const m of dart.matchAll(/static const Color (\w+) = (\w+);/g)) {
  if (colors[m[2]]) colors[m[1]] = colors[m[2]];
}

// ---------------------------------------------------------------- characters
const charManifest = JSON.parse(fs.readFileSync(path.join(APP, 'characters', 'manifest.json'), 'utf8'));
const characters = {};
for (const [who, poses] of Object.entries(charManifest.characters)) {
  characters[who] = {};
  for (const [pose, p] of Object.entries(poses)) {
    characters[who][pose] = {file: `app/characters/${p.file}`, width: p.width, height: p.height, head: p.head_center};
  }
}

// Social-only characters (guests like Ramses, social/assets/manifest.json): cut-out
// PNGs in social/assets/images. A pose whose image isn't made yet renders as a
// placeholder (or its `fallback` pose) so drafts still work. A social entry for an
// app character (e.g. "nono") adds extra poses next to the app's own.
const socialManifest = JSON.parse(fs.readFileSync(path.join(SOCIAL, 'assets', 'manifest.json'), 'utf8'));
const pngSize = (file) => {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
for (const [who, c] of Object.entries(socialManifest.characters ?? {})) {
  characters[who] = characters[who] ?? {};
  for (const [pose, p] of Object.entries(c.poses)) {
    const src = path.join(SOCIAL, 'assets', p.file);
    if (fs.existsSync(src)) {
      const [width, height] = pngSize(src);
      characters[who][pose] = {file: `social/${p.file}`, width, height, head: [width / 2, height * 0.15]};
    } else if (p.fallback && characters[who][p.fallback]) {
      characters[who][pose] = characters[who][p.fallback];
      warn(`${who}: no image yet for pose "${pose}" (${p.file}), using "${p.fallback}"`);
    } else {
      characters[who][pose] = {file: null, width: 1000, height: 1500, head: [500, 225]};
      warn(`${who}: no image yet for pose "${pose}" (${p.file}), drawing a placeholder`);
    }
  }
}

// Copies without the pale floor disc some poses kept (social/tools/clean_feet.py)
const cleanDir = path.join(SOCIAL, 'assets', 'images', 'clean');
if (fs.existsSync(cleanDir)) {
  for (const f of fs.readdirSync(cleanDir).filter((n) => n.endsWith('.png'))) {
    const [who, pose] = f.slice(0, -4).split(/-(.*)/s);
    if (characters[who]?.[pose]) characters[who][pose].file = `social/images/clean/${f}`;
  }
}

// Talking mouths and blinks (social/tools/make_faces.py)
const facesFile = path.join(SOCIAL, 'assets', 'faces', 'faces.json');
const faces = fs.existsSync(facesFile) ? JSON.parse(fs.readFileSync(facesFile, 'utf8')) : {};

// Social images (backdrops etc.): the ones that exist, by id.
const images = {};
for (const [id, img] of Object.entries(socialManifest.images ?? {})) {
  if (fs.existsSync(path.join(SOCIAL, 'assets', img.file))) images[id] = `social/${img.file}`;
}

// ---------------------------------------------------------------- sounds
const ids = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !f.startsWith('.')) : []);
const sfx = {};
for (const f of ids(path.join(APP, 'audio', 'sfx'))) sfx[path.parse(f).name] = `app/audio/sfx/${f}`;
for (const f of ids(path.join(SOCIAL, 'assets', 'sfx'))) sfx[path.parse(f).name] = `social/sfx/${f}`;
const music = {};
for (const f of ids(path.join(APP, 'audio', 'music'))) music[path.parse(f).name] = `app/audio/music/${f}`;

// ---------------------------------------------------------------- videos
const videos = [];
for (const dir of ids(path.join(SOCIAL, 'videos')).sort()) {
  const folder = path.join(SOCIAL, 'videos', dir);
  const specFile = path.join(folder, 'video.json');
  if (!fs.existsSync(specFile)) continue;
  const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
  sync(path.join(folder, 'voice'), path.join(PUB, 'videos', dir, 'voice'));
  spec.id = dir;
  if (spec.music && !music[spec.music.track]) warn(`${dir}: unknown music track "${spec.music.track}"`);
  for (const scene of spec.scenes) {
    const at = `${dir} / ${scene.id}`;
    for (const line of [scene.line, ...(scene.lines ?? []).map((l) => l.line)].filter(Boolean)) {
      const voice = ['mp3', 'wav', 'm4a'].map((ext) => `${line.id}.${ext}`).find((f) => fs.existsSync(path.join(folder, 'voice', f)));
      line.voice = voice ? `videos/${dir}/voice/${voice}` : null;
      if (!voice) warn(`${at}: no voice yet for "${line.id}" (using ${line.estimate}s estimate, silent)`);
    }
    for (const c of scene.characters ?? []) {
      for (const pose of [c.pose, ...(c.swaps ?? []).map((s) => s.pose)]) {
        if (!characters[c.who]?.[pose]) warn(`${at}: ${c.who} has no pose "${pose}"`);
      }
    }
    for (const s of scene.sfx ?? []) if (!sfx[s.id]) warn(`${at}: unknown sfx "${s.id}"`);
    if (scene.backdrop && !images[scene.backdrop]) warn(`${at}: no image yet for backdrop "${scene.backdrop}", drawing a placeholder`);
  }
  if (spec.endCard?.voice) {
    const id = spec.endCard.voice;
    const voice = ['mp3', 'wav', 'm4a'].map((ext) => `${id}.${ext}`).find((f) => fs.existsSync(path.join(folder, 'voice', f)));
    spec.endCard.voice = voice ? `videos/${dir}/voice/${voice}` : null;
    if (!voice) warn(`${dir} / end card: no voice yet for "${id}"`);
  }
  videos.push(spec);
}

// ---------------------------------------------------------------- website tutorials
// social/tutorials/<id>/tutorial.json + recording/ (npm run record -- <id>): the
// recorded frames are served from public/tutorials/<id>/frames.
const tutorials = [];
// a step's voice lines in speaking order (play: each narrated catch or action (its line, then its bar line), then lineAfter, then the finish card)
const stepLines = (s) => [s.line, ...(Array.isArray(s.catches) ? s.catches.map((c) => c.line) : []), ...(s.actions ?? []).flatMap((a) => [a.line, a.bar]), s.lineAfter, s.finish?.line];
for (const dir of ids(path.join(SOCIAL, 'tutorials')).sort()) {
  const folder = path.join(SOCIAL, 'tutorials', dir);
  const specFile = path.join(folder, 'tutorial.json');
  if (!fs.existsSync(specFile)) continue;
  const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
  spec.id = dir;
  sync(path.join(folder, 'voice'), path.join(PUB, 'tutorials', dir, 'voice'));
  const lines = [spec.title?.line, ...spec.steps.flatMap(stepLines), spec.end?.line].filter(Boolean);
  for (const line of lines) {
    const voice = ['mp3', 'wav', 'm4a'].map((ext) => `${line.id}.${ext}`).find((f) => fs.existsSync(path.join(folder, 'voice', f)));
    line.voice = voice ? `tutorials/${dir}/voice/${voice}` : null;
    if (!voice) warn(`tutorial ${dir}: no voice yet for "${line.id}" (using ${line.estimate}s estimate, silent)`);
  }
  const recFile = path.join(folder, 'recording', 'recording.json');
  spec.recording = fs.existsSync(recFile) ? JSON.parse(fs.readFileSync(recFile, 'utf8')) : null;
  if (spec.recording) {
    // a new recording replaces the old frames
    const dst = path.join(PUB, 'tutorials', dir, 'frames');
    const keep = new Set(spec.recording.frames.map((f) => f.file));
    if (fs.existsSync(dst)) for (const f of fs.readdirSync(dst)) if (!keep.has(f)) fs.rmSync(path.join(dst, f));
    sync(path.join(folder, 'recording', 'frames'), dst);
    for (const s of spec.steps) if (!spec.recording.steps.find((e) => e.id === s.id)) warn(`tutorial ${dir}: step "${s.id}" isn't in the recording (npm run record -- ${dir})`);
  } else {
    warn(`tutorial ${dir}: not recorded yet (npm run record -- ${dir})`);
  }
  if (spec.music && !music[spec.music.track]) warn(`tutorial ${dir}: unknown music track "${spec.music.track}"`);
  tutorials.push(spec);
}

// ---------------------------------------------------------------- carousels
// social/carousels/<name>.json: "letter" is the app's letter id; its keys and
// name come from app/assets/content/letters.json.
const letters = JSON.parse(fs.readFileSync(path.join(APP, 'content', 'letters.json'), 'utf8')).letters;
const carousels = [];
for (const f of ids(path.join(SOCIAL, 'carousels')).filter((f) => f.endsWith('.json')).sort()) {
  const spec = JSON.parse(fs.readFileSync(path.join(SOCIAL, 'carousels', f), 'utf8'));
  const l = letters.find((x) => x.id === spec.letter);
  if (!l) {
    warn(`carousel ${f}: unknown letter "${spec.letter}"`);
    continue;
  }
  // the sound comes from letters.json too, unless the carousel sets its own
  const sound = spec.sound ?? {ar: l.sounds.ar[0], en: l.sounds.en[0]};
  carousels.push({...spec, id: path.parse(f).name, sound, letter: {small: l.small, capital: l.capital, name: l.name}});
}

fs.mkdirSync(GEN, {recursive: true});
fs.writeFileSync(
  path.join(GEN, 'data.ts'),
  `// Generated by scripts/sync-assets.mjs. Do not edit.\n` +
    `import type {CarouselSpec, Face, VideoSpec, PoseInfo} from '../types';\n` +
    `import type {TutorialSpec} from '../tutorial/types';\n\n` +
    `export const colors = ${JSON.stringify(colors, null, 2)} as const;\n\n` +
    `export const characters: Record<string, Record<string, PoseInfo>> = ${JSON.stringify(characters, null, 2)};\n\n` +
    `export const sfx: Record<string, string> = ${JSON.stringify(sfx, null, 2)};\n\n` +
    `export const music: Record<string, string> = ${JSON.stringify(music, null, 2)};\n\n` +
    `export const faces: Record<string, Record<string, Face>> = ${JSON.stringify(faces)};\n\n` +
    `export const images: Record<string, string> = ${JSON.stringify(images, null, 2)};\n\n` +
    `export const videos: VideoSpec[] = ${JSON.stringify(videos, null, 2)};\n\n` +
    `export const carousels: CarouselSpec[] = ${JSON.stringify(carousels, null, 2)};\n\n` +
    `export const tutorials: TutorialSpec[] = ${JSON.stringify(tutorials)};\n`,
);

// Local-only compositions (not in git, e.g. src/intro): register them if present,
// with the list of their media files (e.g. the intro's shout voice).
const INTRO = path.join(REMOTION, 'src', 'intro');
const local = fs.existsSync(path.join(INTRO, 'Compositions.tsx'));
const walk = (dir, rel = '') =>
  ids(dir).flatMap((f) => (fs.statSync(path.join(dir, f)).isDirectory() ? walk(path.join(dir, f), `${rel}${f}/`) : [`intro/${rel}${f}`]));
const introMedia = walk(path.join(INTRO, 'media'));
fs.writeFileSync(
  path.join(GEN, 'local.ts'),
  `// Generated by scripts/sync-assets.mjs. Do not edit.\n` +
    `import type React from 'react';\n` +
    `\n` +
    (local
      ? `export {LocalCompositions} from '../intro/Compositions';\n`
      : `export const LocalCompositions: React.FC = () => null;\n`) +
    (fs.existsSync(path.join(INTRO, 'Intros.ts'))
      ? `export {INTROS} from '../intro/Intros';\n`
      : `export const INTROS: Record<string, {component: React.FC<{volume?: number}>; frames: number}> = {};\n`) +
    `export const introMedia: string[] = ${JSON.stringify(introMedia)};\n`,
);

console.log(`synced ${videos.length} video(s), ${tutorials.length} tutorial(s), ${carousels.length} carousel(s), ${Object.keys(sfx).length} sfx, ${Object.keys(colors).length} colors`);
for (const w of warnings) console.log(`  ! ${w}`);
