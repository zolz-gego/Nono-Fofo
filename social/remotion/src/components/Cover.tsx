import {FontAwesomeIcon} from '@fortawesome/react-fontawesome';
import React from 'react';
import {AbsoluteFill, Img, random, staticFile} from 'remotion';
import {characters, images} from '../generated/data';
import {ICONS} from '../icons';
import {color, FONT_AR, FONT_COPTIC, H, W} from '../theme';
import type {CoverSpec} from '../types';

// The designed cover (thumbnail) of a post: never a frame of the video. One
// cover.json per video / tutorial / whiteboard letter (format: CoverSpec in
// types.ts), rendered with `npm run cover -- <folder>`.
//
// Instagram's profile grid shows only the middle 3:4 of the image, so
// everything that has to be read sits between COVER_SAFE.top and .bottom.
export const COVER_SAFE = {top: 300, bottom: 1640, left: 60, right: 1020};

const COCOA = color('cocoa');
const KEYS = 'abjdezqiklmnxoprctvfyw'.split('');

// A white die-cut edge, like a sticker, then a soft shadow.
const sticker = (w: number) =>
  [[w, 0], [-w, 0], [0, w], [0, -w]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 white)`).join(' ') + ' drop-shadow(0 14px 10px rgba(0,0,0,0.28))';

// Thick outlined 3D text: an extruded outline layer behind, the fill on top
// (an outline on the fill itself would cover the neighbouring Arabic letters).
export const Chunky: React.FC<{children: string; size: number; fill: string; font?: string; edge?: string; stroke?: number; depth?: number}> = ({children, size, fill, font = FONT_AR, edge = color('ink'), stroke = size * 0.17, depth = size * 0.09}) => {
  const base: React.CSSProperties = {fontFamily: font, fontWeight: font === FONT_COPTIC ? 400 : 800, fontSize: size, lineHeight: 1.12, whiteSpace: 'nowrap'};
  // the outline is a ring of shadows (a text stroke gives Arabic letters spiky corners), repeated downwards for the 3D side
  const r = stroke / 2;
  const ring = (dy: number) => Array.from({length: 40}, (_, i) => `${(r * Math.cos((i / 20) * Math.PI)).toFixed(1)}px ${(r * Math.sin((i / 20) * Math.PI) + dy).toFixed(1)}px 0 ${edge}`);
  const outline = Array.from({length: Math.ceil(depth / 4) + 1}, (_, i) => ring(Math.min(depth, i * 4))).flat().join(', ');
  return (
    <div style={{position: 'relative', display: 'inline-block'}}>
      <div style={{...base, color: edge, textShadow: outline}}>{children}</div>
      <div style={{...base, position: 'absolute', inset: 0, color: fill}}>{children}</div>
    </div>
  );
};

const Backdrop: React.FC<{spec: CoverSpec}> = ({spec}) => {
  const base = color(spec.bg ?? 'coral');
  const rays = color(spec.rays ?? 'sunYellow');
  const cx = W / 2;
  const cy = spec.focusY ?? 980;
  if (spec.backdrop && images[spec.backdrop]) {
    return (
      <AbsoluteFill>
        <Img src={staticFile(images[spec.backdrop])} style={{width: W, height: H, objectFit: 'cover', filter: 'saturate(1.15)'}} />
        {/* darker at the top so the title reads */}
        <AbsoluteFill style={{background: `linear-gradient(${color('deepTeal')} 0%, transparent 48%)`, opacity: 0.55}} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: base}}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 16}, (_, i) => {
          const a0 = (i / 16) * Math.PI * 2;
          const a1 = a0 + Math.PI / 16;
          const r = 2400;
          return <path key={i} d={`M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} L${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`} fill={rays} opacity={0.5} />;
        })}
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% ${(cy / H) * 100}%, rgba(255,255,255,0.75) 0%, transparent 42%)`}} />
      {Array.from({length: 14}, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: random(`${spec.id}x${i}`) * (W - 120),
            top: random(`${spec.id}y${i}`) * (H - 160),
            fontFamily: FONT_COPTIC,
            fontSize: 100 + random(`${spec.id}s${i}`) * 80,
            color: 'white',
            opacity: 0.25,
            transform: `rotate(${(random(`${spec.id}r${i}`) - 0.5) * 50}deg)`,
          }}
        >
          {KEYS[Math.floor(random(`${spec.id}k${i}`) * KEYS.length)]}
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const Cover: React.FC<{spec: CoverSpec}> = ({spec}) => {
  const {letter} = spec;
  const size = spec.titleSize ?? 190;
  return (
    <AbsoluteFill>
      <Backdrop spec={spec} />

      {(spec.stickers ?? []).map((s, i) => (
        <div key={i} style={{position: 'absolute', left: s.x - 300, width: 600, top: s.y - s.size * 0.6, textAlign: 'center', fontSize: s.size, lineHeight: 1.2, transform: `rotate(${s.rotate ?? 0}deg)`, filter: sticker(7)}}>
          {s.icon ? <FontAwesomeIcon icon={ICONS[s.icon]} style={{color: color(s.color ?? 'coral')}} /> : s.text ? <Chunky size={s.size} fill={color(s.color ?? 'white')}>{s.text}</Chunky> : s.emoji}
        </div>
      ))}

      {letter && (
        <div
          style={{
            position: 'absolute',
            left: (letter.x ?? W / 2) - 700,
            width: 1400,
            top: (letter.y ?? 980) - (letter.size ?? 620) * 0.56,
            display: 'flex',
            direction: 'ltr',
            justifyContent: 'center',
            alignItems: 'baseline',
            gap: 50,
            transform: `rotate(${letter.rotate ?? -5}deg)`,
            filter: sticker(9),
          }}
        >
          <Chunky font={FONT_COPTIC} size={letter.size ?? 620} fill={color(letter.color ?? 'sunYellow')} stroke={34} depth={34}>
            {letter.capital!}
          </Chunky>
          {letter.both && (
            <Chunky font={FONT_COPTIC} size={(letter.size ?? 620) * 0.8} fill={color('coral')} stroke={30} depth={28}>
              {letter.small!}
            </Chunky>
          )}
        </div>
      )}

      {(spec.cast ?? []).map((c, i) => {
        const pose = c.image ? null : characters[c.who!]?.[c.pose!];
        const file = c.image ? images[c.image] : pose?.file;
        if (!file) throw new Error(`cover ${spec.id}: no image for ${c.image ?? `${c.who}/${c.pose}`}`);
        return (
          <div key={i} style={{position: 'absolute', left: c.x - 1000, width: 2000, top: c.feet - c.height, height: c.height, display: 'flex', justifyContent: 'center', transform: `rotate(${c.rotate ?? 0}deg)`, filter: sticker(8)}}>
            <Img src={staticFile(file)} style={{height: c.height, transform: c.flip ? 'scaleX(-1)' : undefined}} />
          </div>
        );
      })}

      <div dir="rtl" style={{position: 'absolute', left: 0, width: W, top: spec.titleY ?? COVER_SAFE.top, textAlign: 'center', transform: 'rotate(-3deg)'}}>
        {spec.title.map((line, i) => (
          <div key={i} style={{marginTop: i ? -size * 0.16 : 0}}>
            <Chunky size={i === spec.title.length - 1 && i > 0 ? size * 1.12 : size} fill={i === spec.title.length - 1 && i > 0 ? color('sunYellow') : 'white'}>
              {line}
            </Chunky>
          </div>
        ))}
      </div>

      {spec.tag && (
        <div style={{position: 'absolute', left: 0, right: 0, top: spec.tagY ?? 1440, display: 'flex', justifyContent: 'center'}}>
          <div dir="rtl" style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 76, lineHeight: 1.25, padding: '8px 54px', color: 'white', background: color(spec.tagColor ?? 'deepTeal'), border: '8px solid white', borderRadius: 999, boxShadow: `0 12px 0 ${COCOA}`, transform: 'rotate(2deg)', whiteSpace: 'nowrap'}}>
            {spec.tag}
          </div>
        </div>
      )}

      <Img src={staticFile('app/brand/logo.png')} style={{position: 'absolute', left: 48, top: 70, width: 150, height: 150, filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.3))'}} />
    </AbsoluteFill>
  );
};
