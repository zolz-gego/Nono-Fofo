# Craft tools: Blender, impeccable, earshot, GSAP and cinetic-studio

Shared by `social-media`, `letter-song`, `tutorial-video`, `whiteboard-letter` and
`higgsfield-video`. Use these tools on every piece without waiting to be asked. Each
skill's "Craft tools" section says at which step.

**Who wins when they disagree:** the user's words, then the project skill's fixed
decisions, then these tools. They were written for websites and product films, so
some of their advice is wrong here. Never undo these because a tool objects: bouncy
motion, sun rays, glowing rings, cream and AppColors, the app fonts, emoji stickers,
the agreed words, lengths and order. If a tool makes a good case against a fixed
decision, tell the user in one line and keep the decision.

## Which video skill to add

Check this table at the start of every video request and load the skill that fits,
without waiting to be asked. It works alongside the project skill, which still decides
the look, words, voices, format and export. If nothing fits, carry on without one.

| The request | Load | Use it for |
|---|---|---|
| A promo, teaser, launch, app or website ad, logo sting, or a scene led by moving text | `motionmaxxing` | `idea.md` for the idea, then `motion.md`, `transitions.md`, `type.md` and `close.md` for building it |
| A recording of someone talking to the camera | `video-short` | choosing the best part, cutting retakes, the hook, and when to show the speaker or a visual |
| A topic explained, when it isn't a single Coptic letter (`whiteboard-letter`) or how to play a game (`tutorial-video`) | `video-explainer` | checking facts, one example followed to the end, and scenes that don't look like slides |
| Any video, once there's a draft | `cinetic-studio` | pace and cuts (see its section below) |

**No downloads.** The user said not to download what these skills ask for (`yt-dlp`, speech
and voice models, their own Chrome). Don't run their `setup.sh`, or any script that would
fetch those. Follow their guides and build with what the project has: Remotion or
HyperFrames, Whisper for word times, FFmpeg for cuts, `earshot` for sound. If a request
can't be done that way, say what's missing and ask.

**Ignore in all three:** their fonts, colours, music and voices, widescreen sizes, and any
ban on bouncy motion, big words or an end card. No ElevenLabs, Gemini or other paid API
without a yes from the user. `motionmaxxing`'s `look.py` needs an FFmpeg text filter that
this Mac's FFmpeg doesn't have, so check drafts with `cinetic-studio` and `earshot`.

## 3D letter: the moment the taught letter arrives

George approved this look on 2026-12-30: use it in the next letter video, and in letter
videos after that unless he says otherwise. `Letter3D.tsx` builds the letter from the Coptic
font, so all 32 work, small and capital. It drops in, bounces, turns to show its gold
sides, bursts into blocks, builds itself again and opens its eyes. No Blender and no credits.

In `video.json` it's a prop, timed like the others (seconds from the voice start):

```json
{"kind": "letter3d", "k": "2", "at": -0.3, "burstAt": 4, "outAt": 8, "x": 540, "y": 1330}
```

- **Once per video**, when the taught letter first appears. It replaces the flat letter in
  that scene, so don't show both. Used everywhere, it stops being a surprise.
- **Fit it to the voice.** Say the letter's name as it lands (0.4 s after `at`) or as it
  comes back whole (1.9 s after `burstAt`). The full version needs about 8 s. Scenes are
  4–5 s, so split it over two with a `cut` (same prop, `at` and `burstAt` moved back by the
  first scene's length), or leave out `burstAt` for the short one: about 4.5 s with the eyes.
- **With `burstAt`,** leave at least 4 s after `at`, or the slow turn is cut short.
- `x`, `y` are its feet and `size` its scale. `"layer": "back"` puts it behind the brothers.
  Keep the whole letter inside `SAFE`; the flying blocks may leave the screen.
- **Colours:** `front` and `side` take AppColors names (coral and sunYellow by default).
  Pick a front that stands out from the background.
- **Eyes** have a spot for every letter. Look at a still, and move them with
  `"eyes": [x, y, radius]` if they hide the part that makes the letter recognisable.
- **Sounds are built in**, so don't add them again in `sfx`. Turn them down under a voice
  with `volume` (about 0.5). For the sync check, the cues are the landing, the burst, the
  rebuild and the eyes.
- In a scene made in code, use `<Letter3D kind="letter3d" k="2" at={0} t={frame / FPS} fps={FPS} />`.

## Blender: 3D objects and places

Blender 5.3 is on this Mac (`/Applications/Blender.app`, not on the PATH). It's free and
runs from the command line without opening a window. Use it without being asked when a
scene needs something the lighter tools can't do well:

| Need | Use |
|---|---|
| A Coptic letter, or a gold 3D word | `letter3d` or `solid: true` (Remotion). Not Blender |
| Simple shapes, sparks, blocks, confetti | Three.js in Remotion |
| An object with real detail or an unusual angle (boat, chest, lantern, Grandpa's book) | Blender |
| Cloth, water, smoke, things breaking or piling up | Blender, then a clip |
| A painted place, or a new pose of the brothers | Gemini pictures, as before |

**Nono, Fofo and the guests stay 2D drawings.** Don't model them in 3D unless George asks.
Keep a 3D object off a scene where it looks out of place beside the drawn ones.

**How:** write `social/tools/blender/props/<name>.py` with the helpers in
`social/tools/blender/kit.py` (AppColors, soft toy edges, our light, clean loops). Copy
`props/felucca.py` as the start. Run it from the repo root, into the scratchpad first:

```bash
B=/Applications/Blender.app/Contents/MacOS/Blender
P=social/tools/blender/props/felucca.py
"$B" -b --factory-startup --python-exit-code 1 -P "$P" -- still "$OUT/felucca.png"
"$B" -b --factory-startup --python-exit-code 1 -P "$P" -- model "$OUT/felucca.glb"
"$B" -b --factory-startup --python-exit-code 1 -P "$P" -- clip "$OUT/felucca.webm"
```

| Output | Time (felucca) | Put it in | Show it with |
|---|---|---|---|
| `still`: PNG cut-out | 10 s | `social/assets/images/`, registered as usual | the `image` prop, a cover's `cast` image, a carousel slide |
| `model`: GLB, when the camera or the object turns | 3 s | `social/assets/models/` | `GLTFLoader` and `<primitive>` in a `ThreeCanvas` |
| `clip`: transparent WebM, when it moves by itself | 50 s for 4 s of video | `social/assets/clips/` | `<Video loop muted src={staticFile('social/clips/<name>.webm')} />` from `@remotion/media` |

- **Look at a still first**, over the scene's background, before rendering a clip. Render the
  clip in the background if it's longer than a few seconds.
- Only finished assets go in `social/assets/`, with a manifest entry and a README row whose
  source is the script. The script goes in git, so the object can be made again.
- Leave room in `stage(width, height)` for the whole movement, or it gets cut at the edge.
- In Three.js, use `delayRender` until the GLB has loaded, `flat` on the canvas so the colours
  stay right, and `useCurrentFrame()` for movement. `letter3d` shows how.
- Simulations: set a fixed seed and bake before rendering, so every render is the same.
- A Blender still can also be a free reference picture for an AI image or video, to fix the
  angle or the shape of an object.
- **No add-ons, downloaded models or online asset libraries** without a yes from George.

## impeccable: how it looks and moves

Load the `impeccable` skill before designing, then read only the guides you need from
`.claude/skills/impeccable/reference/`:

| Making | Read |
|---|---|
| Any picture | `craft-floor.md` ("Verify", then "Refuse" as a list of habits to question) |
| Cover, thumbnail, carousel slide, end card, word card | `layout.md`, `typeset.md`, `colorize.md` |
| Motion, camera, transitions | `animate.md`: write its short motion thesis first |
| A flat draft | `bolder.md` or `delight.md` |
| A crowded draft | `distill.md` or `quieter.md` |
| Last pass before the user sees it | `polish.md` |

For videos and pictures, **skip its setup**: no `impeccable context`, `init`, PRODUCT.md,
DESIGN.md, decision page, `detect` or `critique-storage`. That setup is for websites and
apps, and here it takes the project for an iOS app. The project skill is the brief.

**Review:** look at real frames (stills or a contact sheet), at full size and at phone
size. Check what draws the eye first, contrast, spacing, alignment, clipped or crowded
text, and whether each move has a reason. Fix what you find, render again, and look again.

## earshot: how it sounds and whether it's in sync

You can't hear, so never say how something sounds without a reading from `earshot`.

**Making sounds:** look in the app's and `social/assets/` sounds first. For a missing one,
`earshot make "a soft splash" -o x.wav`, or `earshot build` when the catalogue lacks it.
`peak at` in its answer is where the hit is: start the file that much earlier so the hit
lands on the frame. Register the new sound as the `social-media` skill says, with
earshot and the request as its source.

**Checking every draft that has sound:**

1. Write the moments that need a sound (cuts, pops, taps, words landing) to a cue file in
   the scratchpad, using frames of the rendered file, logo intro included:
   `{"fps": 30, "events": [{"f": 56, "kind": "hit", "id": "word-card"}]}`
2. Run these side by side in one call (each takes about 5–15 s on a short video):

   ```bash
   earshot timeline draft.mp4 --cues cues.json --detail low
   earshot sheet draft.mp4 -o sheet.png --cues cues.json --detail low
   earshot critique draft.mp4 --fast
   ```

3. Open `sheet.png`. Fix each cue marked `<- CHECK` that should have a sound, and any sound
   more than about 100 ms from its picture. A minus offset means the sound is early.
   Look for gaps nobody planned, sounds piled on the voice, and a cut-off ending.
4. Fix, render, and run the check again. Before an export, run `critique` once without
   `--fast`, on the exported file.

**Reading it:**
- Trust the times, levels and loudness (about −14 LUFS, true peak at or below −1 dBTP).
  Names like "glockenspiel" are guesses.
- `critique` compares with product launch films. Ignore its remarks about bass, stereo
  width, realness and tempo unless they point at a real fault.
- It can't follow words or lyrics, judge an accent, or say whether music is good. Use
  Whisper or `align.py` for words, and the user's ear for taste.
- Never use `earshot llm`: it uploads the audio.

If the command is missing:

```bash
/usr/local/bin/python3 -m venv ~/.local/share/earshot-venv
~/.local/share/earshot-venv/bin/python -m pip install "earshot[listen,images] @ git+https://github.com/Leonxlnx/earshot"
ln -s ~/.local/share/earshot-venv/bin/earshot ~/.local/bin/earshot
```

The listening models (about 2.2 GB) download on first use.

## GSAP: motion with several parts

Use it when a moment has several parts that depend on each other: staggered letters, a
drawing that builds itself, a shape morph, a path to follow, or one gag with four beats.
For a single move, `interpolate` / `spring` is simpler. Read `gsap-timeline` and
`gsap-core` first, `gsap-plugins` for SplitText, MorphSVG, DrawSVG, MotionPath or
CustomEase, and `gsap-performance` if a render is slow.

A video is rendered frame by frame, so GSAP must never run on its own clock:

- **Remotion:** `useGsap` in `social/remotion/src/useGsap.ts` moves a paused timeline to
  the current frame.

  ```tsx
  const ref = useGsap<HTMLDivElement>((tl) =>
    tl.from('.tile', {y: 200, opacity: 0, stagger: 0.08, ease: 'back.out(1.6)'}));
  return <div ref={ref}>…</div>;
  ```

- **HyperFrames (whiteboard):** GSAP already drives the board. Add motion to the paused
  timeline registered in `window.__timelines`.
- No ScrollTrigger, `delayedCall`, autoplay or unseeded random values.
- **SplitText breaks Arabic**, because the letters join. Split Arabic by words only.
  Coptic can be split by letter.
- Don't let GSAP and Remotion's `interpolate` move the same property of one element.
- Times inside the timeline are the cue times for earshot, so take them from one place.

## cinetic-studio: whether the edit moves well

Use it to plan the strongest moment and to check drafts for weak seconds and rough cuts.
Read only the part you need from `.claude/skills/cinetic-studio/references/`:

| Making | Read |
|---|---|
| A word that turns into a picture, or text that acts | `motion-design.md` ("Put the words inside the action"), `type-and-vfx.md` |
| A transition | `effects.md` ("Choose a movement"), `launch.md` ("Read a transition") |
| A screen recording of the website | `directing.md` |

**Ignore its house style here:** 1920x1080 at 60 fps, sans serif only, one calm line of
text, no big headlines, no colour echoes. Our videos are 9:16, bright and bouncy, in the
app fonts, with words that pop. Skip its music search and its sound mixer too: music and
sounds come from our own library and `earshot`. Don't rebuild a Remotion or HyperFrames
scene in its Python renderer. Take the idea and build it in the tool the video already uses.

**Checking a draft** (`S` is the skill's `scripts` folder, `$OUT` a new folder in the
scratchpad). Quote the paths, because the project's folder name has spaces:

```bash
PY=~/.local/share/cinetic-venv/bin/python
S=.claude/skills/cinetic-studio/scripts
"$PY" "$S/tempo.py" draft.mp4 --out "$OUT/pace.json"
"$PY" "$S/study.py" draft.mp4 --every 1 --span 135 160 --out "$OUT/cut"
```

- `tempo.py` lists the stillest windows. Look at them beside the liveliest one. A pause
  for a child to read or answer is good, so keep it. The numbers aren't a target.
- `study.py` makes a sheet of every frame between two frame numbers. Use it on each
  important cut or morph: look for a jump, a flash or a letter that breaks.

If the environment is missing:

```bash
/usr/local/bin/python3 -m venv ~/.local/share/cinetic-venv
~/.local/share/cinetic-venv/bin/python -m pip install numpy scipy skia-python uharfbuzz opencv-python-headless playwright
```
