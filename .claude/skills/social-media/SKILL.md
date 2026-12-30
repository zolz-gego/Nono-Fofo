---
name: social-media
description: Make Nono & Fofo TikTok / Instagram videos and photo carousels — portrait motion graphics and B-rolls with the app's characters, colors, fonts, music and SFX, Egyptian Arabic voices from ElevenLabs (v3 with emotion tags), Arabic + English captions and keyword pop-ups, rendered with Remotion. Use for any social post, reel, short, letter carousel, script, voice script, or new social asset, and whenever a new image/sound is added for the social videos.
---

# Nono & Fofo social videos

**Writing:** run everything you write with this skill through the `humanizer`
skill before showing it: scripts, captions, subtitles, post text and replies. It
is written for English, so for Egyptian Arabic look for the same habits (staged
openers, "not X but Y", forced triads, closing morals, sales talk) and fix them
in fresh Egyptian. Never let it change Coptic spellings, tashkeel, voice emotion
tags, or the playful caption voice below. This skill's fixed decisions win.

Everything lives in `social/` (map and asset catalog: `social/README.md`).
Motion is Claude's job (Remotion, in code); voices are made by the user in
ElevenLabs from the script Claude writes.

## The bar: go above and beyond

The user's standing order for everything made with this skill:

> Go above and beyond. Don't give me your usual default work. Surprise me, and
> don't stop until you are proud of it.

- **Start from an idea.** Look at the last few posts (covers, scripts,
  `video.json`) so this one doesn't reuse their joke, opening, layout or camera
  moves. Think of several ideas, drop the ones anyone would think of first, and
  bring the user the one you'd want to watch twice.
- **Give every post one moment worth sending to a friend:** a gag that pays off
  later, a letter hiding in the scenery, a place in Egypt doing something odd,
  an answer from Fofo nobody saw coming. Build the timing, poses, sound and
  camera around it. A carousel gets one too, in its drawings or in the line
  running through the slides.
- **Finish the small things:** what the background is doing, the half second
  before a joke lands, a sound for each thing that moves, the last frame.
- **Before the user sees a draft, go through it yourself:** once muted, as a
  stranger scrolling, and once frame by frame. Find the weakest scene or slide,
  fix it, render again, and repeat until nothing is left that you'd apologise
  for. A clean render only shows that it runs.
- **Surprise inside the rules.** The fixed decisions still hold: the brothers'
  characters, the safe area, the scene lengths and the words the user agreed. If
  a great idea breaks one, make the agreed version and pitch the idea next to
  it. Going further means better, never longer, busier or invented.
- **Hand it over straight:** point out the surprise in one line, and name
  anything you still aren't sure of.

## Craft tools: use them without being asked

Read [craft-tools.md](references/craft-tools.md) at the start of every job. It covers `impeccable`
(look and motion), `earshot` (sound and sync), the `gsap-*` skills (motion with several
parts) and `cinetic-studio` (pace and cuts), and which of their advice to ignore. Its first
table says when to add `motionmaxxing`, `video-short` or `video-explainer`. This skill's
fixed decisions win.

| Step | Use |
|---|---|
| Planning scenes | `impeccable` `animate.md`: a short motion thesis for the main moment |
| Building motion | `useGsap` for moments with several parts |
| Letter video: the taught letter arrives | the `letter3d` prop, once per video ("3D letter" in `craft-tools.md`) |
| A detailed 3D object, cloth, water, or things breaking | Blender ("Blender" in `craft-tools.md`). Decide while planning the scene |
| New sound needed | `earshot make`, after checking the existing sounds |
| Each draft | `impeccable` review on stills. Once the voices are in, the `earshot` sync check too |
| Thumbnail | `impeccable` layout, type and colour guides, then a review at full size and ~150 px |
| Carousel | the same guides before drawing, then a review of every slide in both sizes. No sound, so no `earshot` |
| Each draft, cuts and pace | `cinetic-studio`: `tempo.py` on the draft, `study.py` on the main cuts |
| Export | full `earshot critique` on `video.mp4`, and a last look with `polish.md` |

## Instagram skills (`ig-*`)

The Instagram agent skill pack is installed in `.claude/skills/ig-*`. Use it for
the Instagram side of every post made with this skill:

- **Hook / first line** (the opening line of a script or carousel cover): pick the shape from the 26 formulas in
  `ig-reel/hooks.json` (`ig-reel`).
- **Instagram caption in `post.md`**: write it with `ig-caption` (the first
  ~125 characters are all the feed shows, one ask only) and run
  `python3 .claude/skills/ig-caption/caption.py <file>` on it. On Arabic text only
  the 125-character window, length, link and emoji checks count: it doesn't see
  Arabic hashtags or Arabic asks, so count those by hand.
- **Letter carousels and other photo posts**: check the cover and slide copy
  against `ig-carousel`.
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

- **No new branch.** Social video work stays on whatever branch is checked out;
  don't create a branch for it (this overrides the per-chat branch rule in
  `CLAUDE.md` for social work).
- **Only resources and the skill go in git:** `social/assets/` (with its
  `manifest.json` and the README asset catalog), shared engine/tool changes in
  `social/remotion/` and `social/tools/`, and this skill.
- **Videos never go in git.** `social/videos/` (scripts, `video.json`, voices),
  `social/previews/`, `social/out/` and the logo intro (`social/remotion/src/intro/`,
  `social/tools/synth_intro.py`, `social/tools/stitch_intro.py`, `social/tools/spin_intro.py`) are git-ignored and stay on this machine. Never
  `git add -f` them. Local-only compositions are registered through
  `src/generated/local.ts` (written by `npm run sync` when `src/intro/` exists).
- **Carousel content stays local too:** `social/carousels/` (the word lists) and
  the exported slides in `social/out/carousels/` are git-ignored. Only the
  carousel engine (`Carousel.tsx`, sync, render) and this skill go in git.

## Fixed decisions

- **Format:** portrait 1080×1920, 30 fps, H.264 MP4. Images also portrait.
- **Audience:** kids 7–9. Short, simple, warm words; no sarcasm, nothing scary.
- **Language:** spoken Egyptian Arabic (Cairo), never MSA. On screen: the Arabic
  line (word-by-word highlight) with the English subtitle under it.
- **One line per subtitle.** The Arabic and the English each show on a single
  line, never wrapped. If a line is longer, split it into several subtitles
  with `chunks` (`[{"from": <index of the chunk's first Arabic word>, "en":
  "<that chunk's English>"}]`), breaking at commas. Check every video with
  `cd social/remotion && npm run captions -- <NNN-slug>` (add `--large` for
  `captionSize: "large"`). It measures each subtitle in Chromium with the real
  fonts, suggests Arabic splits for the long ones, and must report "all
  subtitles fit on one line" before a draft goes to the user.
- **Keywords** pop up as cards with an icon, the Arabic word and the English word.
- **Pace:** every scene ≤ 4–5 s. One voice line per scene. Something moves or
  changes at least every ~1.5 s (pose swap, keyword pop, wipe, sticker).
- **Look:** motion graphics on AppColors only (`sunYellow`, `coral`, `mistBlue`,
  `leafGreen`, `deepTeal`, `cream`, `cocoa`…), app fonts (Baloo Bhaijaan 2 /
  Baloo 2 / Avva Shenouda for Coptic). Backgrounds: `rays`, `dots`, `letters`.
- **Voice prompts:** ElevenLabs blocks voices described as children. Voice
  Design prompts describe an adult voice actor doing a bright cartoon voice,
  never an age or "boy/child" (see `social/voices.md`).
- **Talking:** no mouth animation. Characters bob/squash with the voice
  loudness and switch poses on key words.
- **Branding:** drafts start straight in the action; every finished video
  (`npm run release`) opens with the paper-cut spin logo intro (`intro-spin`,
  5 s), added automatically. A `video.json` only sets `"intro"` to use a
  different intro, or `"none"` for a video that must not have one (ask the user
  first). Small logo watermark; end card with the logo sting and
  **تابعونا! / Follow us!**
- **Outro is never cut off:** the end card lasts at least 3 s (the sting plays
  out) and at least 1 s after its voice ends, even if `endCard.duration` is
  shorter. Its logo, text and both brothers stay inside the safe area (clear of
  the TikTok/Reels buttons and caption and of Instagram's 3:4 grid crop), and
  the brothers stop bouncing and stand still for the last 0.6 s. Don't put
  anything on the end card outside `SAFE`.
- **Story world:** stay in character (see the app's story: Nono 9, always
  running, "يلا بينا!"; Fofo 6, curious, "استنى نفكر شوية"; Grandpa's Coptic book,
  letters scattered across Egypt). Say "Coptic", never "Bohairic".
- **The brothers' dynamic (use it in every script with both of them):** Nono is
  impulsive (مندفع): he jumps in first, answers too fast and often gets it
  wrong (wrong letter, wrong word, silly guess). Fofo catches the mistake and
  gives him the right answer in a funny, loving way: a cheeky "لأ يا نونو!",
  a silly comparison, a giggle, a playful tease, then the correct answer said
  clearly so kids learn it. Nono laughs at himself, repeats it right and cheers
  ("يلا بينا!"). Never mean, never makes Nono look stupid. Mistakes are fun
  and fixed. Typical beat: Nono's wrong answer (`wrong` / `surprised` pose,
  gentle `wrong_1` or `mg_slide_down`) → Fofo corrects (`hint` pose, keyword
  pop with the right answer) → Nono gets it (`cheer`, `correct_1`).
- **Safe areas:** keep text inside x 70–930 and y 150–1560 (TikTok/Reels UI).

## Workflow for a new video

1. **Agree the idea** with the user (one question at a time if anything is unclear).
2. **Create** `social/videos/<NNN-slug>/` (next number) with:
   - `script.md`: same layout as `001-nono-hello/script.md`: voice, model,
     then per line: number, file name `lN_<word>.mp3`, scene description,
     "Feeling:" note, the v3 text in a code block (tags per `social/voices.md`),
     and the on-screen Arabic / English / keywords. End with the checklist.
   - `video.json`: the scenes (format in `social/remotion/src/types.ts`).
     Each `line.say` must equal the script text; `estimate` ≈ 0.28 s per Arabic
     word + 0.3 s per tag sound. Poses come from `app/assets/characters/manifest.json`.
   - an empty `voice/` folder.
3. **Draft render** without voices so the user can see the motion:
   `cd social/remotion && npm run render -- <NNN-slug>` and check stills with
   `npm run still -- <NNN-slug> <seconds>` (look at them with Read). The sync step
   warns about missing voices, unknown poses or sfx; fix all but "no voice yet".
4. **Hand the script over:** point the user to `script.md` and ask them to drop the
   MP3s in `voice/`.
5. **When voices arrive:** if the user sends one take with all lines, split it:
   `tools/.venv/bin/python social/tools/split_voice.py <NNN-slug> <take.mp3>`
   (keeps it as `voice/full_take.mp3`, writes `voice/<line id>.wav`). If a line
   has its own long pause (e.g. "... ليه؟"), the auto split fails: find the line
   times from the loudness envelope and pass `--lines 0-2.8,2.9-5.1,...`. Then set
   `words` for long lines and move keyword `at` onto the spoken word using the
   loudness envelope, and re-render. Timing follows the real audio automatically.
   Listen-check by reading durations from the sync/render output; if a line runs
   over ~4.5 s, split it into two scenes or ask for a faster take. If a caption's
   word highlight drifts, add `words` (start second of each Arabic word).
   With `chunks`, `words` also makes each subtitle switch exactly on its first
   word. If pauses between lines are as short as pauses inside them, get the
   word times with mlx-whisper (see the tutorial-video skill, step 5).
   Run `npm run captions -- <NNN-slug>` again after any text change.

## When the user says the video is done

When the user says a video is finished ("done", "it's ready", "ship it",
"export it"), do all of this automatically, without asking:

1. **Design the thumbnail** (`cover.json`, see "Thumbnails" below), render it
   with `npm run cover -- <NNN-slug>` and look at it. Never a frame of the video.
2. **Export:** `cd social/remotion && npm run release -- <NNN-slug>` (it stops if
   there is no `cover.json`). To export an intro on its own: `intro-portrait`,
   `intro-stitch` or `intro-spin`, plus the second to use as its thumbnail
   if it has no `social/videos/intro-…/cover.json`.
   It writes `social/out/release/<NNN-slug>/`:
   - `video.mp4`: high quality for upload (1080×1920, H.264 CRF 12 slow, AAC 320k),
     **opening with the logo intro** (`RELEASE_INTRO` in `remotion/src/theme.ts`).
   - `thumbnail.jpg`: the designed cover.
   Check the result with `npx remotion ffprobe` (size, fps, duration ≈ intro +
   draft length, audio as long as video), and look at three frames: the intro
   start, the first story scene right after it, and the last frame (end card
   complete, brothers standing still, nothing under the right-side buttons or
   the bottom caption).
3. **Write `post.md`** in the same folder with captions for both platforms, in
   the voice of "Caption voice" below:
   - **Instagram (Reels):** a hook line, 2–3 short lines, and **one** ask, first
     in Egyptian Arabic and then the same energy in English (rewritten, not
     translated). Then exactly 5 hashtags.
   - **TikTok:** shorter. One Arabic line plus one English line (TikTok shows
     little before "more"), then 5 hashtags including `#fyp`.
   - Always include `#نونو_وفوفو` and `#NonoAndFofo`. Pick the rest from the video's
     topic, mixing Arabic and English: `#اللغة_القبطية` `#LearnCoptic`
     `#CopticLanguage` `#تعليم_الأطفال` `#KidsLearning` `#قبطي` `#مصر` `#Egypt`
     `#KidsApp` `#EducationalGames` `#تعليم_ممتع`. End with a short list of extra
     hashtags to swap in.
   - Kid-safe. Say "Coptic", never "Bohairic".
     Don't promise downloads, prices or dates unless the user gave them.
4. **Deliver:** send `video.mp4`, `thumbnail.jpg` and `post.md` to the user, and
   paste both captions in the reply so they can copy them. All of it stays local
   (`social/out/` is git-ignored).
5. **Delete the trials** (automatic, once the exported set is checked and delivered, no need to ask):
   `python3 social/tools/clean_trials.py <NNN-slug>` lists them; check the list,
   then run it again with `--yes`. Only the exported set stays (plus the script,
   voice and other sources, so it can be edited and exported again). It refuses
   if the exported set is incomplete. Also delete your own test renders in the
   scratchpad, and tell the user what was deleted.
   A carousel re-renders into its own folder, so it leaves no trials.

## Song videos

Letter songs (lyrics, YuE2 audio, video, upload, deleting the trials) have their
own skill: **`letter-song`**. They live in `social/songs/<name>/`, not in `videos/`.

## Caption voice (every post, all three video skills)

Energetic and playful, like a funny older cousin typing fast, **never formal**.
The user rejected captions that read like a lesson summary or an announcement.

- **Open in the middle of the action:** a shout, a dare, a mistake or a surprise
  ("استنى استنى…", "لأ لأ لأ!", "حد يلحقنا!", "أتحداك…"). Never open with the
  topic or the title ("حرف إيتا — الحرف التامن في الأبجدية", "إزاي تلعب…").
- **Egyptian as it's spoken:** بجد، يلا، أهو، خالص، يا جماعة، وقعت في الفخ. No MSA
  (الأبجدية، يُنطق، تعلّموا معنا، علشان نتعرف على) and no textbook words.
- **Short, uneven lines.** Some are 2–3 words. React to things, don't describe
  them. One joke or tease beats three facts.
- **Talk to one person** (إنت / ابنك), and leave one thing unsaved for the video:
  tease the answer, don't list everything in it.
- **The ask is a game, not an instruction:** "اكتبلي في الكومنتات كلمة فيها الحرف
  ده" or "ابعته لصاحبك اللي هيقع فيها", not "تابعونا للمزيد". One per caption.
- 3–6 emojis that react (😱 😂 🏃), not one decorating the end of every line. No
  ✨ bullet lists. At most one "!" per line, or none of them land.
- Facts stay true and kid-safe: the energy comes from the voice, not from
  invented claims.

| Too formal | Like this |
|---|---|
| حرف إيتا Ⲏⲏ — الحرف التامن في الأبجدية القبطية ✏️ | استنى استنى… ده مش H! 😱 |
| شكله زي H بس بينطق «ي» مش «هـ» | لو قلته «هـ» تبقى وقعت في الفخ 😂 |
| احفظ الفيديو وابعته لحد بيتعلم قبطي | ابعته لصاحبك وشوف هيقع فيها ولا لأ 😏 |

## Thumbnails (every post, all three video skills)

**A designed cover, never a frame of the video.** `Cover.tsx` builds it from the
app's characters, colors, fonts and the social backdrops; one `cover.json` per
post, next to its `video.json` / `tutorial.json` / `whiteboard.json` (format:
`CoverSpec` in `social/remotion/src/types.ts`, positions in px on 1080×1920).

```json
{
  "title": ["الحق", "البالونة!"], "titleSize": 200, "titleY": 300,
  "bg": "skyTop", "rays": "white",
  "letter": {"id": "alpha", "x": 800, "y": 910, "size": 250, "rotate": 6},
  "stickers": [{"emoji": "🎈", "x": 810, "y": 985, "size": 520, "rotate": 6}],
  "cast": [{"who": "fofo", "pose": "surprised", "x": 850, "feet": 1960, "height": 760},
           {"who": "nono", "pose": "jump", "x": 370, "feet": 1740, "height": 1010}],
  "tag": "إزاي تلعبها؟", "tagY": 1490, "tagColor": "coral"
}
```

- **Title:** 2–4 words on two lines, a reaction or a question that makes you
  tap ("إحنا فين يا فوفو؟!", "ده مش حرف H!"), not the name of the video.
- **One idea, one focal point.** Big faces with a big emotion (surprised, jump,
  celebrate, angry, sneaky…), cropped by the bottom edge when that makes them
  bigger. A hand or a head never covers another face or the letter.
- **The taught letter** is huge and readable. Story videos: `backdrop` with the
  episode's place and its guest character. Tutorials: the game's own object
  (balloon, fish, chalk) with the letter on it. Whiteboard letters: no
  characters, the letter itself (`both: true`) with reaction emojis.
- **Change the colors from post to post** (`bg` + `rays`) so the grid isn't all
  one color: coral+sunYellow, skyTop+white, leafGreen+sunYellow, deepTeal+mistBlue.
- **Instagram's grid shows only y 240–1680:** title, letter, faces and tag stay
  inside it (`titleY` ≥ 300, or 325 when
  the first line starts with a tall letter like أ; `tagY` ≤ 1500).
- `cd social/remotion && npm run cover -- <folder>` → `social/out/covers/<folder>.jpg`.
  Look at it full size and at ~150 px wide (it must still read), and fix it
  before showing the user. `npm run cover -- <folder> --release` replaces only
  `thumbnail.jpg` of a finished release.

## Letter carousels (posted after each letter video)

A photo carousel for Instagram and TikTok that follows a letter's video. Same
look as the videos (AppColors, app fonts, Coptic in Avva keys), no characters.

**Always two exports of the same slides:** `instagram/` at 1080×1350 (4:5, posts
without any cropping) and `tiktok/` at 1080×1920 (9:16, text inside `SAFE`). Never
deliver only one, and check both: the Instagram one is laid out again, not cropped.

**Slides:**
1. **The letter:** "حرف اي · The letter Ei", capital and small tiles
   (كبير / Capital, صغير / Small), the name in Arabic and English, and
   "بينطق ي · says "e"".
2. **9 word slides**, in this order: 3 Arabic words, 3 English words, 3 Coptic
   words. Each one has the logo, a title with the small letter and its sound
   ("ⲉ بينطق ي · says "e""), a card with the word, and the word's emoji under the
   card, bottom middle. The taught letter is bigger and coral inside the word.
   No slide counter. Every slide but the last has a "اسحب · Swipe" hint.
   - **Arabic word** written in Coptic letters: Coptic / Arabic word / English meaning.
   - **English word** written in Coptic letters: Coptic / English word / Arabic meaning.
   - **Coptic word** (real Coptic), 4 lines: Coptic / sound in Arabic letters /
     sound in English letters / meaning (Arabic · English).

**Illustrated version (first made for omega):** give each word a `"scene"` and
the slide becomes a full picture drawn in code where the taught letter *is*
something from the word (ship's captain, bulb filament, raised arms), with the
word card under it, a tag for the kind of word and one line running through all
the slides. Pictures live in `SCENES` / `COVERS` in
`remotion/src/components/CarouselScenes.tsx` (a cover is keyed by the letter id
and shows the json's `"hook"`). A new letter needs its own scenes, drawn from its
real glyph: the same coral letter, whole and easy to spot, in every picture
(no letter bent into animal parts; people are clearly kids: a girl, a boy, a
Black boy). Words without a `scene` keep the emoji layout.

**Workflow (one question at a time):**
1. **Agree the 9 words first.** Read the letter's video (`script.md` keywords)
   and leave out every word it already shows. Propose 3 Arabic and 3 English
   words (kid-friendly, starting with the letter's **exact** sound, e.g. Ei is the
   short "e" of *egg*; a long "ee" word like *eagle* belongs to Eta), and about
   10 real Coptic words with their sounds and meanings so the user picks 3.
   Flag any spelling or reading you aren't sure of.
2. **Write `social/carousels/<letter id>.json`** (the letter id from
   `app/assets/content/letters.json`; the keys, name and sound come from there,
   `"sound"` overrides it). Coptic is typed in Avva keys (see `letters.json`:
   ⲏ `3`, ⲑ `0`, ϣ `2`, ϥ `4`, ϧ `q`, ϩ `h`, ϫ `g`, ϭ `s`, ϯ `5`, ⲩ `v`, ⲱ `w`…):
   ```json
   {
     "letter": "ei",
     "video": "004-running-letter",
     "words": [
       {"group": "ar", "coptic": "enta", "word": "إنتَ", "meaning": "You", "emoji": "🫵"},
       {"group": "en", "coptic": "elefant", "word": "elephant", "meaning": "فيل", "emoji": "🐘"},
       {"group": "cop", "coptic": "ekkl3cia", "ar": "إكليسيا", "en": "Eklisia", "meaning": {"ar": "كنيسة", "en": "Church"}, "emoji": "⛪"}
     ]
   }
   ```
3. **Sample first:** put just 2 words in (one Arabic, one Coptic), render, show
   the user, then add all 9 once they approve.
4. **Render / export:** `cd social/remotion && npm run carousel -- <letter id>`
   writes lossless PNGs to `social/out/carousels/<letter id>/instagram/01.png … 10.png`
   and `…/tiktok/01.png … 10.png` (compositions `c<letter id>-ig` and `c<letter id>`,
   one frame per slide). Look at every slide of both sets
   (shrink copies with `sips -Z 500` into the scratchpad and Read them), then
   send them all to the user. Never commit them.
5. **Caption:** write `social/carousels/<letter id>.post.md` (not in the out
   folder, rendering wipes it): Instagram + TikTok in the "Caption voice", built
   on the carousel's own words, with one word's meaning left as the tease. Slide 1
   is the thumbnail (a carousel has no separate cover).
6. **When the user approves it, finish without asking again:**
   - add the letter to `social/letters.json` (leave out parts that don't exist yet);
   - **push straight to `dev`**, no branch or PR (this overrides `CLAUDE.md` for
     carousels): only the shared files this carousel changed (engine, tools,
     `letters.json`, README, this skill), never the slides or word lists. The
     checkout often holds unrelated work, so commit from a temporary worktree of
     `origin/dev`, check the diff there, `git push origin HEAD:dev`, remove it;
   - **upload to Drive:** `python3 social/tools/upload_letter.py <NN-letter> carousel`,
     then list the folder to check it (see "Drive: one folder per letter").

## Drive: one folder per letter

On Google Drive the posts are grouped by letter, never by video type:
`Letters/<NN-letter>/` (`01-alpha`, `02-ei`…, in release order) holds
- `video/`: the story video (`video.mp4`, `thumbnail.jpg`, `post.md`)
- `carousel/`: `instagram/` and `tiktok/`, each with `01-thumbnail.png`, `02.png` … `10.png`, plus one `post.md`
  (letters before omega have only the 9:16 slides, directly in `carousel/`)
- `handwriting/`: the whiteboard video (`video.mp4`, `thumbnail.jpg`, `story.mp4`, `post.md`)

`social/letters.json` maps each letter to its three local folders; add a line for
a new letter. Upload with
`python3 social/tools/upload_letter.py <NN-letter> [video|carousel|handwriting]`
(parts that aren't ready are skipped). Posts that aren't about a letter stay
outside: the logo intro in `Videos/`, website tutorials in `Tutorials/`.

## Adding resources (always keep the catalog up to date)

Whenever a new resource is created or added for the social videos, put it in
`social/assets/` and register it in **both** places in the same change:
`social/assets/manifest.json` and the **Asset catalog** in `social/README.md`.

- **Sound effect:** add an `@sfx("mg_…", "description", vol)` entry in
  `social/tools/synth_social_sfx.py` (reuse `tools/audio/dsp.py` parts), run
  `tools/.venv/bin/python social/tools/synth_social_sfx.py mg_…` (it rewrites the
  `sfx` section of the manifest), then add the README row. Prefer an existing
  app or social SFX first; add new ones when a moment really needs it.
- **Image / illustration / background:** save it portrait-friendly (PNG with
  transparency for cut-outs) as `social/assets/images/<kebab-name>.png`, add an
  `images` entry to the manifest (`file`, `desc`, `width`, `height`, `source`),
  and a README row. Use it in Remotion with `staticFile('social/images/<file>')`.
- **3D object from Blender:** its script goes in `social/tools/blender/props/`. A still
  goes in `images/` like any picture, a transparent clip in `social/assets/clips/` and a GLB
  in `social/assets/models/`. Add each to the manifest (`images`, `clips` or `models`) and
  the README, with the script as its source.
- **Icon for keyword cards:** Font Awesome only; add it to
  `social/remotion/src/icons.ts` and to the README icon list.
- **Voice / character / music / app SFX / colors / fonts:** these belong to the
  app. Add them in the app (its own pipeline, `design/` prompts and manifests);
  `npm run sync` picks them up for the videos automatically. Never copy app
  assets into `social/assets`.
- New reusable motion (a sticker, a transition, a new background pattern) goes
  in `social/remotion/src/components/` and gets a line in the README. Story
  props (golden book, Egypt map, letter card, slots, speed lines, shake, arrow,
  running letter, little statues, dizzy stars, panting, letter ≈ Latin
  comparison, confetti) already exist in `Props.tsx`: use them through `props`
  in `video.json`.
- **Guest characters** (e.g. Ramses): cut-out PNG poses in `social/assets/images/`,
  registered under `characters` in `social/assets/manifest.json`, a voice in
  `social/voices.md`, and a row in the README catalog. Missing poses render as a
  placeholder so drafts work before the art arrives. Image prompts for a video go
  in its folder (`images.md`), in the brothers' style.

## Remotion notes

- Compositions are generated from `social/videos/*`: id `v<folder>`.
- `scripts/sync-assets.mjs` copies app + social assets into `remotion/public/`
  and writes `src/generated/data.ts` (colors, poses, sfx, music, videos). Both
  are git-ignored; never edit them.
- Automatic sounds: wipe (`mg_scene_swipe`), entrance (`mg_whoosh_in` /
  `mg_boing` for `pop`), pose swap (`mg_pose_swap`), keyword (`mg_keyword_pop`/`_2`),
  end card (`mg_logo_sting`). Extra sounds: `sfx` in the scene, any app or
  social id. Music: an app track id, low and ducked under voices.
- Rendered files go to `social/out/` (git-ignored); finished posts go to
  `social/out/release/<NNN-slug>/`. Pin exact npm versions.
