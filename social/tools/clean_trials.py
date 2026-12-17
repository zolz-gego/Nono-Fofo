"""Delete the trials of a finished post and keep only what was exported.

    python3 social/tools/clean_trials.py <folder> [--yes]

<folder> is a social video (010-aswan-o), a website tutorial (02-writing), a
whiteboard letter (wb-03-iota-ar) or a song (ei-iota). Without --yes it only
lists the files. It refuses while the finished set is incomplete, so a post
still in progress never loses its drafts.

Trials: drafts, test renders, stills, cover previews, the old picture kept by
whiteboard --audio-only, and a song's takes. Always kept: the finished set
(video, thumbnail, captions, story), and everything needed to edit and export
again (script, voice, spec, recording, lyrics, final audio, generated project).
"""

import shutil
import sys
from pathlib import Path

SOCIAL = Path(__file__).resolve().parents[1]
ROOT = SOCIAL.parent
SET = ["video.mp4", "thumbnail.jpg", "post.md"]


def finished_set(name: str) -> tuple[Path, list[str]]:
    """Where the finished files go, and which ones there must be."""
    if (SOCIAL / "whiteboard/videos" / name).is_dir():
        return SOCIAL / "whiteboard/out" / name, [*SET, "story.mp4"]
    if (SOCIAL / "songs" / name).is_dir():
        return SOCIAL / "songs" / name, [*SET, "song.mp3"]
    if (SOCIAL / "videos" / name).is_dir() or (SOCIAL / "tutorials" / name).is_dir():
        return SOCIAL / "out/release" / name, SET
    sys.exit(f"no video, tutorial, whiteboard letter or song called {name!r}")


def trials(name: str) -> list[Path]:
    out = SOCIAL / "out"
    found = []
    for folder in (out, out / "covers", SOCIAL / "previews"):
        if folder.is_dir():
            # the name itself or name@3s / name-draft2 / name.mp4, never another post's name that starts the same
            found += [p for p in folder.iterdir() if p.is_file() and p.name.startswith(name) and p.name[len(name) :][:1] in ("@", "-", "_", ".")]
    board = SOCIAL / "whiteboard/out" / name
    if board.is_dir():
        found += [*board.glob("draft*"), *board.glob("*.orig.mp4")]
    if (SOCIAL / "songs" / name).is_dir():
        found += [p for p in (out / "songs" / name, ROOT / "Sounds/songs" / f"{name}-song/takes") if p.is_dir()]
    return sorted(set(found))


def size(p: Path) -> int:
    return sum(f.stat().st_size for f in p.rglob("*") if f.is_file()) if p.is_dir() else p.stat().st_size


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--yes"]
    if len(args) != 1 or args[0].startswith("-") or Path(args[0]).name != args[0] or args[0] in (".", ".."):
        sys.exit(__doc__)
    name = args[0]
    where, needed = finished_set(name)
    missing = [f for f in needed if not (where / f).is_file() or not (where / f).stat().st_size]
    if missing:
        sys.exit(f"{name} isn't finished, nothing deleted: {where} has no {', '.join(missing)}")
    found = trials(name)
    if not found:
        print(f"{name}: no trials left")
        return
    delete = "--yes" in sys.argv
    total = 0
    for p in found:
        total += size(p)
        print(f"{'deleted' if delete else 'trial'}  {p.relative_to(ROOT)}")
        if delete:
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    print(f"{name}: {len(found)} trials, {total / 1e6:.0f} MB {'deleted' if delete else '(add --yes to delete)'}; kept {where.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
