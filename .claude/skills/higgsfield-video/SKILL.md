---
name: higgsfield-video
description: Make Nono & Fofo videos with AI-generated scenes from Higgsfield (Muse Video 2 by default) - plan, reference image, one pilot clip, the remaining scenes, voice, edit and final check. Use when the user asks for a Higgsfield video, a Muse Video 2 video, or an AI-generated or AI-animated scene of the brothers. For motion graphics built in code use social-media instead.
---

# Nono & Fofo Higgsfield videos

**Writing:** run any prose you write for a person while using this skill (replies,
scripts, captions, docs, commit and PR text) through the `humanizer` skill before
showing it. Leave code, commands and exact values alone.

> Starter version. The user will edit it. Sections marked **To decide** have no
> agreed answer yet: ask, don't assume, and write the answer here once given.

## Which skill does what

This skill holds the project's rules. Load each step's skill when you reach it.

| Step | Skill | When |
|---|---|---|
| Research | `market-research-skill` | Only if asked |
| Brief and hooks | `content-brief-skill` | Only if asked |
| Plan | `video-plan-skill` | Always |
| Scenes | `scenes-skill` | Always |
| Voice | `voice-and-avatar-skill` | For its timing rules; voices follow "Project rules" below |
| Edit | `auto-edit-skill` | Always |
| Final check | `quality-gate-skill` | Always |

When they disagree, the user's words come first, then this skill, then the step's
skill. The step skills are third-party: put project changes here, not in them.

## Craft tools: use them without being asked

Read [craft-tools.md](../social-media/references/craft-tools.md) at the start of every job. It covers `impeccable`
(look and motion), `earshot` (sound and sync), the `gsap-*` skills (motion with several
parts) and `cinetic-studio` (pace and cuts), and which of their advice to ignore. Its first
table says when to add `motionmaxxing`, `video-short` or `video-explainer`. This skill's
fixed decisions win.

| Step | Use |
|---|---|
| Plan | `impeccable` `animate.md` for what moves and why, before writing prompts |
| Reference image and pilot | `impeccable` review of the frames, before paying for more scenes |
| Reference for an object's shape or a camera angle | a Blender still ("Blender" in `craft-tools.md`). It costs no credits |
| Edit | `useGsap` for titles, word cards and overlays made in Remotion, and `earshot make` for missing sounds |
| The taught letter arrives | the `letter3d` prop in the Remotion edit ("3D letter" in `craft-tools.md`), never drawn by the video model |
| Each cut of the edit | `earshot` sync check with every cut, title and action as cues |
| Each cut of the edit, joins | `cinetic-studio`: `study.py` on the frames around every join between clips |
| Final check | full `earshot critique`, alongside `quality-gate-skill` |

None of these spend Higgsfield credits. Fix what you can in the edit, and ask before
paying for a new clip.

## Use the CLI where they name MCP tools

The step skills call Higgsfield MCP tools. This machine has the `higgsfield` CLI.
If those MCP tools are connected in the session, use them as written. If not:

| They say | Run |
|---|---|
| `models_explore` search / get | `higgsfield model list --video` / `higgsfield model get <model>` |
| `estimate_*_cost` | `higgsfield generate cost <model> ...` (same flags as create, spends nothing) |
| `generate_video`, `generate_image`, `generate_audio` | `higgsfield generate create <model> ...` |
| `generate_video_batch` | one `generate create` per block |
| `jobs_wait` | `higgsfield generate wait <job_id>` |
| `media_upload` + `media_confirm` | `higgsfield upload create <file>` |
| `list_voices` | `higgsfield voices list` |
| `virality_predictor` | `brain_activity` model (see `higgsfield-generate`) |
| `sandbox_exec`, `editing_room_*` | no CLI command: edit on this machine |

Muse Video 2 is `muse_video_2_0`. A pilot clip:

```bash
higgsfield generate cost muse_video_2_0 --prompt "..." --image-references stills/reference.png \
  --aspect_ratio 9:16 --duration 5
```

Read `higgsfield model get muse_video_2_0` first, since its options can change.

## Credits

- Check `higgsfield account status` and quote the whole video before spending.
- Get a yes for each paid stage: the reference image, the pilot, the other
  scenes, and every retry. This overrides `higgsfield-generate`, which skips
  the estimate.
- Save each job id to `jobs.json` as soon as it returns, and read that file before
  submitting anything, so no clip is paid for twice.

## Project rules

- **Characters:** Nono and Fofo are our own, so the step skills' ban on real
  characters doesn't cover them. Always pass their art as reference images
  (`app/assets/characters/`, source art in `Characters/`) and check every clip
  against it. They are cartoons: name that look in the first sentence of the
  prompt, as `prompt-rules.md` explains for stylised looks.
- **Everything else about the brothers and the posts** comes from `social-media`:
  audience, Egyptian Arabic, story world, safe area, caption voice and thumbnails.
- **Voices:** the user records or makes them from the script. Don't generate
  speech with Higgsfield unless they ask.
- **On-screen text:** never ask the model to draw Arabic or Coptic letters. Add
  them in the edit.
- **Ad study:** `video-plan-skill` asks for three live ads first. Do it for ads
  and promos; skip it for ordinary episodes.

## Files

Each video gets `social/higgsfield/<NNN-slug>/`, which is git-ignored. Use it as
the project folder the step skills write into (`plan.json`, `stills/`, `clips/`,
`voice/`, `edit/`, `qa/`, `jobs.json`). Videos never go in git. No new branch for
a video, as in `social-media`.

## Arabic captions on this machine

`auto-edit-skill/scripts/captions.py` needs Pillow with raqm and an Arabic font.
When this was written, `tools/.venv` had Pillow without raqm. Check before the edit:

```bash
tools/.venv/bin/python -c "from PIL import features; print(features.check('raqm'))"
```

If it prints `False`, ask the user before installing anything. The other route is
to draw the captions in Remotion with the app's fonts, as `social-media` does.
For word times, `tools/.venv` has `mlx-whisper`; the step skill's `faster-whisper`
isn't installed.

## To decide

- Usual length, and how many scenes per video
- Credit limit per video
- Whether these videos open with the logo intro and close with the end card
- Captions: `captions.py` or Remotion
- What to deliver, and where it goes on Drive
