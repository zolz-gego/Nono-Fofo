// Whiteboard letter video engine for HyperFrames (plain JS, no build step).
// See the whiteboard-letter skill.
//
// The board is a grid of portrait panels (each one screen, 1080×1920)
//   row 0: [letter]  [facts]
//   row 1: [Arabic words] [Coptic words]
//   row 2:      [end card]
// a marker (no hand) writes the text and traces the drawings while the camera
// pans panel to panel, zooms out for the recap and drops to the end card.
//
// Timing never depends on measured text, so tools/build.mjs runs
// buildBoard in Node (fake widths) to place the audio clips, and the scene runs
// it again in the browser (real widths) to place the ink: both agree on time.
(function (root) {
  const PANEL_W = 1080;
  const PANEL_H = 1920;
  const INK = '#1f2328';
  const GRAPHITE = '#6b7078'; // pencil notes (e.g. the Arabic sound under each Coptic letter)
  const RED = '#d63b32';
  const BLUE = '#2459c9';
  const PAN = 0.9; // camera move between panels (s)
  const GAP = 0.15; // pen lift between two items (s)
  const PAD = 0.45; // after a beat (s)
  const PAUSE = 1.3; // empty moment before the recap and before the end card (s)
  const FONTS = {ar: 'BalooBhaijaan2', en: 'Baloo2', cop: 'AvvaShenouda', gr: 'Comfortaa'};
  const WEIGHT = {ar: 700, en: 700, cop: 400, gr: 700};
  const GREEN = '#2f9e5b';
  const GOLD = '#e8a917';

  // The path data of an icon body (every <path d>; Tabler icons also use lines, circles and rects).
  function iconPath(icon) {
    const ds = [];
    // shapes inside <defs> (clip paths, masks) are not drawn
    const body = icon.body.replace(/<defs>[\s\S]*?<\/defs>/g, '').replace(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g, '');
    for (const m of body.matchAll(/<(path|line|circle|rect|ellipse|polyline|polygon)\b([^>]*)>/g)) {
      const a = Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
      const n = (k) => Number(a[k] ?? 0);
      // a path's first "m" is absolute; once joined after another path it would turn relative
      if (m[1] === 'path') ds.push(a.d.trim().replace(/^m/, 'M'));
      else if (m[1] === 'line') ds.push(`M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`);
      else if (m[1] === 'circle' || m[1] === 'ellipse') {
        const rx = n('r') || n('rx');
        const ry = n('r') || n('ry');
        ds.push(`M${n('cx') - rx} ${n('cy')}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`);
      } else if (m[1] === 'rect') ds.push(`M${n('x')} ${n('y')}h${n('width')}v${n('height')}h${-n('width')}z`);
      else ds.push(`M${a.points}${m[1] === 'polygon' ? 'z' : ''}`);
    }
    return ds.join(' ');
  }

  // env: {width(text, script, size), pathLen(d)}; data: see tools/build.mjs
  function buildBoard(data, env) {
    const items = [];
    const ops = [];
    const clips = [];
    const beats = []; // per say: when its camera move starts, its voice and its drawing (release tool: story cut)
    const cams = [];
    const cues = [];
    const rtl = data.lang === 'ar';
    const take = data.take;
    const fx = !!data.fx; // scenes, pop-ins, highlights and camera drift (see `place`)
    const shakes = [];
    let fxEnd = 0;

    let cursor = 0;
    let line = {i: 0, say: '', a0: 0, t: 0}; // the beat being drawn
    const piece = (say) => {
      const i = take.text.indexOf(say, cursor);
      if (i < 0) throw new Error(`"${say}" is not in the take (re-run social/whiteboard/tools/split.py after editing a say)`);
      cursor = i + say.length;
      return [take.start[i], take.end[i + say.length - 1], i];
    };
    // Board time when the narrator says character `c` of the current line.
    const saidAt = (c) => line.t + take.start[line.i + Math.min(c, line.say.length - 1)] - line.a0;
    // The pen waits until the narrator reaches `sub` (its k-th match) in the current line.
    const waitFor = (sub, k = 0, lead = 0.1) => {
      let c = -1;
      for (let n = 0; n <= k; n++) c = line.say.indexOf(sub, c + 1);
      if (c < 0) throw new Error(`"${sub}" is not in the line "${line.say}"`);
      drawAt = Math.max(drawAt, saidAt(c) - lead);
    };
    // Spelling: the k-th letter is written when the narrator starts naming it,
    // i.e. at the phrase holding the k-th "بيقول" / "بيتقال" (after the "..." or ":" before it).
    const waitForLetter = (k) => {
      let c = -1;
      const says = line.say.includes('بيتقال') ? 'بيتقال' : 'بيقول';
      for (let n = 0; n <= k; n++) c = line.say.indexOf(says, c + 1);
      if (c < 0) return;
      const before = line.say.slice(0, c);
      let from = Math.max(before.lastIndexOf('...') + 3, before.lastIndexOf(':') + 1, 0);
      while (line.say[from] === ' ') from++;
      drawAt = Math.max(drawAt, saidAt(from) - 0.05);
    };

    let t = 0.15; // beat clock
    let drawAt = 0; // next free moment for the pen
    const addOp = (op) => {
      const start = drawAt;
      ops.push({...op, start});
      drawAt = start + op.dur + GAP;
      return ops.length - 1;
    };

    // An item that plays on its own clock, without the pen: {start, dur}.
    const free = (f, dur) => {
      fxEnd = Math.max(fxEnd, f.start + dur);
      return {start: f.start, dur};
    };

    // Text centred on (cx, cy); `max` shrinks it to fit a width. `mark` = Avva key drawn in red.
    const text = (s, script, size, cx, cy, color = INK, opts = {}) => {
      const dur = opts.dur ?? Math.min(1.8, 0.4 + 0.07 * s.length * Math.sqrt(size / 100));
      const space = opts.space ?? 0; // extra room between the letters
      let w = env.width(s, script, size) + space * (s.length - 1);
      if (opts.max && w > opts.max && !space) {
        size *= opts.max / w;
        w = opts.max;
      }
      const h = size * 1.25;
      const dir = script === 'ar' ? 'rtl' : 'ltr';
      const spans = opts.mark ? [...s].map((c) => ({text: c, color: c === opts.mark ? RED : color})) : [{text: s, color}];
      const when = opts.free ? free(opts.free, dur) : {op: addOp({kind: 'text', x: cx - w / 2, y: cy - h / 2, w, h, dir, chars: s.length, dur, tool: opts.tool ?? 'marker'})};
      items.push({kind: 'text', ...when, ...opts.look, x: cx - w / 2, y: cy - h / 2, w, h, font: FONTS[script], size, weight: WEIGHT[script], dir, spans, space});
      return {x: cx - w / 2, y: cy - h / 2, w, h};
    };

    const stroke = (d, color, w, dur, opts = {}) => {
      const when = opts.free ? free(opts.free, dur) : {op: addOp({kind: 'path', d, len: env.pathLen(d), ox: 0, oy: 0, scale: 1, dur, tool: 'marker'})};
      items.push({kind: 'stroke', ...when, ...opts.look, d, color, width: w});
    };

    const icon = (id, x, y, size, dur = 1.8, look = {}) => {
      const ic = data.icons[id];
      if (!ic) return;
      const d = iconPath(ic);
      const scale = size / ic.size;
      const op = addOp({kind: 'path', d, len: env.pathLen(d), ox: x, oy: y, scale, dur, tool: 'marker'});
      items.push({kind: 'icon', op, ...look, bounce: fx, sway: look.sway ?? (fx ? 2.5 : 0), x, y, size, icon: ic, d});
    };

    // A wobbly hand-drawn underline from x0 to x1 at y.
    const underline = (x0, x1, y) => stroke(`M${rtl ? x1 : x0} ${y} Q${(x0 + x1) / 2} ${y + 14} ${rtl ? x0 : x1} ${y - 4}`, RED, 9, 0.35);

    let panel = '';
    // Panels in board order: letter, facts, then one per word section, or with
    // `screens: true` one per word (+ one for the section's note). 2 columns for
    // up to 4 panels, else 3; the end card sits centred under them. Arabic boards
    // run right to left: each row starts on the right, like reading.
    // A fact with `items` is a scene on its own screen.
    const names = ['letter'];
    data.facts.forEach((f, i) => f.items && names.push(`f${i}`));
    if (data.facts.some((f) => !f.items && f.panel !== 'letter')) names.push('facts');
    data.sections.forEach((sec, si) => {
      if (!sec.screens) names.push(`s${si}`);
      else {
        sec.words.forEach((_, wi) => names.push(`s${si}w${wi}`));
        if (sec.note) names.push(`s${si}n`);
      }
    });
    if (data.recap.items) names.push('recap');
    const COLS = names.length <= 4 ? 2 : names.length > 12 ? 5 : 3;
    const ROWS = Math.ceil(names.length / COLS);
    const P = Object.fromEntries(names.map((n, i) => [n, {x: (rtl ? COLS - 1 - (i % COLS) : i % COLS) * PANEL_W, y: Math.floor(i / COLS) * PANEL_H}]));
    P.end = {x: ((COLS - 1) * PANEL_W) / 2, y: ROWS * PANEL_H};
    const BOARD_W = COLS * PANEL_W;
    const BOARD_H = (ROWS + 1) * PANEL_H;
    // the recap view shows every panel, its top at y 150 and its bottom above the caption (~1560)
    const allS = COLS === 2 ? 0.37 : Math.min((fx ? 1040 : 1080) / BOARD_W, 1390 / (ROWS * PANEL_H));
    const camOf = (p) => (p === 'all' ? {cx: BOARD_W / 2, cy: fx ? (ROWS * PANEL_H) / 2 + 60 / allS : 810 / allS, s: allS} : {cx: P[p].x + PANEL_W / 2, cy: P[p].y + PANEL_H / 2, s: 1});

    // `lead`: the pen starts this long before the voice; `tail`: a still moment after it.
    const beat = (say, to, draw, {lead = 0, tail = 0} = {}) => {
      const camAt = t;
      if (to !== panel) {
        if (panel) {
          cams.push({...(fx ? cams[cams.length - 1] : camOf(panel)), t, lin: false}, {t: t + PAN, ...camOf(to), hop: fx && to !== 'all' && panel !== 'all'});
          cues.push({t, sfx: 'mg_whoosh_in', volume: 0.35});
          t += PAN * 0.75;
        } else {
          cams.push({t: 0, ...camOf(to)});
        }
        panel = to;
      }
      const [a0, a1, li] = piece(say);
      drawAt = Math.max(drawAt, t + 0.1);
      t += lead;
      line = {i: li, say, a0, t};
      clips.push({from: t, a0, a1});
      const firstOp = ops.length;
      const firstItem = items.length;
      draw(P[to === 'all' ? 'letter' : to]);
      const mine = ops.slice(firstOp);
      beats.push({say, cam: to === panel && camAt === t ? null : camAt, voice: [t, t + a1 - a0], draw: mine.length ? [mine[0].start, mine[mine.length - 1].start + mine[mine.length - 1].dur] : null});
      items.slice(firstItem).forEach((it) => (it.panel ??= to === 'all' ? 'letter' : to));
      t = Math.max(t + (a1 - a0), drawAt, fx ? fxEnd : 0) + PAD + tail;
      if (fx && panel !== 'all') {
        // a slow push-in, so the picture never freezes
        const c = cams[cams.length - 1];
        if (t > c.t) cams.push({...c, t, hop: false, lin: true, s: Math.min(1.05, c.s + 0.004 * (t - c.t))});
      }
    };

    const L = data.letter;
    const [say1, say2, say3] = data.intro.say;
    const AR = rtl ? 'ar' : 'en';
    let letterBox = {x: 0, y: 0, w: 0, h: 0};
    const hue = (c) => ({red: RED, blue: BLUE, green: GREEN, gold: GOLD, grey: GRAPHITE})[c] ?? (c && c[0] === '#' ? c : INK);

    // A free layout: items at (x, y) of a panel, each on its cue. `at` = the words
    // it waits for (`nth` match, + `delay` s), or `t` = seconds after the voice starts.
    // Written by the pen: text, icon, stroke, drawing. On their own: anything with
    // `pop` (springs in) or `free` (wipes in), emoji, morph, count, glow, rays, confetti.
    // Any item: `sfx` + `vol`, `sway` (idle rocking, degrees), `pulse` (words it beats on),
    // `off` (words it leaves on).
    const cue = (sub, k = 0) => {
      let c = -1;
      for (let n = 0; n <= k; n++) c = line.say.indexOf(sub, c + 1);
      if (c < 0) throw new Error(`"${sub}" is not in the line "${line.say}"`);
      return saidAt(c);
    };
    const shift = (d, o) => d.replace(/(-?\d+(?:\.\d+)?)\s*[ ,]\s*(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(o.x + +x).toFixed(1)} ${(o.y + +y).toFixed(1)}`);
    const place = (list, o) => {
      for (const e of list ?? []) {
        const own = e.pop || e.free || ['emoji', 'morph', 'count', 'glow', 'rays', 'confetti', 'shake', 'sfx'].includes(e.k);
        const when = e.at ? cue(e.at, e.nth) + (e.delay ?? 0) : e.t != null ? line.t + e.t : drawAt + (e.delay ?? 0);
        if (!own && (e.at || e.t != null)) drawAt = Math.max(drawAt, when - 0.05);
        const start = own ? when : drawAt;
        const look = {pop: !!e.pop, sway: e.sway, rot: e.rot, pulse: (e.pulse ?? []).map((w) => (Array.isArray(w) ? cue(...w) : cue(w))), under: e.behind, off: e.off ? cue(e.off) + (e.offDelay ?? 0) : undefined, cut: e.cut};
        const opts = {look, ...(own ? {free: {start}} : {})};
        const x = o.x + (e.x ?? 540);
        const y = o.y + (e.y ?? 960);
        if (e.sfx) cues.push({t: start, sfx: e.sfx, volume: e.vol ?? 0.25});
        if (e.k === 'text') {
          const b = text(e.t_ ?? e.text, e.s ?? 'ar', e.size ?? 120, x, y, hue(e.c), {...opts, max: e.max ?? 960, mark: e.mark, dur: e.dur ?? (e.pop ? 0.45 : undefined)});
          if (e.under) stroke(`M${b.x + b.w + 10} ${b.y + b.h - 4} Q${x} ${b.y + b.h + 12} ${b.x - 10} ${b.y + b.h - 8}`, RED, 9, 0.35);
          if (e.box) stroke(`M${b.x + b.w + 34} ${b.y + 2} L${b.x - 30} ${b.y - 6} L${b.x - 34} ${b.y + b.h + 6} L${b.x + b.w + 30} ${b.y + b.h + 10} L${b.x + b.w + 40} ${b.y - 10}`, RED, 10, 0.8);
        } else if (e.k === 'icon') {
          icon(e.id, x - e.size / 2, y - e.size / 2, e.size, e.dur ?? 1.3, look);
        } else if (e.k === 'stroke') {
          stroke(shift(e.d, o), hue(e.c), e.w ?? 12, e.dur ?? 0.8, {...opts, look: {...look, dash: e.dash, alpha: e.alpha}});
        } else if (e.k === 'emoji') {
          items.push({kind: 'emoji', ...free({start}, e.dur ?? 0.45), ...look, pop: true, x: x - e.size / 2, y: y - e.size / 2, size: e.size, icon: data.icons[e.id], keys: e.keys});
          if (e.keys) fxEnd = Math.max(fxEnd, start + e.keys[e.keys.length - 1].t);
        } else if (e.k === 'morph') {
          items.push({kind: 'morph', ...free({start}, e.dur ?? 0.8), ...look, from: shift(e.from, o), to: shift(e.to, o), c0: hue(e.c0), c1: hue(e.c1), width: e.w ?? 40});
        } else if (e.k === 'count') {
          items.push({kind: 'count', ...free({start}, e.dur ?? 1), ...look, pop: false, x, y, size: e.size, color: hue(e.c), to: e.to});
        } else if (e.k === 'glow') {
          items.push({kind: 'glow', ...free({start}, 0.25), ...look, x, y, w: e.w, h: e.h, end: e.until ? cue(e.until) : Infinity, color: e.c});
        } else if (e.k === 'rays') {
          items.push({kind: 'rays', ...free({start}, 1), ...look, x, y, r: e.r ?? 520, color: e.c ?? '#ffd45e'});
        } else if (e.k === 'confetti') {
          items.push({kind: 'confetti', start, dur: 2, x, y, n: e.n ?? 46, power: e.power ?? 1});
        } else if (e.k === 'shake') {
          shakes.push({t: start, dur: e.dur ?? 0.45, amp: e.amp ?? 14});
        } else if (e.k === 'drawing') {
          drawing(e, o);
        }
      }
    };

    // A line drawing (data.drawings[id]: paths, line and colour pictures): the pen runs
    // along its lines, then the colours spread out from (cx, cy).
    const drawing = (e, o) => {
      const dr = data.drawings[e.id];
      const k = e.w / dr.w;
      const [x, y] = [o.x + e.x, o.y + e.y];
      const lens = dr.paths.map((p) => p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0));
      const total = lens.reduce((a, b) => a + b, 0);
      // the pen's own way: the average of a stretch of line, or it would jitter between short lines
      const N = Math.round(e.dur * 30);
      const raw = Array.from({length: N + 1}, () => [0, 0, 0]);
      let run = 0;
      dr.paths.forEach((p, i) => {
        p.forEach((q, j) => {
          const b = raw[Math.round(((run + (lens[i] * j) / Math.max(1, p.length - 1)) / total) * N)];
          b[0] += q[0];
          b[1] += q[1];
          b[2] += 1;
        });
        run += lens[i];
      });
      let last = dr.paths[0][0];
      const mid = raw.map((b) => (last = b[2] ? [b[0] / b[2], b[1] / b[2]] : last));
      const pts = mid.map((_, i) => {
        const near = mid.slice(Math.max(0, i - 2), i + 3);
        return [x + (near.reduce((a, q) => a + q[0], 0) / near.length) * k, y + (near.reduce((a, q) => a + q[1], 0) / near.length) * k];
      });
      const op = addOp({kind: 'poly', pts, dur: e.dur, tool: 'marker'});
      const ink = ops[op];
      const wash = {start: ink.start + e.dur * 0.92, dur: 1.4};
      fxEnd = Math.max(fxEnd, wash.start + wash.dur);
      items.push({kind: 'drawing', op, x, y, w: e.w, h: dr.h * k, src: dr, lens, total, wash, centre: e.centre ?? [50, 50]});
      cues.push({t: wash.start, sfx: 'mg_sparkle', volume: 0.25});
    };

    // One fact row: its parts side by side in reading order, plus any box / bar.
    // `join`: no gap before this part (e.g. one letter of a word in another colour);
    // `at`: the pen waits for these words in the narration; rows wider than `maxW` shrink.
    const factRow = (parts, size, cx, cy, maxW = 940) => {
      const measure = (sz) => {
        const ws = parts.map((p) => env.width(p.t, p.s, sz));
        const gaps = parts.map((p, i) => (i && !p.join ? sz * 0.4 : 0));
        return {ws, gaps, total: ws.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0)};
      };
      let m = measure(size);
      if (m.total > maxW) {
        size *= maxW / m.total;
        m = measure(size);
      }
      const {ws, gaps, total} = m;
      const rl = rtl && !parts.some((p) => p.join); // a row with joined parts is one Latin word: left to right
      let edge = rl ? cx + total / 2 : cx - total / 2;
      parts.forEach((p, i) => {
        edge += (rl ? -1 : 1) * gaps[i];
        if (p.at) waitFor(p.at);
        const c = rl ? edge - ws[i] / 2 : edge + ws[i] / 2;
        const b = text(p.t, p.s, size, c, cy, hue(p.c), p.mark ? {mark: L.small} : {});
        if (p.box) {
          const [x0, y0, x1, y1] = [b.x - 30, b.y - 6, b.x + b.w + 30, b.y + b.h + 6];
          stroke(`M${x1} ${y0 + 8} L${x0 + 4} ${y0} L${x0} ${y1} L${x1 - 4} ${y1 + 4} L${x1 + 6} ${y0 - 6}`, RED, 9, 0.9);
        }
        if (p.over) stroke(`M${b.x + b.w * 0.1} ${b.y + b.h * 0.12} L${b.x + b.w * 0.9} ${b.y + b.h * 0.1}`, RED, 12, 0.4);
        edge += (rl ? -1 : 1) * ws[i];
      });
    };

    // How to write the letter by hand: each stroke in ink (in time with its `at`),
    // its number in red at the start and a red arrowhead at the end.
    // hand: {box: [w, h], strokes: [{d, at?, num: [x, y], head: d}]}, coordinates in the box.
    const handRows = (hand, scale, cx, y) => {
      const [bw, bh] = hand.box;
      const ox = cx - (bw * scale) / 2;
      const map = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s*[ ,]\s*(-?\d+(?:\.\d+)?)/g, (_, x, yy) => `${(ox + x * scale).toFixed(1)} ${(y + yy * scale).toFixed(1)}`);
      hand.strokes.forEach((st, i) => {
        if (st.at) waitFor(st.at);
        if (st.num) text(String(i + 1).replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[n]), 'ar', 70 * scale, ox + st.num[0] * scale, y + st.num[1] * scale, RED, {dur: 0.3});
        stroke(map(st.d), INK, 26 * scale, st.dur ?? 1.1);
        if (st.head) stroke(map(st.head), RED, 10 * scale, 0.3);
      });
      return y + bh * scale;
    };
    const factRows = (f, x, y) => {
      const size = f.size ?? 120;
      if (f.hand) return handRows(f.hand, f.hand.scale ?? 1, x, y);
      f.rows.forEach((r, i) => factRow(r, size, x, y + i * size * 1.45 + size * 0.6));
      return y + f.rows.length * size * 1.45;
    };

    // the letter: capital first (the hook), then its name, its rank, its two forms
    beat(say1, 'letter', (o) => {
      letterBox = text(L.capital, 'cop', 480, o.x + 310, o.y + 540, INK, {dur: 1.6});
      const n = text(data.intro.name ?? (rtl ? L.name.ar : L.name.en), AR, 170, o.x + 520, o.y + 1080);
      underline(n.x - 10, n.x + n.w + 10, n.y + n.h - 6);
      place(data.intro.extras?.[0], o);
    });
    beat(say2, 'letter', (o) => {
      text(data.intro.rank, AR, 90, o.x + 520, o.y + 1260, BLUE);
      place(data.intro.extras?.[1], o);
    });
    beat(say3, 'letter', (o) => {
      text(data.intro.capital, AR, 72, o.x + 310, o.y + 860, BLUE);
      text(L.small, 'cop', 480, o.x + 740, o.y + 540, INK, {dur: 1.3});
      text(data.intro.small, AR, 72, o.x + 740, o.y + 860, BLUE);
      place(data.intro.extras?.[2], o);
    });

    // more about the letter: under its name, then on its own panel, shrunk to stay above the caption
    const onFacts = data.facts.filter((f) => f.panel !== 'letter' && !f.items);
    // a hand-writing fact keeps its own size; the rows shrink around it (and start higher)
    const hasHand = onFacts.some((f) => f.hand);
    const FTOP = hasHand ? 190 : 330;
    const FGAP = hasHand ? 80 : 110;
    const handH = onFacts.reduce((h, f) => h + (f.hand ? f.hand.box[1] * (f.hand.scale ?? 1) : 0), 0);
    const rowsH = onFacts.reduce((h, f) => h + (f.hand ? 0 : f.rows.length * (f.size ?? 120) * 1.45), 0);
    const fit = Math.min(1, (1540 - FTOP - handH - FGAP * (onFacts.length - 1)) / rowsH);
    let factY = FTOP;
    let letterY = 1360;
    for (const [i, f] of data.facts.entries()) {
      if (f.items) {
        beat(f.say, `f${i}`, (o) => place(f.items, o), f);
        continue;
      }
      beat(f.say, f.panel === 'letter' ? 'letter' : 'facts', (o) => {
        if (f.panel === 'letter') letterY = factRows(f, o.x + 520, o.y + letterY) + 40;
        else factY = factRows({...f, size: (f.size ?? 120) * fit}, o.x + 500, o.y + factY) + (hasHand ? FGAP : 110 * fit);
      });
    }

    // A Coptic word: the whole word is written first (the taught letter in red), then,
    // as the narrator names each letter, the Arabic letter it sounds like is pencilled
    // under it. Returns the word's box.
    const spelled = (w, size, cx, cy, maxW) => {
      let ws = w.spell.map((k) => env.width(k, 'cop', size));
      // the sounds under narrow letters (e.g. ⲃⲓⲥ) would touch and read as one Arabic
      // word, so the Coptic letters are spaced out until every sound stands alone
      const ss = w.spell.map((_, i) => (w.sounds && w.sounds[i] ? env.width(w.sounds[i], 'ar', size * 0.42) : 0));
      let space = 0;
      for (let i = 1; i < ws.length; i++) {
        if (ss[i - 1] && ss[i]) space = Math.max(space, (ss[i - 1] + ss[i]) / 2 + size * 0.16 - (ws[i - 1] + ws[i]) / 2);
      }
      let total = ws.reduce((a, b) => a + b, 0) + space * (ws.length - 1);
      if (total > maxW) {
        const k = maxW / total;
        size *= k;
        space *= k;
        ws = ws.map((x) => x * k);
        total = maxW;
      }
      text(w.spell.join(''), 'cop', size, cx, cy, INK, {mark: L.small, max: maxW, space, dur: Math.min(1.2, 0.3 + 0.12 * w.spell.length)});
      let x = cx - total / 2;
      const cards = []; // `names`: a big card of the letter being named, where the drawing will be
      const under = fx && /[rf42yx]/.test(w.spell.join('')) ? 0.98 : 0.78; // clear of long tails (ⲣ, ϥ…)
      let lit = null; // the highlight behind the letter being named
      w.spell.forEach((k, i) => {
        waitForLetter(i);
        if (fx) {
          if (lit) lit.end = drawAt;
          lit = {kind: 'glow', start: drawAt, dur: 0.2, x: x + ws[i] / 2, y: cy + size * 0.2, w: ws[i] + size * 0.22, h: size * 1.95, end: Infinity};
          items.push(lit);
          if (w.names) {
            for (const c of cards.splice(0)) c.off = drawAt;
            const hue1 = k === L.small ? RED : BLUE;
            const opt = {free: {start: drawAt}, look: {pop: true, cut: true}, dur: 0.45};
            text(k, 'cop', /[rf42y]/.test(k) ? 330 : 430, cx, cy + 450, hue1, opt);
            text(w.names[i], 'ar', 120, cx, cy + 800, hue1, opt);
            cards.push(...items.slice(-2));
          }
          cues.push({t: drawAt, sfx: 'mg_word_tick', volume: 0.12});
        }
        if (w.sounds && w.sounds[i]) text(w.sounds[i], 'ar', size * 0.42, x + ws[i] / 2, cy + size * under, k === L.small ? RED : GRAPHITE, {dur: 0.3, tool: 'pencil'});
        x += ws[i] + space;
      });
      if (lit) lit.end = cue('...', (line.say.match(/\.\.\./g) || []).length - 1) + 0.1;
      for (const c of cards) c.off = lit.end;
      return {size, total};
    };
    // after the spelling, the narrator says the whole word (after the last "...")
    const waitForWord = () => waitFor('...', (line.say.match(/\.\.\./g) || []).length - 1, -0.1);

    // a word on its own screen: Coptic + pencil sounds on top, drawing, then the Arabic, then the meaning
    const wordScreen = (sec, si, w, wi) => {
      const id = `s${si}w${wi}`;
      const COP_Y = 520;
      const ICON_Y = fx ? 985 : 960;
      const big = fx ? (/[rf42yx]/.test(w.spell.join('')) ? 235 : 265) : 210;
      const AR_Y = 1290;
      const MEAN_Y = 1440;
      const IC = 400;
      const pop = () => cues.push({t: drawAt - GAP, sfx: 'mg_keyword_pop', volume: 0.25});
      const drawIcon = (o, dur) => icon(w.icon, o.x + 540 - IC / 2, o.y + ICON_Y - IC / 2, IC, dur);
      if (sec.group === 'ar') {
        beat(w.say, id, (o) => {
          drawIcon(o);
          if (!w.spellSay) text(w.word, 'ar', 150, o.x + 540, o.y + AR_Y, INK, {max: 900});
          pop();
        });
        if (w.spellSay) {
          beat(w.spellSay, id, (o) => {
            spelled(w, big, o.x + 540, o.y + COP_Y - (fx ? 20 : 0), 900);
            waitForWord();
            text(w.word, 'ar', 150, o.x + 540, o.y + AR_Y, INK, {max: 900});
            pop();
            place(w.extras, o);
          });
        }
      } else {
        beat(w.say, id, (o) => {
          spelled(w, big, o.x + 540, o.y + COP_Y - (fx ? 20 : 0), 900);
          waitForWord();
          text(w.ar, 'ar', 140, o.x + 540, o.y + AR_Y, INK, {max: 900});
          // the drawing follows the word straight away, so the line ends with its meaning
          drawIcon(o, 1.3);
          if (line.say.includes('يعني')) waitFor('يعني', 0, 0);
          if (w.meaning) text(w.meaning, 'ar', 110, o.x + 540, o.y + MEAN_Y, BLUE, {max: 900});
          pop();
          place(w.extras, o);
        });
      }
    };

    // the word sections
    data.sections.forEach((sec, si) => {
      if (sec.screens) {
        beat(sec.say, `s${si}w0`, (o) => {
          const tt = text(sec.title, AR, 110, o.x + 540, o.y + 250, BLUE);
          underline(tt.x - 10, tt.x + tt.w + 10, tt.y + tt.h - 10);
        });
        sec.words.forEach((w, wi) => wordScreen(sec, si, w, wi));
        const note = sec.note;
        if (note) {
          beat(note.say, `s${si}n`, (o) => {
            if (note.title) {
              if (line.say.includes(note.title)) waitFor(note.title);
              const tt = text(note.title, AR, 120, o.x + 540, o.y + 300, BLUE);
              underline(tt.x - 10, tt.x + tt.w + 10, tt.y + tt.h - 10);
            }
            if (note.items) return place(note.items, o);
            const sz = note.size ?? 130;
            let y = o.y + 960 - ((note.rows.length - 1) * sz * 1.7) / 2;
            note.rows.forEach((r) => {
              factRow(r, sz, o.x + 540, y, 940);
              y += sz * 1.7;
            });
            cues.push({t: drawAt - GAP, sfx: 'mg_keyword_pop', volume: 0.25});
          });
        }
        return;
      }
      const id = `s${si}`;
      beat(sec.say, id, (o) => {
        const tt = text(sec.title, AR, 110, o.x + 500, o.y + 250, BLUE);
        underline(tt.x - 10, tt.x + tt.w + 10, tt.y + tt.h - 10);
      });
      const n = sec.words.length;
      const note = sec.note;
      const noteH = note ? note.rows.length * 135 + 60 : 0;
      const step = Math.min(430, Math.max(330, (1080 - noteH) / n));
      const top = 420 + (note ? 0 : (1080 - step * n) / 2);
      const big = n <= 2 ? 1.15 : 1;
      const cop = {mark: L.small};
      // A Coptic word, written whole, or letter by letter in time with the narrator naming each letter.
      const coptic = (w, size, cx, cy) => {
        if (!w.spell) return text(w.coptic, 'cop', size, cx, cy, INK, {max: 540, ...cop});
        let ws = w.spell.map((k) => env.width(k, 'cop', size));
        let total = ws.reduce((a, b) => a + b, 0);
        if (total > 540) {
          size *= 540 / total;
          ws = ws.map((x) => (x * 540) / total);
          total = 540;
        }
        let x = cx - total / 2;
        w.spell.forEach((k, i) => {
          waitForLetter(i);
          text(k, 'cop', size, x + ws[i] / 2, cy, k === L.small ? RED : INK, {dur: 0.35});
          x += ws[i];
        });
      };
      sec.words.forEach((w, wi) => {
        const cy0 = top + step * (wi + 0.5);
        const cx0 = 640; // text column (x 360–920); the drawing sits on the left
        const ic = 260 * big;
        const pop = () => cues.push({t: drawAt - GAP, sfx: 'mg_keyword_pop', volume: 0.25});
        beat(w.say, id, (o) => {
          const cy = o.y + cy0;
          const cx = o.x + cx0;
          if (sec.group === 'ar') {
            text(w.word, 'ar', 125 * big, cx, cy - 75 * big, INK, {max: 540});
            icon(w.icon, o.x + 215 - ic / 2, cy - ic / 2, ic);
            if (!w.spellSay) coptic(w, 110 * big, cx, cy + 85 * big);
          } else {
            const lift = w.meaning ? 0 : 50;
            coptic(w, 120, cx, cy - 105 + lift);
            if (w.spell) waitFor('...', (line.say.match(/\.\.\./g) || []).length - 1, -0.1);
            text(w.ar, 'ar', 88, cx, cy + 15 + lift, INK, {max: 540});
            icon(w.icon, o.x + 215 - ic / 2, cy - ic / 2, ic);
            if (w.meaning) {
              if (line.say.includes('يعني')) waitFor('يعني', 0, 0);
              text(w.meaning, 'ar', 80, cx, cy + 120, BLUE, {max: 540});
            }
          }
          pop();
        });
        if (sec.group === 'ar' && w.spellSay) {
          beat(w.spellSay, id, (o) => {
            coptic(w, 110 * big, o.x + cx0, o.y + cy0 + 85 * big);
            pop();
          });
        }
      });
      // a closing note under the words (e.g. a church verse with the section's words in it)
      if (note) {
        beat(note.say, id, (o) => {
          let y = o.y + top + step * n + 40;
          note.rows.forEach((r) => {
            factRow(r, 100, o.x + 540, y + 60, 960);
            y += 135;
          });
          cues.push({t: drawAt - GAP, sfx: 'mg_keyword_pop', volume: 0.25});
        });
      }
    });

    // a breath, then the recap: zoom out over the whole board and circle the letter
    t = Math.max(t, drawAt) + PAUSE;
    beat(data.recap.say, 'all', (o) => {
      const cx = o.x + 525; // the letter panel (on the right on Arabic boards)
      const cy = letterBox.y + letterBox.h / 2 + 10;
      const [rx, ry] = [480, 340];
      const pts = Array.from({length: 41}, (_, i) => {
        const a = -Math.PI * 0.6 + (i / 40) * Math.PI * 2.15;
        const k = 1 + 0.04 * Math.sin(i * 0.7);
        return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
      });
      stroke(`M${pts.join(' L')}`, RED, data.recap.items ? 34 : 14, 1.1);
      cues.push({t: drawAt, sfx: 'mg_sparkle', volume: 0.3});
      if (data.recap.items) {
        // then dive into the last screen for the summary
        const at = Math.max(drawAt, cue(data.recap.dive));
        const first = items.length;
        cams.push({...cams[cams.length - 1], t: at}, {t: at + PAN, ...camOf('recap')});
        cues.push({t: at, sfx: 'mg_whoosh_in', volume: 0.35});
        drawAt = at + PAN * 0.8;
        panel = 'recap';
        place(data.recap.items, P.recap);
        items.slice(first).forEach((it) => (it.panel = 'recap'));
      }
    }, data.recap);

    // another breath, then the end card
    t = Math.max(t, drawAt) + PAUSE;
    beat(data.end.say, 'end', (o) => {
      text(data.end.text, AR, 125, o.x + 500, o.y + 680, INK, {max: 820});
      const op = addOp({kind: 'text', x: o.x + 340, y: o.y + 860, w: 320, h: 320, dir: 'ltr', chars: 6, dur: 0.9});
      items.push({kind: 'image', op, x: o.x + 340, y: o.y + 860, w: 320, h: 320, src: data.logo});
      place(data.end.extras, o);
    });

    return {items, ops, clips, beats, cams, cues, shakes, panels: P, size: {w: BOARD_W, h: BOARD_H}, duration: Math.max(t, drawAt) + 1.4};
  }

  // ------------------------------------------------------------ playback (browser)

  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const progress = (op, sec) => clamp((sec - op.start) / op.dur);

  function camera(cams, sec) {
    let c = cams[0];
    for (let i = 1; i < cams.length; i++) {
      const a = cams[i - 1];
      const b = cams[i];
      if (sec < b.t) {
        if (sec <= a.t || (a.cx === b.cx && a.cy === b.cy && a.s === b.s)) return a;
        const u = (sec - a.t) / (b.t - a.t);
        const k = b.lin ? u : ease(u);
        const dip = b.hop ? 1 - 0.14 * Math.sin(Math.PI * k) : 1; // pull back a little on the way
        return {cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, s: (a.s + (b.s - a.s) * k) * dip};
      }
      c = b;
    }
    return c;
  }

  // Where the pen tip is on an op at progress p. Text: sweeps across in reading
  // direction with a quick up-and-down, like handwriting.
  function penOn(op, p, pathAt) {
    if (op.kind === 'text') {
      const x = op.dir === 'rtl' ? op.x + op.w * (1 - p) : op.x + op.w * p;
      const wave = Math.sin(p * Math.PI * 2 * Math.max(2, op.chars * 1.3));
      return {x, y: op.y + op.h * (0.52 + 0.2 * wave)};
    }
    if (op.kind === 'poly') {
      const f = p * (op.pts.length - 1);
      const [a, b] = [op.pts[Math.floor(f)], op.pts[Math.ceil(f)]];
      return {x: a[0] + (b[0] - a[0]) * (f % 1), y: a[1] + (b[1] - a[1]) * (f % 1)};
    }
    const q = pathAt(op.d, Math.min(op.len, p * op.len));
    return {x: op.ox + q.x * op.scale, y: op.oy + q.y * op.scale};
  }

  // The pen is only on screen while it writes or draws: between beats it fades
  // out where it stopped and back in where it starts next; between two items of
  // one beat it lifts and glides.
  function pen(ops, sec, pathAt) {
    const LIFT = 0.07;
    const HIDE = 0.6;
    const FADE = 0.18;
    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      if (sec < op.start) {
        const next = penOn(op, 0, pathAt);
        const free = i > 0 ? ops[i - 1].start + ops[i - 1].dur : -1;
        const gap = op.start - free;
        if (i === 0 || gap > HIDE) {
          const prev = i > 0 ? penOn(ops[i - 1], 1, pathAt) : next;
          const out = i > 0 ? clamp(1 - (sec - free) / FADE) : 0;
          const inn = clamp(1 - (op.start - sec) / FADE);
          return out > 0 ? {...prev, down: 0, show: out, tool: ops[i - 1].tool} : {...next, down: clamp(1 - (op.start - sec) / LIFT), show: inn, tool: op.tool};
        }
        const prev = penOn(ops[i - 1], 1, pathAt);
        const k = ease(clamp((sec - free) / Math.max(gap, 0.01)));
        const edge = Math.min(sec - free, op.start - sec) / LIFT;
        return {x: prev.x + (next.x - prev.x) * k, y: prev.y + (next.y - prev.y) * k, down: Math.max(0, 1 - edge), show: 1, tool: k < 0.5 ? ops[i - 1].tool : op.tool};
      }
      if (sec <= op.start + op.dur) return {...penOn(op, progress(op, sec), pathAt), down: 1, show: 1, tool: op.tool};
    }
    const last = ops[ops.length - 1];
    return {...penOn(last, 1, pathAt), down: 0, show: clamp(1 - (sec - last.start - last.dur) / FADE), tool: last.tool};
  }

  const PEN_SVG =
    '<svg width="90" height="430" viewBox="-45 -420 90 430" style="position:absolute;left:-45px;top:-420px;overflow:visible">' +
    '<path d="M-7 -30 L-3 -2 Q0 4 3 -2 L7 -30 Z" fill="#26282b"/>' +
    '<path d="M-20 -78 L-8 -28 L8 -28 L20 -78 Z" fill="#d9dbde"/><path d="M-20 -78 L-8 -28 L-2 -28 L-10 -78 Z" fill="#f4f5f6"/>' +
    '<rect x="-24" y="-330" width="48" height="256" rx="10" fill="#202225"/><rect x="-17" y="-322" width="9" height="240" rx="4" fill="#4a4d52"/>' +
    '<rect x="-24" y="-250" width="48" height="74" fill="#f2f2ef"/><rect x="-24" y="-236" width="48" height="8" fill="#d63b32"/>' +
    '<rect x="-24" y="-196" width="48" height="8" fill="#d63b32"/><rect x="-22" y="-385" width="44" height="60" rx="14" fill="#2b2d31"/>' +
    '<rect x="-15" y="-380" width="8" height="50" rx="4" fill="#55585e"/></svg>';

  // a wooden pencil (yellow body, sharpened tip, pink eraser), same frame as the marker
  const PENCIL_SVG =
    '<svg width="90" height="430" viewBox="-45 -420 90 430" style="position:absolute;left:-45px;top:-420px;overflow:visible">' +
    '<path d="M-4 -16 L0 0 L4 -16 Z" fill="#3d4046"/>' +
    '<path d="M-16 -62 L-4 -16 L4 -16 L16 -62 Z" fill="#e9c891"/>' +
    '<rect x="-16" y="-340" width="32" height="280" fill="#f5b82e"/><rect x="-16" y="-340" width="10" height="280" fill="#f9cf5f"/><rect x="6" y="-340" width="10" height="280" fill="#dd9a16"/>' +
    '<rect x="-17" y="-372" width="34" height="34" fill="#b9bcc2"/><rect x="-17" y="-364" width="34" height="5" fill="#9a9da3"/><rect x="-17" y="-352" width="34" height="5" fill="#9a9da3"/>' +
    '<rect x="-16" y="-404" width="32" height="34" rx="9" fill="#ef8fa0"/></svg>';

  // Springs past 1 and settles.
  const spring = (p) => (p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(p * 9.5));

  // The look every item shares: pop-in, idle rocking, beats, leaving.
  function pose(it, p, sec) {
    let s = it.pop ? Math.max(0, spring(p)) : 1;
    for (const b of it.pulse ?? []) if (sec > b && sec < b + 0.6) s *= 1 + 0.28 * Math.sin(((sec - b) / 0.6) * Math.PI);
    if (it.bounce && p >= 0.8) {
      const q = (p - 0.8) / 0.2;
      s *= 1 + 0.1 * Math.sin(Math.min(1, q) * Math.PI);
    }
    const settled = p >= 1 ? 1 : 0;
    const r = (it.rot ?? 0) + (it.sway ? settled * it.sway * Math.sin((sec - it.t1) * 2.6) : 0);
    const o = it.off != null && sec > it.off ? (it.cut ? 0 : clamp(1 - (sec - it.off) / 0.25)) : 1;
    return {s, r, o: o * (it.pop ? clamp(p * 6) : 1)};
  }

  // Builds the board's DOM inside `stage` and returns render(sec), which sets
  // every element from the time alone (seek-safe: no state carried between frames).
  function mount(stage, data) {
    const NS = 'http://www.w3.org/2000/svg';
    const probe = document.createElementNS(NS, 'path');
    const ctx = document.createElement('canvas').getContext('2d');
    const env = {
      width: (s, script, size) => {
        ctx.font = `${WEIGHT[script]} ${size}px ${FONTS[script]}`;
        ctx.direction = script === 'ar' ? 'rtl' : 'ltr';
        return ctx.measureText(s).width;
      },
      pathLen: (d) => (probe.setAttribute('d', d), probe.getTotalLength()),
    };
    const pathAt = (d, l) => (probe.setAttribute('d', d), probe.getPointAtLength(l));
    const board = buildBoard(data, env);

    const plane = document.createElement('div');
    const {w: BOARD_W, h: BOARD_H} = board.size;
    plane.style.cssText = `position:absolute;left:0;top:0;width:${BOARD_W}px;height:${BOARD_H}px;transform-origin:0 0`;
    stage.appendChild(plane);
    const views = board.items.map((it) => {
      if (it.kind === 'text') {
        const pad = it.h * 0.35;
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;left:${it.x - 30 + (it.space || 0) / 2}px;top:${it.y - pad}px;width:${it.w + 60}px;height:${it.h + pad * 2}px;line-height:${it.h + pad * 2}px;text-align:center;white-space:nowrap;direction:${it.dir};font-family:${it.font};font-size:${it.size}px;font-weight:${it.weight};letter-spacing:${it.space || 0}px;visibility:hidden`;
        el.innerHTML = it.spans.map((s) => `<span style="color:${s.color}">${s.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('');
        plane.appendChild(el);
        if (it.under) el.style.zIndex = -1;
        it.el = el;
        return (p) => {
          el.style.visibility = p > 0 ? 'visible' : 'hidden';
          if (it.pop) return;
          const cut = `${((1 - p) * 100).toFixed(2)}%`;
          el.style.clipPath = it.dir === 'rtl' ? `inset(0 0 0 ${cut})` : `inset(0 ${cut} 0 0)`;
        };
      }
      if (it.kind === 'image') {
        const el = document.createElement('img');
        el.src = it.src;
        el.style.cssText = `position:absolute;left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;visibility:hidden`;
        plane.appendChild(el);
        return (p) => {
          el.style.visibility = p > 0 ? 'visible' : 'hidden';
          el.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
        };
      }
      if (it.kind === 'glow') {
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;left:${it.x - it.w / 2}px;top:${it.y - it.h / 2}px;width:${it.w}px;height:${it.h}px;border-radius:${Math.min(it.w, it.h) * 0.3}px;background:${it.color ?? '#ffe071'};mix-blend-mode:multiply;visibility:hidden`;
        plane.appendChild(el);
        return (p, sec) => {
          const o = Math.min(p, clamp((it.end - sec) / 0.15));
          el.style.visibility = o > 0 ? 'visible' : 'hidden';
          el.style.opacity = o * 0.75;
          el.style.transform = `scale(${0.8 + 0.2 * p})`;
        };
      }
      if (it.kind === 'rays') {
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;left:${it.x - it.r}px;top:${it.y - it.r}px;width:${it.r * 2}px;height:${it.r * 2}px;border-radius:50%;z-index:-1;visibility:hidden;background:repeating-conic-gradient(${it.color} 0deg 9deg, transparent 9deg 18deg);-webkit-mask-image:radial-gradient(circle, #000 20%, transparent 70%);mask-image:radial-gradient(circle, #000 20%, transparent 70%)`;
        plane.appendChild(el);
        return (p, sec) => {
          el.style.visibility = p > 0 ? 'visible' : 'hidden';
          el.style.opacity = 0.55 * p;
          el.style.transform = `rotate(${(sec - it.start) * 7}deg) scale(${0.6 + 0.4 * ease(p)})`;
        };
      }
      if (it.kind === 'emoji') {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${it.icon.size} ${it.icon.size}`);
        svg.style.cssText = `position:absolute;left:${it.x}px;top:${it.y}px;width:${it.size}px;height:${it.size}px;overflow:visible;visibility:hidden`;
        svg.innerHTML = it.icon.color || it.icon.body;
        plane.appendChild(svg);
        it.el = svg;
        return (p) => (svg.style.visibility = p > 0 ? 'visible' : 'hidden');
      }
      if (it.kind === 'count') {
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;left:${it.x - 500}px;top:${it.y - it.size}px;width:1000px;height:${it.size * 2}px;line-height:${it.size * 2}px;text-align:center;font-family:${FONTS.ar};font-weight:800;font-size:${it.size}px;color:${it.color};visibility:hidden`;
        plane.appendChild(el);
        it.el = el;
        return (p) => {
          el.style.visibility = p > 0 ? 'visible' : 'hidden';
          el.textContent = String(Math.round(it.to * (1 - (1 - p) ** 3))).replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[n]);
        };
      }
      if (it.kind === 'confetti') {
        const box = document.createElement('div');
        box.style.cssText = `position:absolute;left:${it.x}px;top:${it.y}px;visibility:hidden`;
        const rnd = (i, k) => (((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1;
        const bits = Array.from({length: it.n}, (_, i) => {
          const b = document.createElement('div');
          const z = 14 + rnd(i, 1) * 18;
          b.style.cssText = `position:absolute;left:0;top:0;width:${z}px;height:${z * (0.45 + rnd(i, 2) * 0.6)}px;border-radius:${rnd(i, 3) > 0.6 ? '50%' : '3px'};background:${['#ffc845', '#ff7a5c', '#6cc24a', '#2459c9', '#d63b32', '#a8dadc'][i % 6]}`;
          box.appendChild(b);
          const a = -Math.PI / 2 + (rnd(i, 4) - 0.5) * 2.5;
          const v = (700 + rnd(i, 5) * 900) * it.power;
          return {b, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: (rnd(i, 6) - 0.5) * 900, flip: 4 + rnd(i, 7) * 8};
        });
        plane.appendChild(box);
        return (p, sec) => {
          const t = sec - it.start;
          const on = t > 0 && t < it.dur;
          box.style.visibility = on ? 'visible' : 'hidden';
          if (!on) return;
          box.style.opacity = clamp((it.dur - t) / 0.6);
          const drag = (1 - Math.exp(-2.2 * t)) / 2.2;
          for (const q of bits) q.b.style.transform = `translate(${q.vx * drag}px, ${q.vy * drag + 620 * t * t * 0.5}px) rotate(${q.w * t}deg) scaleY(${Math.cos(t * q.flip)})`;
        };
      }
      if (it.kind === 'morph') {
        const N = 120;
        const sample = (d) => {
          probe.setAttribute('d', d);
          const len = probe.getTotalLength();
          return Array.from({length: N + 1}, (_, i) => probe.getPointAtLength((len * i) / N));
        };
        const [A, B] = [sample(it.from), sample(it.to)];
        const svg = document.createElementNS(NS, 'svg');
        svg.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;visibility:hidden';
        svg.innerHTML = `<path fill="none" stroke-width="${it.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
        plane.appendChild(svg);
        const path = svg.firstChild;
        const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        const [c0, c1] = [rgb(it.c0), rgb(it.c1)];
        return (p) => {
          svg.style.visibility = p > 0 ? 'visible' : 'hidden';
          const k = spring(p);
          path.setAttribute('d', `M${A.map((a, i) => `${(a.x + (B[i].x - a.x) * k).toFixed(1)} ${(a.y + (B[i].y - a.y) * k).toFixed(1)}`).join('L')}`);
          path.setAttribute('stroke', `rgb(${c0.map((c, i) => Math.round(c + (c1[i] - c) * clamp(p * 1.6)))})`);
        };
      }
      if (it.kind === 'drawing') {
        const box = document.createElement('div');
        box.style.cssText = `position:absolute;left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;visibility:hidden`;
        const {w, h, paths, line: ink, color} = it.src;
        box.innerHTML =
          `<img src="${color}" style="position:absolute;inset:0;width:100%;height:100%">` +
          `<svg viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;width:100%;height:100%"><mask id="ink-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
          paths.map((q) => `<path d="M${q.map((a) => a.join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" visibility="hidden"/>`).join('') +
          `</mask><g mask="url(#ink-mask)"><image href="${ink}" width="${w}" height="${h}"/></g></svg><img src="${ink}" style="position:absolute;inset:0;width:100%;height:100%">`;
        plane.appendChild(box);
        const [wash, svg, full] = box.children;
        const strokes = [...svg.querySelectorAll('mask path')];
        const starts = [];
        it.lens.reduce((a, l) => (starts.push(a), a + l), 0);
        return (p, sec) => {
          box.style.visibility = p > 0 ? 'visible' : 'hidden';
          const k = clamp((sec - it.wash.start) / it.wash.dur);
          wash.style.display = k > 0 ? '' : 'none';
          wash.style.clipPath = k < 1 ? `circle(${(ease(k) * 125).toFixed(1)}% at ${it.centre[0]}% ${it.centre[1]}%)` : '';
          svg.style.display = p < 1 ? '' : 'none'; // the finished line art takes over
          full.style.display = p < 1 ? 'none' : '';
          if (p >= 1 || p <= 0) return;
          const run = p * it.total;
          strokes.forEach((el, i) => {
            const q = clamp((run - starts[i]) / Math.max(1, it.lens[i]));
            el.setAttribute('visibility', q > 0 ? 'visible' : 'hidden');
            el.setAttribute('stroke-dashoffset', 1 - q);
          });
        };
      }
      if (it.kind === 'stroke') {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', data.fx ? 1 : BOARD_W);
        svg.setAttribute('height', data.fx ? 1 : BOARD_H);
        svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;visibility:hidden';
        svg.innerHTML = `<path d="${it.d}" fill="none" stroke="${it.color}" stroke-width="${it.width}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>`;
        plane.appendChild(svg);
        const path = svg.firstChild;
        if (it.alpha) path.setAttribute('opacity', it.alpha);
        if (it.dash) {
          path.removeAttribute('pathLength');
          path.setAttribute('stroke-dasharray', it.dash);
        }
        it.fade = svg;
        return (p) => {
          svg.style.visibility = p > 0 ? 'visible' : 'hidden';
          if (it.dash) svg.style.opacity = p;
          else path.setAttribute('stroke-dashoffset', 1 - p);
        };
      }
      // icon: trace the black outline, then the colour emoji fills in
      const {icon} = it;
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', it.size);
      svg.setAttribute('height', it.size);
      svg.setAttribute('viewBox', `0 0 ${icon.size} ${icon.size}`);
      svg.style.cssText = `position:absolute;left:${it.x}px;top:${it.y}px;overflow:visible;color:${INK};visibility:hidden`;
      svg.innerHTML =
        (icon.stroke ? '' : `<g class="fill">${icon.color || icon.body}</g>`) +
        `<path class="line" d="${it.d}" fill="none" stroke="${INK}" stroke-width="${icon.stroke ? 2 : 0.45}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>`;
      plane.appendChild(svg);
      it.el = svg;
      const fillG = svg.querySelector('.fill');
      const line = svg.querySelector('.line');
      return (p) => {
        svg.style.visibility = p > 0 ? 'visible' : 'hidden';
        const l = clamp(p / 0.75);
        const f = clamp((p - 0.6) / 0.4);
        line.setAttribute('stroke-dashoffset', 1 - l);
        if (fillG) {
          fillG.style.opacity = f;
          line.style.opacity = 1 - f;
        }
      };
    });
    const penEl = document.createElement('div');
    penEl.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    penEl.innerHTML = PEN_SVG + PENCIL_SVG;
    const [markerEl, pencilEl] = penEl.children;
    plane.appendChild(penEl);

    const render = (sec) => {
      const cam = camera(board.cams, sec);
      board.items.forEach((it, i) => {
        const when = it.op == null ? it : board.ops[it.op];
        let p = progress(when, sec);
        if (data.fx) {
          // skip what the camera can't see
          const at = board.panels[it.panel];
          if (at && (Math.abs(at.x + 540 - cam.cx) > 640 + 540 / cam.s || Math.abs(at.y + 960 - cam.cy) > 1060 + 960 / cam.s)) p = 0;
        }
        views[i](p, sec);
        if (it.fade && it.off != null) it.fade.style.visibility = p > 0 && sec < it.off ? 'visible' : 'hidden';
        if (it.el && (data.fx || it.pop)) {
          it.t1 = when.start + when.dur;
          const q = pose(it, p, sec);
          let move = '';
          if (it.keys) {
            const u = sec - when.start;
            const n = it.keys.findIndex((k) => k.t > u);
            const b = n < 0 ? it.keys[it.keys.length - 1] : it.keys[n];
            const a = n < 0 ? b : it.keys[Math.max(0, n - 1)];
            const k = b === a ? 1 : (u - a.t) / (b.t - a.t);
            const mix = (f, d = 0) => (a[f] ?? d) + ((b[f] ?? d) - (a[f] ?? d)) * k;
            move = `translate(${mix('x')}px, ${mix('y') - (b.arc ?? 0) * 4 * k * (1 - k)}px) rotate(${mix('r')}deg) scale(${mix('s', 1)}) `;
          }
          it.el.style.transform = `${move}scale(${q.s}) rotate(${q.r}deg)`;
          it.el.style.opacity = q.o;
        }
      });
      let [jx, jy] = [0, 0];
      for (const q of board.shakes) {
        const u = (sec - q.t) / q.dur;
        if (u > 0 && u < 1) {
          jx += Math.sin(u * 40) * q.amp * (1 - u);
          jy += Math.cos(u * 33) * q.amp * (1 - u);
        }
      }
      plane.style.transform = `translate(${540 - cam.cx * cam.s + jx}px, ${960 - cam.cy * cam.s + jy}px) scale(${cam.s})`;
      const tip = pen(board.ops, sec, pathAt);
      const lift = 1 - tip.down;
      penEl.style.opacity = tip.show;
      markerEl.style.display = tip.tool === 'pencil' ? 'none' : '';
      pencilEl.style.display = tip.tool === 'pencil' ? '' : 'none';
      penEl.style.visibility = tip.show > 0 ? 'visible' : 'hidden';
      penEl.style.transform = `translate(${tip.x + lift * 10}px, ${tip.y - lift * 22}px) rotate(${32 + lift * 4}deg)`;
      penEl.style.filter = `drop-shadow(${14 + lift * 16}px ${10 + lift * 14}px ${6 + lift * 8}px rgba(0,0,0,${0.22 - lift * 0.06}))`;
    };
    return {board, render};
  }

  const api = {buildBoard, mount};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WB = api;
})(typeof window !== 'undefined' ? window : globalThis);
