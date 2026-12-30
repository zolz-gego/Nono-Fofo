---
name: whiteboard-letter
description: Make a whiteboard-animation reel (TikTok / Instagram, ~80–110 s) that teaches ONE Coptic letter in Egyptian Arabic — a marker (no hand) writes and draws on a white board in sync with a narration the user records from the tagged script Claude writes (Claude never generates audio); mostly about the letter itself (its name, rank, two forms, look, sound, vowel or not, number value, a church fact), then 1–2 Arabic words and 2–3 Coptic words, every Coptic word spelled letter by letter (each letter named and written as it's said), with colour drawings and Arabic transliterations, a recap and a follow end card. Always built and rendered with HyperFrames, and released with a thumbnail, TikTok + Instagram captions and a story hook. Use whenever the user asks for a whiteboard / letter explainer video for a Coptic letter.
---

# Whiteboard letter videos

**Writing:** run everything you write with this skill through the `humanizer`
skill before showing it: scripts, captions, subtitles, post text and replies. It
is written for English, so for Egyptian Arabic look for the same habits (staged
openers, "not X but Y", forced triads, closing morals, sales talk) and fix them
in fresh Egyptian. Never let it change Coptic spellings, letter-by-letter
spelling, tashkeel, voice emotion tags, or the playful caption voice in
`social-media`. This skill's fixed decisions win.

One Coptic letter per video, portrait 1080×1920, 30 fps, **Arabic only** (no
English words, no English narration, no Latin transliterations on the board).
**Always HyperFrames, never Remotion.** Everything lives in its own folder,
**`social/whiteboard/`** (map: `social/whiteboard/README.md`), reused for every letter:
- `engine/board.js`: the engine (plain JS); `tools/build.mjs` turns a spec into
  a HyperFrames project, `tools/render.py` renders it, `tools/release.py` makes
  the release set, `social/tools/upload_letter.py` puts it on Google Drive, `tools/split.py` times the user's recording per line.
- `videos/<folder>/` (spec, script, voice), `projects/<folder>/` (generated) and
  `out/<folder>/` (exports) are local only.
Fonts, music and the logo come from the app; SFX from `social/assets/sfx`.
Example: `social/whiteboard/videos/wb-01-alpha-ar`.

## The bar: go above and beyond

The user's standing order for everything made with this skill:

> Go above and beyond. Don't give me your usual default work. Surprise me, and
> don't stop until you are proud of it.

- **Dig for the letter's story.** Before the script, look past the name, rank
  and sound for the true thing that makes people say "really?": where its shape
  came from, a word Egyptians still use, a trap it sets for people who know
  English. Check every fact, and leave out one you can't confirm.
- **Give every video one surprise on the board:** a drawing that grows out of
  the letter itself, a wrong guess the pen crosses out, two words that turn out
  to be related, a recap where the whole board makes a picture. Put it in the
  script table so the user can approve it. Look at the last letters and don't
  repeat theirs.
- **Make the board beautiful at every pause:** balanced, with colourful
  drawings, nothing cramped or half empty, and the pen arriving exactly with the
  word.
- **Before the user sees a draft, go through it panel by panel** and ask whether
  a child would remember this letter tomorrow, and by what. Fix the weakest
  panel, render again, and repeat until you're proud of it.
- **Surprise inside the rules.** The fixed decisions still hold: the order, the
  look, letter-by-letter spelling and the script approval. If a great idea
  breaks one, make the agreed version and pitch the idea next to it. Going
  further means better, never longer, busier or invented.
- **Hand it over straight:** point out the surprise in one line, and name
  anything you still aren't sure of.

## Craft tools: use them without being asked

Read [craft-tools.md](../social-media/references/craft-tools.md) at the start of every job. It covers `impeccable`
(look and motion), `earshot` (sound and sync), the `gsap-*` skills (motion with several
parts) and `cinetic-studio` (pace and cuts), and which of their advice to ignore. Its first
table says when to add `motionmaxxing`, `video-short` or `video-explainer`. This skill's
fixed decisions win.

| Step | Use |
|---|---|
| Laying out panels | `impeccable` layout and type guides, so each board is balanced at every pause |
| Scenes (`fx`), morphs, drawings | the `gsap-*` skills. GSAP already drives the HyperFrames timeline, so never start a second clock |
| Each draft | `impeccable` review of every panel. `earshot` sync check with the pans, pops and recap circle as cues (camera and beat times are in the project's `timing.json`) |
| New sound needed | `earshot make`. Never a pen or marker sound |
| Each draft, cuts and pace | `cinetic-studio`: `tempo.py` for dull stretches, `study.py` on pans and morphs. A still board while the voice explains is fine |
| Release | full `earshot critique` on `video.mp4`, `earshot measure` on `story.mp4`, and the `impeccable` guides for the thumbnail |

The 3D letter and Blender in `craft-tools.md` aren't for the board: there the marker writes
and draws everything. A Blender still can go on the thumbnail.

The pen has no sound on purpose, so a stroke without a sound isn't a fault.

## Instagram skills (`ig-*`)

The Instagram agent skill pack is installed in `.claude/skills/ig-*`. Use it for
the Instagram side of every post made with this skill:

- **Hook / first line** (the first beat and the `story.mp4` hook): pick the shape from the 26 formulas in
  `ig-reel/hooks.json` (`ig-reel`).
- **Instagram caption in `post.md`**: write it with `ig-caption` (the first
  ~125 characters are all the feed shows, one ask only) and run
  `python3 .claude/skills/ig-caption/caption.py <file>` on it. On Arabic text only
  the 125-character window, length, link and emoji checks count: it doesn't see
  Arabic hashtags or Arabic asks, so count those by hand.
- **Story hook**: check it against `ig-story`.
- **English text** (subtitles, English captions): run it through `ig-human`.
- Around a post: `ig-plan` (week), `ig-story` (stories), `ig-reply` /
  `ig-comment` / `ig-dm`, `ig-audit` (insights), `ig-viral` (research),
  `ig-profile`, `ig-repurpose`.

**Egyptian Arabic and the English-only tools:** `hookscore.py`, `beats.py`,
`humanize.py` and `detect.py` only understand English, so go through English:
1. Write the line in Egyptian Arabic first, then translate it internally to
   natural spoken English (same meaning, same punch, not word for word).
2. Run the tool on the English: 3 hook options through `hookscore.py`, the whole
   caption or script through `humanize.py --report` and `detect.py`.
3. Fix what it flags (weak hook, generic phrase, all sentences the same length,
   nothing concrete), then bring the fix back as **fresh Egyptian Arabic**, the
   way a person in Cairo would say it, never a literal translation back.
4. Read the Arabic once more on its own. If it sounds translated or like MSA,
   rewrite it. The user only sees the Arabic (and the planned English
   subtitles / captions), not the working translation.
Timing stays on the Arabic (`estimate` / the real voice), not on `beats.py`:
use it only to spot a slow or empty beat. Ignore flags that are about English
wording only.

The pack never posts anything. Where it disagrees with this skill's fixed
decisions (lengths, hashtag counts, voice, layout), this skill wins; tell the
user about the conflict instead of changing it.

## Git

Same rules as the `social-media` skill: videos stay local. In
`social/whiteboard/`, `videos/`, `projects/`, `out/` and `node_modules/` are
git-ignored (its own `.gitignore`); only the engine, the tools, `package.json`,
the README, the `wb_marker` SFX (`social/tools/synth_social_sfx.py`) and this
skill go in git.

## Fixed decisions

- **Pace:** not limited to 1 minute; take time. About half the video is the
  letter itself, then the words. The voice sets the length (Alpha: 101 s).
- **Order:**
  1. *Letter panel:* the pen writes the big capital (hook) → "ده حرف …" → name
     (red underline) → its rank ("الحرف رقم ١") → its two forms (كبير / صغير)
     → what it looks like, both forms (e.g. Ⲁⲁ ≈ A a).
  2. *Facts panel:* its sound (بينطق: آ, ⲁ = ا), vowel or consonant (حرف متحرك
     in a red box, ا و ي), its number value (ⲁ with a red bar = ١), and a
     church / Bible fact when there is a true one (e.g. Alpha and Omega).
  3. *Arabic words:* 1–2 words that start with the letter's sound, each on its
     own screen: drawing → the word spelled in Coptic **letter by letter**
     (pencil Arabic letter under each) → the marker writes the Arabic word (RTL).
  4. *Coptic words:* 2–3 words, each on its own screen: Coptic spelled **letter
     by letter** (pencil Arabic letter under each) → how it sounds in Arabic
     letters → drawing (straight after, so the line ends on the meaning) → Arabic meaning (blue, optional, e.g. آمين needs none).
     A church verse with the words in it can follow on its own screen (`note`).
- **Every Coptic word is spelled letter by letter, always.** Whenever a word is
  written in Coptic (an Arabic word in Coptic letters or a Coptic word), the
  pen first writes the **whole word** in Coptic (taught letter in red), then the
  narrator names each letter and its sound, and the pencil writes that letter's
  Arabic sound under it as it's said (user's choice, Iota video): «إِي بيقول إِ!... وبيتا بيقول بْ... ورو بيقول رْ... وألفا بيقول آ...
  إِبْرَة!». The taught letter gets the emphasis ([emphasized] [excited]) and is
  red; the others are quicker ([slowly] is fine). Letter names and sounds come
  from `letters.json`; a digraph is one part said together (ⲟⲩ: «وأو مع إبسيلون
  بيقولوا و»). In the spec: `spell` + `sounds` on every word and `screens: true`
  on every section (Arabic word: its own `spellSay` line; Coptic word: the
  spelling is its `say`). Spelling is long, so keep the word count low
  (1 Arabic + 2–3 Coptic, ~6–8 s per word) to stay near 100–125 s.
  5. A short empty pause, then the recap: zoom out over the whole board, red
     circle round the letter. Another pause, then the end card
     "تابعونا للحرف الجاي!" + logo.
- **Look:** neutral teacher whiteboard, no characters. Black ink, red for the
  taught letter / underlines / boxes / the recap circle, blue for labels,
  titles and meanings. A floating marker, never a hand, and only on screen
  while it writes or draws (it fades out while the narrator talks without
  writing). App fonts: Baloo Bhaijaan 2 (Arabic), Avva Shenouda (Coptic, typed
  with Latin keys — table below); Baloo 2 only for symbols like ≈ or when a
  fact compares with a Latin letter.
- **Safe area:** every word between y 150 and 1540 on every panel, the recap
  zoom-out included (the facts panel shrinks its rows to fit).
- **Board:** 2×2 panels (letter, facts, Arabic words, Coptic words) + end panel
  under them; the camera pans panel to panel (whoosh), zooms out for the recap.
- **Drawings:** Fluent Emoji ids. The pen traces the black high-contrast
  outline, then the same emoji fills in **in colour** (Fluent Emoji Flat). Both
  MIT, installed in `social/whiteboard` (`npm install` there once).
  Never leave drawings black: the user wants them colourful. Find names with
  `node -e "console.log(Object.keys(require('./social/whiteboard/node_modules/@iconify-json/fluent-emoji-flat/icons.json').icons).filter(k=>k.includes('lion')))"`.
- **Audio:** narrator only (no subtitles), **no pen / marker sound** (the user
  removed it: `MARKER_VOLUME` in `tools/build.mjs` is 0, so no `wb_marker`
  clips are added), a soft pop when each word row finishes, whoosh on pans,
  sparkle on the recap circle, quiet music (`map_theme`).
- **Narration: text only, the user provides the audio.** Claude writes the
  narration text with performance tags and never generates, calls or pays for
  any voice (no ElevenLabs API, no TTS). The user records it in the tool of
  their choice (Alpha: ElevenLabs Eleven v3, voice "Haytham - Dramatic, Warm
  and Friendly") and drops the file in; see step 3. Lively, never monotone.
- **Script style:** spoken Egyptian (Cairo), warm teacher talking to kids 7–9,
  short sentences. Coptic words are said the church way. Say "Coptic", never
  "Bohairic". Only true facts: check them (letters.json for name/sound/order).

## Spec (`whiteboard.json`)

```jsonc
{
  "lang": "ar", "letter": "alpha",              // id in app/assets/content/letters.json
  "music": {"track": "map_theme", "volume": 0.06},
  "intro": {"say": [l1, l2, l3], "rank": "الحرف رقم ١", "capital": "كبير", "small": "صغير"},
  "facts": [                                    // one per script line
    {"panel": "letter", "say": "...", "rows": [[{"t": "Aa", "s": "cop"}, {"t": "≈", "s": "en"}, {"t": "A a", "s": "en", "c": "blue"}]]},
    {"say": "...", "rows": [[{"t": "حرف متحرك", "s": "ar", "c": "red", "box": true}], ...]},
    {"say": "...", "rows": [[{"t": "a", "s": "cop", "over": true}, {"t": "=", "s": "en"}, {"t": "١", "s": "ar", "c": "red"}]]}
  ],
  "sections": [
    {"group": "ar", "screens": true, "title": "كلمة عربي", "say": "...", "words": [{"word": "أسد", "coptic": "acad",
      "spell": ["a", "c", "a", "d"], "sounds": ["أ", "س", "ا", "د"], "icon": "lion", "say": "أسد!",
      "spellSay": "نكتبها بالقبطي: ألفا بيقول آ!... وسيما بيقول س... وألفا بيقول آ... ودلتا بيقول د... أَسَد!"}]},
    {"group": "cop", "screens": true, "title": "كلمات قبطي", "say": "...", "words": [{"coptic": "am3n",
      "spell": ["a", "m", "3", "n"], "sounds": ["آ", "م", "ي", "ن"], "ar": "آمين", "icon": "folded-hands",
      "say": "ألفا بيقول آ!... ومي بيقول م... وإيتا بيقول ي... وني بيقول ن... آمين!"}],
     "note": {"title": "...", "say": "...", "rows": [[{"t": "...", "s": "cop", "mark": true, "at": "..."}]]}}
  ],
  "recap": {"say": "..."}, "end": {"say": "...", "text": "تابعونا للحرف الجاي!"}
}
```

More options (example: `social/whiteboard/videos/wb-02-ei-ar`):
- **Hand-writing** (a fact on the facts panel): `"hand": {"box": [w, h], "scale": 1, "strokes": [{"d": "M… C…", "at": "نص دايرة", "num": [x, y], "head": "M… L… L…", "dur": 1.4}]}`: each stroke in ink (M/L/C/Q only, box coordinates), its red number at `num`, a red arrowhead `head`.
- **Spelling letter by letter**: a word's `"spell": ["e", "h", "o", "ov"]` (Avva keys, a digraph as one part) writes the whole word at the start of the line, then pencils each letter's sound under it when the narrator names it (at the phrase holding the k-th «بيقول» or «بيتقال»; use one of them per line). An Arabic word can have its own spelling line `spellSay`; on a Coptic word the spelling is part of `say` (the transliteration follows the last «...», the meaning «يعني»).
- **One screen per word**: a section's `"screens": true` gives every word its own panel (and the `note` its own, with an optional `title`); the camera pans to each. Layout: Coptic word spelled big on top, under each letter (in pencil, grey) the Arabic letter of `"sounds": ["إ", "ب", "ر", "ة"]`, the drawing, then the marker writes the Arabic word (RTL) when the narrator says it, then the meaning. More than 4 panels → 3 columns; the recap still shows them all.
- **Section `note`**: `{"say": "...", "rows": [...]}` written under the words (e.g. a church verse with the section's words in it).
- **Row parts**: `"at": "words"` = the pen waits until the narrator says them; `"join": true` = no gap (one Latin word with a red letter, laid left to right); `"mark": true` = the taught letter in red inside a Coptic part. Long rows shrink to fit.

- **Scenes (`"fx": true`, the current standard; example: `wb-06-omega-ar`)**: every fact gets its own
  screen with `"items": [...]`, a free layout in panel px (keep words inside y 150–1540). Each item has `k`,
  `x`, `y`, `size`, a colour `c`, and its cue: `at` = words of the line (+ `nth`, `delay`), or `t` seconds.
  By the pen: `text` (`under`, `box`), `icon`, `stroke`, `drawing`. On their own: anything with `pop` or
  `free`, plus `emoji` (`keys` = motion path), `morph` (shape `from` → `to`), `count` (number counting up),
  `glow`, `rays`, `confetti`, `shake`. Any item: `sfx`/`vol`, `sway`, `pulse`, `off`. A fact can have
  `lead` / `tail` seconds. `extras` adds items to the intro lines, words and end; `note.items` lays out the
  verse; `recap.items` + `dive` zooms out, then into a summary screen. `names` on a Coptic word shows a big
  card of each letter as it's named (never leave half the screen empty during spelling).
- **Line drawings** (`"drawings": {"id": "folder"}`): the pen traces the lines, then the colours spread.
  The folder holds `paths.json`, `line.png`, `color.png`; copy and adapt `videos/wb-06-omega-ar/art/make_art.py`.
- `customIcons`: own icons `{size, stroke, body, color}`. `intro.name` overrides the name (hamza).
  Font `gr` = Greek capitals (Comfortaa, OFL, `engine/fonts/`). Music shorter than the video loops by itself.

Every `say` (and `spellSay`, `note.say`) is one script line (without tags), in board order. Row parts are in
reading order: `s` = font (ar / cop / en), `c` = red / blue, `box` = red box,
`over` = red bar over it (a Coptic number).

## Workflow

Ask the user one MCQ at a time (AskUserQuestion) when something is unclear.

1. **Script first, before any implementation:** show the user a table per
   panel: line number, what the narrator says, what the pen writes/draws.
   Include the letter facts, 1–2 Arabic words and 2–3 Coptic words, each with its letter-by-letter spelling line (with
   Coptic spelling, Arabic transliteration, meaning, icon). Ask (MCQ) approve /
   change lines / remove facts; apply changes and confirm the final text.
2. **Spec:** create `social/whiteboard/videos/wb-NN-<letter>-ar/whiteboard.json` (next NN).
3. **Narration text (the user records the audio):** write the whole script as
   **one copy-paste block**, one line per `say`, **full of performance tags**
   in square brackets ([excited], [gasps], [whispers], [curious], [playfully],
   [chuckles], [laughs], [proudly], [softly], [amazed], [storytelling],
   [reverent], [short pause], [dramatic pause]...; several per line, so it
   never sounds monotone) and `[long pause]` at the end of every line (the gap
   that lets split.py cut it). Vowel marks on tricky Coptic words
   (أنْجِيلوس). Save it in `social/whiteboard/videos/<folder>/script.md`, give
   it to the user, and **stop**: do not generate any audio. When the user
   gives the recording, save it as `voice/full.mp3` and run
   `tools/.venv/bin/python social/whiteboard/tools/split.py <folder>` (repo
   root): it transcribes with Whisper, matches each `say` and cuts in the
   pauses → `voice/take.mp3` + `take.json`. Check the printed spans line up.
   The `say` strings in whiteboard.json are the script lines without tags.
   If the user re-records a few lines in a second file, patch them in first:
   `tools/.venv/bin/python social/whiteboard/tools/patch.py <folder> <piece.mp3> <first> <last>`
   (line numbers as split.py prints them; the first full take is kept as `voice/full.orig.mp3`), then run split.py.
   Lines that aren't next to each other: `… patch.py <folder> <piece.mp3> 12,14 --on-current`
   (`--on-current` keeps earlier patches). split.py also levels the voice into `take.mp3`:
   whispers and soft phrases are lifted to the normal speaking level (up to +12 dB, peaks limited).
4. **Build and preview (HyperFrames):**
   ```bash
   node social/whiteboard/tools/build.mjs <folder>     # -> social/whiteboard/projects/<folder>/ + timing.json
   tools/.venv/bin/python social/whiteboard/tools/render.py social/whiteboard/projects/<folder> social/whiteboard/out/<folder>/draft.mp4
   ```
   Check frames (`npx hyperframes snapshot --at …` in the project, or a contact
   sheet from the MP4) for clipped text, overlaps and empty panels, check no
   frame flashes (a frame that differs from both neighbours while they match
   each other), and run `npx hyperframes check` in the project. Never
   hand-edit the generated project: change the spec or the engine and rebuild.
   Pacing knobs in `engine/board.js`: `PAD`, `GAP`, `PAUSE`, text/icon durations.
5. **Release** (when the user approves). First design the thumbnail:
   `social/whiteboard/videos/<folder>/cover.json`, rendered with
   `cd social/remotion && npm run cover -- <folder>` (rules and format in the
   `social-media` skill, "Thumbnails"; no characters, the letter is the hero).
   Example: `wb-04-eta-ar`. Then:
   ```bash
   tools/.venv/bin/python social/whiteboard/tools/release.py <folder> [--story-beats 0-4] [--speed 1.5]
   ```
   → `social/whiteboard/out/<folder>/`: `video.mp4` (full quality: CRF 12 slow,
   AAC 320k), `thumbnail.jpg` (the designed cover, never a frame), `story.mp4` (the hook, fast and packed: the first beats, by
   default the letter panel and its sound (`say` lines 0–4), with every silence
   cut (only the voice, the pen drawing and camera moves are kept) and played
   at 1.5× with the voice's pitch kept; Alpha: 27 s of video → 15 s story).
   `--story-only` re-makes just the story. Then write `post.md` there, in the `social-media`
   skill's "Caption voice" (energetic, never a lesson summary): a short
   **TikTok** caption (hook, one surprise about the letter, one ask, ~10
   hashtags) and a slightly longer **Instagram** caption (hook, the surprise,
   2–3 words from the video as quick `عربي ← قبطي` lines, one ask, ~13 hashtags), both
   in Egyptian Arabic with Coptic letters, plus a story note (link sticker,
   «الفيديو كامل على البروفايل 👆»).
6. **Upload to Drive** (automatic, right after `post.md` is written, no need to ask):
   ```bash
   python3 social/tools/upload_letter.py <NN-letter> handwriting
   ```
   → copies `video.mp4`, `thumbnail.jpg`, `story.mp4` and `post.md` (never
   `draft.mp4`) to `gdrive:Letters/<NN-letter>/handwriting/` with rclone (Drive has one folder
   per letter; a new letter needs its line in `social/letters.json` first).
   Re-run it after any change to the release set (e.g. `--story-only`, edited
   `post.md`); unchanged files are skipped. Then send the user the files and say
   they're on Drive.
7. **Delete the trials** (automatic, after the upload succeeds, no need to ask):
   `python3 social/tools/clean_trials.py <folder>` lists them; check the list,
   then run it again with `--yes`. Only the exported set stays (plus the script,
   voice and other sources, so it can be edited and exported again). It refuses
   if the exported set is incomplete. Also delete your own test renders in the
   scratchpad, and tell the user what was deleted.

## Rendering on this Mac

There is no full ffmpeg here. `tools/render.py` renders a PNG sequence with
HyperFrames (`npx hyperframes render --format png-sequence`, audio tags
removed), mixes every `<audio>` itself with numpy and encodes with the ffmpeg
bundled in `social/remotion/node_modules` (no filters needed). For
`npx hyperframes check` / `preview` / `snapshot`, put the wrappers it writes to
`$TMPDIR/ffwrap` on PATH. If the user installs ffmpeg (`brew install ffmpeg`),
`npx hyperframes render` works directly.

The user often checks drafts on a phone: send a light one with
`render.py <project> <out>/draft-360.mp4 --preview` (360×640, ~5 MB) and export
the full quality only once they approve it.

To change only the sound of a rendered video (e.g. a volume in `index.html`),
`render.py <project> <out.mp4> [--hq] --audio-only` re-mixes the audio onto the
existing picture (no frame render; the old file is kept as `*.orig.mp4`), then
`release.py <folder> --story-only` remakes the story and `upload_letter.py <NN-letter> handwriting` replaces them on Drive.

## Avva Shenouda keys (Coptic font)

ⲁ a · ⲃ b · ⲅ j · ⲇ d · ⲉ e · ⲋ 6 · ⲍ z · ⲏ 3 · ⲑ 0 · ⲓ i · ⲕ k · ⲗ l · ⲙ m ·
ⲛ n · ⲝ 7 · ⲟ o · ⲡ p · ⲣ r · ⲥ c · ⲧ t · ⲩ v · ⲫ f · ⲭ x · ⲯ y · ⲱ w ·
ϣ 2 · ϥ 4 · ϧ q · ϩ h · ϫ g · ϭ s · ϯ 5. Capitals: the uppercase key
(digits: ⲋ ^, ⲏ #, ⲑ ), ⲝ &, ϣ @, ϥ $, ϯ %). Source: `app/assets/content/letters.json`.
Examples: ⲁⲙⲏⲛ `am3n`, ⲁⲅⲅⲉⲗⲟⲥ `ajjeloc`, ⲁϧⲧⲁⲃⲟⲩⲧ `aqtabovt`.
