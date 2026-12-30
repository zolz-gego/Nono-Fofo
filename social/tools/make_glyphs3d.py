#!/usr/bin/env python3
"""Save the Arabic letter shapes the 3D words need, already in their joined forms.

three.js can turn an outline into a solid letter but it can't join Arabic letters. This writes
remotion/src/components/arabic3d.json: for every letter and form (isol, init, medi, fina) the
outline and its width, from the app's own BalooBhaijaan2 at weight 800.

    tools/.venv/bin/python social/tools/make_glyphs3d.py        # (from repo root)
"""
import json
from pathlib import Path
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
font = instancer.instantiateVariableFont(TTFont(ROOT / 'app/assets/fonts/BalooBhaijaan2.ttf'), {'wght': 800})
try:
    from fontTools.ttLib.removeOverlaps import removeOverlaps
    removeOverlaps(font)
except ImportError:
    print('note: skia-pathops is missing, overlapping outlines are kept')
cmap, gs = font.getBestCmap(), font.getGlyphSet()
gsub = font['GSUB'].table
forms = {}
for fr in gsub.FeatureList.FeatureRecord:
    if fr.FeatureTag in ('init', 'medi', 'fina'):
        for i in fr.Feature.LookupListIndex:
            for st in gsub.LookupList.Lookup[i].SubTable:
                st = getattr(st, 'ExtSubTable', st)
                forms.setdefault(fr.FeatureTag, {}).update(getattr(st, 'mapping', {}))
out = {'em': font['head'].unitsPerEm, 'glyphs': {}}
for ch in 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي':
    base = cmap[ord(ch)]
    for form in ('isol', 'init', 'medi', 'fina'):
        name = base if form == 'isol' else forms.get(form, {}).get(base)
        if not name:
            continue
        pen = DecomposingRecordingPen(gs)
        gs[name].draw(pen)
        path = []
        for op, pts in pen.value:
            if op == 'qCurveTo':   # split the implied on-curve points
                pts = list(pts)
                for a, b in zip(pts[:-2], pts[1:-1]):
                    path.append(['Q', *a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
                path.append(['Q', *pts[-2], *pts[-1]])
            elif op in ('moveTo', 'lineTo'):
                path.append([op[0].upper(), *pts[0]])
            elif op == 'curveTo':
                path.append(['C', *[v for p in pts for v in p]])
        out['glyphs'][f'{ch}.{form}'] = {'w': gs[name].width, 'd': path}
dst = ROOT / 'social/remotion/src/components/arabic3d.json'
dst.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(len(out['glyphs']), 'shapes,', dst.stat().st_size // 1024, 'KB')
