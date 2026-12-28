"""Phrase captions as transparent PNG overlays, for any script, Arabic included.

Three steps, each a subcommand:

  align   words.json phrases.txt edit/captions [--cuts 0,3.6,7.8,...,27.5]
          Time each caption phrase from Whisper words of the final mix. Writes
          edit/captions/cues.json and edit/captions/captions.srt (for QA).
          --cuts: every shot start in the final timeline, then the video's end. The first
          caption of each shot starts at its cut (Whisper often puts that word up to 0.4 s
          early, in the quiet before the cut), no caption crosses a cut, and the last one
          holds to the end of its shot.
  render  edit/captions 1080x1920 [--font PATH] [--font-size 84] [--y 0.70] [--highlight "#FFD400"]
          Draw one PNG per cue with Pillow + raqm (correct Arabic shaping and right-to-left order).
  burn    edit/loud.mp4 edit/captions edit/final_9x16.mp4
          Overlay the PNGs on the video as the last video step. Audio is copied.

words.json: [{"w": "...", "s": 0.0, "e": 0.36}, ...] in final-mix time.
phrases.txt: one caption phrase per line, in spoken order, written as it should read on screen.
  Mark the emphasis word with *stars*: "على تطبيق *حقيقي*،".
  The spelling never has to match Whisper. Each line covers as many Whisper words as it has
  words, unless it starts with "N|" to say it covers N Whisper words: "3|عايز الـ coding agents"
  (Whisper heard 3 words there: عايز الكودين ايجنس). align prints the words each line got;
  read that list and fix any N that pairs a phrase with the wrong words.
  When the counts do not add up to the Whisper words (English words in an Arabic voice, a URL,
  a word Whisper split), align does not stop: it matches the caption words to the Whisper words
  they sound like, starts each line where its first word was heard, guesses the edges of lines
  whose first word has no match, marks those lines with "~" and warns. Check the marked lines;
  to pin them, set N| counts that add up to the Whisper words.
"""
import json, re, subprocess, sys, unicodedata
from difflib import SequenceMatcher
from pathlib import Path

ARABIC = re.compile(r"[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]")
LATIN = re.compile(r"[A-Za-z]")


def die(msg):
    raise SystemExit(f"captions.py: {msg}")


def ts_srt(t):
    ms = round(t * 1000)
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def parse_phrases(path):
    out = []
    for n, raw in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line:
            continue
        count = None
        m = re.match(r"^(\d+)\|(.*)$", line)
        if m:
            count, line = int(m.group(1)), m.group(2).strip()
        em = re.search(r"\*([^*]+)\*", line)
        text = line.replace("*", "")
        if not text.split():
            die(f"phrases.txt line {n} has no caption text")
        if count is None:
            count = len(text.split())
        if count < 1:
            die(f"phrases.txt line {n}: a phrase must cover at least one spoken word")
        span = None
        if em:
            at = em.start() - line[:em.start()].count("*")
            span = [at, at + len(em.group(1))]
        out.append({"text": text, "emph": em.group(1) if em else None, "emph_span": span, "count": count})
    if not out:
        die(f"{path} has no caption lines")
    return out


SNAP = 0.15   # a shot's first caption that starts this close after its cut starts at the cut (QA timing tolerance)
HOLD = 0.7    # a gap shorter than this between two captions is closed, so the screen does not blink


def parse_cuts(text):
    try:
        cuts = [float(v) for v in text.split(",") if v.strip()]
    except ValueError:
        die(f"--cuts takes numbers separated by commas, got {text!r}")
    if len(cuts) < 2 or any(b <= a for a, b in zip(cuts, cuts[1:])):
        die("--cuts needs every shot start in rising order, then the video's end: 0,3.6,7.8,27.5")
    return cuts


def snap_to_cuts(cues, cuts):
    starts, video_end = cuts[:-1], cuts[-1]

    def shot(t, ends=False):
        # A word that ends exactly at a cut was spoken in the shot before it.
        return max([k for k, s in enumerate(starts) if (s < t if ends else s <= t)] or [0])

    def shot_end(c):
        return starts[c["shot"] + 1] if c["shot"] + 1 < len(starts) else video_end

    for c in cues:
        c["shot"] = shot(c["first_end"], ends=True)
        if shot(c["last_start"]) != c["shot"]:
            print(f"warning: '{c['text']}' is spoken across a cut; split it at the cut")
    for k, c in enumerate(cues):
        if k == 0 or c["shot"] != cues[k - 1]["shot"]:
            cut = starts[c["shot"]]
            if c["start"] < cut + SNAP:
                c["start"] = cut
    for k, c in enumerate(cues):
        nxt = cues[k + 1]["start"] if k + 1 < len(cues) else video_end
        if c["end"] > nxt or nxt - c["end"] < HOLD:
            c["end"] = nxt
        c["end"] = min(c["end"], shot_end(c))
        if c["end"] - c["start"] < 0.4:
            print(f"warning: '{c['text']}' shows for only {c['end'] - c['start']:.2f} s; merge it with a neighbour")
    if cues:
        cues[-1]["end"] = shot_end(cues[-1])


def norm(token):
    t = re.sub(r"[\u064B-\u0652\u0670\u0640]", "", token.lower())
    t = t.translate(str.maketrans("أإآٱةى", "ااااهي"))
    return re.sub(r"[\W_]", "", t)


def similarity(a, b):
    if not a or not b:
        return 0
    if min(len(a), len(b)) <= 3:
        return 1.0 if a == b else 0
    m = SequenceMatcher(None, a, b)
    if m.real_quick_ratio() < 0.6 or m.quick_ratio() < 0.6:
        return 0
    r = m.ratio()
    return r if r >= 0.6 else 0


def anchors(script, heard):
    """Pairs (caption word i, Whisper word j) that sound alike, in order, with the largest total
    similarity: a weighted longest common subsequence."""
    dp = [[0.0] * (len(heard) + 1) for _ in range(len(script) + 1)]
    took = set()
    for i, a in enumerate(script):
        for j, b in enumerate(heard):
            best = max(dp[i][j + 1], dp[i + 1][j])
            s = similarity(a, b)
            if s and dp[i][j] + s > best:
                best = dp[i][j] + s
                took.add((i, j))
            dp[i + 1][j + 1] = best
    pairs, i, j = [], len(script), len(heard)
    while i and j:
        if (i - 1, j - 1) in took:
            pairs.append((i - 1, j - 1))
            i, j = i - 1, j - 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return pairs[::-1]


def counts_by_matching(phrases, words):
    """Whisper words per phrase, from where each phrase's first word was heard. Returns the
    counts and the phrases whose start or end had to be guessed."""
    script, firsts = [], []
    for p in phrases:
        firsts.append(len(script))
        script += [norm(t) for t in p["text"].split()]
    heard = [norm(w["w"]) for w in words]
    pairs = anchors(script, heard)
    heard_at = dict(pairs)
    matched = set(heard_at.values())
    n, m, K = len(script), len(words), len(phrases)
    bounds, guessed = [], []
    for b in firsts:
        if b in heard_at:
            j = heard_at[b]
            # Whisper often splits a joined «و»: وبيبقى heard as «و بيبقى».
            if j and j - 1 not in matched and similarity(script[b], heard[j - 1] + heard[j]) > similarity(script[b], heard[j]):
                j -= 1
            bounds.append(j)
            guessed.append(False)
            continue
        s1, w1 = max(((i, j) for i, j in pairs if i < b), default=(-1, -1))
        s2, w2 = min(((i, j) for i, j in pairs if i > b), default=(n, m))
        bounds.append(w1 + 1 + round((b - s1 - 1) * (w2 - w1 - 1) / (s2 - s1 - 1)))
        guessed.append(True)
    for k in range(K):
        fixed = 0 if k == 0 else min(max(bounds[k], bounds[k - 1] + 1), m - (K - k))
        guessed[k] = guessed[k] or fixed != bounds[k]
        bounds[k] = fixed
    counts = [b2 - b1 for b1, b2 in zip(bounds, bounds[1:] + [m])]
    unsure = {k for k in range(K) if guessed[k] or (k + 1 < K and guessed[k + 1])}
    return counts, unsure


def align(words_path, phrases_path, out_dir, cuts=None):
    words = json.loads(Path(words_path).read_text(encoding="utf-8"))
    if not words:
        die("words.json has no words")
    for i, w in enumerate(words):
        if not (0 <= w["s"] < w["e"]) or (i and words[i - 1]["s"] > w["s"]):
            die(f"words.json word {i + 1} has bad or unordered times: {w}")
    phrases = parse_phrases(phrases_path)
    if len(phrases) > len(words):
        die(f"phrases.txt has {len(phrases)} lines but Whisper heard only {len(words)} words; merge lines")
    total = sum(p["count"] for p in phrases)
    unsure = set()
    if total != len(words):
        counts, unsure = counts_by_matching(phrases, words)
        for p, c in zip(phrases, counts):
            p["count"] = c
        print(f"warning: phrases.txt covers {total} spoken words but Whisper heard {len(words)}, "
              f"so the lines were matched to the words they sound like. Check the {len(unsure)} lines "
              "marked ~; to pin them, set N| counts that add up.")
    cues, i = [], 0
    for k, p in enumerate(phrases):
        first, last = words[i], words[i + p["count"] - 1]
        i += p["count"]
        nxt = words[i]["s"] if i < len(words) else None
        start = first["s"]
        end = max(last["e"] + 0.5 if nxt is None or nxt - last["e"] > 0.7 else nxt, start + 0.4)
        if nxt is not None and end > nxt:
            end = nxt
            if end - start < 0.4:
                print(f"warning: '{p['text']}' shows for only {end - start:.2f} s; merge it with a neighbour")
        cues.append({"text": p["text"], "emph": p["emph"], "emph_span": p["emph_span"], "start": start, "end": end,
                     "first_end": first["e"], "last_start": last["s"],
                     "heard": " ".join(w["w"].strip() for w in words[i - p["count"]:i])})
    if cuts:
        if words[-1]["s"] >= cuts[-1]:
            die(f"words.json runs past the video end {cuts[-1]} given in --cuts")
        snap_to_cuts(cues, cuts)
    starts_shot = {k for k, c in enumerate(cues) if cuts and (k == 0 or c["shot"] != cues[k - 1]["shot"])}
    for c in cues:
        for key in ("first_end", "last_start", "shot"):
            c.pop(key, None)
        c["start"], c["end"] = round(c["start"], 3), round(c["end"], 3)
    d = Path(out_dir)
    d.mkdir(parents=True, exist_ok=True)
    (d / "cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=1), encoding="utf-8")
    srt = "".join(f"{n}\n{ts_srt(c['start'])} --> {ts_srt(c['end'])}\n{c['text']}\n\n" for n, c in enumerate(cues, 1))
    (d / "captions.srt").write_text(srt, encoding="utf-8")
    for k, c in enumerate(cues):
        mark = ("|" if k in starts_shot else " ") + ("~" if k in unsure else " ")
        print(f"{mark}{c['start']:7.2f}-{c['end']:6.2f}  {c['text']}   <- heard: {c['heard']}")


def rtl_base(text):
    # Any Arabic in the line makes it a right-to-left line: "PRs لوحده." reads PRs first, on the right.
    return bool(ARABIC.search(text))


def runs(text, rtl):
    """Split a line into word runs. Words in the other script stay together, so
    "coding agents" inside an Arabic line keeps its left-to-right order."""
    out = []
    for tok in text.split():
        foreign = bool(LATIN.search(tok)) if rtl else bool(ARABIC.search(tok))
        neutral = not ARABIC.search(tok) and not LATIN.search(tok)
        if out and (neutral or (foreign and out[-1][1])):
            out[-1] = (out[-1][0] + " " + tok, out[-1][1] or foreign)
        else:
            out.append((tok, foreign))
    return [t for t, _ in out]


def kind(ch):
    """Arabic letters, other letters and digits are three kinds. Only two neighbours of one kind can
    join into one glyph, as Arabic letters and Latin ligatures such as fi do."""
    group = unicodedata.category(ch)
    if group[0] in "LM":
        return "arabic" if ARABIC.search(ch) else "letter"
    return "digit" if group == "Nd" else None


def lit_span(cue):
    """The characters of the cue's text that the stars covered. An older cues.json has only the starred
    text, so its first match is used. A star between two letters of one kind moves out to take the whole
    of that run of letters, since joined letters can share one glyph and part of one cannot be coloured."""
    t = cue["text"]
    if cue.get("emph_span"):
        a, b = cue["emph_span"]
    else:
        a = t.find(cue["emph"]) if cue.get("emph") else -1
        if a < 0:
            return None
        b = a + len(cue["emph"])
    while 0 < a < len(t) and kind(t[a]) and kind(t[a - 1]) == kind(t[a]):
        a -= 1
    while 0 < b < len(t) and kind(t[b - 1]) and kind(t[b - 1]) == kind(t[b]):
        b += 1
    return a, b


DIRECTION_CONTROLS = re.compile("[\u202a-\u202e\u2066-\u2069]")


def closer_of(ch):
    """The closing bracket that pairs with ch, or None. Unicode puts each pair's closer one or two code
    points after its opener: ( ), [ ], { }, 「 」."""
    if unicodedata.category(ch) != "Ps" or not unicodedata.mirrored(ch):
        return None
    for k in (1, 2):
        c = chr(ord(ch) + k)
        if unicodedata.category(c) == "Pe":
            return c
    return None


def bidi_levels(t, rtl):
    """The bidi level of each character of t, laid out on its own in the given direction, as fribidi
    resolves it for raqm (Unicode rules W1 to W7, N0 to N2, I1, I2 and L1; captions have no explicit
    embeddings)."""
    e = "R" if rtl else "L"
    ty, prev = [], e
    for ch in t:
        c = unicodedata.bidirectional(ch) or "ON"
        prev = prev if c == "NSM" else c
        ty.append(prev)
    last = e
    for i, c in enumerate(ty):
        if c in ("L", "R", "AL"):
            last = c
        elif c == "EN" and last == "AL":
            ty[i] = "AN"
    ty = ["R" if c == "AL" else c for c in ty]
    for i in range(1, len(ty) - 1):
        if ty[i] == "ES" and ty[i - 1] == ty[i + 1] == "EN":
            ty[i] = "EN"
        elif ty[i] == "CS" and ty[i - 1] == ty[i + 1] and ty[i - 1] in ("EN", "AN"):
            ty[i] = ty[i - 1]
    for i, c in enumerate(ty):
        if c == "ET":
            j = i
            while j < len(ty) and ty[j] == "ET":
                j += 1
            if (i and ty[i - 1] == "EN") or (j < len(ty) and ty[j] == "EN"):
                ty[i:j] = ["EN"] * (j - i)
    ty = ["ON" if c in ("ES", "ET", "CS") else c for c in ty]
    last = e
    for i, c in enumerate(ty):
        if c in ("L", "R"):
            last = c
        elif c == "EN" and last == "L":
            ty[i] = "L"
    strong = lambda c: "R" if c in ("R", "EN", "AN") else "L" if c == "L" else None
    opened, pairs = [], []
    for i, ch in enumerate(t):
        if ty[i] == "ON" and closer_of(ch):
            opened.append((i, closer_of(ch)))
        elif ty[i] == "ON" and unicodedata.category(ch) == "Pe":
            k = next((k for k in range(len(opened) - 1, -1, -1) if opened[k][1] == ch), None)
            if k is not None:
                pairs.append((opened[k][0], i))
                del opened[k:]
    for o, c in sorted(pairs):
        inside = {strong(ty[k]) for k in range(o + 1, c)} - {None}
        if inside:
            before = next((strong(ty[k]) for k in range(o - 1, -1, -1) if strong(ty[k])), e)
            ty[o] = ty[c] = e if e in inside else before
    i = 0
    while i < len(ty):
        if strong(ty[i]):
            i += 1
            continue
        j = i
        while j < len(ty) and not strong(ty[j]):
            j += 1
        before = strong(ty[i - 1]) if i else e
        after = strong(ty[j]) if j < len(ty) else e
        ty[i:j] = [before if before == after else e] * (j - i)
        i = j
    if rtl:
        levels = [2 if c in ("L", "EN", "AN") else 1 for c in ty]
    else:
        levels = [1 if c == "R" else 2 if c in ("EN", "AN") else 0 for c in ty]
    k = len(t) - 1
    while k >= 0 and t[k].isspace():
        levels[k] = 1 if rtl else 0
        k -= 1
    return levels


def starred_pieces(f, t, rtl, a, b):
    """Where raqm draws the characters a to b of t when it lays out t in one draw: one (x from the run's
    left edge, characters, right to left) for each piece bidi splits them into. None when t has explicit
    direction controls or invisible format characters such as a zero-width space, which this model does
    not follow, or when the layout does not add up."""
    if DIRECTION_CONTROLS.search(t) or any(unicodedata.bidirectional(ch) == "BN" for ch in t):
        return None
    levels = bidi_levels(t, rtl)
    pieces, i = [], 0
    while i < len(t):
        j = i
        while j < len(t) and levels[j] == levels[i]:
            j += 1
        pieces.append([i, j, levels[i]])
        i = j
    top = max(levels)
    order = list(range(len(pieces)))
    for level in range(top, 0, -1):
        k = 0
        while k < len(order):
            if pieces[order[k]][2] >= level:
                m = k
                while m < len(order) and pieces[order[m]][2] >= level:
                    m += 1
                order[k:m] = order[k:m][::-1]
                k = m
            else:
                k += 1
    direction = "rtl" if rtl else "ltr"
    width = lambda text, odd: f.getlength(text, direction="rtl" if odd else "ltr")
    x, out = 0.0, []
    for n in order:
        i, j, level = pieces[n]
        w = width(t[i:j], level % 2)
        if i < b and j > a:
            la, lb = max(a, i), min(b, j)
            # Kerning between two glyphs widens the first one laid out, so each edge is measured from the
            # side where the starred glyphs end: a prefix measured alone would miss the kern before them.
            if level % 2:
                out.append((x + w - width(t[i:lb], 1), t[la:lb], True))
            else:
                out.append((x + width(t[i:lb], 0) - width(t[la:lb], 0), t[la:lb], False))
        x += w
    return out if abs(x - f.getlength(t, direction=direction)) <= 2 else None


def highlight_mask(f, t, rtl, x, y, a, b, stroke, size):
    """A mask of the pixels of run t, drawn at (x, y), that belong to its characters a to b: their
    letters with any overhang and their outline, less the letters of the rest of the run. None when the
    starred letters drawn on their own do not land on the run's own ink."""
    from PIL import Image, ImageChops, ImageDraw, ImageStat
    pieces = starred_pieces(f, t, rtl, a, b)
    if not pieces:
        return None
    run, star, edge = (Image.new("L", size) for _ in range(3))
    ImageDraw.Draw(run).text((x, y), t, font=f, fill=255, anchor="lm", direction="rtl" if rtl else "ltr")
    for left, chars, odd in pieces:
        where = dict(font=f, anchor="lm", direction="rtl" if odd else "ltr")
        ImageDraw.Draw(star).text((x + left, y), chars, fill=255, **where)
        ImageDraw.Draw(edge).text((x + left, y), chars, fill=255, stroke_width=stroke, stroke_fill=255, **where)
    ink = ImageStat.Stat(star).sum[0]
    if not ink or ImageStat.Stat(ImageChops.darker(star, run)).sum[0] < 0.97 * ink:
        return None
    return ImageChops.subtract(edge, ImageChops.subtract(run, star))


def default_font(needs_arabic):
    queries = (["Tajawal:style=ExtraBold", "Tajawal:style=Bold", "Noto Sans Arabic:style=Bold"]
               if needs_arabic else ["Montserrat:style=Bold", "Tajawal:style=ExtraBold"])
    for q in queries:
        r = subprocess.run(["fc-match", "-f", "%{file}|%{family}", q], capture_output=True, text=True)
        path, _, family = r.stdout.partition("|")
        if path and q.split(":")[0].lower() in family.lower():
            return path
    die("no caption font found. For Arabic install Tajawal or Noto Sans Arabic "
        "(the Higgsfield sandbox has them in /home/user/.fonts); Montserrat has no Arabic letters.")


def render(out_dir, size, font_path=None, font_size=None, y=None, highlight="#FFD400"):
    from PIL import Image, ImageDraw, ImageFont, features
    if not features.check("raqm"):
        die("this Pillow has no raqm, so Arabic letters would come out unjoined and reversed. "
            "Run render in the Higgsfield sandbox (Pillow with raqm) or install libraqm.")
    W, H = (int(v) for v in size.lower().split("x"))
    d = Path(out_dir)
    cues = json.loads((d / "cues.json").read_text(encoding="utf-8"))
    needs_arabic = any(ARABIC.search(c["text"]) for c in cues)
    font_path = font_path or default_font(needs_arabic)
    base = font_size or round(84 * min(W, H) / 1080 * (1 if H > W else 0.81))
    ycen = round(H * (y if y is not None else (0.70 if H > W else 0.73)))
    for n, c in enumerate(cues):
        rtl = rtl_base(c["text"])
        direction = "rtl" if rtl else "ltr"
        tokens = runs(c["text"], rtl)
        span = lit_span(c)
        words = list(re.finditer(r"\S+", c["text"]))
        fs = base
        while True:
            f = ImageFont.truetype(font_path, fs, layout_engine=ImageFont.Layout.RAQM)
            widths = [f.getlength(t, direction=direction) for t in tokens]
            gap = f.getlength(" ")
            total = sum(widths) + gap * (len(tokens) - 1)
            if total <= W * 0.86 or fs <= base * 0.7:
                break
            fs -= 2
        if total > W * 0.86:
            print(f"warning: cue {n + 1} is too long for one line even at {fs}px, split it: {c['text']}")
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        x = (W + total) / 2 if rtl else (W - total) / 2
        k = 0
        for t, w in zip(tokens, widths):
            if rtl:
                x -= w
            # Where each character of this run sits in the cue's text, so the stars map onto the run.
            at = []
            for m in words[k:k + len(t.split())]:
                at += list(range(m.start(), m.end())) + [m.end()]
            k += len(t.split())
            marked = [i for i, g in enumerate(at[:len(t)]) if span and span[0] <= g < span[1] and not t[i].isspace()]
            whole = len(marked) == len(t.replace(" ", ""))
            style = dict(font=f, anchor="lm", direction=direction, stroke_width=max(3, fs // 12), stroke_fill="black")
            lit_copy = img.copy() if marked and not whole else None
            draw.text((x, ycen), t, fill=highlight if whole else "white", **style)
            if lit_copy:
                # Only part of the run is starred. The run is drawn again in the highlight colour, laid out
                # exactly as above, and only the starred letters' pixels are taken from that draw, so
                # brackets and punctuation outside the stars stay white and stay where they are.
                try:
                    mask = highlight_mask(f, t, rtl, x, ycen, marked[0], marked[-1] + 1, style["stroke_width"], (W, H))
                except Exception as e:  # the highlight is a finish: a failure here keeps the caption, drawn white
                    print(f"warning: cue {n + 1}: highlight failed ({e})")
                    mask = None
                if mask is None:
                    print(f"warning: cue {n + 1}: could not place the highlight in '{t}'; it is drawn white")
                else:
                    ImageDraw.Draw(lit_copy).text((x, ycen), t, fill=highlight, **style)
                    img.paste(lit_copy, (0, 0), mask)
            x = x - gap if rtl else x + w + gap
        img.save(d / f"cue{n:03d}.png")
    print(f"rendered {len(cues)} cues at {W}x{H} with {Path(font_path).name}")


def burn(video, out_dir, out):
    d = Path(out_dir)
    cues = json.loads((d / "cues.json").read_text(encoding="utf-8"))
    pngs = [d / f"cue{n:03d}.png" for n in range(len(cues))]
    missing = [p.name for p in pngs if not p.exists()]
    if missing:
        die(f"run render first, missing {missing[:3]}")
    if Path(out).exists():
        die(f"{out} exists and burn never overwrites: burn to a new name, such as {Path(out).stem}_v2.mp4")
    args = ["ffmpeg", "-v", "error", "-n", "-i", video]
    chain, last = [], "0:v"
    for n, (c, p) in enumerate(zip(cues, pngs), 1):
        args += ["-loop", "1", "-t", f"{c['end'] + 0.1:.3f}", "-i", str(p)]
        chain.append(f"[{last}][{n}:v]overlay=0:0:eof_action=pass:enable='gte(t,{c['start']})*lt(t,{c['end']})'[v{n}]")
        last = f"v{n}"
    script = d / "overlay.filter"
    script.write_text(";\n".join(chain) + f";\n[{last}]format=yuv420p[vout]", encoding="utf-8")
    args += ["-filter_complex_script", str(script), "-map", "[vout]", "-map", "0:a?",
             "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", "30",
             "-c:a", "copy", "-movflags", "+faststart", out]
    subprocess.run(args, check=True)
    print(f"burned {len(cues)} captions into {out}")


def main(a):
    def opt(name, default=None):
        return a[a.index(name) + 1] if name in a else default
    if len(a) >= 4 and a[0] == "align":
        cuts = opt("--cuts")
        align(a[1], a[2], a[3], parse_cuts(cuts) if cuts else None)
    elif len(a) >= 3 and a[0] == "render":
        fs = opt("--font-size")
        y = opt("--y")
        render(a[1], a[2], opt("--font"), int(fs) if fs else None, float(y) if y else None, opt("--highlight", "#FFD400"))
    elif len(a) >= 4 and a[0] == "burn":
        burn(a[1], a[2], a[3])
    else:
        die(__doc__.split("\n\n")[1])


if __name__ == "__main__":
    main(sys.argv[1:])
