# ffmpeg and faster-whisper recipes

These patterns work in a local shell and in the Higgsfield sandbox (`sandbox_exec`). Replace values in `<angle brackets>`. Test each chain on 3 seconds first (`-t 3`). Never write over an input file.

Common output settings used below:

```bash
ENC="-c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart"
```

`-ac 2` keeps every block stereo. A block built from a mono voice take alone (the product shot, a block with a silent clip) would otherwise be mono, and the joined file then fails the second loudness pass.

## 1. Probe

```bash
ffprobe -v error -show_entries format=duration:stream=index,codec_type,width,height,r_frame_rate \
  -of json <in.mp4>
```

Measure a voice take (seconds only):

```bash
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 voice/voice01.wav
```

Take-length gate for a block of S seconds: pass when `S-2.0 <= take <= S-0.2`.

## 2. Word timestamps with faster-whisper

Check the local cache before using speech recognition. Run this in the chosen editing environment. Substitute the requested model name if needed.

```bash
python3 -c 'from faster_whisper import WhisperModel; WhisperModel("small", device="cpu", compute_type="int8", local_files_only=True)'
```

If missing, explain disk and network use before requesting any download. With approval only, populate the selected model cache through the authorized runtime. Otherwise use provided word timestamps or supervised playback and waveform timing. For manual timing, use the waveform for orientation and listen to confirm boundaries. Save the method and uncertainty. A waveform alone cannot identify words.

```bash
ffmpeg -n -i edit/mix.wav -filter_complex "showwavespic=s=1200x200:scale=sqrt" -frames:v 1 edit/wave.png
```

For a cached model, use this local-only words.py recipe. Keep the original mix and output JSON for review.

```python
import json, sys
from faster_whisper import WhisperModel
model = WhisperModel("small", device="cpu", compute_type="int8", local_files_only=True)
segments, _ = model.transcribe(sys.argv[1], language=sys.argv[3], word_timestamps=True, vad_filter=True)
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)}
         for seg in segments for w in seg.words if w.word.strip()]
if not words:
    raise SystemExit("No speech found. Review the input.")
with open(sys.argv[2], "x") as f:
    json.dump(words, f, indent=1)
```

```bash
python3 words.py edit/mix.wav edit/words.json en
```

## 3. Build one block (generated clip + voiceover)

Block of S seconds. Picture from the clip, voice on top, clip ambience at 15%.

```bash
S=8
ffmpeg -n -i clips/block02.mp4 -i voice/voice02.wav -filter_complex "\
[0:v]trim=0:$S,setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30[v];\
[1:a]aresample=48000,apad,atrim=0:$S,afade=t=in:d=0.03,afade=t=out:st=$(awk "BEGIN{print $S-0.03}"):d=0.03[vo];\
[0:a]aresample=48000,atrim=0:$S,asetpts=PTS-STARTPTS,volume=0.15[amb];\
[vo][amb]amix=inputs=2:duration=first:normalize=0[a]" \
-map "[v]" -map "[a]" $ENC edit/b02.mp4
```

If the clip has no audio stream, remove the `[0:a]` and `[vo][amb]amix` lines, remove the trailing semicolon from the voice chain and map `[vo]` as audio. Native narration or blocks where a person speaks on camera: use `[0:a]` at full volume and no voice file.

## 3b. Product screenshot block (slow push-in)

Capture the screenshot at the output size (1080x1920 for 9:16). Upscale 2× before zoompan so the zoom does not shimmer. Set `-t` and the `on/` divisor from the block length: frames = seconds × 30, divisor = frames − 1. For 4 s:

```bash
ffmpeg -n -loop 1 -framerate 30 -t 4 -i assets/product_9x16.png \
  -vf "scale=2160:3840,zoompan=z='1+0.06*on/119':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30,format=yuv420p" \
  -c:v libx264 -crf 18 -an edit/block03_product.mp4
```

Then lay the voice on it as in §3, with `$ENC` so the block is stereo. No emphasis zoom on this block (§7). For 16:9 use `assets/product_16x9.png`, `scale=3840:2160` and `s=1920x1080`.

## 4. Cut the user's footage on word boundaries

From `words.json`, build a list of kept ranges. Each range starts 0.06 s before its first word and ends 0.10 s after its last word (keep padding within 0.03 to 0.2 s). Extract each range with fades:

```bash
# one kept range: start A, end B, duration D=B-A
ffmpeg -n -ss <A> -to <B> -i raw/take.mp4 -af "afade=t=in:d=0.03,afade=t=out:st=<D-0.03>:d=0.03" \
  -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30" $ENC edit/seg_001.mp4
```

Find long silences to remove:

```bash
ffmpeg -i raw/take.mp4 -af silencedetect=noise=-35dB:d=0.6 -f null - 2>&1 | grep silence_
```

## 5. Join blocks or segments

All parts made with the same `$ENC` settings, so a stream copy join is safe:

```bash
printf "file 'b01.mp4'\nfile 'b02.mp4'\n" > edit/list.txt  # use exactly the approved blocks, in order
ffmpeg -n -f concat -safe 0 -i edit/list.txt -c copy edit/joined.mp4
```

## 6. Avatar picture-in-picture

Avatar at 33% width, bottom right, above the bottom 20% zone, only between T1 and T2:

```bash
ffmpeg -n -i edit/joined.mp4 -i avatar/avatar_all.mp4 -filter_complex "\
[1:v]scale=360:-2,setpts=PTS-STARTPTS[pip];\
[0:v][pip]overlay=W-w-40:H-h-420:enable='between(t,<T1>,<T2>)'[v]" \
-map "[v]" -map 0:a $ENC edit/pip.mp4
```

For full-frame avatar blocks, build that block from the avatar clip in step 3 instead of the b-roll clip.

## 7. Punch-in zoom on an emphasis word

Zoom to 1.12 between T1 and T2 (the word plus about 0.3 s), centred. Leave out any window that falls in a product screenshot block: the crop would cut off its page text.

```bash
ffmpeg -n -i edit/pip.mp4 -filter_complex "\
[0:v]zoompan=z='if(between(in_time,<T1>,<T2>),1.12,1)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30[v]" \
-map "[v]" -map 0:a $ENC edit/zoom.mp4
```

For several words, chain conditions: `z='if(between(in_time,4.2,4.8)+between(in_time,12.1,12.7),1.12,1)'`. If your ffmpeg build lacks `in_time` in zoompan, split the video at T1 and T2, scale and crop the middle part (`scale=iw*1.12:-2,crop=1080:1920`), and join again.

## 8. Music under the voice (ducking)

```bash
ffmpeg -n -i edit/zoom.mp4 -i music/bed.mp3 -filter_complex "\
[0:a]asplit=2[voice][key];\
[1:a]aresample=48000,volume=0.35,afade=t=in:d=0.5[m];\
[m][key]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[duck];\
[voice][duck]amix=inputs=2:duration=first:normalize=0[a]" \
-map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 edit/music.mp4
```

Add a music fade out at the end with `afade=t=out:st=<END-1.5>:d=1.5` on `[m]`.

## 9. Loudness to about -14 LUFS (two passes)

Pass 1, measure:

```bash
ffmpeg -i edit/music.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | tail -n 12
```

Pass 2, apply with the measured values:

```bash
ffmpeg -n -i edit/music.mp4 -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=<input_i>:measured_TP=<input_tp>:measured_LRA=<input_lra>:measured_thresh=<input_thresh>:offset=<target_offset>:linear=true,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 edit/loud.mp4
```

Keep the `aresample,aformat` tail. Without it, a mix that has mono parts fails here with "Cannot select channel layout".

```bash
# check: should print stereo
ffprobe -v error -select_streams a -show_entries stream=channels,channel_layout -of csv=p=0 edit/loud.mp4
```

## 10. Captions: phrase images over the video (any script, Arabic included)

Needs Pillow built with raqm and a font with the script's letters. Check first:

```bash
python3 -c "from PIL import features; print('raqm', features.check('raqm'))"
fc-list | grep -i -E "tajawal|noto sans arabic|montserrat"
```

If raqm is missing, run this step in the Higgsfield sandbox. For Arabic the script picks Tajawal ExtraBold, then Noto Sans Arabic Bold; Montserrat is used only for lines with no Arabic.

1. Word times from the final mix (independent of the script):

```bash
python3 - <<'PY'
import json
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8", local_files_only=True)
segs, _ = m.transcribe("edit/loud.mp4", language="ar", word_timestamps=True)   # set the plan's language
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
json.dump(words, open("edit/words.json", "w"), ensure_ascii=False)
print(len(words), " | ".join(f"{i}:{w['w']}" for i, w in enumerate(words)))
PY
```

2. `edit/phrases.txt`, one caption per line in spoken order. `*word*` marks the emphasis word. `N|` says the line covers N Whisper words when that differs from its own word count:

```text
3|عايز الـ coding agents
تشتغل معاك كل يوم،
*السيطرة* على المشروع؟
4|على nagdy.ai
```

3. Align, render each size, burn last. In the Higgsfield sandbox, first write the script to `/home/user/<project>/scripts/captions.py` (a `cat > ... <<'EOF'` heredoc in `sandbox_exec`, or `curl` from a confirmed upload) and set `SKILL_DIR=/home/user/<project>`; the first line below keeps it.

```bash
SKILL_DIR="${SKILL_DIR:-.claude/skills/auto-edit-skill}"   # this skill's folder, the base directory Claude Code shows when the skill loads
python3 "$SKILL_DIR/scripts/captions.py" align edit/words.json edit/phrases.txt edit/captions --cuts 0,3.6,7.8,10.8,15.8,20.1,23.1,27.5
```

Read align's printout (below), then render and burn. The `&&` stops the burn if render fails:

```bash
SKILL_DIR="${SKILL_DIR:-.claude/skills/auto-edit-skill}"
python3 "$SKILL_DIR/scripts/captions.py" render edit/captions 1080x1920 &&
python3 "$SKILL_DIR/scripts/captions.py" burn edit/loud.mp4 edit/captions edit/final_9x16.mp4
```

When align stops on a bad input (an error that names `phrases.txt`, `words.json` or `--cuts`), it writes nothing, and `edit/captions` keeps the cues of the last run: fix the input and run align again before you render. If it fails while writing its files, run it again until it succeeds before you use `cues.json` or `captions.srt`.

`--cuts` lists every block start in the final timeline, then the video's end. Whisper often places the first word after a cut up to 0.4 s early, in the quiet before it, so align moves the first caption of each shot to the cut when it starts before the cut or less than 0.15 s after it, ends the caption before it at the cut, and holds the last caption to the end of its shot. A caption never crosses a cut. Leave `--cuts` out only for footage with no cuts.

align prints every phrase with the words it was given and a `|` before each caption that starts a shot. Check that list before rendering. When the counts do not add up to the Whisper words, align does not stop: it matches the caption words to the Whisper words they sound like, starts each line where its first word was heard, and marks with `~` the lines whose edges it had to guess (a line that opens with an English word, a URL or a number Whisper wrote differently). Check those lines; to pin one, set `N|` counts that add up. For 16:9, follow §11: it reframes the uncaptioned mix and burns a 1920x1080 caption set once. Never reframe the captioned 9:16 file: its captions would show twice. Options for render: `--font PATH`, `--font-size N`, `--y 0.70` (centre of the line as a fraction of the height), `--highlight "#FFD400"`. QA reads `captions.srt`.

To fix a caption word, edit `edit/phrases.txt` and run align, render and burn again, burning to a new file name (`final_9x16_v2.mp4`), since burn never overwrites. `captions.srt` is only a record for QA: editing it changes nothing on screen, because the burned captions are drawn from `cues.json`.

## 11. 16:9 version with a blurred background

The reframe is rebuilt from the current mix every time (`-y`), so a revised mix never reuses an old reframe. burn stops if `final_16x9.mp4` already exists: for a revision, burn to a new name such as `final_16x9_v2.mp4`.

```bash
SKILL_DIR="${SKILL_DIR:-.claude/skills/auto-edit-skill}"
ffmpeg -y -i edit/loud.mp4 -filter_complex "\
[0:v]split=2[bg][fg];\
[bg]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30:2[bgb];\
[fg]scale=-2:1080[fgs];\
[bgb][fgs]overlay=(W-w)/2:0[v]" \
-map "[v]" -map 0:a -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart edit/loud_16x9.mp4 &&
mkdir -p edit/captions_16x9 && cp edit/captions/cues.json edit/captions_16x9/ &&
python3 "$SKILL_DIR/scripts/captions.py" render edit/captions_16x9 1920x1080 &&
python3 "$SKILL_DIR/scripts/captions.py" burn edit/loud_16x9.mp4 edit/captions_16x9 edit/final_16x9.mp4
```

Reframe the uncaptioned mix, then burn the 16:9 captions once (§10). Reframing `final_9x16.mp4` would carry its 9:16 captions into the frame. When the plan sets `captions.enabled` to false there is no `cues.json`: write the reframe straight to a final name that is not taken yet (`edit/final_16x9.mp4`, or `final_16x9_v2.mp4` for a revision), end its command at that file name, and skip the last three lines.

Only use a reframe tool when available and authorized.

## 12. Upload from the sandbox

1. Call `media_upload` for `edit/final_9x16.mp4` (content type `video/mp4`). It returns an `upload_url`.
2. Run the render and the upload in the same `sandbox_exec` command:
   ```bash
   <render command> && curl -f -X PUT -H 'Content-Type: video/mp4' --upload-file edit/final_9x16.mp4 '<upload_url>'
   ```
3. After HTTP 200, call `media_confirm`.

Long renders: run with `background: true`, poll the status file, and upload in the same background command.
