# Quality gate commands

Run locally or in the Higgsfield sandbox (`sandbox_exec`). `F` is the file under test and `N` its name without the extension (`N=$(basename "$F" .mp4)`), so every file and every revision gets its own QA images. Run `mkdir -p qa` first.

## 1. Format

```bash
ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames,pix_fmt,sample_rate \
  -of json "$F"
```

Check each command exited successfully. An empty grep after a failed decode cannot establish a pass. Use packet timestamps if constant cadence is uncertain. Pass when: width x height matches the plan (1080x1920 for 9:16), fps is 30/1 (or the plan's fps), pix_fmt yuv420p, an audio stream exists, duration is within 0.5 s of `target_seconds`.

## 2. Loudness

```bash
ffmpeg -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -A 12 "Summary:"
```

Pass when integrated loudness is -14 LUFS +/- 1 and true peak is at or below -1.0 dBTP.

## 3. Black frames and frozen frames

```bash
ffmpeg -i "$F" -vf "blackdetect=d=0.3:pix_th=0.10" -an -f null - 2>&1 | grep black_start
ffmpeg -i "$F" -vf "freezedetect=n=0.003:d=1.0" -an -f null - 2>&1 | grep freeze_
```

Pass when there is no black run of 0.3 s or more (a planned fade to black at the very end is fine), and no freeze of 1 s or more. A freeze at the start of an avatar block usually means the talking clip opened on a still frame: trim it.

## 4. Silence inside the video

```bash
ffmpeg -i "$F" -af silencedetect=noise=-45dB:d=1.2 -f null - 2>&1 | grep silence_
```

Pass when no silence of 1.2 s or more falls inside a voiced block.

## 5. Hook in the first 1.5 s

```bash
ffmpeg -v error -n -ss 0 -t 1.5 -i "$F" -vf "fps=4,scale=270:-2,tile=6x1" -frames:v 1 -q:v 5 "qa/${N}_hook.jpg"
```

Look at `qa/${N}_hook.jpg` and the transcript: the first words start before 0.5 s, something moves or a person is mid-action in frame 1, and the hook line or its visual lands by 1.5 s.

## 6. Contact sheet (look at it)

One frame per second, tiled:

```bash
ffmpeg -v error -n -i "$F" -vf "fps=1,scale=180:-2,tile=6x5" -frames:v 1 -q:v 5 "qa/${N}_sheet.jpg"
```

For videos over 30 s, make more sheets with `-ss 30`, `-ss 60` and so on, named `qa/${N}_sheet_30.jpg` and so on. `-n` never overwrites, so look at the images named after the file you are checking: a revised export has a new name and gets fresh images. JPEG keeps each sheet small (about 100 to 150 KB). The sandbox `image_paths` limit is 512 KB for all images in one call, so send 2 to 4 at a time. Lower `scale` if a sheet is too big.

Also grab full-size frames at each block boundary and at the CTA:

```bash
ffmpeg -v error -n -ss <t> -i "$F" -frames:v 1 -vf scale=540:-2 "qa/${N}_frame_<t>.jpg"
```

## 7. Scene cuts (are blocks where the plan says?)

```bash
ffmpeg -i "$F" -vf "select='gt(scene,0.3)',showinfo" -an -f null - 2>&1 | grep -o "pts_time:[0-9.]*"
```

Compare cut times with block starts in `plan.json`. A cut that is not in the plan means a clip cut itself into shots.

## 8. Captions vs script

Skip this section when the plan sets `captions.enabled` to false, and say so in the report.

1. Use independent final-mix word timings when available, or check by ear and mark the limits. Never validate timestamps against themselves.
2. Read the caption file (`edit/captions/captions.srt`, or an older `.ass`).
3. Compare caption words with each block's `caption_text` (or `voice_line` when there is none), word by word, ignoring case and punctuation. Every difference is a typo or a missing word. Fix them in `edit/phrases.txt`, not the script, then run align, render and burn again (auto-edit-skill, ffmpeg-recipes §10) and look at a frame of the new export where the word shows. Editing `captions.srt` changes nothing on screen: the burned captions are drawn from `cues.json`.
4. Timing: each caption chunk should start within 0.15 s of its first spoken word. A caption starts where its first word starts in `edit/words.json`, so first find which of two things is wrong. Read align's printout for that line: the `heard:` column lists the words the caption was given. If those are the wrong words (it took a word from the line before or after), set `N|` counts on the lines around it so each line gets its own words. The counts only take effect when the counts of all lines, written or implied by a line's own word count, add up to the number of words in `edit/words.json`; otherwise align matches every line by sound. Run align again and read the `heard:` lines you changed. If align warns that a caption is spoken across a cut, the word straddles the cut and the caption starts at the cut: check the word's time and the cut together, and move the cut or split the line at the cut. If the words are right but the time is wrong, find when the word is really spoken in the final mix (by ear, or a fresh transcript of `edit/loud.mp4`) and correct its start and end in `edit/words.json`, or the block start in `--cuts` if the cut moved. Then run align, render and burn again to a new file name.
5. Look at frames during 3 caption chunks: readable size, inside the safe area (not in the top 10% or bottom 20%), not covered by the PiP avatar.

## 9. Face and product drift

Put the reference image (`stills/reference.png`, saved by scenes-skill) next to one frame from each block (a small grid), using the boundary frames grabbed above for this file. Run it from the project folder. Swap in the times you grabbed for 2, 10 and 20. Check: same face shape, hair, clothes, skin tone; same product shape, colour and label area. Any block that looks like a different person or product fails.

```bash
ffmpeg -v error -n -i stills/reference.png -i "qa/${N}_frame_2.jpg" -i "qa/${N}_frame_10.jpg" -i "qa/${N}_frame_20.jpg" \
  -filter_complex "[0:v]scale=-2:400[a];[1:v]scale=-2:400[b];[2:v]scale=-2:400[c];[3:v]scale=-2:400[d];[a][b][c][d]hstack=inputs=4" \
  -frames:v 1 "qa/${N}_drift.jpg"
```

## 10. Optional prediction

Check the live tool list for virality_predictor. Only use it when available and authorized, following its current schema and checking its cost first. Only score verified final media. If unavailable, declined or failed, record “Prediction unavailable” with the reason. Proceed with labeled manual QA and omit a predictor ranking. Never fabricate a score or convert a manual opinion into one. Compare only two or more completed items with comparable settings and a common scoring method. Keep predictions separate from observed performance. A missing optional score alone does not fail technical QA. If the user explicitly requires a score, mark that deliverable incomplete.
