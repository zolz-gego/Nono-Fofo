---
name: video-plan-skill
description: Plan a faceless, presenter or mixed short video from a topic, reference links or a brief. Use for evidence, scene timing, voice budgets and plan approval before generation.
metadata:
  version: "1.5.0"
---

# Video plan for Muse Video 2

**Writing:** run any prose you write for a person while using this skill (replies,
docs, copy, commit and PR text) through the `humanizer` skill before showing it.
Leave code, commands and exact values alone.

Step 1 of the "video studio" workflow:

```
video-plan -> scenes -> voice-and-avatar -> auto-edit -> quality-gate
(this skill)
```

Later skills read the active locked plan. Planning and public research can be free. Video analysis costs extra and needs separate authorization.

## 1. Read the inputs

Accept any of these:
- an idea in one line;
- `brief.md` from `content-brief-skill` (use its angles, hooks, proof points and CTA as given);
- 1 to 5 reference videos the user likes;
- the user's own footage to edit (then the plan describes cuts, not new scenes).

**References.** Follow references/social-evidence.md. If requested and no links are supplied, find up to three comparable public references. Apply the stated per-account baseline. Label metadata-only cases and inaccessible metrics. Capture verified hook type, shot lengths, caption placement, first product appearance, speech pace and ending. Reuse patterns only. No paid analysis by default.

## 1b. Study 3 live ads first

Before writing any block, study three ads that are running now in the same niche. Do this for every ad or promo plan, even when the user gave an idea and no links. A plan written without it tends to come out generic; a plan that borrows from ads that already run comes out sharper.

1. **Find them.** Search the public [Meta Ad Library](https://www.facebook.com/ads/library/) for active ads, filtered by the target country and the niche's keywords or competitor names. Use any connected ad search instead if there is one (for example a Firecrawl or Meta ad-library search). If `market-report.md` from market-research-skill has fresh competitor ads (section C), start from those. Pick video ads with status active, in the same niche and audience, vertical when the plan is 9:16. Prefer ads that have run 30 days or more.
2. **Break each one down** from what you can actually see: playback, the library's preview, captions or transcript. For each ad record:
   - advertiser, ad ID or URL, status, start date, the date you looked;
   - **hook** (first 3 s): what is on screen, the first words, any on-screen text;
   - **shots and pace**: number of shots, shot lengths, where the cuts fall against the voice;
   - **captions**: size, position, words per chunk, highlight colour;
   - **product**: whether and when the real product or its UI appears;
   - **CTA**: the words, when it comes, how it is shown.
   Mark anything you could not observe as unknown. Never guess cuts or speech. Paid video analysis still needs approval (social-evidence.md).
3. **Borrow, name it.** In `ad_study` save the three breakdowns. In `borrowed_patterns` name at least one pattern each for hook, pace, captions and CTA, and the ad it comes from, for example "hook: question over a hands-on-keyboard shot, from ad 2". Borrow patterns only: never their wording, footage, brand, people or music, and keep their names out of generation prompts.
4. If fewer than three active ads can be found or opened, use what you have, say how many and why in `ad_study`, and tell the user in the plan summary.

Show the user a short table of the three ads (hook, pace, captions, CTA) with the plan table in step 4.

## 2. Ask one bundled question

Find what is missing and ask it all in **one** message, with a default for each item. Example:

> Before I lock the plan, please confirm or change:
> 1. Length: 30 s
> 2. Format: faceless (b-roll + voiceover) / avatar (a talking presenter) / mixed
> 3. Platform: 9:16 for Shorts, Reels, TikTok. Also 16:9? no
> 4. Voice: calm female, English, US
> 5. Captions: yes, 2 to 4 words, bold, centred
> 6. Music: soft, low, no vocals
> 7. CTA: "Link in bio"
> 8. Visual style: real footage, daylight, small workshop

If the user says "just go", use the defaults and say which ones you used. Never ask a second round of questions unless an answer contradicts another.

## 3. Build the plan

### Timing rules
- **Hook in the first 1.5 s.** The first frame must already show something moving or a person mid-action. The first words state the problem, the surprise or the result. No logo intro, no "Hey guys".
- **Shots of 3 to 5 s, cut on the voice.** One scene per block (one Muse Video 2 clip). Vary the lengths, for example 4+4+5+4 s; never make every block the same length. Put each cut at the end of a sentence or phrase. A sentence longer than its shot is split at a phrase break across two blocks. Muse renders 4 s at the least, so a 3 s shot is rendered at 4 s and trimmed in the edit. Go above 5 s only when an action cannot finish sooner, and say why in the plan.
- **Word budget: 2.2 to 2.6 spoken words per second.** A 4 s block takes 8 to 10 words. A 5 s block takes 11 to 13. Write the line, count the words, cut until it fits. Leave about 0.3 s of air at the end of each block.
- **English tech words in English letters.** In an Arabic voice line (or any language not written in Latin letters), write English tech words, tool and product names as English spells them: `عايز الـ coding agents`, `تعمله clone`, `bot`, not `الكودينج إيجنتس`, `كلون`, `بوت`. The voice model reads Arabic spelling as Arabic and says the word wrong (`بوت` came out as "boot"). Words Egyptians say in Arabic stay Arabic (تطبيق، أداة). Write a URL the way it is said (`nagdy dot ai`) and its written form in `caption_text`. Each English word counts as one word in the budget, and the captions show the same spelling.
- **CTA in the last block**, said and shown, 3 s minimum.
- For explainers use an arc: hook, build, turn, payoff. For ads: problem, product, proof, CTA.

### Shots
- For each block write a scene in the Muse Video 2 style: who, where, what happens with an end, light source, camera position. See `scenes-skill` for the full rules.
- Alternate shot sizes between blocks (wide, medium, close detail) so the cut feels alive.
- Set audio_mode for each block to tts, native, on_camera or silent. For tts keep speech out of the video prompt. A native off-camera narrator requires a model with verified native audio and a user-approved narration choice. Keep on_screen_speech true only for visible speech.
- **One real product shot.** When the video sells a product that has a page or an app (a site, a course library, an app screen), one block shows a real screenshot of it instead of a generated scene: set that block's `visual` to `product_screenshot` and fill `product_shot`. Place it where the voice names the product or what it gives, usually just before the CTA. Capture only the user's own product, from the live page, with nothing private on screen (no signed-in names, emails, or prices the plan leaves out). Never ask a video model to draw the UI: it garbles text.
- Faces or presenters only when the user asked for them.

### Style key
One paragraph every generated scene will share: place type, time of day, light sources, wardrobe, colours of real objects, camera behaviour. Example: "A small ceramics workshop, morning daylight from a big window on the left, clay dust on the wooden table, the potter wears a dark green apron, hand-held camera at chest height." Then describe the **one reference image** every scene will be built from (`reference_image`): what it shows, in the style key's words. scenes-skill makes or picks it and gets it approved before block 1, so the look holds across scenes.

### Captions, music, CTA
- Caption style: words per chunk (2 to 4), case, font, position (centre, lower third above the app buttons), highlight colour for emphasis words. The font must have the script's letters: for Arabic use Tajawal ExtraBold (or Noto Sans Arabic Bold); Montserrat has no Arabic letters.
- Caption text: captions show `voice_line` unless a block sets `caption_text` (for example a URL written as nagdy.ai/library where the voice says "nagdy dot ai").
- Emphasis words: 1 per block at most. These get a punch-in zoom in the edit.
- Music mood: tempo, instruments, "no vocals". Volume always under the voice.

## 4. Write plan.json

Use the schema in `references/plan-schema.md`. Then show the user a short table:

| Block | Time | Voice line (words) | Scene | Emphasis |
|---|---|---|---|---|

If the user requests pricing, follow the scenes-skill quote procedure without starting a job. Identify separate charges and assumptions. Ask for approval of the plan. When the user says yes, set `"locked": true` and save. Record the active filename in the project notes. Send this exact filename to all subsequent skills. Locking alone never approves charges. After the lock:
- later skills must not change the voice lines, block count or style key without asking;
- any change creates `plan.v2.json` and keeps the old file.

## 5. Checks before locking

- Sum of block durations = target length (within 1 s).
- Every voice line is inside its word budget.
- Block 1 voice line and scene deliver the hook within 1.5 s.
- CTA block exists.
- Block lengths are 3 to 5 s (longer only with a stated reason) and not all equal. Cuts fall on phrase ends.
- A product ad has one `product_screenshot` block with its URL.
- `reference_image` is described.
- `ad_study` holds three active ads (or says why fewer), and every entry in `borrowed_patterns` names its ad.
- Every factual claim has a source in `sources` or is removed.
- Keep third-party brands, people, films and songs out of generation prompts. Retain actual evidence links in source notes. Use only approved user assets.

## Never

- Never start generation from this skill.
- Never write an ad plan before the ad study in step 1b.
- Bundle creative questions together. Keep consent and paid approvals separate.
- Never speed up the voice to fit the words. Cut words instead. (A user-chosen `voice.tempo` for a voice that sounds too slow is a voice setting, not a fit; budget words with the tempo applied.)
