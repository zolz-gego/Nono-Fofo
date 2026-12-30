---
name: letter-song
description: Make a Nono & Fofo letter song from start to finish — write the Egyptian Arabic lyrics (full tashkeel), generate the audio locally with YuE2, finish and master it, then build the 9:16 song video in Remotion with letters as cartoon characters, word cards in Arabic + Coptic and timed subtitles, export it with a thumbnail and captions, upload it to Drive, and delete all the trials. Use whenever the user asks for a song, song lyrics, a YuE2 take, a change to a song's words, or a song video for Coptic letters.
---

# Letter songs

**Writing:** run everything you write with this skill through the `humanizer`
skill before showing it: scripts, captions, subtitles, post text and replies. It
is written for English, so for Egyptian Arabic look for the same habits (staged
openers, "not X but Y", forced triads, closing morals, sales talk) and fix them
in fresh Egyptian. Never let it change tashkeel, ear spellings, the song's
repetition and rhymes, or lyrics the user has edited or approved. This skill's
fixed decisions win.

One short song that teaches one letter, or two that sound alike. Example:
Ⲉ vs Ⲓ, `social/songs/ei-iota/`. The order is fixed, and each step waits for
the user's OK:

1. Words and lyrics → 2. YuE2 takes → 3. final audio, **delete audio trials** →
4. video drafts → 5. export → 6. Drive upload, **delete all trials**.

Ask one question at a time. Stay on the current git branch; songs and videos
never go in git, only this skill and shared resources.

## The bar: go above and beyond

The user's standing order for everything made with this skill:

> Go above and beyond. Don't give me your usual default work. Surprise me, and
> don't stop until you are proud of it.

- **Lyrics:** write several versions and keep the best lines. Aim for a hook a
  child sings in the car after one listen, a rhyme that makes them laugh, and
  words whose pictures can do something funny together. If a line would fit any
  other letter's song, rewrite it.
- **Audio:** if `align.py` finds missing or muddled words in every take, adjust
  the style or the ear spellings and make more before sending any. Tell the user
  what the check shows and what only their ear can judge.
- **Video:** the ei-iota song is the base for the code, so give the new song its
  own gags, village corners and camera moves. Every letter character has a
  personality that shows in how it walks, waits and reacts. Hide one small thing
  that rewards a second watch.
- **Before each draft goes out,** check it against the beat: do the pictures
  land on it, does the chorus feel bigger than the verse, is any shot just
  waiting? Fix the weakest shot, render again, and repeat until you're proud of
  the whole song.
- **Surprise inside the rules.** The fixed decisions still hold: the look, the
  30–40 s length, the words the user agreed and their OK at each step. If a
  great idea breaks one, make the agreed version and pitch the idea next to it.
  Going further means better, never longer, busier or invented.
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
| Takes (2) | `earshot measure` and `timeline` on each take for loudness, gaps, a cut-off ending and the beat. `align.py` still checks the words |
| Final audio (3) | `earshot measure`: about −14 LUFS, and nothing cut at the end |
| Video (4) | `impeccable` `animate.md` for the characters and camera, `useGsap` for moves with several parts. Put them on the beats from `earshot timeline` and the word times in `timing.ts` |
| A letter's first entrance (4) | `Letter3D` ("3D letter" in `craft-tools.md`), landing on a beat, with `volume` low or 0 under the song. It then becomes the song's usual character |
| A word's picture that needs real 3D (4) | Blender ("Blender" in `craft-tools.md`), moving on the beat. The letters stay the characters |
| Each draft | `impeccable` review of the contact sheet, and the `earshot` sync check with each word card, shout and scene change as a cue |
| Each draft, cuts and pace | `cinetic-studio`: `tempo.py` on the draft, `study.py` on scene changes and letter morphs |
| Export (5) | full `earshot critique` on `video.mp4`, and the `impeccable` guides for the thumbnail |

`earshot` can't judge the singing, the accent or the lyrics: ask the user.

## Where things live

| What | Where |
|---|---|
| Lyrics, style, notes, final audio | `Sounds/songs/<name>-song/` (`lyrics.txt`, `style.txt`, `notes.md`, `<name>-song_final.wav/.mp3`) |
| Audio trials | `Sounds/songs/<name>-song/takes/` and nowhere else |
| Video drafts | `social/out/songs/<name>/draft<N>.mp4` and nowhere else |
| Video code | `social/remotion/src/local/<name>-song/` (git-ignored) |
| Finished set | `social/songs/<name>/`: `song.mp3`, `lyrics.txt`, `video.mp4`, `thumbnail.jpg`, `post.md` |
| Drive | `gdrive:Songs/<name>/` (same five files) |

Keeping every trial in those two folders is what makes the clean-up safe.

## 1. Lyrics

**Choose the words first** and agree them with the user. For each letter offer
more than needed, in a table: word, Coptic spelling, picture, why it fits.

- The word must have the letter's **exact** sound. The user's rule:
  Ⲉ = كسرة, Ⲓ = ي سريعة (a quick "y": شاي، ناي، يويو), Ⲏ = ي طويلة (تين، فيل).
  Check how Egyptians say it, not the spelling (ذئب is ديب, so it has a ي).
- Short (1–2 beats), known to small kids, easy to draw, and not close to
  another picture in the song. Say "Coptic", never "Bohairic".
- Two letters: the same number of words each, taking turns.

**Then write about 9 short lines**, for a 30–40 s song:

```
[Verse]
إِي وَلَّا يُوتَا؟ يَلَّا نْغَنِّي!
مِشْمِش، مِشْمِش، كَسْرَة، إِ!
شَاي، شَاي، يَاء، يُوتَا!
… (one line per word: word, word, sound, shout)

[Chorus]
دِي إِي، كَسْرَة صُغَيَّرَة!
وِدِي يُوتَا، يَاء سَرِيعَة!
```

- Egyptian as it's spoken, never فصحى.
- **Full Egyptian tashkeel on every word.** This is what gives YuE2 a good
  Egyptian accent: وِدِي not وَدِي, نْغَنِّي, كِتَاب.
- Spell for the ear when a word comes out wrong: `يُو يُو` for يويو,
  `الْفَرْء` for الفرق. Subtitles keep the normal spelling.
- Only `[Verse]`/`[Chorus]` tags. Text in (brackets) gets sung.
- Show the lyrics to the user and wait for the OK. They often edit them: their
  version wins, word for word.

Save as `lyrics.txt`.

## 2. Audio with YuE2 (local)

YuE2 is in `~/.cache/yue2` (`bin/audiocpp_cli`, `model/`, manual `yue2.md`).
Its licence is non-commercial, which fits this project.

`style.txt` that worked (change only what the song needs):

```
Egyptian Arabic, Cairo dialect, Coptic Christian kids hymn, tarnima, joyful, bright and lively, fast tempo, 120 BPM, very short song, no intro, vocals start immediately, no instrumental break, quick ending, duet of two solo child voices taking turns, sweet young girl vocal and gentle young boy vocal, very clear diction, vocals loud and upfront, piano, acoustic guitar, light oud, church hand cymbal and triangle, simple singable melody, polished mix
```

Make 2–3 takes with different seeds (501 and 1234 have worked), **one at a time**:

```bash
K=.claude/skills/letter-song/scripts
$K/generate.sh Sounds/songs/<name>-song v1_501 501
```

Usually 3–4 minutes each, over 10 when the Mac is busy or low on memory: run it in the background.
It writes `takes/v1_501.wav` and `takes/v1_501/` (`score.abc`, `semantic.json`).

**Check each take before sending it** with `align.py` (step 4): is every word
there, in order, and where does the singing start and end? Raw takes often start
with music and carry on with stray words after the last line. Then cut and master:

```bash
tools/.venv/bin/python $K/finish.py Sounds/songs/<name>-song/takes/v1_501.wav Sounds/songs/<name>-song/takes/v1_501_cut 7.35 40.95 --tempo 1.0
```

- Start on the beat before the first word. End with 2–3 s of music after the
  last word: the user disliked an abrupt ending.
- 30–40 s in total. If it feels slow, `--tempo` up to about 1.25.
- Output is −14 LUFS, wav + 256k mp3.

Send the best two and say what you found in each (missing, repeated or unclear
words). You can't judge music or accent by ear: ask the user.

**Changing words in a take the user likes.** A new seed would change the music.
Instead reuse its score and the tokens up to just before the change (25 tokens
= 1 second of the *raw* take):

```bash
python3 -c "import json;json.dump(json.load(open('takes/v1_501/semantic.json'))[:386],open('takes/prefix.json','w'))"
$K/generate.sh Sounds/songs/<name>-song v2_42 42 abc_file=<abs>/score.abc semantic_prefix_file=<abs>/prefix.json semantic_max_tokens=1250
```

Use absolute paths. To keep the same voice sound, render the new tokens again
with the liked take's seed, `semantic_prefix_file` = the new `semantic.json` and
`semantic_min_tokens` = `semantic_max_tokens` = its length. For a musical ending,
replace what follows the last sung bar in `score.abc` with an outro: `z16` bars
in `V: Vocal` over the song's own chords, and a short tune in `V: Ins`.

## 3. Final audio: delete the audio trials

When the user picks one ("this is the final", or they send back the file):

1. Copy it to `<name>-song_final.wav` and `.mp3`, and `cmp` each copy.
2. Keep what remakes it: `lyrics.txt`, `style.txt`, the take's `score.abc` and
   `semantic.json` (move them next to the lyrics), and write the seed, cut points
   and tempo in `notes.md`.
3. **Delete `takes/` completely** without asking again. Say what was deleted.

## 4. Video

Copy `social/remotion/src/local/ei-iota-song/` as the base and register
`song-<name>` and `song-<name>-cover` in `src/intro/Compositions.tsx`. Put the
song in `social/songs/<name>/` **and** `social/remotion/public/songs/<name>/`.

**Time the words first:**

```bash
PYTHONPATH=~/.cache/song-align tools/.venv/bin/python $K/align.py <song.mp3> <lyrics.txt> <scratchpad>/spectrum.png
```

(One-time setup is in the file's header.) Look at every line marked `?` in the
spectrum. Don't use whisper for this: it blurs repeated words. Subtitles follow
**what is sung**: if a word is sung once, show it once, and tell the user. Put
the times in `timing.ts`: everything else (camera, mouths, cards, effects) reads them.

**The look (user's decisions):**
- 1080×1920, 30 fps. **No logo intro:** the song starts at once, with the logo at
  the top centre for the whole song.
- The **letters are the characters** (real Avva outlines with a face, arms and
  legs), walking through an Egyptian village. No Nono and Fofo except on the end card.
- During a word, only the letter it teaches is on screen.
- Word card: letter badge, the Arabic word with the taught sound in the letter's
  colour (the kasra drawn as its own bar, or the ي), and under it the same word
  in Coptic letters (Avva keys). Ask the user to check the Coptic spellings.
- One drawn picture per word, moving on the beat. It shouts the sound or the
  letter's name in a starburst, as the lyrics do.
- Subtitles = lyrics **without tashkeel**, the sung word in yellow.
- Chorus: letter = كسرة / ي سريعة. Then all words stack under their letter,
  **freeze for about 1 s**, and `تابعونا! / Follow us!` for about 2 s.
- Quiet sound effects, about 10–15 dB under the song. Use existing ones first;
  a new one is registered as in the `social-media` skill.

**Drafts:** low quality, numbered, until the user says export:

```bash
npx remotion render src/index.ts song-<name> ../out/songs/<name>/draft1.mp4 --scale=0.5 --crf=27
```

Look at a contact sheet of every scene (each word's start, shout and scene
change) before sending it. Nothing cropped at the edges, nothing over the logo.

## 5. Export

When the user says "export":

1. `npx remotion render src/index.ts song-<name> ../songs/<name>/video.mp4 --codec=h264 --crf=12 --x264-preset=slow --audio-codec=aac --audio-bitrate=320k --pixel-format=yuv420p`,
   then `ffprobe` it and look at the first, a middle and the last frame.
2. Thumbnail: `npx remotion still src/index.ts song-<name>-cover ../songs/<name>/thumbnail.jpg --image-format=jpeg --jpeg-quality=95`.
   The letter characters, big faces, a one-line question as the title. Follow
   "Thumbnails" in the `social-media` skill.
3. `post.md` with Instagram and TikTok captions, as in "Caption voice" there.
4. Send all three, with both captions in the reply.

## 6. Upload, then delete every trial

When the user asks to upload (posting to Instagram or TikTok is theirs to do):

```bash
rclone copy social/songs/<name> gdrive:Songs/<name> --exclude ".*"
rclone check social/songs/<name> gdrive:Songs/<name> --exclude ".*"
```

**Only if the check says 0 differences**, delete all the trials without asking again:

```bash
python3 social/tools/clean_trials.py <name>        # lists them: check the list
python3 social/tools/clean_trials.py <name> --yes  # deletes them
```

It removes `social/out/songs/<name>/` (every video draft and still) and
`Sounds/songs/<name>-song/takes/` if anything is left. Delete your own renders and
wavs in the scratchpad too. Never delete the
finished set, the final wav/mp3, the lyrics, style, score, tokens or the video
code: they're what a later edit needs. Finish with what was deleted, what was
kept, and the Drive folder.
