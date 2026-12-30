"""Cut a raw take and master it: fades, optional speed-up, -14 LUFS, wav + 256k mp3.

    tools/.venv/bin/python .claude/skills/letter-song/scripts/finish.py <in.wav> <out without extension> <start s> <end s> [--tempo 1.0] [--fade 0.5]

Start just before the first sung word (or on the beat before it), end after 2-3 s
of music: never right on the last word.
"""
import argparse
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

REMOTION = Path(__file__).resolve().parents[4] / "social/remotion"
LOUD = "loudnorm=I=-14:TP=-1.5:LRA=11"


def ff(*args: str) -> str:
    r = subprocess.run(["npx", "remotion", "ffmpeg", "-hide_banner", "-y", *args], cwd=REMOTION, capture_output=True, text=True, stdin=subprocess.DEVNULL)
    if r.returncode:
        sys.exit((r.stdout + r.stderr)[-1500:])
    return r.stdout + r.stderr


def stats(text: str) -> dict:
    i = text.rindex("{")
    return json.loads(text[i : text.rindex("}") + 1])


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("start", type=float)
    p.add_argument("end", type=float)
    p.add_argument("--tempo", type=float, default=1.0)
    p.add_argument("--fade", type=float, default=0.5, help="fade-out seconds")
    a = p.parse_args()
    with wave.open(str(a.src)) as w:
        sr, ch = w.getframerate(), w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, ch).astype(float) / 32768
    x = x[int(a.start * sr) : int(a.end * sr)].copy()
    n = int(0.04 * sr)
    x[:n] *= np.linspace(0, 1, n)[:, None]
    n = int(a.fade * sr)
    x[-n:] *= (np.cos(np.linspace(0, np.pi, n)) / 2 + 0.5)[:, None]
    out = a.out.resolve()
    wav, mp3 = f"{out}.wav", f"{out}.mp3"
    with tempfile.TemporaryDirectory() as d:
        cut = f"{d}/cut.wav"
        with wave.open(cut, "wb") as o:
            o.setparams((ch, 2, sr, 0, "NONE", ""))
            o.writeframes((x * 32767).astype(np.int16).tobytes())
        chain = f"atempo={a.tempo},{LOUD}"
        m = stats(ff("-i", cut, "-af", chain + ":print_format=json", "-f", "null", "-"))
        chain += f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:print_format=json"
        m = stats(ff("-i", cut, "-af", chain, "-ar", "48000", "-c:a", "pcm_s16le", wav))
    ff("-i", wav, "-b:a", "256k", mp3)
    with wave.open(wav) as w:
        print(f"{mp3}: {w.getnframes() / w.getframerate():.2f} s, {m['output_i']} LUFS, peak {m['output_tp']} dBTP")


if __name__ == "__main__":
    main()
