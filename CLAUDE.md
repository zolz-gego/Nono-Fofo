# Nono & Fofo

## Git workflow (every chat)

- **Exception: social media videos** (`social/`, the `social-media` skill) don't get a new branch; stay on the current one. Only resources and the skill go in git, never videos (see the skill's "Git" section).
- **Start of every chat:** before making any file changes, create a new branch from the latest default branch:
  1. `git fetch origin` and check out the default branch, then pull it.
  2. `git checkout -b <type>/<short-kebab-description>` (e.g. `feat/sound-board`, `fix/map-audio-loop`), named after the task in the first message.
  - If the session is already on a non-default branch created for this chat (or in a worktree the app made), use it instead of creating another.
- **Work on that branch only.** Commit as you go with clear messages. Never commit directly to the default branch.
- **When the user says the task is completed** (e.g. "done", "task completed", "ship it"):
  1. **Ask the user whether to add screenshots** for this task. Only if they say yes, screenshot every screen the task added or changed and save it in `screenshots/` (see "Screenshots" below).
  2. Then, without asking for any more confirmation, commit any remaining changes (including the screenshots, if any).
  3. `git push -u origin <branch>`.
  4. Open a PR into `dev` with `gh pr create --base dev`. Give it a clear title and a body that summarizes what changed and why, and embed each new or updated screenshot (if any).
  5. Merge that PR (`gh pr merge --merge`).
  6. Open a PR from `dev` into `main` (`gh pr create --base main --head dev`) with a title and body summarizing the change, then merge it too (`gh pr merge --merge`).
  7. Reply with both PR links.
- Don't open a PR before the user says the task is completed.

## Writing (every chat)

- Use the `humanizer` skill (`.claude/skills/humanizer/SKILL.md`) for all prose: chat replies, docs, app text, captions, scripts, commit messages and PR text. Load it once per chat before the first piece of real writing, apply it privately, and show only the finished text.
- It is written for English. In Egyptian Arabic, fix the same habits by rewriting in fresh Egyptian, and keep tashkeel, Coptic spellings, voice emotion tags and any wording the user approved.
- Leave code, commands, paths, data and quotes alone. Rules set by the user or a project skill win over it.
- Every skill in `.claude/skills/` points to it near the top. When you add or update a skill, make sure it has that note (updating a third-party skill overwrites it).

## Craft tools (every chat)

Use these on your own whenever the work calls for them. Don't wait for the user to name them.

- **Videos, songs, carousels, thumbnails:** follow the "Craft tools" section of the project skill you're using. The shared rules are in `.claude/skills/social-media/references/craft-tools.md`. Any new project skill that makes pictures, motion or sound gets the same section.
- **Games and app screens (Flutter):**
  - `impeccable`: before designing or changing a screen, read `craft-floor.md` and the guide that fits (`layout.md`, `animate.md`, `onboard.md`…) in `.claude/skills/impeccable/reference/`. Before calling it finished, check it against `audit.native.md` on real screenshots: touch targets, contrast, reduced motion, text that grows. Its `detect` command can't read Dart. Skip its PRODUCT.md interview unless the user runs `/impeccable init`.
  - `earshot`: make missing sound effects with `earshot make`, and check new or changed ones with `earshot measure` (level, cut-off ends) before adding them through the app's sound pipeline.
  - GSAP is for the web and can't run in Flutter. Use Flutter or Flame animation there.
- **3D objects (`Blender`):** installed at `/Applications/Blender.app/Contents/MacOS/Blender`. For video objects, follow "Blender" in `craft-tools.md`. The app and games stay 2D: use it there only if the user asks, as a flat picture.
- **Every video request:** check "Which video skill to add" in `craft-tools.md` and load `motionmaxxing` (promos, teasers, moving text), `video-short` (someone talking to the camera) or `video-explainer` (a topic explained) when it fits. Don't download their extra tools.
- **Video pace and cuts:** `cinetic-studio`, as `craft-tools.md` explains. Its calm, widescreen house style doesn't apply here.
- **Web pages:** `impeccable` for the design and the `gsap-*` skills for motion.
- The user's decisions, the game rules and "UI conventions" below win over all these tools. The app is bright and bouncy on purpose.

## UI conventions

- Every screen's `Scaffold` uses `AppTopBar` (`app/lib/core/widgets/app_top_bar.dart`) as its `appBar`, so the logo shows on every screen. Inner pages pass `onLogoTap` to go home.
- **Games are the exception:** a game page uses `GameScaffold` (`app/lib/features/games/shell/presentation/game_scaffold.dart`) instead. While playing it is full screen with no top bar, and a see-through settings button (top left in Arabic, top right in English) pauses the game and opens a pop-up with resume, the game's own `GameAction`s, home, language and sound. Pass `onPause`/`onResume` to stop the game's engine, clock and `GameTimers`; set `playing: false` for a picker inside the page (it gets the normal top bar). Game HUDs leave `GameScaffold.cornerSize` free at the top end.
- Small icons (buttons, labels, list items) use Font Awesome through `font_awesome_flutter`: add the icon to `AppIcons` (`app/lib/core/theme/app_icons.dart`) and show it with `FaIcon(AppIcons.xxx)`. Don't add image files for small icons. Image assets are only for the logo, characters, and illustrations.

## Screenshots

- Capture from the web build (the `app-web` preview in `.claude/launch.json`) at 1280×800 (tablet landscape), in the built-in browser.
- Save as JPG in `screenshots/`, named `NN-screen-name.jpg` (e.g. `08-settings.jpg`): continue the numbering for a new screen, and overwrite the existing file for a changed one.
- Add or update the screen's section in `screenshots/README.md` (a heading, one line on what the screen does, and the image).
- If a screen also looks different in English, add an `-english` shot too (e.g. `07-home-english.jpg`).

## Social media videos

- TikTok / Instagram videos live in `social/` and follow the `social-media` skill (`.claude/skills/social-media/SKILL.md`). The videos themselves (`social/videos/`, `social/previews/`, `social/out/`, the logo intro) are local only and git-ignored.
- Any new resource made for the videos (sound, image, icon) goes in `social/assets/` and is registered in `social/assets/manifest.json` and the asset catalog in `social/README.md`. App assets (characters, colors, fonts, music, SFX) stay in the app; the videos pick them up automatically.
