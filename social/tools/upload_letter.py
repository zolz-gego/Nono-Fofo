"""Upload a letter's posts to Google Drive, one folder per letter (rclone).

    python3 social/tools/upload_letter.py <NN-letter> [video|carousel|handwriting ...] [--dry-run]

social/letters.json says which story video, carousel and whiteboard video belong
to each letter. On Drive every letter gets the same three folders:

    Letters/<NN-letter>/video/        video.mp4, thumbnail.jpg, post.md
    Letters/<NN-letter>/carousel/     01-thumbnail.png, 02.png ... 10.png, post.md
    Letters/<NN-letter>/handwriting/  video.mp4, thumbnail.jpg, story.mp4, post.md

Parts that aren't released yet are skipped with a message. Re-running replaces
changed files and skips unchanged ones. Needs the `gdrive:` rclone remote.
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

SOCIAL = Path(__file__).resolve().parents[1]
DEST = "gdrive:Letters"
PARTS = ["video", "carousel", "handwriting"]


def files_for(part: str, name: str) -> dict[str, Path]:
    """Name on Drive -> local file."""
    if part == "carousel":
        slides = sorted((SOCIAL / "out/carousels" / name).glob("[0-9][0-9].png"))
        files = {("01-thumbnail.png" if s.stem == "01" else s.name): s for s in slides}
        files.setdefault("01-thumbnail.png", SOCIAL / "out/carousels" / name / "01.png")
        # The caption lives with the word list: rendering wipes out/carousels/<name>/.
        files["post.md"] = SOCIAL / "carousels" / f"{name}.post.md"
        return files
    if part == "video":
        out, names = SOCIAL / "out/release" / name, ["video.mp4", "thumbnail.jpg", "post.md"]
    else:
        out = SOCIAL / "whiteboard/out" / name
        names = ["video.mp4", "thumbnail.jpg", "story.mp4", "post.md"]
    return {n: out / n for n in names}


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    extra = ["--dry-run"] if "--dry-run" in sys.argv else []
    letters = json.loads((SOCIAL / "letters.json").read_text())
    if not args or args[0] not in letters or set(args[1:]) - set(PARTS):
        sys.exit(f"{__doc__}\nLetters: {', '.join(letters)}")
    if not shutil.which("rclone"):
        sys.exit("rclone not found (brew install rclone, then rclone config)")
    letter = args[0]
    for part in args[1:] or PARTS:
        files = files_for(part, letters[letter][part])
        missing = [n for n, p in files.items() if not p.exists()]
        if missing:
            print(f"{part}: skipped, not ready (missing {', '.join(missing)})")
            continue
        for name, path in files.items():
            target = f"{DEST}/{letter}/{part}/{name}"
            subprocess.run(["rclone", "copyto", str(path), target, *extra], check=True)
        print(f"{part}: {len(files)} files -> {DEST}/{letter}/{part}")


if __name__ == "__main__":
    main()
