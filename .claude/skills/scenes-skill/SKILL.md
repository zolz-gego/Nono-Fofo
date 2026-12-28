---
name: scenes-skill
description: Render a locked video plan with Higgsfield, quote costs, check a single pilot and resume approved scenes using shared references. Use for scene generation and continuity checks.
metadata:
  version: "1.6.0"
---

# Scenes with Muse Video 2

**Writing:** run any prose you write for a person while using this skill (replies,
docs, copy, commit and PR text) through the `humanizer` skill before showing it.
Leave code, commands and exact values alone.

Step 2 of the "video studio" workflow:

```
video-plan -> scenes -> voice-and-avatar -> auto-edit -> quality-gate
              (this skill)
```

For generation use a locked `plan.json` or its approved active version. For a quote alone use the draft. Return to video-plan-skill if a requested render has no locked plan.

Output: `clips/block01.mp4 ...`, `stills/reference.png`, `assets/product_9x16.png` (and `_16x9`) for a product ad, `qa/scenes-check.md`, and `jobs.json`.

## 0. Check before spending

Read references/model-preflight.md. Run models_explore with action search, then action get, to verify the exact target or expressly authorized alternative. Save the live schema. Check get_preferences if available and keep a consistent project folder. A request for pricing alone only needs a draft. For generation read the active locked plan. If any block length, ratio, reference or audio choice is unsupported, explain what would change, obtain agreement and save an updated plan before charging.

## 1. Write the prompts

For each block with `visual: generated`, write one prompt from `blocks[n].scene` and the `style_key`. Skip `product_screenshot` blocks: they are captured in step 1b, never generated. Render each block at max(4, ceil(seconds)) seconds (Muse takes 4 to 30 whole seconds); the edit trims a 3 s shot. Follow `references/prompt-rules.md`. Use the actual approved model name in the render log. The rules that matter most:

- **Describe the scene, not the picture.** No `cinematic`, `8k`, `50mm`, `bokeh`, `film grain`, `moody`, `photorealistic`.
- **Light as a fact.** Name real light sources: a window, a lamp, the sun behind a building.
- **Camera as a fixed position.** Where it stands, the distance, what always stays in frame. Add `stays at the same distance for the whole shot`.
- **Actions with ends.** One action per 4 to 5 s. Say how the clip ends.
- **Audio: line** naming each sound source.
- **Speech.** If `on_screen_speech` is true, put the exact line in quotes (1 or 2 short lines per 8 s max). For tts or silent blocks write `Nobody speaks.` For native narration specify an off-camera voice and the exact line once.
- **No burned-in text.** Captions come later, so end with `No subtitles, no on-screen text.`
- **Same words for the same things.** Copy the style key sentences word for word into every prompt. Describe a recurring person with the exact same sentence every time.
- Aspect ratio from `platforms[0]` (usually 9:16). Make 16:9 later by reframing or a separate render, only if the plan asks.

Save prompts into `prompts.json` keyed by block number.

## 1b. Capture the product shot (product ads)

If the plan has `product_shot`, capture the live page at `product_shot.url` with a browser tool. Free, no credits.
- Set the viewport so the screenshot is the output size: 540x960 at device scale 2 for `assets/product_9x16.png` (1080x1920), and 1920x1080 for `assets/product_16x9.png` if the plan asks for 16:9.
- Wait for the page to finish loading. Close cookie banners by declining. Scroll so the part named in the block's `scene` is in view.
- Look at the image: it is the real, current page, the text named in `product_shot.note` is sharp and readable, and nothing private shows. Only the user's own product.
- Show it to the user with the reference image in step 3.

## 2. Quote the entire requested scope

Show per-block estimate_video_cost quotes using the verified settings. Separate style-frame and identity image costs via estimate_image_cost, voice, optional music, avatar, analysis and retries. Quote tentative reference-dependent requests as provisional until the reference exists. If exact costs cannot be bounded, stop before spending beyond approval. Check that the creator approved each paid stage, including the first still. Never infer a whole batch from one sample.

## 3. One reference image for every scene

Make or pick **one** reference image before the first generated block, and build every generated scene from it. Scenes rendered from words alone drift: light, colours and place change from cut to cut.
- Use an approved existing image if the user has one (a photo of the real place or product, with rights confirmed). Otherwise generate one still from the plan's `reference_image` and `style_key`: verify the image model with models_explore (action search, then action get), quote it with estimate_image_cost, and generate after approval. Save it as `stills/reference.png`.
- Look at it, show it to the user and get the look approved before any video is generated. A weak still makes every scene weak: regenerate it rather than going on.
- Pass the same image in every block, in the role the live schema gives for reference images (for Muse Video 2: `image_references`). Same media ID in every block, never a different image per block. Record the ID in the project notes and `jobs.json`.
- If only a single text-to-video test is authorized, skip the still and mark continuity untested. If the model takes no image reference, say so before generating and mark continuity at risk.

Recheck the exact quote including any approved reference IDs. For approval show the model, prompt, seconds, resolution, audio setting and credits. Use the same IDs and supported roles in every approved block.

## 4. One pilot block alone

1. Generate the first `generated` block with `generate_video`: that is the pilot. A `product_screenshot` block is never generated, even when it opens the video. Write the job id to `jobs.json` under its block number the moment it returns:
   ```json
   { "1": { "job_id": "...", "status": "submitted", "prompt_hash": "...", "quoted_credits": null, "actual_credits": null } }
   ```
2. Wait with `jobs_wait`. On success, save a stable media ID or non-sensitive result path, download to `clips/blockNN.mp4` with its block number (locally, or in the Higgsfield sandbox with `sandbox_exec` + `curl` when there is no local shell).
3. Check it: make a contact sheet (see `quality-gate-skill`), look at it. Check: style matches the frame, the person or product matches the reference, no text or subtitles, the action finished, the camera held its distance.
4. Show it to the user. Stop for approval. Before a paid retry, identify the defect and obtain authorization for its quote. Respect the agreed cap and the limit of two fix rounds.

## 5. Batch the rest

1. After explicit approval of the inspected scene, remaining scope and cost, submit only the remaining authorized `generated` blocks with `generate_video_batch` (or one by one). Same model, same aspect ratio, same reference media ids and roles, same style key sentences.
2. Write each job id to `jobs.json` as soon as it returns.
3. Wait with `jobs_wait`. Download each clip with its block number in the name.
4. Go to step 6 when every generated block is back and every product shot is captured and approved.

## 6. Check every scene, regenerate the weak ones

Before voice or edit, check all scenes together against the plan. Expect to remake one or two; include them in the quote as possible retries.
1. Make one contact sheet per clip, one frame per second (recipe: `quality-gate-skill/references/checks.md` §6), and look at all of them side by side, in block order.
2. For each `generated` block check: the action in `scene` happens and ends; the shot size is the planned one; it looks like the reference image (place, light, colours); no text, subtitles, logos, extra people or broken hands; when it opens the video, it moves in its first frame; it sits well next to the blocks before and after. For a `product_screenshot` block check the PNG instead: it shows the approved page, its text reads at phone size, and nothing private shows. It has no motion yet: the edit adds its push-in, and quality-gate checks the opening on the export.
3. Write `qa/scenes-check.md`: one row per block with pass or weak and what is wrong.
4. A weak `product_screenshot` block goes back to step 1b: capture the page again, fix what was wrong (the viewport, a private detail, a crop), and check it again here. It is never generated or rendered. For each weak `generated` block, write a fixed prompt (say what changed and why) and render it fresh with the same reference image. Do not use the model's edit mode to repair a scene: an edit keeps the flaws. Quote and ask before each paid retry. Save as `block03_v2.mp4`. At most 2 retries per block, then report the problem and let the user decide.
5. Hand off only when every block passes or the user accepts a named weakness.

## Resume and safety rules

- **Before any submit, read `jobs.json`.** If a block has a job id with status `queued`, `pending`, `submitted`, `in_progress` or `running`, poll it. Never submit it again.
- On a timeout or an unknown result, check the saved job id. Do not resubmit until you know the outcome.
- If the chat restarts, rebuild state from `jobs.json` and the files in `clips/`. Continue from the first `generated` block without a finished clip. A `product_screenshot` block is done once its approved screenshot is saved.
- Never overwrite a finished clip. A redo is saved as `block03_v2.mp4`, and `jobs.json` records which version is current.

## Hand off

When every block has an approved clip, report: block count, total seconds, measured credits or labeled estimates, the scenes-check results (blocks remade and why), any block with a known weakness. Then: "Next: voice and avatar?" (`voice-and-avatar-skill`), or straight to `auto-edit-skill` if the clips carry their own speech.

## Never

- Never invent model parameters. Read the live schema.
- Never batch before the pilot block is approved.
- Never change references between blocks.
- Never generate a scene without the approved reference image, unless step 3's test exception applies.
- Never generate the product's UI. Use the real screenshot.
- Never fix a weak scene in edit mode. Regenerate it.
- Never use real brands, people, films or songs in prompts.
