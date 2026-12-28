---
name: auto-edit-skill
description: Assemble clips or edit existing footage with verified timing, captions, music, emphasis zooms and optional presenter overlays. Use for local or cloud editing, reframing and export.
metadata:
  version: "1.8.0"
---

# Auto-edit for Muse Video 2 videos

**Writing:** run any prose you write for a person while using this skill (replies,
docs, copy, commit and PR text) through the `humanizer` skill before showing it.
Leave code, commands and exact values alone.

Step 4 of the "video studio" workflow:

```
video-plan -> scenes -> voice-and-avatar -> auto-edit -> quality-gate
                                            (this skill)
```

Inputs: `plan.json`, `clips/`, `voice/`, optional `avatar/` and music. It also edits the user's own footage (talking head, screen recording): then the transcript drives the cuts.

Outputs (in `edit/`): `final_9x16.mp4`, optional `final_16x9.mp4`, `captions/` (cues.json, captions.srt, one PNG per caption), `edit-notes.md`.

## 0. Where the edit runs

Before committing to the edit check ffmpeg, ffprobe, an actual H.264 encoder, Python with Pillow built with raqm (`python3 -c "from PIL import features; print(features.check('raqm'))"`), a caption font that has the script's letters, and the requested speech model. Arabic needs an Arabic font such as Tajawal or Noto Sans Arabic: Montserrat has no Arabic letters. The Higgsfield sandbox has all of these, Arabic fonts included (`/home/user/.fonts`); a stock Mac usually has neither raqm nor an Arabic font. Use a suitable local toolchain if present. Otherwise check Higgsfield sandbox_exec, if available. Neither an installed Python package nor an empty sandbox proves model weights are available.

Use the offline cache check in references/ffmpeg-recipes.md before loading Whisper. If weights are missing obtain approval for the download, or use trusted timed words. If permitted, use playback and a waveform to mark phrase boundaries manually and label manual timing. Without any timing evidence, deliver an uncaptioned draft and flag sync as unchecked. Never pass invented word times to QA. Do not install software, download weights or send audio to an outside service without appropriate authorization.

Sandbox rules:
- Work under `/home/user/<project>/`. Bring files in with `curl` from generation result URLs or confirmed uploads.
- Foreground commands time out at 120 s. Use `background: true` for renders and poll the log.
- If sandbox_created is true, verify the project files and hashes. Recover only missing inputs.
- To deliver a file: call `media_upload` first, then in the **same** command as the render add the `curl -f -X PUT` upload, then call `media_confirm` after HTTP 200.
- To look at frames, pass PNG paths in `image_paths` (small files, up to 4).

If connected, an alternative is Higgsfield Editing Room (`editing_room_create_project`, `editing_room_set_cuts`, `editing_room_save_timeline`, `editing_room_render_timeline`, `export_editing_room`). Use it when the user wants a timeline they can tweak by hand.

All command patterns are in `references/ffmpeg-recipes.md`. Copy and fill them. Test every new filter chain on a 3-second piece first.

## 1. Rules that are never broken

1. **Never overwrite a source.** Inputs stay in `clips/`, `voice/`, `avatar/`, `raw/`. All outputs go to `edit/` with new names.
2. **Cut on word boundaries.** Use word timestamps. Never cut inside a word.
3. **Pad every cut** by 30 to 200 ms (default 60 ms before the first kept word, 100 ms after the last). Timestamps drift; padding hides it.
4. **Short audio fades at every cut**: 20 to 40 ms fade in and out on each segment. Without them, cuts click.
5. **Captions are burned last**, after every overlay, zoom and PiP. Otherwise overlays hide them.
6. **Captions use the script words**, timed by the transcript. Fix every word the transcript got wrong. The transcript only gives timing; its spelling never has to match.
7. **Never change speech speed** to fit time. If the plan sets `voice.tempo`, voice-and-avatar already applied it to every take: use those take files as they are and do not change their speed again.
8. **Never claim done** if a render failed or a check failed.

## 2. Edit steps

### Step 1: Probe
Probe every input: duration, size, fps, audio stream present. Plan from real numbers. Note clips that have no audio stream.

### Step 2: Build each block
For generated videos use one clip plus its chosen audio source. Native and on_camera blocks keep original audio, tts blocks use the approved take, and silent blocks skip narration. When no audio exists, add an empty track only if needed by the export.
- Trim the clip to the block length.
- Check the actual pixel ratio, preserve the subject without stretching, then scale and crop to the output size (1080x1920 for 9:16) and a fixed fps (30).
- Lay the voice take on top. Keep the clip's own ambient sound low (about 10 to 20% volume) under the voice if it helps, or mute it. Blocks with `on_screen_speech: true` keep the clip audio at full level.
- Pad the voice with silence to the block length. Fade 30 ms in and out.
- Encode every block with stereo audio (`-ac 2`, in `$ENC`). A voice-only block, such as the product shot, is otherwise mono while the others are stereo, and the joined file then breaks the second loudness pass.
- Trim to the plan's `seconds`, not the clip's length: a 3 s shot comes from a 4 s render.

For a `product_screenshot` block, build the picture from `assets/product_9x16.png` (or `_16x9`): the page fills the frame with a slow push-in, 1.00 to 1.06 over the block (recipe in references/ffmpeg-recipes.md §3b). Keep the text sharp: no blur, no crop that cuts the readable part. Voice on top, no ambience. Never replace it with a generated shot.

For the user's own footage:
- Use approved word timestamps or transcribe with a cached faster-whisper model. Save and reuse words.json for this exact source.
- Remove silences longer than about 0.6 s, false starts and repeated takes (keep the last good take).
- Show the cut list as text (kept sentences with times) and get a yes before rendering.

### Step 3: Join
Join the blocks in order. Use the concat demuxer when every block has the same codec, size, fps and audio format; otherwise re-encode once.

### Step 4: Avatar layer
Read `avatar.layout_by_block` from the plan. Full-frame blocks use the avatar clip as the picture. PiP blocks overlay the avatar (about 30 to 35% of the width) in the chosen corner, above the bottom 20% of the frame. Add a thin border or rounded mask only if the plan asks.

### Step 5: Punch-in zoom on emphasis words only
For each block's `emphasis_word`, find its start and end in the transcript. Only with supported timing evidence, zoom 1.08 to 1.15 for that word plus about 0.3 s, then return to 1.0. At most one zoom per block. Never on every cut. Never on the avatar when it is in PiP. Never on a `product_screenshot` block: its push-in is its motion, and a 1.08 to 1.15 crop cuts off the page text that must stay readable. Its emphasis word still gets the caption highlight; note the skipped zoom in `edit-notes.md`.

### Step 6: Music
Lower the music to sit under the voice and duck it with sidechain compression when the voice speaks. Fade music in over 0.5 s and out over 1 to 1.5 s at the end.

### Step 7: Loudness
Normalise the full mix to about **-14 LUFS integrated, true peak -1.5 dBTP** (social platforms). Use two-pass loudnorm for accuracy. End the second pass with `aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo` (references §9): loudnorm's output format is not fixed, and without this the AAC encoder can fail with "Cannot select channel layout".

### Step 8: Captions (last)
If the plan sets `captions.enabled` to false, skip this step: re-mux `edit/loud.mp4` to `edit/final_9x16.mp4` with `-c copy -movflags +faststart`, and tell the quality gate that the caption checks do not apply.

1. Obtain verified final-mix timestamps or use the disclosed manual fallback above.
2. Replace heard words with the script words where they align.
3. Write `edit/phrases.txt`: one caption phrase per line, as it should read on screen (from each block's `caption_text`, else `voice_line`). Aim for the requested chunk size, default three words, and at least 0.4 s per chunk. Mark the emphasis word with `*stars*`. Where Whisper heard a different number of words than the phrase has (English terms inside Arabic, names, URLs), you may start the line with that count: `3|عايز الـ coding agents`.
4. Run `scripts/captions.py align` with `--cuts` (every block start, then the video's end), then `render` once per output size, then `burn` (commands in references/ffmpeg-recipes.md §10; set `SKILL_DIR` first, as shown there). Whisper often starts the first word of a shot up to 0.4 s early, in the quiet before the cut; without `--cuts` that caption shows on the previous shot. When the counts do not add up to the Whisper words, align does not stop: it matches each line to the words it sounds like and marks the lines it had to guess with `~`. Read the "heard" column that align prints: each phrase must sit on its own spoken words. Fix a wrong line with `N|` counts that add up and run align again.
5. Style from the plan: font (it must have the script's letters), size, position (lower third, above the app buttons), highlight colour on the emphasis word. Captions are images drawn with Pillow + raqm, so Arabic letters join and run right to left, and English words inside an Arabic line keep their order.
6. Burn as the final video step. Do not burn Arabic through libass `.ass` subtitles: that route dropped letters in testing.
7. To fix a caption word later, edit `edit/phrases.txt`, run align, render and burn again, and burn to a new file name. Editing `captions.srt` changes nothing on screen. To fix a caption that starts at the wrong time, read align's `heard:` column for it first. If it got the wrong words, set `N|` counts so each line gets its own words; they take effect only when all lines' counts add up to the words in `edit/words.json` (quality-gate `checks.md` §8). If the words are right, correct that word's start and end in `edit/words.json` against `edit/loud.mp4` (or the block start in `--cuts`).

### Step 9: Export
- `final_9x16.mp4`: H.264, yuv420p, 30 fps, AAC 48 kHz, `+faststart`.
- `final_16x9.mp4` (only if the plan asks): use an available authorized reframe tool after cost approval, or a 1920x1080 frame with the vertical video centred over a blurred copy of itself. Reframe the uncaptioned mix (`edit/loud.mp4`), then burn the 16:9 captions once (references §10 and §11). With `captions.enabled` false, the reframe itself is `final_16x9.mp4`. Label blurred padding clearly and re-check caption position. A separately composed landscape shot requires its own approval.
- Upload final files (sandbox: the `media_upload` flow above) and give the user links or paths.

### Step 10: Notes
Write `edit-notes.md`: inputs used (with versions), cut list, zoom times, music level, measured loudness, output paths. Then hand off to `quality-gate-skill`. Do not show the video as finished before the gate passes.

## Fix requests from the user

Change only what the user names. "Captions too big" changes the caption size, nothing else. Keep the same transcript, cut list and music settings. Re-render and save as `final_9x16_v2.mp4`.

## Never

- Never overwrite inputs or earlier versions.
- Never burn captions before overlays.
- Never speed up the voice. (`voice.tempo` is applied once, upstream, to every take alike.)
- Never add zooms on every cut.
- Never use music the user has no rights to. Generated or user-owned tracks only.
