# Plan schema

This complete draft covers 30 seconds. Keep the names shown. Fill references only with observed evidence. Use the active version of the plan and retain previous files.

```json
{
  "version": 1,
  "locked": false,
  "title": "Why coffee tastes bitter at home",
  "format": "faceless",
  "platforms": [
    "9:16"
  ],
  "extra_ratios": [
    "16:9"
  ],
  "target_seconds": 30,
  "language": "en",
  "voice": {
    "kind": "preset",
    "description": "calm male, US",
    "voice_id": null,
    "tempo": 1.0
  },
  "avatar": null,
  "style_key": "Light maple kitchen counter, plain blue ceramic mug. Daylight comes from a window on the left. Fixed overhead camera.",
  "reference_image": "One still of the maple counter and the blue mug in morning window light, shot from the fixed overhead camera. Every block uses it as image_references.",
  "product_shot": null,
  "captions": {
    "enabled": true,
    "words_per_chunk": [
      2,
      4
    ],
    "case": "natural",
    "font": "Montserrat Bold",
    "position": "lower_third",
    "highlight_color": "#FFD400",
    "target_words": 3
  },
  "music": {
    "mood": "quiet plucked keys, no vocals",
    "under_voice": true
  },
  "cta": {
    "text": "Save this test",
    "block": 7
  },
  "blocks": [
    {
      "n": 1,
      "role": "hook",
      "start": 0,
      "seconds": 5,
      "voice_line": "Bitter coffee at home? Try a coarser grind on your next brew.",
      "word_budget": [
        11,
        13
      ],
      "emphasis_word": "coarser",
      "shot_size": "close",
      "scene": "Dark beans fall from a steel scoop onto a maple counter beside a plain blue mug, then settle.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 2,
      "role": "build",
      "start": 5,
      "seconds": 4,
      "voice_line": "Brew one cup the same way you always do.",
      "word_budget": [
        8,
        10
      ],
      "emphasis_word": "same",
      "shot_size": "wide",
      "scene": "A glass server fills over a scale and comes to rest.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 3,
      "role": "build",
      "start": 9,
      "seconds": 5,
      "voice_line": "Grounds that are too fine can pull out more bitterness than you like.",
      "word_budget": [
        11,
        13
      ],
      "emphasis_word": "bitterness",
      "shot_size": "close",
      "scene": "A teaspoon drops fine coffee grounds onto a saucer and lifts away.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 4,
      "role": "turn",
      "start": 14,
      "seconds": 4,
      "voice_line": "Turn your grinder one step coarser and brew again.",
      "word_budget": [
        8,
        10
      ],
      "emphasis_word": "step",
      "shot_size": "medium",
      "scene": "An adult hand turns a grinder dial one click and leaves the frame.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 5,
      "role": "build",
      "start": 18,
      "seconds": 4,
      "voice_line": "Keep the coffee and water the same, and brew again.",
      "word_budget": [
        8,
        10
      ],
      "emphasis_word": "again",
      "shot_size": "close",
      "scene": "Water pours into a paper filter, then the stream stops.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 6,
      "role": "payoff",
      "start": 22,
      "seconds": 4,
      "voice_line": "Taste both. If it tastes sour, go halfway back.",
      "word_budget": [
        8,
        10
      ],
      "emphasis_word": "sour",
      "shot_size": "wide",
      "scene": "A second cup slides beside the blue mug and stops.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    },
    {
      "n": 7,
      "role": "cta",
      "start": 26,
      "seconds": 4,
      "voice_line": "Save this test and change one thing tomorrow.",
      "word_budget": [
        8,
        10
      ],
      "emphasis_word": "Save",
      "shot_size": "medium",
      "scene": "An adult hand selects the blue mug and lifts it out of frame.",
      "on_screen_speech": false,
      "audio_mode": "tts",
      "visual": "generated"
    }
  ],
  "references": [],
  "ad_study": [
    {
      "n": 1,
      "advertiser": "<advertiser>",
      "url": "<ad library link>",
      "status": "active",
      "started": "2026-10-02",
      "observed": "2026-12-18",
      "hook": "Hands grind beans in close-up; first words ask a question; no on-screen text.",
      "shots": "5 shots, 3-5 s each, cuts on sentence ends",
      "captions": "3 words, centre, white with yellow highlight",
      "product": "Product shown at 6 s",
      "cta": "Spoken and shown in the last 3 s",
      "unknown": []
    }
  ],
  "borrowed_patterns": [
    {
      "part": "hook",
      "pattern": "Open on hands mid-action with a spoken question",
      "from_ad": 1
    }
  ],
  "sources": [
    {
      "claim": "Test a coarser grind when over-extraction causes bitterness. Too coarse can taste sour.",
      "url": "https://www.youtube.com/watch?v=fTe1e1iYUhw"
    }
  ]
}
```

- format accepts faceless, avatar or mixed. For a presenter include avatar.image, avatar.consent, avatar.layout, avatar.pip_corner and layout_by_block. Obtain explicit consent for a real person. For a cloned voice record the owner’s permission and date.
- voice.tempo is 1.0 unless the user asks for a faster or slower voice (range 0.90 to 1.20; voice-and-avatar-skill picks it by ear with them). It applies to every tts take alike. With a tempo above 1.0, budget the words of each line against seconds × tempo.
- voice.kind may be preset, clone, native or none. Store the returned voice_type and voice_id when needed. Resolve audio_mode per block before locking. Use tts for separate speech, native for an off-camera voice in the video, on_camera for a visible speaker and silent for no speech. For silent blocks leave voice_line empty and skip speech checks. Record explicit exceptions for purely visual CTA or hook requirements.
- In a voice_line that is not in English, write English tech words in English letters (`عايز الـ coding agents`, not `الكودينج إيجنتس`), so the voice says them in English.
- Include up to one emphasis word per block. Its spelling must match the final voice line. Count spoken words against [floor(seconds × 2.2), floor(seconds × 2.6)]. Confirm fit with real take measurements.
- captions.font must contain the script's letters. This English example uses Montserrat Bold; for an Arabic plan (language "ar") use "Tajawal ExtraBold" (fallback "Noto Sans Arabic Bold"), since Montserrat has no Arabic letters. A block may add caption_text when the screen should read differently from the voice line (a URL, a brand spelling); captions and QA then use caption_text.
- Each block has `visual`: `generated` (a Muse Video 2 scene) or `product_screenshot` (the real page, no generation). A product ad sets `product_shot` to {"url": "<live page>", "block": <n>, "note": "what must be readable"}; other plans leave it null. A product_screenshot block still has `voice_line`, `seconds` and `emphasis_word`; its `scene` says what part of the page shows.
- `reference_image` describes the one image every generated scene is built from. scenes-skill records the approved file and media ID next to it.
- `seconds` is the shot length in the edit, 3 to 5 s as a rule. Muse renders 4 to 30 whole seconds, so scenes-skill renders max(4, ceil(seconds)) and auto-edit trims.
- Verify sequential starts with no gaps and that last start plus seconds equals the target. A short pilot needs a separate target. If only one scene is rendered, evaluate the sample against that scope while leaving full-project checks pending.
- For each reference record URL, evidence type, pattern, sample size and limitations. For each factual claim include a verifiable source. Keep sensitive information out of prompts.
- ad_study holds the three live ads studied in step 1b of the skill (fewer only with the reason in a note entry). borrowed_patterns covers at least hook, pace, captions and cta, each pointing at an ad_study entry by n. Record only what was observed; list the rest under unknown.
