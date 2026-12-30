#!/usr/bin/env python3
"""Synthesize the motion-graphics sound effects used only by the social videos.

The app's own SFX (app/assets/audio/sfx) are reused as they are; this script
adds the extra "video" sounds (whooshes, keyword pops, logo sting...) that the
app doesn't need, built with the same DSP kit (tools/audio/dsp.py) so they
sound like one family.

Run:  tools/.venv/bin/python social/tools/synth_social_sfx.py [id ...]
Out:  social/assets/sfx/<id>.wav  (44.1 kHz mono 16-bit)
      social/assets/manifest.json  ("sfx" section, keeping entries with a "source"; other sections untouched)
"""
import json
import os
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools", "audio"))

from dsp import (Mix, SR, arp, bell, boing, chime, chord, click, doum, finish, glass, hump, marimba,  # noqa: E402
                 noise, osc, perc, svf, pluck, pop, reverb, slide_whistle, sparkle, sweep, tek, thud, whoosh,
                 water, wood, write_wav)

OUT = os.path.join(ROOT, "social", "assets", "sfx")
MANIFEST = os.path.join(ROOT, "social", "assets", "manifest.json")

SOUNDS = {}


def sfx(sid, desc, vol=0.8):
    def deco(fn):
        SOUNDS[sid] = dict(fn=fn, desc=desc, vol=vol)
        return fn
    return deco


# ================================================================ transitions

@sfx("mg_whoosh_in", "Character / big element flies in: airy whoosh up", 0.7)
def _():
    return reverb(whoosh(0.32, 300, 3200, q=1.2), 0.1)


@sfx("mg_whoosh_out", "Element flies out: whoosh down", 0.6)
def _():
    return whoosh(0.28, 3000, 350, q=1.2)


@sfx("mg_scene_swipe", "Scene change wipe: fast swish + soft tick", 0.6)
def _():
    return Mix().add(whoosh(0.2, 900, 5000, q=0.9)).add(wood("A6", 0.08), 0.15, 0.5).out()


# ================================================================ text & keywords

@sfx("mg_keyword_pop", "Keyword card pops in: bubbly pop + bright ding", 0.75)
def _():
    m = Mix().add(pop(520, 0.1)).add(marimba("E6", 0.45), 0.04, 0.7).add(glass(3100, 0.3), 0.05, 0.25)
    return reverb(m.out(), 0.12)


@sfx("mg_keyword_pop_2", "Keyword pop (variant 2): higher pop + chime", 0.75)
def _():
    m = Mix().add(pop(680, 0.1)).add(chime("G6", 0.5), 0.04, 0.6)
    return reverb(m.out(), 0.12)


@sfx("mg_word_tick", "Caption word lights up: tiny soft tick", 0.35)
def _():
    return wood("C7", 0.05)


# ================================================================ character motion

@sfx("mg_boing", "Character bounces / lands: cartoon boing", 0.7)
def _():
    return boing(160, 380, 0.4, wobble=0.2)


@sfx("mg_pose_swap", "Character changes pose: quick 'fwip'", 0.55)
def _():
    return Mix().add(osc(sweep(500, 1400, 0.07, "fast"), 0.07) * perc(0.07, 0.001, 0.03)).add(click(0.03), 0.0, 0.4).out()


@sfx("mg_slide_up", "Something rises up: slide whistle up", 0.6)
def _():
    return slide_whistle(500, 1300, 0.35)


@sfx("mg_slide_down", "Something drops: slide whistle down", 0.6)
def _():
    return slide_whistle(1300, 450, 0.35)


@sfx("mg_boom", "Cartoon crash: big soft thump, papery crash, then the letters' shimmer", 0.85)
def _():
    d = 0.9
    crash = svf(noise(d), 2400, q=0.6, mode="lp") * perc(d, 0.002, 0.16)
    m = Mix().add(thud(55, 0.55)).add(thud(90, 0.35), 0.02, 0.6).add(crash, 0.0, 0.7)
    m.add(wood("D5", 0.12), 0.05, 0.5).add(wood("A4", 0.12), 0.11, 0.4)
    m.add(sparkle(0.8, 10, start=0.18, gain=0.4))
    return reverb(m.out(), 0.2)


@sfx("mg_skid", "Cartoon skid stop: squeaky sneaker slide", 0.6)
def _():
    d = 0.35
    squeak = osc(np.linspace(1900, 1500, int(SR * d)), d, "tri", vib=0.04, vib_rate=38) * perc(d, 0.005, 0.2)
    rub = svf(noise(d), 3000, q=2, mode="bp") * perc(d, 0.003, 0.12)
    return Mix().add(squeak, 0, 0.5).add(rub, 0, 0.6).out()


# ================================================================ branding

@sfx("mg_logo_sting", "End card: logo pops in with darbuka hit, qanun run and sparkles", 0.85)
def _():
    m = Mix().add(doum(), 0.0).add(tek(), 0.12, 0.6).add(pop(450, 0.12), 0.0, 0.6)
    arp(["C5", "E5", "G5", "C6", "E6", "G6"], 0.045, pluck, 0.7, 0.55, start=0.1, mix=m)
    m.add(chord(["C6", "E6", "G6"], chime, 1.3), 0.38, 0.5)
    m.add(sparkle(1.0, 12, start=0.38))
    return reverb(m.out(), 0.18)


@sfx("mg_sparkle", "Magic sparkle shimmer (stars, shining letters)", 0.55)
def _():
    return reverb(sparkle(0.7, 9, gain=0.5), 0.2)


@sfx("mg_ta_da", "Ta-da! short reveal (brass-free: marimba + bell)", 0.8)
def _():
    m = Mix().add(marimba("G5", 0.3)).add(marimba("C6", 0.8), 0.13)
    m.add(bell("C7", 1.0, tau=0.35, ratio=2.0, index=1.2), 0.13, 0.5).add(thud(80, 0.25), 0.13, 0.5)
    return reverb(m.out(), 0.15)


@sfx("mg_pant", "Cartoon out-of-breath panting: quick breathy hah-huh breaths", 0.6)
def _():
    m = Mix()
    for i in range(6):
        t = i * 0.36
        out = svf(noise(0.17), 1300, q=2.2, mode="bp") * hump(0.17) + osc(330, 0.17, "tri") * hump(0.17) * 0.06
        inn = svf(noise(0.13), 2300, q=2.5, mode="bp") * hump(0.13) * 0.55
        m.add(out, t).add(inn, t + 0.2)
    return reverb(m.out(), 0.08)


# ================================================================ teasers

@sfx("mg_siren", "Cartoon alarm: two-tone wee-woo siren, friendly not scary", 0.7)
def _():
    m = Mix()
    for i in range(4):
        f = 880 if i % 2 == 0 else 660
        m.add(osc(f, 0.36, "tri", vib=0.01, vib_rate=9) * hump(0.36), i * 0.36, 0.6)
        m.add(osc(f * 2, 0.36, "sine") * hump(0.36), i * 0.36, 0.12)
    return reverb(m.out(), 0.1)


@sfx("mg_slam", "Big title slams in: punchy thump + clap + tiny shimmer", 0.85)
def _():
    clap = svf(noise(0.12), 1800, q=0.9, mode="bp") * perc(0.12, 0.001, 0.035)
    m = Mix().add(thud(65, 0.4)).add(doum(0.3), 0.0, 0.6).add(clap, 0.0, 0.9)
    m.add(sparkle(0.4, 5, start=0.06, gain=0.25))
    return reverb(m.out(), 0.12)


@sfx("mg_rattle", "Wooden box rattles and shakes", 0.7)
def _():
    m = Mix()
    for i in range(9):
        m.add(wood(["C4", "E4", "D4"][i % 3], 0.07), i * 0.075, 0.7 - i * 0.04)
        m.add(click(0.02, 2400), i * 0.075 + 0.02, 0.25)
    return m.out()


@sfx("mg_metal_clang", "Foot lands on metal buried under the sand: sandy thump + bright clang ring", 0.8)
def _():
    d = 0.9
    ring = sum(g * osc(f, d) * perc(d, 0.001, tau) for f, g, tau in
               ((523, 1.0, 0.32), (1187, 0.6, 0.22), (1913, 0.45, 0.16), (2741, 0.3, 0.1), (3620, 0.2, 0.07)))
    hit = svf(noise(0.05), 3200, q=1.2, mode="bp") * perc(0.05, 0.0005, 0.01)
    m = Mix().add(thud(80, 0.25), 0.0, 0.7).add(hit, 0.0, 0.6).add(ring, 0.004, 0.55)
    return reverb(m.out(), 0.12)


@sfx("mg_hooves", "A horse trots in: clip-clop hoof beats on packed sand", 0.7)
def _():
    m = Mix()
    for i in range(8):
        t = i * 0.16 + (0.05 if i % 2 else 0)
        m.add(wood(["E5", "C5"][i % 2], 0.09), t, 0.5 + 0.06 * i)
        m.add(svf(noise(0.05), 900, mode="lp") * perc(0.05, 0.001, 0.02), t, 0.4)
    return m.out()


@sfx("mg_gulp", "Big happy gulps of water: three glugs and an 'aah' splash", 0.7)
def _():
    m = Mix()
    for i, f in enumerate((300, 260, 230)):
        m.add(osc(sweep(f, f * 1.9, 0.12), 0.12) * perc(0.12, 0.004, 0.05), i * 0.26, 0.8)
        m.add(water(0.15, 1400), i * 0.26 + 0.02, 0.35)
    return m.out()


# ================================================================ football (011)

@sfx("mg_ball_kick", "Football being kicked: a tight leathery thump with a slap on top", 0.85)
def _():
    m = Mix()
    m.add(osc(sweep(210, 62, 0.16, "fast"), 0.16) * perc(0.16, 0.001, 0.05), 0, 1.0)
    m.add(svf(noise(0.05), 1500, q=0.9, mode="bp") * perc(0.05, 0.0005, 0.012), 0, 0.8)
    m.add(osc(sweep(420, 300, 0.07), 0.07) * perc(0.07, 0.001, 0.02), 0.002, 0.35)
    return m.out()


@sfx("mg_ball_hit", "Football bonking a head: hollow rubbery 'tonk', then two smaller bounces", 0.9)
def _():
    def tonk(f, d):
        x = osc(sweep(f * 1.5, f, d, "fast"), d) + 0.45 * osc(sweep(f * 3.1, f * 2.35, d, "fast"), d) * perc(d, 0.001, 0.03)
        return x * perc(d, 0.001, d * 0.28) + 0.5 * svf(noise(d), 1100, q=1.2, mode="bp") * perc(d, 0.0005, 0.012)
    m = Mix()
    m.add(tonk(235, 0.24), 0, 1.0)
    m.add(tonk(150, 0.16), 0.42, 0.35)
    m.add(tonk(140, 0.13), 0.7, 0.2)
    return m.out()


# ================================================================ village party (011)

@sfx("mg_letter_slip", "Small letters slip out of a word: five rising bubbly plinks", 0.45)
def _():
    m = Mix()
    for i, n in enumerate(("C6", "D6", "E6", "G6", "C7")):
        m.add(marimba(n, 0.4), i * 0.13, 0.6).add(pop(700 + i * 130, 0.07), i * 0.13, 0.35)
    return reverb(m.out(), 0.2)


@sfx("mg_night_falls", "Day turns into a magic night: soft low swell, a falling shimmer and lamps lighting up one by one", 0.8)
def _():
    d = 2.2
    m = Mix().add(whoosh(1.5, 180, 1600, q=0.8), 0, 0.7).add(osc(sweep(110, 165, d), d) * hump(d), 0, 0.35)
    for i, n in enumerate(("C7", "A6", "G6", "E6", "D6", "C6")):
        m.add(glass(n, 0.7), 0.15 + i * 0.11, 0.3)
    for i, n in enumerate(("G5", "C6", "E6", "G6", "C7")):
        m.add(chime(n, 0.9), 1.0 + i * 0.12, 0.45)
    return reverb(m.out(), 0.35)


@sfx("mg_firework", "Firework: a climbing whistle, a soft boom at 0.55 s and crackling sparks", 0.75)
def _():
    m = Mix().add(osc(sweep(500, 1900, 0.52, "exp"), 0.52, vib=0.01, vib_rate=14) * hump(0.52), 0, 0.16)
    m.add(thud(58, 0.6), 0.55, 1.2).add(svf(noise(0.5), 900, mode="lp") * perc(0.5, 0.002, 0.12), 0.55, 0.7)
    r = np.random.default_rng(4)
    for i in range(34):
        m.add(click(0.02, 3000 + r.random() * 4000), 0.75 + 1.2 * r.random() ** 1.5, 0.12 + 0.3 * r.random())
    return reverb(m.out(), 0.25)


@sfx("mg_sail", "A big felucca sail sweeps past: heavy cloth whoosh with two flaps", 0.8)
def _():
    m = Mix().add(whoosh(0.95, 160, 1300, q=0.7), 0, 1.0)
    for at in (0.34, 0.52, 0.68):
        m.add(svf(noise(0.12), 520, q=0.8) * perc(0.12, 0.004, 0.035), at, 0.9)
    return m.out()


@sfx("mg_party_drums", "Nubian party groove at 90 BPM (same tempo as place_nile): frame drum, claps and jingles, 6 bars = 16 s, starts on the beat", 0.8)
def _():
    b, m, r = 60 / 90, Mix(), np.random.default_rng(7)

    def clap():
        x = Mix()
        for k in range(4):
            x.add(svf(noise(0.1), 1500 + 300 * k, q=1.1, mode="bp") * perc(0.1, 0.0005, 0.018), k * 0.009 + r.random() * 0.006, 1.1)
        return x.out()
    for bar in range(6):
        t0 = bar * 4 * b
        for at, s, g in ((0, "d", 1), (0.5, "t", 0.5), (1.5, "t", 0.55), (2, "d", 0.9), (2.5, "d", 0.45), (3, "t", 0.65), (3.5, "t", 0.35), (3.75, "t", 0.3)):
            m.add(doum() if s == "d" else tek(), t0 + at * b, g)
        for at in (1, 3):
            m.add(clap(), t0 + at * b, 0.75)
        if bar % 2:
            m.add(clap(), t0 + 3.5 * b, 0.55)
        for e in range(8):
            m.add(svf(noise(0.07), 8200, q=2.5, mode="bp") * perc(0.07, 0.001, 0.016), t0 + e * b / 2, 0.22 if e % 2 else 0.12)
    return reverb(m.out(), 0.1)


# ================================================================ whiteboard

@sfx("wb_marker", "Whiteboard marker writing: 8 s loop of short felt-tip strokes (played only while the pen moves)", 0.55)
def _():
    d = 8.0
    r = np.random.default_rng(7)
    m = Mix()
    t = 0.0
    while t < d - 0.35:
        s = float(r.uniform(0.07, 0.32))  # one stroke
        n = noise(s)
        fc = sweep(float(r.uniform(2200, 3400)), float(r.uniform(2600, 4200)), s)
        felt = svf(n, fc, q=1.8, mode="bp") + 0.35 * svf(n, 900, q=0.8, mode="bp")
        squeak = svf(n, float(r.uniform(5200, 6800)), q=9, mode="bp") * 0.25
        env = hump(s) ** 0.6 * (1 + 0.25 * np.sin(np.linspace(0, r.uniform(6, 14), len(n))))
        m.add((felt + squeak) * env, t, float(r.uniform(0.6, 1.0)))
        t += s + float(r.uniform(0.01, 0.07))
    x = m.out()[: int(SR * d)]
    # crossfade the ends so it loops without a click
    k = int(SR * 0.05)
    x[:k] *= np.linspace(0, 1, k)
    x[-k:] *= np.linspace(1, 0, k)
    return x


# ================================================================ tutorials (website how-to videos)

@sfx("tut_tap", "Tutorial finger taps a button: soft click + bubbly pop", 0.7)
def _():
    m = Mix().add(click(0.02, 3200), 0, 0.5).add(pop(620, 0.08), 0.008).add(wood("E6", 0.08), 0.012, 0.35)
    return reverb(m.out(), 0.08)


@sfx("tut_type", "Tutorial typing: one soft keyboard tick per letter", 0.45)
def _():
    return Mix().add(click(0.015, 5200), 0, 0.6).add(wood("A6", 0.04), 0.002, 0.5).out()


@sfx("tut_zoom_in", "Tutorial camera zooms in on a button: short soft rising whoosh", 0.5)
def _():
    return reverb(whoosh(0.3, 400, 2600, q=1.1), 0.08)


@sfx("tut_zoom_out", "Tutorial camera zooms back out: short soft falling whoosh", 0.45)
def _():
    return whoosh(0.26, 2400, 380, q=1.1)


@sfx("tut_highlight", "Tutorial highlight ring appears: tiny glassy shimmer", 0.4)
def _():
    m = Mix().add(glass(2600, 0.3), 0, 0.5).add(sparkle(0.45, count=4, gain=0.25), 0.03)
    return reverb(m.out(), 0.12)


@sfx("mg_vortex", "Magic swirl / portal opens and sucks in: spinning wind that rises, with a wobbly whistle and sparkles", 0.7)
def _():
    d = 1.8
    t = np.linspace(0, d, int(SR * d), endpoint=False)
    swirl = 900 + 700 * np.sin(2 * np.pi * (2 + 4 * t / d) * t) + 1400 * t / d
    wind = svf(noise(d), swirl, q=2.2, mode="bp") * 1.6
    whistle = osc(sweep(300, 1100, d) * (1 + 0.06 * np.sin(2 * np.pi * 9 * t)), d, "sine") * 0.18
    env = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.4)
    m = Mix().add((wind + whistle) * env).add(sparkle(1.2, 8, gain=0.25), 0.4)
    return reverb(m.out(), 0.25)


@sfx("mg_fly_buzz", "A fly buzzes past: thin wobbling buzz that comes closer and leaves", 0.55)
def _():
    d = 1.3
    t = np.linspace(0, d, int(SR * d), endpoint=False)
    f = 205 + 28 * np.sin(2 * np.pi * 1.7 * t) + 9 * np.sin(2 * np.pi * 11 * t)
    buzz = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.75 + 0.25 * np.sin(2 * np.pi * 31 * t))
    return svf(buzz, 900 + 900 * hump(d), q=1.4, mode="bp") * hump(d)


@sfx("mg_elephant", "Small friendly elephant trumpet: two brassy rising notes", 0.6)
def _():
    def toot(f0, f1, d):
        f = sweep(f0, f1, d, "fast") * (1 + 0.025 * np.sin(2 * np.pi * 23 * np.linspace(0, d, int(SR * d), endpoint=False)))
        x = np.tanh(2.5 * osc(f, d) + 0.8 * osc(f * 2, d))
        return svf(x + 0.12 * noise(d), 1900, q=1.1, mode="lp") * np.minimum(1, hump(d) * 2.2)
    return reverb(Mix().add(toot(330, 520, 0.2), 0, 0.7).add(toot(420, 740, 0.5), 0.2).out(), 0.12)


# ================================================================ render

def main(only):
    os.makedirs(OUT, exist_ok=True)
    entries = {}
    for sid, s in SOUNDS.items():
        path = os.path.join(OUT, sid + ".wav")
        if not only or sid in only:
            x = finish(np.asarray(s["fn"](), float), s["vol"])
            write_wav(path, x)
            print(f"{sid:18s} {len(x) / SR:5.2f}s")
        dur = os.path.getsize(path) / 2 / SR if os.path.exists(path) else 0
        entries[sid] = {"file": f"sfx/{sid}.wav", "desc": s["desc"], "duration": round(dur, 2)}

    manifest = {}
    if os.path.exists(MANIFEST):
        with open(MANIFEST) as f:
            manifest = json.load(f)
    manifest["version"] = 1
    # keep sounds that weren't synthesized here (e.g. ElevenLabs SFX, "source" set)
    for sid, e in manifest.get("sfx", {}).items():
        if sid not in entries and e.get("source"):
            entries[sid] = e
    manifest["sfx"] = entries
    with open(MANIFEST, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    print(f"{len(entries)} sounds -> {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main(set(sys.argv[1:]))
