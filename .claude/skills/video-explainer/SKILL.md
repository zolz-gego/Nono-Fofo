---
name: video-explainer
description: "Turn any topic, article, codebase, or URL into a ~1-minute explainer video (60 to 75s target, 2-minute max) in Motion (default), Illustrated, or 3D style with web media, optional voiceover, synchronized captions, and a frame-pinned browser review page. Use when someone wants an animated explainer video."
---

# Video Explainer

**Writing:** run any prose you write for a person while using this skill (replies,
docs, copy, commit and PR text) through the `humanizer` skill before showing it.
Leave code, commands and exact values alone.

**In this project:** read "Which video skill to add" in
[craft-tools.md](../social-media/references/craft-tools.md) first. Nono & Fofo's project
skills decide the look, voices and format. Don't download this skill's extra tools or
models, and get a yes from the user before using ElevenLabs or a paid API.

Input: a topic, article, codebase, or rough notes. Output: a single `renders/<slug>-vN.mp4` at 1920x1080 (`16:9`) and 30 fps (or `9:16` / `1:1` when requested), plus the `script.md`, `media/`, and `graphics/` files that produced it (pass `--share` to `render.py` only when a smaller 720p copy in `renders/share/` is requested).

You write the script, narration, and scene code; the scripts fetch media, synthesize voice, align words, compile HyperFrames, render MP4, run 10-check QA, and serve the review page. Commands, `script.md` syntax, engine APIs, and `style.json` keys live in [reference.md](reference.md).

On first use, run `setup.sh` (or `setup.sh --voice` when using spoken narration). If tools are missing, list them and ask before installing. Put optional `GEMINI_API_KEY=...` in `~/.config/video-explainer/.env` rather than chat.

## 1. Pick a visual mode

Support three visual modes (`Mode:` in `script.md`, default `motion`):

1. **Motion (default)** (`Mode: motion`): Full-frame 2D kinetic graphics, live SVG routes and charts, CSS 3D cards or devices, and documentary press clippings on `ExplainerStage`. Fastest and cheapest.
2. **Illustrated** (`Mode: illustrated`): Hand-drawn picture-book animation with gouache, pastel, paper grain, 10 fps line boil, and word-synced characters on `StoryBrush` and `IllustratedStage`. Uses about 6x the tokens of Motion.
3. **3D** (`Mode: 3d`): Single-take Three.js camera flythroughs with studio lighting, bloom, camera-facing labels, and optional Blender meshes on `Studio3D`. Uses about 7x the tokens of Motion.

If the user already named a mode or asked to run with defaults, proceed immediately (`Mode: motion`, captions on). Otherwise, show the numbered list above with its token costs, ask whether they want burned-in captions (on by default), and wait for their reply before building.

## 2. Research, source media, and write `script.md`

Create one project folder named with a short slug (`graphics/`, `media/`, `captures/`) where the user asks, else `projects_dir` from `style.json`, else the current folder.

Verify every claim, number, quote, and step against the user's files or primary sources. Pull real photos, product visuals, clips, or page captures when they ground the story (`media.py image`, `media.py clip`, `capture.py`), and inspect each downloaded image so broken or irrelevant assets stay out of the render. Write `script.md`:

- **Keep runtime to 60 to 75 seconds (2-minute cap).** Target `135 to 185` spoken words across `5 to 8` scenes when voiced, or `8 to 12` beats when `Voice: none` (`45 to 60s` / `100 to 150` words for `Audience: eli5`). Stay at or under `120s` (`~260` words). When the user asks for another length, write about 2.5 spoken words per second of it and set `Max duration: <seconds>`. Cut tangents rather than rushing speech.
- **Default to `Audience: general` (smart non-engineer).** Assume the viewer has no context and will watch quickly once. Stick to 2 to 3 core ideas and explain them like you are talking to a friend, using plain English, concrete mental models, and everyday cause-and-effect without raw file paths, internal variable or function names, error codes, CLI flags, or unexplained acronyms in speech or visuals. Switch to `eli5` (physical metaphors, zero jargon) or `technical` (architecture names, protocols, tradeoffs) only when requested.
- **Land the hook in 3 seconds and follow one example end-to-end.** Open with a concrete question, tension, or number that reads with the sound off, trace one specific request, dollar, star, or user through every step, and close by answering the opening question.
- **Write clean spoken copy.** Save punchy lines for a few big moments instead of trying to land every sentence. Skip throat-clearing openers, binary contrasts, colon reveals, and hype adjectives. Use short sentences and active verbs.
- **Set audio and theme headers:** `Mode: motion | illustrated | 3d`, `Audience: general`, `Voice: kokoro:af_heart` (or `gemini:Kore`, an audio file, or `none`), `Music: synth:cosmic` (`synth:warm`, `synth:minimal`, path, or `none`), `Sound effects: manual`, `Captions: auto` (or `off` when the user turned them off), and `Style: default | paper | blueprint`.

Go straight from `script.md` into narration, graphics, QA, and the browser review page unless the user asked to approve the script first or requested a paid Gemini API call without a configured key.

## 3. Narrate and align

Run `narrate.py` to synthesize cached per-scene audio, trim dead air, align words with Parakeet, sync `start` and `end` times back into `script.md`, and write `work/transcript.md`. Use sound effects sparingly. Leave most actions quiet. Add a `## Sound` cue only when it helps viewers notice a specific action, like a soft tap as a button is pressed (`- @s02:click: tap 0.4`). Skip routine transition sounds. Read `work/transcript.md` before coding graphics so animations and sound cues hit exact spoken words via `stage.cue("s03", "keyword", 1.2)`.

## 4. Build graphics efficiently

Point consecutive rows in `## Scenes` at `graphics/world.html` so `build.py` mounts one continuous composition and auto-injects `stage.css`, `stage.js`, `explainer-data.js`, plus `illustrated.js` (`Mode: illustrated`) or `three.min.js` and `studio3d.js` (`Mode: 3d`).

Build in one agent; the engines are designed for it. The engine APIs and a starter composition per mode are in [reference.md](reference.md).

- **Build on the engines.** Use `ExplainerStage`, `StoryBrush` / `IllustratedStage`, `Studio3D`, and `blender_export.py` instead of writing your own noise, shaders, or mesh packers.
- **Make it a moving film, never slides.** One hero visual fills 60 to 85% of the frame. Change it when the idea advances. Give viewers time to follow the action and read the result before moving on. When the payoff unfolds on screen, point out where to look, hold the camera steady, and let the narration pause. Cards or text on a flat background with no moving hero visual read as a slide deck. Save the built-in single-beat visuals (`card:`, `flow:`, `number:`, and the rest) for one-off moments.
- **Keep labels readable.** Callouts are 1 to 4 words (`28px+` labels, `88px to 160px` hero numbers) with WCAG AA contrast, above the caption band (`y < 860` on `16:9`, `y < 1400` on `9:16`).
- **Spend tokens where they show (Illustrated and 3D).** Pick one setting and move the camera through it instead of building a new world per scene. In Illustrated, bake each prop and character once and reuse it across scenes. In 3D, use procedural meshes and turn to Blender only when sculpted or fractured geometry clearly adds value. On this Mac Blender 5.3 is installed as `/Applications/Blender.app/Contents/MacOS/Blender` (not on the PATH, so use the full path where the reference says `blender`).
- **Keep every frame deterministic on seek.** Bind updates to `stage.onTick` / `stage.onDraw` and end with `.finalize()`. Load 3D assets synchronously. Skip `Math.random()` and CSS `transform` rules on GSAP-animated elements, and put `data-layout-allow-overflow` on full-bleed `<canvas>` or offscreen art.

## 5. Preview, draft, QA, review, and final

1. **Token-light pre-flight:** Run `render.py "$P" --preview` (~3s) and inspect the single tiled `work/preview/contact.jpg` first to catch framing, contrast, or whiteout bugs. Open individual `work/preview/frame-*.png` files only when diagnosing a specific beat.
2. **Draft and QA:** Run `render.py "$P" --draft` and `qa.py "$P"`. Resolve failures using [eval.md](eval.md) check 11 and inspect `work/qa/contact.jpg` and `work/qa/opening.jpg` (plus `work/qa/cuts/*.jpg` only around suspect transitions).
3. **Fresh-eyes check before the user sees it:** `qa.py` measures motion, not craft. Give `work/qa/contact.jpg`, `work/qa/opening.jpg`, and `work/qa/cuts/*.jpg` to a fresh subagent with only the mode and the hook line (judge them yourself if your agent has no subagents), and ask it to critique like a picky expert: Does any frame read as a slide (text or cards on a flat background with no moving hero visual)? Do back-to-back cut frames show flicker, strange motion, or a dead opening? Does any background prop, texture, lighting, or art look fake or like generic clip art? Fix every yes, rebuild a weak scene from scratch if tweaks still look off, re-render the draft, and check again.
4. **Browser review loop:** Start `review.py "$P"` in a background shell, share its URL, and run `review.py --poll "$P/work"` (in Claude Code with `run_in_background: true`, then end your turn; elsewhere in the foreground). Apply feedback, re-run `narrate.py` only if spoken words changed, render `--draft`, refresh with `review.py "$P" --no-open`, run `review.py --ack "$P/work" BATCH_ID`, and poll again until approved.
5. **Final delivery:** Run `render.py "$P"` and `qa.py "$P"`, verify [eval.md](eval.md), ask the user to check voice pacing and mix balance, and report the final `.mp4` path, duration, and loudness. Offer to save custom theme/caption tweaks to `~/.config/video-explainer/style.json`.
