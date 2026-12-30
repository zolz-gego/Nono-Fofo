# Nono & Fofo · Social media (TikTok & Instagram)

Portrait motion-graphics videos (1080×1920, 30 fps) for kids 7–9: Egyptian
Arabic voices, Arabic + English captions, keyword pop-ups, scenes of 4–5 s max.
Motion is built in code with [Remotion](https://www.remotion.dev); voices come
from ElevenLabs (Eleven v3). The workflow lives in the `social-media` skill
(`.claude/skills/social-media/SKILL.md`).

## Folder map

| Path | What |
|---|---|
| `videos/<NNN-slug>/script.md` | *(local only)* The ElevenLabs script: line files, v3 text with emotion tags, captions |
| `videos/<NNN-slug>/video.json` | The scene list Remotion renders (format: `remotion/src/types.ts`) |
| `<any post folder>/cover.json` | *(local only)* The designed thumbnail, for videos, tutorials and whiteboard letters (`CoverSpec` in `remotion/src/types.ts`, drawn by `components/Cover.tsx`) |
| `videos/<NNN-slug>/voice/` | The voice MP3s from ElevenLabs, named after each line id |
| `voices.md` | Nono's and Fofo's ElevenLabs voice prompts + v3 writing rules |
| `assets/` | **Social-only** resources (catalogued below and in `assets/manifest.json`) |
| `tools/split_voice.py` | Splits one ElevenLabs take into the per-line voice files |
| `tools/clean_trials.py` | Deletes a finished post's drafts, test renders and takes, keeping the exported set (`<folder>`, then `--yes`) |
| `songs/` | *(local)* Letter songs, one folder each: song, lyrics, video, thumbnail, captions (skill: `letter-song`) |
| `tutorials/<NN-game>/` | *(local only)* Website how-to-play videos: `tutorial.json` (flow + voice lines), `script.md`, `voice/`, `recording/` (phone frames + step times); see the `tutorial-video` skill |
| `tools/tutorial/find_letters.py` | Reads the Coptic letters on cream badges in a game screenshot (used by the tutorial recorder's game players) |
| `tools/tutorial/upload.py` | Uploads a released tutorial (`out/release/<NN-game>/`) to Google Drive `Tutorials/<NN-game>/` with rclone |
| `letters.json` | Which story video, carousel and whiteboard video belong to each letter (add a line for every new letter) |
| `tools/upload_letter.py` | Uploads a letter's posts to Google Drive `Letters/<NN-letter>/{video,carousel,handwriting}/`, each with its thumbnail and caption (rclone) |
| `remotion/src/components/CarouselScenes.tsx` | Full-slide pictures for letter carousels (`scene` on a word), the illustrated cover and the line that joins the slides |
| `whiteboard/` | Whiteboard letter videos (HyperFrames): engine, tools, and the local letter specs / projects / exports; see `whiteboard/README.md` |
| `tools/synth_social_sfx.py` | Synthesizes the social sound effects into `assets/sfx/` |
| `tools/make_faces.py` | Makes the mouth shapes and eyelids in `assets/faces/` from each pose's own face (run it again after adding a pose) |
| `tools/make_glyphs3d.py` | Saves the joined Arabic letter shapes for the 3D words in `remotion/src/components/arabic3d.json` (run it with `tools/.venv/bin/python` from the repo root) |
| `tools/blender/` | Blender kit for 3D objects: `kit.py` (app colours, light, loops, saving) and one script per object in `props/`. Makes a cut-out picture, a transparent clip or a GLB model. How to use it: "Blender" in the skill's `references/craft-tools.md` |
| `tools/split_backdrop.py` | Cuts a backdrop into sky and town for scenes with `depth` |
| `tools/clean_feet.py` | Removes a pale floor disc from a pose, into `assets/images/clean/` |
| `tools/synth_intro.py` | *(local only)* Logo intro: cuts the logo into blocks and composes its score |
| `tools/stitch_intro.py` | *(local only)* Stitch intro: logo line-art frames and its score |
| `tools/spin_intro.py` | *(local only)* Paper-cut spin intro: composes its score |
| `remotion/` | The Remotion project (components, timing, render scripts) |
| `previews/` | *(local only)* One still per video |
| `out/` | Rendered MP4s and stills (git-ignored) |

## Where resources come from

- **From the app (never copied by hand, never edited here):** characters
  (`app/assets/characters`), colors (`AppColors` in `app_colors.dart`), fonts
  (Baloo Bhaijaan 2, Baloo 2, Avva Shenouda), music, SFX and the logo.
  `npm run sync` copies them into `remotion/public/` and reads the colors, so
  anything new added to the app is available to the videos automatically.
- **Social-only:** anything the videos need that the app doesn't goes in
  `assets/` and gets a row in the catalog below **and** an entry in
  `assets/manifest.json`.

## Commands

Run inside `social/remotion` (first time: `npm install`).

```bash
npm run studio                          # live preview / scrub in the browser
npm run still -- 001-nono-hello 2.5     # one frame -> out/001-nono-hello@2.5s.jpg
npm run render -- 001-nono-hello        # full video -> out/001-nono-hello.mp4
npm run cover -- 010-aswan-o           # the designed thumbnail (cover.json) -> out/covers/010-aswan-o.jpg (--release: into the release folder)
npm run release -- 001-nono-hello       # finished post -> out/release/001-nono-hello/ (HQ video.mp4 + thumbnail.jpg)
npm run intro                           # logo intro -> out/intro-landscape.mp4 + out/intro-portrait.mp4
npm run still -- intro-portrait 12.5    # one intro frame
tools/.venv/bin/python social/tools/synth_intro.py        # (from repo root) rebuild intro layout + score
tools/.venv/bin/python social/tools/stitch_intro.py       # (from repo root) rebuild the stitch intro art + score (--music: score only)
npm run still -- intro-stitch 3.2       # one frame of the stitch intro
npm run render -- intro-spin            # paper-cut spin intro -> out/intro-spin.mp4
tools/.venv/bin/python social/tools/synth_social_sfx.py   # (from repo root) rebuild social SFX
npm run record -- 01-fishing            # website tutorial: record the live site as a phone -> tutorials/01-fishing/recording/
npm run render -- 01-fishing            # a tutorial folder works with still / render / release too (composition t01-fishing)
```

## Asset catalog (social-only)

### Sound effects (`assets/sfx/`, made by `tools/synth_social_sfx.py`; *ElevenLabs* ones are generated, prompts in their video's `sounds.md`)

| id | Sound | Used for |
|---|---|---|
| `mg_whoosh_in` | Airy whoosh up | Character flies in (automatic) |
| `mg_whoosh_out` | Whoosh down | Something flies out |
| `mg_scene_swipe` | Swish + tick | Scene wipe (automatic) |
| `mg_keyword_pop` | Pop + ding | Keyword card (automatic, 1st/3rd…) |
| `mg_keyword_pop_2` | Pop + chime | Keyword card (automatic, 2nd/4th…) |
| `mg_word_tick` | Tiny tick | Caption word highlight (optional) |
| `mg_boing` | Cartoon boing | Bounce / "pop" entrance (automatic) |
| `mg_pose_swap` | Quick "fwip" | Pose change (automatic) |
| `mg_slide_up` / `mg_slide_down` | Slide whistle | Rising / dropping things |
| `mg_vortex` | Spinning wind that rises, wobbly whistle, sparkles | The magic swirl (دوامة) opening / pulling the brothers in (010) |
| `mg_fly_buzz` | Thin wobbling buzz that comes closer and leaves | A fly flying around (011) |
| `mg_elephant` | Small friendly two-note trumpet | An elephant lifts its trunk (011) |
| `mg_logo_sting` | Darbuka + qanun run + sparkles | End card (automatic) |
| `mg_sparkle` | Magic shimmer | Stars, shining letters |
| `mg_ta_da` | Marimba + bell reveal | Big moment / catchphrase |
| `mg_boom` | Big soft thump + papery crash + shimmer | Crash / BOOM (Nono into the book) |
| `mg_skid` | Squeaky sneaker slide | Character skids to a stop |
| `mg_pant` | Breathy hah-huh panting | A character out of breath |
| `mg_siren` | Friendly two-tone wee-woo siren | Alarm opening (teasers) |
| `mg_slam` | Punchy thump + clap + tiny shimmer | A big title slams in |
| `mg_rattle` | Wooden box rattling | The secret box shakes |
| `mg_metal_clang` | Sandy thump + bright metal ring | A foot lands on something metal under the sand (009) |
| `mg_hooves` | Clip-clop hoof beats | A horse trots in (009) |
| `mg_gulp` | Three glugs + splash | Gulping a glass of water (009) |
| `mg_ball_kick` | Leathery thump with a slap | A football being kicked (011) |
| `mg_ball_hit` | Hollow rubbery 'tonk' + two small bounces | A football bonking someone (011) |
| `mg_letter_slip` | Five rising bubbly plinks | Small letters slipping out of a word (011) |
| `mg_night_falls` | Low swell, falling shimmer, lamps coming on one by one | Day turning into night (011) |
| `mg_firework` | Climbing whistle, soft boom at 0.55 s, crackle | Each `firework` prop (start both together) |
| `mg_sail` | Heavy cloth whoosh with two flaps | The `sail` transition (011) |
| `mg_party_drums` | Frame drum, claps and jingles, 90 BPM, 16 s, starts on the beat | Street party over `place_nile`, which has the same tempo (011) |
| `wb_marker` | 8 s loop of felt-tip marker strokes | Whiteboard letter videos: plays only while the pen writes |
| `tut_tap` | Soft click + bubbly pop | Tutorials: the finger taps a button |
| `tut_type` | Tiny keyboard tick | Tutorials: each typed letter |
| `tut_zoom_in` | Short soft rising whoosh | Tutorials: camera zooms in on a narrated step |
| `tut_zoom_out` | Short soft falling whoosh | Tutorials: camera zooms back out |
| `tut_highlight` | Tiny glassy shimmer | Tutorials: the highlight ring appears |
| `mg_stone_wake` | Stone grinding + crumbling + shimmer *(ElevenLabs)* | Statues come alive |
| `mg_stone_eyes` | Gritty stone scrape + squeak *(ElevenLabs)* | A statue's eyes slide sideways |
| `mg_stone_tiptoe` | Little stone feet tiptoeing on marble *(ElevenLabs)* | Small statues sneaking around |
| `mg_stone_run` | Clattering stone footsteps + whoosh *(ElevenLabs)* | Statues running past |

### Music (`assets/music/`)

| id | Track | Used for |
|---|---|---|
| `intro_logo_blocks` | 25.5 s score, 120 BPM, D hijaz: darbuka maqsum, bass, qanun plucks, block landings as a marimba melody, risers, final sting. Made by `tools/synth_intro.py`, cued from `remotion/src/intro/cues.json` | Logo intro |
| `intro_stitch` | 4.5 s score, 120 BPM, D hijaz: needle whoosh, spinning whirr and qanun run, a zip per stitch, marimba while the lines draw, swell into the knot (boom, bell chord, darbuka), fly-out whoosh. Made by `tools/stitch_intro.py`, cued from `remotion/src/intro/stitch.json` | Stitch intro |
| `intro_spin` | 5 s score, 120 BPM, D hijaz: knife slices, paper pop, spinning whirr with darbuka and qanun, slide whistle, three ring landings, logo rise hit with bell chord, typing taps. Made by `tools/spin_intro.py`, cued from `remotion/src/intro/spin.json` | Paper-cut spin intro |
| `intro_street` | 20 s score, 120 BPM, D hijaz: pencil scratches with a climbing qanun, watercolour shimmer, maqsum darbuka chase with both brothers' footsteps, a marimba run as Nono bursts the letters, boings over the cat, the sun winding up and swooping down into the ring over a qanun run, the overshoot gag (whoosh, skids), turn-round pops and bulb ding, river trickle, book flap, scissor snips as the heads are cropped, match hit with bell chord and the final sting. Made by `tools/street_intro.py`, cued from `remotion/src/intro/street.json` | Street intro |

All 107 app SFX (`correct_1`, `confetti`, `fish_splash_1`, …) can be used by id
too; see `app/assets/audio/manifest.json`.

### Characters (guests, `assets/images/`, registered under `characters` in the manifest)

| who | Poses | Used for |
|---|---|---|
| `ramses` | `idle`, `look`, `talk`, `demand`, `smile` (`ramses-<pose>.png`, cut-out) | Giant living statue of Ramses II (video 004), voice `Ramses` in `voices.md` |
| `sphinx` | `idle`, `grumpy`, `proud`, `talk`, `shock`, `nervous`, `shy`, `smile` (`sphinx-<pose>.png`, cut-out) | The Great Sphinx come to life, old, grumpy and protective (video 008), voice `Sphinx` in `voices.md` |
| `horse` | `idle`, `talk`, `bossy`, `shout`, `smirk`, `impressed`, `smile` (`horse-<pose>.png`, cut-out) | A proud, bossy Giza horse guarding Khufu's treasures (video 009), voice `Horse` in `voices.md` |
| `othmana` | `idle`, `wave`, `talk`, `sneaky`, `secret`, `nervous`, `run`, `shout`, `smile` (`othmana-<pose>.png`, cut-out) | عثمانة, a cheeky Nubian boy from Aswan who pockets the letter Ⲟ (video 010), voice `Othmana` in `voices.md` |
| `banana` | `idle`, `shout`, `quiz`, `smile` (`banana-man-<pose>.png`, cut-out) | The banana seller of the Nubian street, quiz master of the letter Ⲱ (video 011), voice `BananaMan` in `voices.md` |

| `nono` (extra poses) | `chef` (`nono-chef.png`, falls back to `hint`), `sand` (`nono-sand.png`, falls back to `sit`), `shy` (`nono-shy.png`, falls back to `wrong`), `stomp` (`nono-stomp.png`, falls back to `wrong`), `ring` (`nono-ring.png`, falls back to `hint`), `fall` (`nono-fall.png`, falls back to `sit`), `banana` (`nono-banana.png`, falls back to `encourage`), `lookup`, `lift` (both arms up, holding something overhead), `dance` (`nono-<pose>.png`) | Extra Nono poses for the social videos only; the app's own poses stay in the app |
| `fofo` (extra poses) | `angry` (`fofo-angry.png`, falls back to `wrong`), `whisper` (`fofo-whisper.png`, falls back to `hint`), `hush` (`fofo-hush.png`, a kind whisper), `think` (`fofo-think.png`, falls back to `hint`), `shy` (`fofo-shy.png`, falls back to `wave`), `fall` (`fofo-fall.png`, falls back to `sit`), `lookup`, `lift`, `dance`, `kick` (`fofo-<pose>.png`) | Extra Fofo poses for the social videos only (008 to 011) |

An entry for an app character adds poses next to the app's; `fallback` names the pose drawn until the PNG exists.
Use them like the brothers (`"who": "ramses"` in `characters`, `"speaker": "ramses"`
on a line). A pose without its PNG yet is drawn as a sandstone placeholder.

### Images (`assets/images/`)

| id | Image | Used for |
|---|---|---|
| `statue-cat`, `statue-ushabti` | The two little living statues (cut-outs) | `statues` prop (drawn shapes stand in until the PNGs exist) |
| `surprise-cloth` | The big surprise under a golden cloth with a red bow and a "?" tag (cut-out) | Teaser endings (005, 006) |
| `gem-hall` | Grand Egyptian Museum hall, portrait, empty floor in the middle | `backdrop` of the museum scenes (a drawn hall stands in until the PNG exists) |
| `giza-desert` | Giza plateau: dunes, the three pyramids far back, empty sand in front, portrait | `backdrop` of the Sphinx scenes (008; the drawn desert stands in until the PNG exists) |
| `camel-ride` | Nono and Fofo riding a friendly camel with a colorful saddle (cut-out, side view) | `image` prop in the camel scene (008) |
| `camel-ride-tired` | The brothers on the camel, Nono flopped tired, Fofo cross (cut-out) | `image` prop in the kiosk scenes (009) |
| `camel-idle` | The camel on its own, same saddle (cut-out) | `image` prop when the brothers find the camel (009) |
| `khufu-pyramid` | The Great Pyramid of Khufu close up with its dark doorway, portrait | `backdrop` of the pyramid scenes (009) |
| `grandpa-water` | Grandpa's hand holding a glass of water (cut-out) | `image` prop at the book (009) |
| `aswan-nile` | Aswan on the Nile: Philae temple on its island, white feluccas, colourful Nubian domed houses, palms, open ground in front, portrait | `backdrop` of the Aswan scenes (010; the drawn waves stand in until the PNG exists) |
| `nubia-street` | A street of painted Nubian houses, the Nile far away, open sky, empty sand in front, portrait | `backdrop` of the Nubia scenes (011), with `ambient: "sky"` |
| `banana-cart` | Turquoise street cart piled with bananas (cut-out, handles on the right) | `image` prop in the Nubia scenes (011) |
| `nubia-street-sunset`, `nubia-street-night` | The same street at sunset and on a moonlit night, lined up pixel for pixel with `nubia-street` | `tod` steps of the Nubia scenes (011) |
| `nubia-street*-sky`, `nubia-street*-town` | The three streets cut into sky and town, so they move apart when the camera moves. Made by `tools/split_backdrop.py` | scenes with `depth` (011) |
| `fore-pots`, `fore-palm` | Clay pots with bougainvillea, and a palm branch (Gemini) | the `fore` prop (011) |
| `clean/<who>-<pose>` | Copies of poses without the pale floor disc they came with. Made by `tools/clean_feet.py`, used by the videos on their own; the app's files stay as they are | all videos |
| `../faces/` | Mouth shapes and eyelids for each pose, so characters talk with the voice and blink. Made by `tools/make_faces.py` | scenes with `alive: true` (011) |
| `football` | A cartoon football (cut-out) | The `ball` prop and the end card's `ball` |
| `nubian-grandma`, `nubian-girl`, `nubian-clapper`, `nubian-drummer` | Four Nubian villagers celebrating (cut-outs) | `image` props that walk in and dance (011) |

### Icons (keyword cards)

Font Awesome, registered in `remotion/src/icons.ts`: `anchor`, `arrowLeft`,
`arrowRight`, `bolt`, `book`, `cake`, `check`, `church`, `clap`, `compass`, `fish`,
`football`, `gift`, `heart`, `house`, `idea`, `map`, `medal`, `museum`, `paint`, `puzzle`,
`question`, `rocket`, `run`, `sailboat`, `search`, `shield`, `shoes`, `sound`,
`star`, `trophy`, `warning`, `taxi`, `water`, `horse`, `gem`, `sun`, `bus`.

### Scene backgrounds (`pattern`, `remotion/src/components/Scenery.tsx`)

Besides `rays`, `dots` and `letters`, a scene can use a themed moving background:

| pattern | What |
|---|---|
| `cairo` | Cairo skyline: buildings, domes, minarets, Cairo Tower, far pyramids, drifting clouds, birds, twinkling windows |
| `field` | Football pitch with glowing gold lines that draw in, sparkles running along them |
| `doodles` | Crayon drawings that draw themselves (sun, house, star, heart…) + floating puzzle pieces |
| `icons` | Icons from `icons` (e.g. `["idea","star"]`) float up and light up one by one |
| `study` | Grandpa's study: mashrabiya window with light beams, bookshelf, rug, dust in the light |
| `waves` | Sea with moving waves and a felucca sailing by |
| `desert` | Sun, scrolling dunes and a swaying palm |
| `board` | Chalkboard with faint chalk letters being written and chalk dust |
| `grid` | Notebook grid paper with floating numbers |
| `track` | Running track with a cheering crowd and lane marks rushing by |
| `trail` | Footprints appearing one by one across the screen |

### Motion props (`remotion/src/components/Props.tsx`)

Story graphics a scene can add with `props` in `video.json` (times in seconds
from the voice start, like keywords; format in `remotion/src/types.ts`):

| kind | What |
|---|---|
| `book` | Grandpa's golden Coptic book: glows, opens (`openAt`), bursts its letters out (`burstAt`), one letter flies back in (`letterInAt`) |
| `egypt` | Simple Egypt map: the Nile draws in, story places pop up (Alexandria, Pyramids, monastery, village, Nile) and gold letters land all over it |
| `letter` | A big gold Coptic letter: floats down, turns into a pyramid and back (`pyramidAt` / `letterAt`), grows into the letter card (name ribbon + capital and small tiles, `cardAt`), "says" its sound with a sound chip such as "ا = a" (`pulseAt`, `sound`, `soundEn`), flies away (`outAt`) |
| `slots` | Letter counter: a row of empty slots with found letters in gold; can stretch to more slots (`to`, `stretchAt`) with a "فاضل ٩ / 9 left" label |
| `speed` | Speed lines (running) |
| `ball` | Football bounces in from the right and keeps hopping; `path` makes it fly from point to point instead (e.g. onto a head and away), each point can set `size` (near or far), `hop` and `spin`; `hitAt` squashes it. It stops turning when it stops moving |
| `omegas` | Small gold letters slip out of a long "ooo", rise and fade, or fly on `to` a point by `toAt` (`components/FestivalProps.tsx`) |
| `impact` | Comic burst with a `word` (طاخ!) |
| `firework` | A rocket that bursts into the letter `k`, or into a round flower without it |
| `festoon` | Street party ropes with paper flags and twinkling bulbs; `letter` hangs a gold letter from the rope, `wobbleAt` shakes it, `dropAt` lets it go (follow with `drop`); `minis` hangs small letters between the flags, `shineAt` lights up the big one, `beats` makes it pulse (`components/PartyProps.tsx`) |
| `solid: true` | (option of `oo`, `skywords`, `festoon`, `drop` and `letter`) Draws the letters and words in real 3D: solid gold Coptic letters, joined Arabic words that stretch. `drop` can also open its eyes (`eyesAt`), and `festoon` can be pulled up out of the sky (`liftAt`). In `remotion/src/components/Solid.tsx`, three.js, no Blender |
| `fireworks3d` | A whole show in one 3D sky: `bursts` of rockets that open into balls of sparks, or into a thick letter (`k`) that swings round to face us; `z` below 0 is further away. Goes with `mg_firework` in `sfx` |
| `lanterns` | (screen) Three paper lanterns that catch the letter's sound: a hook card at the start, then a small row at the top right. `catches` flies a «و» into each, `nudges` shakes them, `away` lifts the row while a card needs the space |
| `skywords` | (screen) The letter flies up and stays in the middle while the other letters of each word change around it, with the Arabic word stretching on the vowel; ends with all the words in rows |
| `fore` | A blurred thing very close to the camera (`fore-pots`, `fore-palm`), it slides faster than the street when the camera moves |
| `oo` | A word whose long "ooo" grows while it's said (`pre` + ووووو + `post`), the و in coral; `drift` floats it past, `turnAt` flips every و into a gold ⲱ |
| `dim` | Darkens the scene so a card stands out without cutting away; `layer: "screen"` also covers the characters |
| `quiz` | Quiz-show lights: the street dims, two beams settle on `x`, question marks float up |
| `rain` | Gold Coptic letters rain down and bounce off the brothers' heads |
| `shake` | Screen shake (crash) |
| `arrow` | Bouncing "this way" arrow |
| `runner` | A Coptic letter on little legs with eyes, running along `path` keyframes (`hop` arcs it, e.g. bouncing off a head) |
| `statues` | Two little living statues (cat + ushabti images) tiptoeing and searching; `chaseAt` sends them running off, `passAt` runs them across the screen in a line |
| `dizzy` | Stars spinning around a head after a bonk |
| `pant` | Breath puffs + sweat drops (out of breath) |
| `compare` | A Coptic letter tile ≈ a Latin letter tile (Ⲉ ≈ E); stays put on screen while the camera moves, `outAt` hides it |
| `confetti` | Confetti burst |
| `letter3d` | A real 3D Coptic letter (`k`) with its own sounds: drops in, turns, can burst into blocks at `burstAt` and rebuild itself, then opens its eyes (`components/Letter3D.tsx`). How to use it: "3D letter" in the skill's `references/craft-tools.md` |
| `sand` | Sand grains spraying up while someone digs (`until`, `dir`); `burst` = one big puff (sand in the eyes) |
| `sandpile` | A sand pyramid on the ground that grows a step at each `grow` time; `peekAt` shows the top of a gold letter sticking out of the peak, `glowAt` makes it shine, `outAt` pops it out |
| `speech` | Kids-magazine speech bubble fixed on screen (white, bold outline) with a long tail to the speaker's mouth (`tailTo`); use with `captions: false` instead of the subtitle box |
| `banner` | Yellow warning / note banner with a warning icon (Arabic + English), stays put on screen |
| `screen` | An app screenshot (repo `screenshots/<shot>.jpg`, copied by `npm run sync`) in a tablet frame; flies in `from` bottom/top/left/right/zoom/box and out `to` a side at `outAt` (`components/TeaserProps.tsx`) |
| `title` | Big outlined Arabic + English title that stays put on screen: `slam`, `pop` or `stamp` |
| `alarm` | Spinning siren light + pulsing coral edges |
| `box` | Golden "?" treasure box: drops in, rattles (`shakes`), lid peeks or opens wide (`opens`) with light pouring out and slams shut, padlock at `lockAt` |
| `image` | A social image (from `images` in the manifest) springing in, optional glow; `path` + `walk` walks it in, `danceAt` + `beat` makes it dance in time; dashed placeholder until the PNG exists |
| `bubble` | Comic speech bubble (Arabic + English, `tail` towards the speaker); `wrongAt` stamps a red X over it |

`book` also takes `letter` (the Avva key that flies in), `found` (a letter already on the page) and `only` (show just those letters).
Keyword cards can show the word spelled in Coptic: `coptic` (Avva keys) on the keyword. `side` (`left` / `center` / `right`) moves a card off a face. For teaching words, `big` makes a wide card with the Coptic word as the largest
text, `mark` (an Avva key, e.g. `e`) shows that letter bigger and in coral, and `top`
stacks cards. A scene with `"captions": false` hides the subtitle box (the words are on the cards).

**One long shot:** instead of `line`, a scene can have `lines: [{at, line}]` and a
`length` (seconds). Everything then counts from the scene start, keywords leave at
`outAt`, and a character's move with `walk: true` takes little steps, so people can
walk in from outside the picture (011 is built this way, see its `build_video_json.py`).

Characters can also take `size`, `x`, `delay` (late entrance), `moves`
(slide sideways, or down with `toY`: run across, run off, come back, with `flip`) and `jumps`
(hop up and down, e.g. reaching for something high). A pose swap with `fade` dissolves
into the new pose (no hop, no sound).

Scenes can also take:
- `camera`: keyframes (`at` in scene seconds, `x`/`y` offset, `zoom`, `rot`,
  `dur`). The brothers and props move with the camera, the background follows
  with parallax (Cairo skyline, track, icons, study, rays…), captions and
  keyword cards stay put. Use it to pan to a brother, follow a run, or punch in.
- `backdrop`: an image id from the catalog drawn behind the scene; it moves exactly with the camera (the characters stand on its floor).
- `transition`: `wipe` (circle, default), `whip` (fast blurred camera whip)
  `cut` (same shot continues, no wipe or sound), `pushUp`, or `sail` (a felucca sail sweeps across).
- `tod`: the time of day changes inside the scene. Each step names a `backdrop`, how long it takes (`dur`)
  and a `look` (`day` / `sunset` / `night`) that tints the characters; `from: [x, y]` spreads it as a glowing circle from there.
- `dof`: the backdrop goes a little soft when the camera is close.
- `patternAt`: the themed background appears on a word (e.g. the pitch on "الكورة");
  `before` (`{pattern, icons}`) is what shows until then, so the scene is never plain.

A long line can show as several subtitles: `chunks` on the line (`from` = index of the
chunk's first Arabic word, `en` = its English).

The end card can have a voice: `endCard.voice` is a file id in the video's `voice/`
folder (e.g. both brothers saying the sign-off); the card stretches to fit it. `endCard.ball` bounces the football in between the brothers.

## Logo intro

Local only (not in git): `remotion/src/intro/` and `tools/synth_intro.py`. When
present, `npm run sync` registers its compositions (`intro-portrait`,
`intro-landscape`) through `src/generated/local.ts`; its score is the
`intro_logo_blocks` resource above.

**Stitch intro.** `intro-stitch`, 4.5 s, its own clip (not added to the videos):
a golden needle winds five spinning ribbons of thread into the logo's ring, sews
it, the line-art draws itself, the colour blooms in, the knot pulls tight with the
brothers' shout and a "نونو وفوفو / Nono & Fofo" patch, then the logo flies into the
corner where the videos' watermark sits, so a video placed after it carries on.
Render: `npm run render -- intro-stitch`. Timeline: `src/intro/stitch.json`; art +
score: `tools/stitch_intro.py`; files it uses (art frames, the shout voice in
`media/voice/shout.mp3`, script in `src/intro/shout.md`) live in `src/intro/media/`
and are copied to `public/intro/` by `npm run sync`.

**Paper-cut spin intro.** `intro-spin`, 5 s, its own clip: circles are cut into
deep-teal paper, the rings pop out and spin like a gyroscope over a dark hole, the
centre disc tumbles away to show the logo, the rings land flat, the cuts heal, and
the logo rises out of the paper while "نونو وفوفو / Nono & Fofo" types in. Plays the
same shout as the stitch intro when `media/voice/shout.mp3` exists. Timeline:
`src/intro/spin.json`; motion: `src/intro/Spin.tsx`; score: `tools/spin_intro.py`.

**Opening a video with an intro.** Set `"intro": "intro-spin"` (or `intro-stitch`,
`intro-portrait`) in a video's `video.json`: the intro plays first, then the story
starts with its own music. `introVolume` (e.g. `0.4`) turns the intro down to match the story. The intros are listed in `src/intro/Intros.ts` (local
only); without that folder the field is ignored.

**Caption size.** Captions are 62/40 px by default; `"captionSize": "large"` in
`video.json` keeps the bigger 76/50 px captions (video 003 was approved with them).

## Videos

Videos are local only: `videos/`, `previews/` and `out/` are git-ignored. Git holds
the resources (`assets/`), the Remotion engine, the tools and the skill.
