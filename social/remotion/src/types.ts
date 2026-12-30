// The shape of social/videos/<id>/video.json. See social/README.md.

export type ColorName = string; // any key of AppColors (app_colors.dart), e.g. "sunYellow"

export type PoseInfo = {file: string | null; width: number; height: number; head: [number, number]}; // file null = image not made yet (placeholder)

export type Line = {
  oo?: [number, number][]; // long round "ooo" (seconds into the line): the mouth goes round
  id: string; // voice file name without extension: voice/<id>.mp3
  speaker: string; // 'nono' | 'fofo' | 'both' (the brothers together) | a guest from social/assets/manifest.json (e.g. 'ramses')
  say: string; // ElevenLabs v3 text with [tags], pasted as-is
  ar: string; // on-screen Arabic caption (no tags)
  en: string; // English subtitle
  estimate: number; // seconds, used until the voice file exists
  words?: number[]; // optional: start time (s, from voice start) of each Arabic word
  chunks?: {from: number; en: string}[]; // optional: show the line as several subtitles (from = index of the chunk's first Arabic word)
};

export type CharacterSpec = {
  who: string; // 'nono' | 'fofo' | a guest (e.g. 'ramses')
  pose: string;
  at?: 'center' | 'left' | 'right';
  enter?: 'left' | 'right' | 'bottom' | 'top' | 'pop' | 'none'; // top: drops from the sky and lands with a bounce
  flip?: boolean;
  swaps?: {at: number; pose: string; size?: number; fade?: boolean; quiet?: boolean}[]; // seconds from scene start; fade = dissolve into the new pose (no hop, no sound); quiet = a small hop without the sound
  size?: number; // height multiplier (1 = standing height)
  x?: number; // custom x of the feet center (overrides `at`)
  delay?: number; // seconds from scene start before he enters
  // slide sideways: offset in px from his spot, reached at `at` (scene seconds) over `dur`;
  // `flip` sets which way he faces from that moment
  moves?: {at: number; to: number; toY?: number; dur?: number; flip?: boolean; spin?: number; scale?: number; walk?: boolean}[]; // walk: even pace with little steps (walking in from off screen); toY: vertical offset (px, + = down); spin: turns (deg) reached by the end; scale: size reached (0 = vanishes, e.g. sucked into a vortex)
  jumps?: {at: number; until?: number; height?: number; every?: number}[]; // hop up and down (scene seconds), e.g. reaching for something
};

export type Keyword = {
  ar: string;
  en: string;
  icon?: string; // key of ICONS (src/icons.ts)
  emoji?: string; // an emoji in the round badge instead of an icon
  side?: 'left' | 'center' | 'right'; // where the card sits (default: center for one card, alternating for more)
  coptic?: string; // the word spelled in Coptic letters (Avva keys), shown in gold above the Arabic
  mark?: string; // Avva key of the letter to highlight in `coptic` (bigger, coral), e.g. "e"
  big?: boolean; // wide card, Coptic word as the largest text
  top?: number; // y of the card's top (default 235), e.g. to stack big cards
  scale?: number; // shrink (or grow) the card, e.g. 0.8 to stack three big cards
  at: number; // seconds from voice start
  outAt?: number; // shrinks away again (long one-shot scenes)
};

// Motion-graphics props (src/components/Props.tsx). Times are seconds from the
// voice start (like keywords); negative = during the scene lead-in.
export type PropSpec =
  | {kind: 'book'; x?: number; y?: number; size?: number; dropAt?: number; openAt?: number; burstAt?: number; letterInAt?: number; letterFrom?: [number, number]; letter?: string; found?: string; only?: boolean; outAt?: number} // outAt: flies back up; letter: Avva key that flies in (default A); found: letters already on the left page (e.g. "AE"); only: hide the other letters
  | {kind: 'egypt'; at?: number}
  | {
      kind: 'letter';
      solid?: boolean; // 3D letters on the card
      capital: string; // Avva key, e.g. "A"
      small: string; // Avva key, e.g. "a"
      ar: string;
      en: string;
      sound?: string; // Arabic letter for its sound, shown on pulseAt (e.g. "ا")
      soundEn?: string; // e.g. "a"
      start?: 'float' | 'pyramid' | 'card';
      at?: number; // float: drops in
      pyramidAt?: number; // turns into a pyramid (Nono's guess)
      letterAt?: number; // pyramid melts back into the letter
      cardAt?: number; // grows into the letter card
      pulseAt?: number; // the small letter "says" its sound
      soundAt?: number; // the sound chip shows up (defaults to pulseAt)
      outAt?: number; // shrinks away (flies into the book)
    }
  | {kind: 'slots'; total: number; filled: number; to?: number; stretchAt?: number; labels?: {at: number; ar: string; en: string}[]}
  | {kind: 'speed'; at?: number; until?: number}
  | {kind: 'ball'; at: number; x: number; y: number; size?: number; path?: {at: number; x: number; y: number; hop?: number; size?: number; spin?: number}[]; groundFrom?: number; hitAt?: number} // football bounces in from the right; path: flies through these points instead (e.g. onto a head and away)
  // path points: size = far (small) or near (big), spin = turns in the air (deg; default: rolls by distance, still when it stops); groundFrom: from here it has a shadow; hitAt: squashes
  | {kind: 'omegas'; at: number; x: number; y: number; n?: number; dur?: number; k?: string; size?: number; to?: [number, number]; toAt?: number; spread?: number; rise?: number} // small gold letters slip out of a long "ooo": rise and fade, or fly on to `to` by `toAt`
  | {kind: 'impact'; at: number; x: number; y: number; size?: number; word?: string} // comic burst with a word (e.g. طاخ!)
  | {kind: 'firework'; at: number; x: number; y: number; k?: string; size?: number; tint?: string; from?: number} // rocket from y `from`, bursts at (x, y) into the letter k (Avva key) or a round flower
  // street party: paper flags and bulbs on ropes over the street (popping up at `at`); `letter` (Avva key) hangs from the rope, shakes from wobbleAt and is gone at dropAt (then use `drop`)
  | {kind: 'festoon'; at?: number; letter?: string; x?: number; y?: number; size?: number; wobbleAt?: number; dropAt?: number; minis?: string; shineAt?: number; beats?: number[]; hide?: [number, number]; liftAt?: number; solid?: boolean} // beats: the big letter pulses at these times; minis: this letter (Avva key) also hangs between the flags as small ornaments; shineAt: the big letter is a plain ornament until then, then lights up
  | {kind: 'dim'; at: number; outAt?: number; opacity?: number; layer?: 'back' | 'screen'} // darkens the scene: back = behind the characters (default), screen = over them (under the pop-up cards)
  // a word whose long "ooo" grows while it's said: pre + ووووو + post (e.g. ج / ن), behind the characters; drift = px per second; turnAt: each و flips into the Coptic letter turnK (Avva key)
  | {kind: 'oo'; pre: string; post: string; at: number; dur?: number; outAt?: number; x: number; y: number; size?: number; count?: number; drift?: number; rot?: number; turnAt?: number; turnK?: string; solid?: boolean}
  | {kind: 'quiz'; at: number; until?: number; x?: number; y?: number} // quiz-show lights: the street dims, two beams settle on x
  | {kind: 'rain'; at?: number; count?: number} // gold Coptic letters fall and bounce off the brothers' heads
  | {kind: 'shake'; at: number}
  // magic swirl (دوامة) at x,y: opens at `at`, closes at `outAt`; full = fills the whole screen (the tunnel ride)
  | {kind: 'vortex'; at: number; outAt?: number; x?: number; y?: number; size?: number; full?: boolean; to?: {at: number; x: number; y: number; size: number; dur?: number}} // to: a full-screen swirl shrinks and slides to x,y (e.g. up into the sky of the next scene)
  // trip across a cartoon map of Egypt (Giza → down the Nile → Aswan) in a small swirl with the brothers spinning inside;
  // progress goes from `from` to `to` between at and until (voice s); ease in/out at the ends of the trip; intro: the map zooms out
  // from a white flash; zoomAt: the camera dives into the end of the trip
  | {kind: 'travel'; at: number; until: number; from: number; to: number; ease?: 'in' | 'out'; intro?: boolean; zoomAt?: number}
  // a gold Coptic letter (Avva key `k`) moving along a path (world px, voice seconds): hop = arc (it tumbles), the last point is where it rests and glows
  | {kind: 'drop'; k: string; size?: number; outAt?: number; path: {at: number; x: number; y: number; hop?: number}[]; solid?: boolean; eyesAt?: number}
  | {kind: 'arrow'; at: number; x: number; y: number; dir: 'left' | 'right'}
  // a Coptic letter on little legs running along a path (keyframes: reach x,y at `at`); hop = arcs between points
  | {kind: 'runner'; k: string; size?: number; path: {at: number; x: number; y: number; hop?: number}[]}
  // little living statues (cat, jar, bust, ankh) tiptoeing and searching; from `chaseAt` they run off to `chase`
  | {kind: 'statues'; at?: number; y?: number; chaseAt?: number; chase?: 'left' | 'right'; passAt?: number; layer?: 'back' | 'front'} // passAt: run across the screen (towards `chase`) in a line
  // three paper lanterns (screen px) that catch the «و» flying out of long words; `lit`: how many are already full, `hook`: they open with this question
  | {kind: 'lanterns'; hook?: {ar: string; en: string; at: number; until: number}; lit?: number; catches?: {at: number; from: [number, number]}[]; release?: {at: number; to: [number, number]}[]; nudges?: number[]; away?: [number, number]; outAt?: number}
  // the letter `k` flies from `from` (screen px) to the middle of the sky and stays there while the letters around it change; at recapAt the words line up
  | {kind: 'skywords'; at: number; outAt: number; from: [number, number]; fromSize: number; k: string; words: {at: number; dur: number; pre: string; post: string; ar: [string, string]; en: string; obj: string; gap?: number}[]; recapAt: number; y?: number; size?: number; solid?: boolean; fromK?: string}
  | {kind: 'fore'; id: string; x: number; y: number; height: number; flip?: boolean; rot?: number; sway?: number; blur?: number; at?: number; outAt?: number} // something close to the lens: moves faster than the street (scene.depth)
  | {kind: 'dizzy'; at: number; x: number; y: number; until?: number} // stars spinning around a head after a bonk
  | {kind: 'pant'; at: number; x: number; y: number; until?: number; dir?: 'left' | 'right'} // breath puffs + sweat drops (out of breath)
  | {kind: 'compare'; at: number; k: string; latin: string; y?: number; outAt?: number} // Coptic letter ≈ Latin letter (stays put on screen)
  // two Iotas (`iota`, Avva key) slide together, a line joins them into `k` at joinAt; at soundAt a small `sound` grows into a big one
  | {kind: 'twoIotas'; at: number; joinAt: number; soundAt: number; outAt?: number; k?: string; iota?: string; sound?: string; y?: number}
  | {kind: 'confetti'; at: number; count?: number}
  // a real 3D Coptic letter (components/Letter3D.tsx, sounds included): drops in at `at`, turns once at turnAt (default 1.5 s later),
  // bursts into blocks at burstAt and is whole again 1.9 s later (leave out = no burst), opens its eyes at eyesAt (default: right after).
  // x, y = its feet; front / side = AppColors names; eyes: [x, y, radius] in parts of the letter's box, false = none; volume = all its sounds
  | {kind: 'fireworks3d'; bursts: {at: number; x: number; y: number; z?: number; k?: string; size?: number; tint?: string; tint2?: string; from?: number; n?: number}[]; box?: [number, number, number, number]} // a whole show in one 3D sky: rockets that burst into balls of sparks, or into a thick letter k that swings round to face us; z < 0 = further away
  | {kind: 'letter3d'; k: string; at: number; turnAt?: number; burstAt?: number; eyesAt?: number; outAt?: number; x?: number; y?: number; size?: number; front?: string; side?: string; eyes?: [number, number, number] | false; volume?: number; layer?: 'back' | 'front'}
  // kids-magazine speech bubble fixed on screen (white, bold outline) with a long tail down to the speaker's mouth `tailTo` (screen px); use it instead of the subtitle box (captions: false)
  | {kind: 'speech'; ar: string; en?: string; at: number; outAt?: number; x?: number; y?: number; width?: number; height?: number; size?: number; tailTo: [number, number]; tailX?: number} // size: Arabic font px (text wraps inside width) // tailX: where the tail leaves the bubble (default: above tailTo)
  // sand grains spraying up from (x, y) while someone digs; dir = which way they fly; burst = one big puff (sand in the eyes)
  | {kind: 'sand'; at: number; x: number; y: number; until?: number; dir?: 'left' | 'right' | 'up'; burst?: boolean; fall?: boolean} // fall: grains rain down onto (x, y), e.g. a head
  // a sand pyramid built on the ground at x (y = its base); grows in steps at `grow` times; peekAt: the top of a gold letter (`k`) sticks out of the sand, glowAt: it shines from inside, outAt: it pops out
  | {kind: 'sandpile'; x: number; y: number; size?: number; grow?: number[]; peekAt?: number; glowAt?: number; k?: string; outAt?: number}
  | {kind: 'banner'; at: number; ar: string; en: string; y?: number; outAt?: number} // yellow warning / note banner, stays put on screen
  // teaser props (components/TeaserProps.tsx)
  // an app screenshot (repo screenshots/<shot>.jpg) in a tablet frame; flies in from `from`, out to `to` at outAt
  | {kind: 'screen'; shot: string; at: number; outAt?: number; x?: number; y?: number; size?: number; tilt?: number; from?: 'bottom' | 'top' | 'left' | 'right' | 'zoom' | 'box'; to?: 'left' | 'right' | 'up' | 'down'}
  // big outlined title (stays put on screen): slam = drops from huge, pop = springs up, stamp = lands tilted
  | {kind: 'title'; ar: string; en?: string; at: number; outAt?: number; y?: number; size?: number; fill?: string; style?: 'slam' | 'pop' | 'stamp'; rot?: number}
  | {kind: 'alarm'; at: number; until?: number} // spinning siren light + pulsing coral edges
  // golden "?" box: drops in at `at`, rattles at each `shakes` time, lid peeks open (wide = all the way) and snaps shut, padlock at lockAt
  | {kind: 'box'; at?: number; x?: number; y?: number; size?: number; shakes?: number[]; opens?: {at: number; until: number; wide?: boolean}[]; lockAt?: number}
  // comic speech bubble (tail points to the speaker); wrongAt stamps a red X over it
  // a social image (social/assets/manifest.json "images") popping in, e.g. the covered surprise; placeholder until it exists
  // path: walk to each point by its time (voice seconds), smooth; walk: bob and rock while moving; layer back: behind the characters
  | {kind: 'image'; id: string; at: number; outAt?: number; x?: number; y?: number; height?: number; rot?: number; from?: 'pop' | 'bottom' | 'top' | 'none'; glow?: boolean; path?: {at: number; x: number; y?: number; height?: number}[]; walk?: boolean; danceAt?: number; beat?: number; flip?: boolean; layer?: 'back' | 'front'}
  | {kind: 'bubble'; ar: string; en?: string; at: number; outAt?: number; x?: number; y?: number; tail?: 'left' | 'right' | 'upLeft' | 'upRight' | 'none'; wrongAt?: number}; // up*: the tail points up from the top (bubble under the speaker); none: no tail

export type SceneSpec = {
  id: string;
  bg: ColorName;
  bg2?: ColorName; // ray / pattern color (defaults to a lighter tint)
  // rays/dots/letters, or a themed moving scene (components/Scenery.tsx)
  pattern?: 'rays' | 'dots' | 'letters' | 'cairo' | 'field' | 'doodles' | 'icons' | 'study' | 'waves' | 'desert' | 'board' | 'grid' | 'track' | 'trail';
  // time of day in one long shot: the backdrop melts (or spreads as a circle from `from`, world px) into another drawing of the same place, and the light on everyone changes
  tod?: {at: number; dur: number; backdrop: string; look: 'day' | 'sunset' | 'night'; from?: [number, number]}[];
  alive?: boolean; // mouths follow the voice, eyes blink and everyone has a shadow (social/tools/make_faces.py)
  depth?: number; // split backdrops (<id>-sky + <id>-town, social/tools/split_backdrop.py): the sky moves this much of the camera's move (e.g. 0.6)
  dof?: boolean; // the backdrop goes a little soft when the camera is close
  icons?: string[]; // for pattern "icons": keys of ICONS that float and light up
  characters?: CharacterSpec[];
  line?: Line & {voice?: string | null};
  lines?: {at: number; line: Line & {voice?: string | null}}[]; // one long shot: many lines, each starting at `at` (scene seconds). Needs `length`; props and keywords then count from the scene start too
  length?: number; // seconds, for a scene with `lines`
  keywords?: Keyword[];
  sfx?: {id: string; at: number; volume?: number}[]; // extra sounds, seconds from scene start
  hold?: number; // extra seconds after the line
  lead?: number; // seconds before the voice starts in this scene (default: the video's pace.lead)
  props?: PropSpec[];
  captions?: boolean; // false = no subtitle box (e.g. the words are already on pop-up cards)
  ambient?: 'nile' | 'sky'; // sky = just the birds and clouds; living scenery over the backdrop (world px, keeps moving across scenes): nile = birds, drifting clouds, water sparkles, a sailing felucca
  backdrop?: string; // id of a social image (social/assets/manifest.json "images") drawn behind everything, with parallax
  // Camera moves (scene seconds): the world (characters + props) pans/zooms,
  // the background follows with parallax. x/y = camera offset in px.
  camera?: {at: number; x?: number; y?: number; zoom?: number; rot?: number; dur?: number}[];
  patternAt?: number; // the themed background appears at this time (seconds from voice start)
  before?: {pattern: string; icons?: string[]}; // background shown until patternAt
  transition?: 'wipe' | 'whip' | 'cut' | 'pushUp' | 'sail'; // how this scene comes in (default: circle wipe; cut = same shot continues; pushUp = slides up from below and pushes the last scene off the top)
};

export type VideoSpec = {
  id: string; // folder name, filled in by sync
  title: string;
  intro?: string; // intro to open with (e.g. "intro-spin"); npm run release adds RELEASE_INTRO when unset; "none" = no intro
  introVolume?: number; // loudness of the intro (1 = as made), to match the story
  captionSize?: 'normal' | 'large'; // large = the bigger captions videos used before 004 (76/50 px)
  music?: {track: string; volume?: number; swells?: {from: number; until: number; volume: number}[]}; // swells: louder parts, story seconds
  pace?: {lead?: number; tail?: number}; // seconds around each line (defaults in theme.ts)
  scenes: SceneSpec[];
  endCard?: {ball?: boolean; ar: string; en: string; voice?: string | null; duration?: number}; // voice: file id in voice/ (both brothers together)
};

export type Timing = {
  fps: number;
  intro: number; // frames of the intro before the first scene (0 = none)
  scenes: {from: number; duration: number; voiceFrom: number; voiceFrames: number; voices?: {from: number; frames: number}[]}[]; // voices: a scene with `lines`
  endFrom: number;
  total: number;
};

// A carousel posted after a letter's video (social/carousels/<letter>.json).
// Slide 1 is the letter card, then one slide per word.
export type CarouselWord =
  | {group: 'ar'; coptic: string; word: string; meaning: string; emoji?: string; scene?: string; nudge?: number} // an Arabic word in Coptic letters
  | {group: 'en'; coptic: string; word: string; meaning: string; emoji?: string; scene?: string; nudge?: number} // an English word in Coptic letters
  | {group: 'cop'; coptic: string; ar: string; en: string; meaning: {ar: string; en: string}; emoji?: string; scene?: string; nudge?: number}; // a real Coptic word

export type CarouselSpec = {
  id: string; // file name, filled in by sync
  video?: string; // the video it follows (social/videos folder)
  letter: {small: string; capital: string; name: {ar: string; en: string}}; // from the app's letters.json
  sound: {ar: string; en: string}; // from letters.json unless the carousel's json sets it
  hook?: {ar: string; en: string}; // the question on an illustrated cover (COVERS in CarouselScenes.tsx)
  words: CarouselWord[]; // "scene" = a full-slide picture from SCENES instead of the emoji; "nudge" = px to move the reading sideways, off a long Coptic tail
};

// The designed cover (thumbnail) of a post: cover.json in the video's, the
// tutorial's or the whiteboard letter's folder (npm run cover -- <folder>).
// Positions are px on the 1080×1920 canvas.
export type CoverSpec = {
  id: string; // the folder, filled in by render.mjs
  title: string[]; // 1–2 short Arabic lines (the last of two is bigger and yellow)
  titleSize?: number; // default 190
  titleY?: number;
  bg?: string; // AppColors names: background and its rays
  rays?: string;
  focusY?: number; // where the rays start from
  backdrop?: string; // a social image id (aswan-nile…) instead of the rays
  letter?: {id: string; both?: boolean; x?: number; y?: number; size?: number; rotate?: number; color?: string; capital?: string; small?: string}; // keys come from letters.json
  cast?: {who?: string; pose?: string; image?: string; x: number; feet: number; height: number; flip?: boolean; rotate?: number}[]; // back to front
  stickers?: {emoji?: string; icon?: string; text?: string; x: number; y: number; size: number; rotate?: number; color?: string}[];
  tag?: string; // pill under the picture
  tagY?: number;
  tagColor?: string;
};

// The sprite strip of one pose's mouths and eyelids (social/tools/make_faces.py), px in the pose's PNG.
type FaceCells = {x: number; y: number; w: number; h: number; n: number; sx: number};
export type Face = {file: string; w: number; h: number; sw: number; sh: number; mouth?: FaceCells; eyes?: FaceCells};
