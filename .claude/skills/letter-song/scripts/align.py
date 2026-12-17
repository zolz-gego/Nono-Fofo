"""Find when every word of a song is sung.

    PYTHONPATH=~/.cache/song-align tools/.venv/bin/python .claude/skills/letter-song/scripts/align.py <song.mp3|wav> <lyrics.txt> [spectrum.png]

Prints (1) what the letter model hears, with a time per letter, and (2) the start,
end and confidence of each lyric word. Tashkeel, section tags and punctuation in
the lyrics are ignored. With a .png path it also draws the spectrum (a tick every
0.1 s, a line every 0.5 s), 3 s per row, to settle doubtful words by eye.

A score below about -4 means "check it": the word may be sung once instead of
twice, or not at all. Trust (1) and the spectrum over (2) there.

Setup, once (the project's .venv already has torch):
    tools/.venv/bin/python -m pip install --target ~/.cache/song-align --no-deps transformers safetensors \\
        'huggingface-hub>=2.4,<3' 'tokenizers>=0.23.1,<0.24' regex packaging pyyaml
The model (1.2 GB) downloads on the first run.
"""
import argparse
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
import torch
from huggingface_hub import hf_hub_download
from transformers import Wav2Vec2ForCTC

MODEL = "jonatasgrosman/wav2vec2-large-xlsr-53-arabic"
SR = 16000


def load(path: Path) -> np.ndarray:
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", "-c", "1", str(path), f"{d}/a.wav"], check=True)
        with wave.open(f"{d}/a.wav") as w:
            return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def words_of(path: Path, vocab: dict) -> list[str]:
    s = re.sub(r"\[[^\]]*\]", " ", path.read_text())
    s = re.sub(r"[ً-ْٰـ]", "", s)
    s = re.sub(r"[^\w\s]", " ", s)
    words = ["".join(c for c in w if c in vocab) for w in s.split()]
    return [w for w in words if w]


def spectrum(a: np.ndarray, out: str) -> None:
    from PIL import Image, ImageDraw

    n, hop, row = 640, 80, 3.0
    rows = int(np.ceil(len(a) / SR / row))
    sheet = Image.new("L", (1500, 305 * rows), 255)
    for r in range(rows):
        x = a[int(r * row * SR) : int((r + 1) * row * SR)]
        x = np.pad(x, (n // 2, n // 2 + int(row * SR) - len(x)))
        f = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n), axis=1))[:, :160]
        d = np.clip((20 * np.log10(f + 1e-4) + 35) / 60, 0, 1)
        im = Image.fromarray((255 * (1 - d.T[::-1])).astype(np.uint8)).resize((1500, 300))
        g = ImageDraw.Draw(im)
        for k in range(int(row * 10)):
            px = k * 1500 / (row * 10)
            g.line((px, 0, px, 8 if k % 5 else 300), fill=0)
            if k % 5 == 0:
                g.text((px + 3, 8), f"{r * row + k / 10:.1f}", fill=0)
        sheet.paste(im, (0, 305 * r))
    sheet.save(out)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("song", type=Path)
    p.add_argument("lyrics", type=Path)
    p.add_argument("png", nargs="?")
    args = p.parse_args()
    a = load(args.song)
    if args.png:
        spectrum(a, args.png)
    vocab = json.load(open(hf_hub_download(MODEL, "vocab.json")))
    char = {i: c for c, i in vocab.items()}
    # skips an optional speed-up package this version insists on
    Wav2Vec2ForCTC.set_use_kernels = lambda *_, **__: None
    model = Wav2Vec2ForCTC.from_pretrained(MODEL).eval()
    blank, space = model.config.pad_token_id, vocab.get("|", vocab.get(" "))
    with torch.no_grad():
        lp = model(torch.tensor((a - a.mean()) / a.std())[None]).logits.log_softmax(-1)[0].numpy()
    frames, dt = len(lp), len(a) / SR / len(lp)

    heard, prev = [], -1
    for i, k in enumerate(lp.argmax(1)):
        if k not in (prev, blank):
            heard.append(f"{char[k]}{i * dt:.2f}")
        prev = k
    print("HEARD:", " ".join(heard), "\n")

    words = words_of(args.lyrics, vocab)
    sym, own = [blank], [-1]
    for i, w in enumerate(words):
        if i:
            sym += [space, blank]
            own += [-1, -1]
        for c in w:
            sym += [vocab[c], blank]
            own += [i, -1]
    n = len(sym)
    score, back = np.full((frames, n), -1e9), np.zeros((frames, n), int)
    score[0, :2] = lp[0, sym[0]], lp[0, sym[1]]
    for t in range(1, frames):
        for j in range(n):
            c = [(score[t - 1, j], 0)]
            if j:
                c.append((score[t - 1, j - 1], 1))
            if j > 1 and sym[j] != blank and sym[j] != sym[j - 2]:
                c.append((score[t - 1, j - 2], 2))
            best = max(c)
            score[t, j], back[t, j] = best[0] + lp[t, sym[j]], best[1]
    j, spans = n - 1, {}
    for t in range(frames - 1, -1, -1):
        if own[j] >= 0:
            spans.setdefault(own[j], []).append((t, lp[t, sym[j]]))
        j -= back[t, j]
    for i, w in enumerate(words):
        ts = [t for t, _ in spans[i]]
        s = np.mean([v for _, v in spans[i]])
        print(f"{min(ts) * dt:6.2f} - {(max(ts) + 1) * dt:6.2f}  {s:5.1f} {'?' if s < -4 else ' '} {w}")


if __name__ == "__main__":
    main()
