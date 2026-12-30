// npm run render -- <video-folder>            -> social/out/<folder>.mp4
// npm run still  -- <video-folder> [seconds]  -> social/out/<folder>@<s>s.jpg
// npm run carousel -- <name>                -> social/out/carousels/<name>/{instagram,tiktok}/NN.png (4:5 and 9:16, one per slide, lossless)
// npm run intro                               -> social/out/intro-landscape.mp4 + intro-portrait.mp4
// npm run still  -- intro-landscape [seconds] (or intro-portrait) for an intro still
// The same commands take a tutorial folder (social/tutorials/<folder>, composition t<folder>).
// npm run record -- <tutorial-folder>          -> records the website (scripts/record-tutorial.mjs)
// npm run cover -- <folder> [--release]       -> social/out/covers/<folder>.jpg, the designed thumbnail
//   from the folder's cover.json (videos, tutorials or whiteboard/videos; format: CoverSpec in
//   src/types.ts). --release writes it as thumbnail.jpg in the release folder instead.
// npm run release -- <video-folder>           -> social/out/release/<folder>/
//   video.mp4 (high quality: H.264 CRF 12 slow, AAC 320k) + thumbnail.jpg (the cover, from cover.json).
//   The release opens with the logo intro (RELEASE_INTRO in src/theme.ts) unless
//   video.json names another intro or "none". A logo intro on its own
//   (intro-…) uses videos/intro-…/cover.json if there is one, else pass the second to use.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REMOTION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(path.dirname(REMOTION), 'out');
const [mode, id, sec = '1'] = process.argv.slice(2);
const bin = path.join(REMOTION, 'node_modules', '.bin', 'remotion');
const run = (args) => execFileSync(bin, args, {cwd: REMOTION, stdio: 'inherit'});

const SOCIAL = path.dirname(REMOTION);
const coverFile = (folder) => ['videos', 'tutorials', 'whiteboard/videos'].map((d) => path.join(SOCIAL, d, folder, 'cover.json')).find((f) => fs.existsSync(f));
const renderCover = (folder, to) => {
  const spec = {...JSON.parse(fs.readFileSync(coverFile(folder), 'utf8')), id: folder};
  if (spec.letter) {
    const {letters} = JSON.parse(fs.readFileSync(path.join(SOCIAL, '..', 'app', 'assets', 'content', 'letters.json'), 'utf8'));
    const l = letters.find((x) => x.id === spec.letter.id);
    if (!l) throw new Error(`cover ${folder}: unknown letter "${spec.letter.id}"`);
    spec.letter = {...spec.letter, capital: l.capital, small: l.small};
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-'));
  const props = path.join(tmp, 'props.json');
  fs.writeFileSync(props, JSON.stringify({spec}));
  fs.mkdirSync(path.dirname(to), {recursive: true});
  run(['still', 'src/index.ts', 'cover', to, `--props=${props}`, '--image-format=jpeg', '--jpeg-quality=95']);
  fs.rmSync(tmp, {recursive: true, force: true});
};
const needCover = (folder) => {
  if (folder && coverFile(folder)) return;
  console.error(`no cover.json for "${folder}": design the thumbnail first (format: CoverSpec in src/types.ts)`);
  process.exit(1);
};

if (mode === 'cover') {
  needCover(id);
  const board = coverFile(id).includes(path.join('whiteboard', 'videos'));
  const release = board ? path.join(SOCIAL, 'whiteboard', 'out', id) : path.join(OUT, 'release', id);
  renderCover(id, process.argv.includes('--release') ? path.join(release, 'thumbnail.jpg') : path.join(OUT, 'covers', `${id}.jpg`));
  process.exit(0);
}
if (mode === 'intro') {
  for (const comp of ['intro-landscape', 'intro-portrait']) {
    run(['render', 'src/index.ts', comp, path.join(OUT, `${comp}.mp4`), '--crf=16']);
  }
  process.exit(0);
}
if (mode === 'carousel') {
  // npm run carousel -- <name>  -> social/out/carousels/<name>/tiktok/01.png ... (9:16) and
  // instagram/01.png ... (4:5, 1080x1350: never needs cropping), lossless, ready to post
  const dir = path.join(OUT, 'carousels', id);
  const slides = (comp, to) => {
    run(['render', 'src/index.ts', comp, to, '--sequence', '--image-format=png']);
    for (const f of fs.readdirSync(to).sort()) {
      const n = Number(f.match(/(\d+)\.png$/)?.[1]);
      if (!Number.isNaN(n)) fs.renameSync(path.join(to, f), path.join(to, `${String(n + 1).padStart(2, '0')}.png`));
    }
    console.log(`carousel -> ${to}`);
  };
  fs.rmSync(dir, {recursive: true, force: true});
  slides(`c${id}`, path.join(dir, 'tiktok'));
  slides(`c${id}-ig`, path.join(dir, 'instagram'));
  process.exit(0);
}
if (!id) {
  console.error('usage: npm run render -- <video-folder>   |   npm run still -- <video-folder> [seconds]   |   npm run cover -- <folder> [--release]   |   npm run release -- <video-folder>   |   npm run intro');
  process.exit(1);
}
const intro = id.startsWith('intro-');
// website tutorials (social/tutorials/<folder>) are compositions t<folder>
const tutorial = !intro && fs.existsSync(path.join(path.dirname(REMOTION), 'tutorials', id, 'tutorial.json'));
const comp = intro ? id : `${tutorial ? 't' : 'v'}${id}`;
const fps = intro ? JSON.parse(fs.readFileSync(path.join(REMOTION, 'src', 'intro', 'cues.json'), 'utf8')).fps : 30;
if (mode === 'release') {
  if (!intro) needCover(id); // before the long render
  const dir = path.join(OUT, 'release', id);
  fs.mkdirSync(dir, {recursive: true});
  run(['render', 'src/index.ts', comp, path.join(dir, 'video.mp4'), ...(intro ? [] : ['--props={"release":true}']), '--codec=h264', '--crf=12', '--x264-preset=slow', '--audio-codec=aac', '--audio-bitrate=320k', '--pixel-format=yuv420p']);
  if (intro && !coverFile(id)) run(['still', 'src/index.ts', comp, path.join(dir, 'thumbnail.jpg'), `--frame=${Math.round(Number(sec) * fps)}`, '--image-format=jpeg', '--jpeg-quality=95']);
  else renderCover(id, path.join(dir, 'thumbnail.jpg'));
  console.log(`release -> ${dir} (write post.md with the captions next to it)`);
  process.exit(0);
}
run(
  mode === 'still'
    ? ['still', 'src/index.ts', comp, path.join(OUT, `${id}@${sec}s.jpg`), `--frame=${Math.round(Number(sec) * fps)}`]
    : ['render', 'src/index.ts', comp, path.join(OUT, `${id}.mp4`)],
);
