import React from 'react';
import {random} from 'remotion';
import {color, H, W} from '../theme';

// Full-slide paper-cut pictures for the letter carousels ("scene" on a word in
// social/carousels/<letter>.json). In each one the taught letter turns into
// something from the word. The word card covers y 985-1440, so the picture's
// subject sits in y 320-960 and only ground, water or floor goes below that.

// ⲱ and Ⲱ from Avva Shenouda, 200 units wide, centred on 0,0.
const OMEGA = 'M-0.3 61.3Q-13.8 72.6 -23.4 76.2Q-33.0 79.9 -48.2 79.9Q-61.1 79.9 -73.2 71.0Q-85.2 62.2 -92.6 44.1Q-100.0 26.1 -100.0 0.3Q-99.4 -11.1 -96.7 -23.2Q-94.0 -35.2 -85.9 -49.0Q-77.9 -62.8 -62.8 -76.8L-45.3 -55.0Q-56.6 -43.7 -61.7 -37.3Q-66.7 -30.9 -69.4 -22.1Q-72.0 -13.3 -72.0 0.3Q-72.0 18.8 -66.5 33.2Q-61.0 47.7 -52.7 55.5Q-44.4 63.3 -36.2 63.3Q-18.9 63.3 -9.5 49.9Q-15.7 38.1 -19.8 28.8Q-23.9 19.5 -25.6 11.3Q-27.3 3.1 -27.3 -7.8Q-27.3 -21.6 -22.1 -38.5Q-17.0 -55.4 -10.4 -67.7Q-3.8 -79.9 -0.3 -79.9Q2.3 -79.9 6.7 -74.0Q11.1 -68.0 15.9 -57.2Q20.7 -46.3 23.6 -34.2Q26.5 -22.1 26.5 -9.5Q26.5 8.2 22.6 19.6Q18.6 30.9 8.8 49.9Q14.2 56.5 18.4 59.9Q22.6 63.3 29.8 63.3Q44.9 63.3 54.5 54.2Q64.1 45.0 68.3 30.8Q72.4 16.6 72.4 0.9Q72.4 -10.0 71.1 -16.7Q69.8 -23.5 66.9 -28.7Q64.1 -34.0 58.9 -39.8Q53.8 -45.6 44.1 -55.0L63.8 -76.2Q81.8 -60.6 90.9 -43.0Q100.0 -25.5 100.0 0.9Q100.0 22.4 93.8 40.5Q87.7 58.7 75.7 69.3Q63.8 79.9 47.5 79.9Q37.4 79.9 29.9 78.2Q22.4 76.5 15.0 72.3Q7.5 68.0 -0.3 61.3Z';
const OMEGA_CAP = 'M-67.7 -75.2 -100.0 -92.2H-42.8Q-55.2 -50.4 -59.6 -22.3Q-64.1 5.8 -64.1 28.6Q-64.1 43.4 -61.3 55.1Q-58.4 66.8 -51.4 73.7Q-44.5 80.7 -32.9 80.7Q-25.6 80.7 -19.2 76.8Q-12.7 73.0 -5.0 64.7Q-9.2 55.4 -14.0 43.3Q-18.7 31.2 -22.6 16.0Q-26.4 0.8 -26.4 -11.8Q-26.4 -27.1 -23.8 -43.6Q-21.1 -60.1 -15.8 -73.6Q-10.4 -87.1 -2.8 -92.2Q4.3 -88.3 10.2 -78.6Q16.2 -68.9 20.6 -56.2Q24.9 -43.6 27.1 -32.0Q29.3 -20.4 29.3 -11.8Q29.3 -0.9 27.7 8.7Q26.0 18.2 22.5 29.0Q19.1 39.8 9.9 64.0Q13.0 67.0 15.8 69.6Q18.5 72.2 21.9 74.2Q25.3 76.3 29.3 77.3Q33.3 78.3 39.7 78.7Q53.3 78.7 60.9 65.0Q68.4 51.2 68.4 26.3Q68.4 5.3 61.7 -22.9Q55.1 -51.1 37.0 -92.2H94.3L67.2 -75.9Q77.1 -54.3 83.3 -39.9Q89.4 -25.5 94.7 -7.5Q100.0 10.5 100.0 23.8Q100.0 36.5 97.0 48.6Q94.0 60.7 87.2 70.5Q80.4 80.3 68.8 86.3Q57.2 92.2 40.4 92.2Q33.7 92.2 28.1 90.0Q22.5 87.7 17.1 83.9Q11.8 80.2 2.9 73.0Q-5.5 82.0 -15.8 87.1Q-26.1 92.2 -35.2 92.2Q-56.5 92.2 -70.6 81.8Q-84.8 71.3 -91.3 55.4Q-97.9 39.5 -97.9 23.8Q-97.9 13.5 -93.8 -2.3Q-89.6 -18.1 -84.3 -32.9Q-79.0 -47.6 -73.3 -61.4Q-67.7 -75.1 -67.7 -75.2Z';

const INK = color('cocoa');
const mix = (c: string, k: number, w: string) => 'color-mix(in srgb, ' + color(c) + ' ' + (100 - k) + '%, ' + w + ')';
const dark = (c: string, k: number) => mix(c, k, 'black');
const light = (c: string, k: number) => mix(c, k, 'white');
const WIDE = `translate(-22 0) scale(${(W + 44) / W} 1)`; // pushes a full-width shape's side outlines off the slide
const line = {stroke: INK, strokeWidth: 8, strokeLinejoin: 'round', strokeLinecap: 'round'} as const;

export const Omega: React.FC<{x: number; y: number; w: number; fill?: string; rotate?: number; capital?: boolean; outline?: number; shadow?: boolean}> = ({
  x, y, w, fill = color('coral'), rotate = 0, capital, outline = 9, shadow = true,
}) => {
  const k = w / 200;
  const d = capital ? OMEGA_CAP : OMEGA;
  const sw = (outline * 2) / k;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${k})`} strokeLinejoin="round">
      {shadow && <path d={d} transform={`translate(0 ${12 / k})`} fill={INK} stroke={INK} strokeWidth={sw} />}
      <path d={d} fill={fill} stroke={INK} strokeWidth={sw} style={{paintOrder: 'stroke'}} />
    </g>
  );
};

const Rays: React.FC<{cx?: number; cy: number; fill?: string; opacity?: number; n?: number}> = ({cx = 540, cy, fill = 'white', opacity = 0.16, n = 18}) => (
  <g opacity={opacity} fill={fill}>
    {Array.from({length: n}, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const b = a + Math.PI / n;
      return <path key={i} d={`M${cx} ${cy} L${cx + 2400 * Math.cos(a)} ${cy + 2400 * Math.sin(a)} L${cx + 2400 * Math.cos(b)} ${cy + 2400 * Math.sin(b)}Z`} />;
    })}
  </g>
);

const Star: React.FC<{x: number; y: number; r: number; fill?: string}> = ({x, y, r, fill = color('sunYellow')}) => (
  <path d={`M0 ${-r} Q${r * 0.16} ${-r * 0.16} ${r} 0 Q${r * 0.16} ${r * 0.16} 0 ${r} Q${-r * 0.16} ${r * 0.16} ${-r} 0 Q${-r * 0.16} ${-r * 0.16} 0 ${-r}Z`} transform={`translate(${x} ${y})`} fill={fill} />
);

const Cloud: React.FC<{x: number; y: number; k?: number; o?: number}> = ({x, y, k = 1, o = 0.9}) => (
  <path d="M-110 40 a45 45 0 0 1 10 -88 a70 70 0 0 1 128 -18 a52 52 0 0 1 82 48 a32 32 0 0 1 -6 58Z" transform={`translate(${x} ${y}) scale(${k})`} fill="white" opacity={o} />
);

// Round cartoon eyes with a highlight.
const Eyes: React.FC<{x: number; y: number; gap: number; r: number; look?: [number, number]}> = ({x, y, gap, r, look = [0, 0]}) => (
  <g>
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${x + s * gap} ${y})`}>
        <circle r={r} fill="white" stroke={INK} strokeWidth={r * 0.22} />
        <circle cx={look[0] * r * 0.35} cy={look[1] * r * 0.35} r={r * 0.6} fill={color('ink')} />
        <circle cx={look[0] * r * 0.35 - r * 0.2} cy={look[1] * r * 0.35 - r * 0.24} r={r * 0.2} fill="white" />
      </g>
    ))}
  </g>
);

const Fill: React.FC<{c: string}> = ({c}) => <rect width={W} height={H} fill={c} />;

// A band of round waves from y down to the bottom of the slide.
const Waves: React.FC<{y: number; r: number; shift: number; fill: string}> = ({y, r, shift, fill}) => {
  let d = `M${-r * 2 + shift} ${y}`;
  for (let x = -r * 2 + shift; x < W + r * 2; x += r * 2) d += ` q${r / 2} ${r * 0.55} ${r} 0 t${r} 0`;
  return <path d={`${d} V${H} H-300Z`} fill={fill} />;
};

const Note: React.FC<{x: number; y: number; k?: number; rotate?: number; fill?: string}> = ({x, y, k = 1, rotate = 0, fill = color('sunYellow')}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${k})`} {...line}>
    <path d="M22 26 V-70 L82 -88 V8" fill="none" stroke={INK} strokeWidth={26} />
    <path d="M22 26 V-70 L82 -88 V8" fill="none" stroke={fill} strokeWidth={11} />
    <ellipse cx={4} cy={28} rx={25} ry={19} fill={fill} transform="rotate(-18 4 28)" />
    <ellipse cx={64} cy={10} rx={25} ry={19} fill={fill} transform="rotate(-18 64 10)" />
  </g>
);

// ---------------------------------------------------------------- Arabic words

const Opera: React.FC = () => (
  <>
    <Fill c={dark('coral', 62)} />
    <path d="M540 180 L130 960 H950Z" fill={color('sunYellow')} opacity={0.3} />
    <path d="M540 180 L290 960 H790Z" fill={color('sunYellow')} opacity={0.3} />
    <rect y={930} width={W} height={H} fill={color('churchFloor')} />
    {Array.from({length: 9}, (_, i) => (
      <path key={i} d={`M${540 + (i - 4) * 105} 930 L${540 + (i - 4) * 260} ${H}`} stroke={color('churchFloorLine')} strokeWidth={8} />
    ))}
    <path d={`M0 930 H${W}`} {...line} />
    <ellipse cx={540} cy={952} rx={330} ry={34} fill={color('sunYellow')} opacity={0.55} />
    {/* the drapes, tied back at the sides */}
    {[1, -1].map((s) => (
      <g key={s} transform={s === 1 ? undefined : `translate(${W} 0) scale(-1 1)`}>
        <path d={`M-10 300 H330 C320 520 240 660 130 740 C190 900 210 1200 200 ${H + 40} H-10Z`} fill={color('coral')} {...line} />
        {[60, 130, 205, 270].map((x, i) => (
          <path key={x} d={`M${x} 390 C${x - 4} 530 ${x * 0.72} 650 ${30 + i * 26} 735`} stroke={dark('coral', 28)} strokeWidth={12} fill="none" strokeLinecap="round" />
        ))}
        {[40, 95, 150].map((x) => (
          <path key={x} d={`M${x * 0.75 + 10} 780 C${x + 8} 950 ${x + 12} 1250 ${x + 6} ${H}`} stroke={dark('coral', 28)} strokeWidth={12} fill="none" />
        ))}
        <path d="M-10 715 L152 720 L146 768 L-10 772Z" fill={color('sunYellow')} {...line} />
      </g>
    ))}
    {/* valance */}
    {Array.from({length: 6}, (_, i) => (
      <g key={i} transform={WIDE}>
        <path d={`M${i * 180} -40 V330 Q${i * 180 + 90} 452 ${i * 180 + 180} 330 V-40Z`} fill={i % 2 ? color('coral') : dark('coral', 12)} {...line} />
        <path d={`M${i * 180 + 6} 322 Q${i * 180 + 90} 432 ${i * 180 + 174} 322`} stroke={color('sunYellow')} strokeWidth={16} fill="none" />
      </g>
    ))}
    {/* the letter is the singer */}
    <path d="M330 800 Q240 760 226 660 M750 800 Q850 760 862 650" stroke={INK} strokeWidth={34} fill="none" strokeLinecap="round" />
    <path d="M330 800 Q240 760 226 660 M750 800 Q850 760 862 650" stroke={color('coral')} strokeWidth={18} fill="none" strokeLinecap="round" />
    {[226, 862].map((x) => <circle key={x} cx={x} cy={650} r={28} fill="white" {...line} />)}
    <Omega x={540} y={760} w={470} />
    <Eyes x={540} y={722} gap={43} r={38} look={[0, -0.7]} />
    <ellipse cx={540} cy={832} rx={40} ry={50} fill={color('ink')} {...line} />
    <path d="M512 858 Q540 834 568 858 Q540 892 512 858Z" fill={light('coral', 35)} />
    <path d="M540 926 L478 894 V958Z M540 926 L602 894 V958Z" fill={color('sunYellow')} {...line} />
    <circle cx={540} cy={926} r={15} fill={color('sunYellow')} {...line} />
    <g transform="rotate(-9 540 570)">
      <path d="M474 575 L466 460 H614 L606 575Z" fill={color('ink')} {...line} />
      <rect x={472} y={538} width={136} height={28} fill={color('sunYellow')} />
      <rect x={424} y={568} width={232} height={26} rx={13} fill={color('ink')} {...line} />
    </g>
    <Note x={310} y={560} k={0.95} rotate={-14} />
    <Note x={740} y={530} k={1.1} rotate={12} />
  </>
);

const Bag: React.FC<{x: number; y: number; w: number; h: number; fill: string; rotate?: number; children?: React.ReactNode}> = ({x, y, w, h, fill, rotate = 0, children}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`} {...line}>
    <path d={`M${-w * 0.24} 6 C${-w * 0.24} ${-w * 0.5} ${w * 0.24} ${-w * 0.5} ${w * 0.24} 6`} fill="none" strokeWidth={13} />
    <path d={`M${-w / 2} 0 H${w / 2} L${w * 0.44} ${h} H${-w * 0.44}Z`} fill={fill} />
    <path d={`M${w * 0.27} 5 H${w * 0.47} L${w * 0.415} ${h - 5} H${w * 0.27}Z`} fill="black" opacity={0.12} stroke="none" />
    {children}
  </g>
);

const Gift: React.FC<{x: number; y: number; s: number; fill: string; ribbon: string}> = ({x, y, s, fill, ribbon}) => (
  <g transform={`translate(${x} ${y})`} {...line}>
    <rect x={-s / 2} y={-s * 0.82} width={s} height={s * 0.82} fill={fill} />
    <rect x={-s * 0.1} y={-s * 0.82} width={s * 0.2} height={s * 0.82} fill={ribbon} />
    <rect x={-s * 0.57} y={-s} width={s * 1.14} height={s * 0.24} rx={8} fill={fill} />
    <rect x={-s * 0.1} y={-s} width={s * 0.2} height={s * 0.24} fill={ribbon} />
    <path d={`M0 ${-s} C${-s * 0.5} ${-s * 1.45} ${-s * 0.55} ${-s * 0.95} 0 ${-s} C${s * 0.5} ${-s * 1.45} ${s * 0.55} ${-s * 0.95} 0 ${-s}`} fill={ribbon} />
  </g>
);

const Percent: React.FC<{k: number}> = ({k}) => (
  <g transform={`scale(${k})`} stroke={INK} strokeWidth={11} strokeLinecap="round" fill="none">
    <path d="M24 -32 L-24 32" /><circle cx={-22} cy={-22} r={13} /><circle cx={22} cy={22} r={13} />
  </g>
);

const Sale: React.FC = () => (
  <>
    <Fill c={color('sunYellow')} />
    <Rays cy={690} opacity={0.26} />
    <rect y={920} width={W} height={H} fill={dark('sunYellow', 16)} />
    <path d={`M0 920 H${W}`} {...line} />
    {/* shop awning */}
    {Array.from({length: 8}, (_, i) => (
      <path key={i} d={`M${i * 135} -40 V330 a67.5 62 0 0 0 135 0 V-40Z`} fill={i % 2 ? color('cream') : color('coral')} {...line} transform={WIDE} />
    ))}
    {/* price tags on strings */}
    {[[150, 470, -10], [930, 450, 12]].map(([x, y, r]) => (
      <g key={x}>
        <path d={`M${x} 385 V${y}`} {...line} strokeWidth={6} />
        <g transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 -10 L58 40 V160 H-58 V40Z" fill={color('leafGreen')} {...line} />
          <circle cy={36} r={11} fill={INK} />
          <g transform="translate(0 102)"><Percent k={0.95} /></g>
        </g>
      </g>
    ))}
    <Gift x={175} y={955} s={190} fill={color('mistBlue')} ribbon={color('coral')} />
    <Gift x={930} y={955} s={165} fill={color('leafGreen')} ribbon={color('cream')} />
    {/* the letter is the shopper */}
    <path d="M345 655 Q290 610 262 660 M735 655 Q790 610 818 660" stroke={INK} strokeWidth={36} fill="none" strokeLinecap="round" />
    <path d="M345 655 Q290 610 262 660 M735 655 Q790 610 818 660" stroke={color('coral')} strokeWidth={20} fill="none" strokeLinecap="round" />
    <path d="M470 850 V940 H440 M610 850 V940 H640" stroke={INK} strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Omega x={540} y={700} w={440} />
    <Eyes x={540} y={660} gap={42} r={38} look={[0.5, 0.4]} />
    <path d="M492 762 Q540 836 588 762Z" fill={color('ink')} {...line} />
    <path d="M400 508 Q540 430 680 508 Q540 552 400 508Z" fill={color('leafGreen')} {...line} />
    <path d="M460 494 Q470 402 540 402 Q610 402 620 494 Q540 520 460 494Z" fill={color('leafGreen')} {...line} />
    <path d="M461 480 Q540 506 619 480" stroke={color('cream')} strokeWidth={18} fill="none" />
    <Bag x={262} y={735} w={170} h={180} fill={color('deepTeal')} rotate={5}><Star x={-18} y={92} r={38} /></Bag>
    <Bag x={818} y={735} w={190} h={200} fill={color('mistBlue')} rotate={-5}><path transform="translate(-20 96) scale(1.5)" d="M0 26 C-46 -6 -22 -38 0 -14 C22 -38 46 -6 0 26Z" fill={color('coral')} strokeWidth={5} /></Bag>
    <Star x={300} y={470} r={34} fill="white" /><Star x={775} y={480} r={28} fill="white" /><Star x={352} y={560} r={18} fill="white" />
  </>
);

const Space: React.FC<{seed: string; top?: number}> = ({seed, top = 0}) => (
  <>
    {Array.from({length: 46}, (_, i) => {
      const x = random(`${seed}x${i}`) * W;
      const y = top + random(`${seed}y${i}`) * (H - top);
      return i % 6 ? <circle key={i} cx={x} cy={y} r={3 + random(`${seed}r${i}`) * 5} fill="white" opacity={0.65} /> : <Star key={i} x={x} y={y} r={20} />;
    })}
  </>
);

const Ozone: React.FC = () => (
  <>
    <Fill c={color('deepTeal')} />
    <Space seed="ozone" />
    {/* the ozone layer: a dome over Earth */}
    <circle cx={540} cy={1180} r={740} fill={color('mistBlue')} opacity={0.22} />
    <circle cx={540} cy={1180} r={740} fill="none" stroke={color('mistBlue')} strokeWidth={26} />
    <circle cx={540} cy={1180} r={700} fill="none" stroke="white" strokeWidth={7} opacity={0.35} />
    {/* the sun, and its rays bouncing off the layer */}
    <g transform="translate(952 402)">
      {Array.from({length: 12}, (_, i) => <path key={i} d="M-17 -80 L0 -116 L17 -80Z" transform={`rotate(${i * 30})`} fill={color('sunYellow')} {...line} strokeWidth={7} />)}
      <circle r={80} fill={color('sunYellow')} {...line} />
      <Eyes x={-14} y={-6} gap={25} r={17} look={[-1, 0.8]} />
      <path d="M-34 28 Q-14 46 8 30" fill="none" {...line} strokeWidth={7} />
    </g>
    {[['M826 418 L640 440 L508 352', 508, 352, -56], ['M850 462 L770 472 L738 352', 738, 352, -15]].map(([d, x, y, r]) => (
      <g key={String(d)}>
        <path d={String(d)} stroke={color('sunYellow')} strokeWidth={15} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="30 22" />
        <path d="M-22 12 L0 -26 L22 12Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={color('sunYellow')} />
      </g>
    ))}
    {/* Earth */}
    <clipPath id="earth"><circle cx={540} cy={1330} r={540} /></clipPath>
    <circle cx={540} cy={1330} r={540} fill={color('waterTop')} />
    <g clipPath="url(#earth)" fill={color('leafGreen')} stroke={dark('leafGreen', 25)} strokeWidth={6}>
      <path d="M300 760 C420 770 520 760 640 780 C720 800 690 860 610 870 C520 880 480 930 400 910 C320 900 250 850 300 760Z" />
      <path d="M800 850 C880 860 960 960 940 1040 C860 1040 760 960 800 850Z M60 1010 C110 900 190 910 200 980 C200 1080 90 1120 40 1160Z" />
    </g>
    <circle cx={540} cy={1330} r={540} fill="none" {...line} strokeWidth={10} />
    {/* the letter stands under it, wearing the sunglasses */}
    <path d="M388 640 Q330 650 322 716 M692 640 Q764 612 770 552" stroke={INK} strokeWidth={34} fill="none" strokeLinecap="round" />
    <path d="M388 640 Q330 650 322 716 M692 640 Q764 612 770 552" stroke={color('coral')} strokeWidth={18} fill="none" strokeLinecap="round" />
    <path d="M478 750 V802 H448 M602 750 V802 H632" stroke={INK} strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Omega x={540} y={640} w={370} />
    <path d="M440 594 L384 578 M640 594 L696 578" {...line} strokeWidth={16} />
    <path d="M432 578 H532 V604 A48 48 0 0 1 436 604Z M548 578 H648 L644 604 A48 48 0 0 1 548 604Z" fill={color('ink')} {...line} />
    <path d="M428 578 H652" {...line} strokeWidth={18} />
    <path d="M456 594 L476 594 L462 624Z M572 594 L592 594 L578 624Z" fill="white" opacity={0.6} />
    <path d="M500 690 Q540 750 580 690Z" fill={color('ink')} {...line} />
  </>
);

// ---------------------------------------------------------------- English words

const Splash: React.FC<{pts: [number, number, number, number][]; fill?: string}> = ({pts, fill = color('mistBlue')}) => (
  <>
    {pts.map(([x, y, k, r]) => (
      <path key={`${x}${y}`} d="M0 -34 C10 -12 24 2 24 18 a24 24 0 0 1 -48 0 C-24 2 -10 -12 0 -34Z" transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} fill={fill} stroke={INK} strokeWidth={6 / k} />
    ))}
  </>
);

const Ocean: React.FC = () => (
  <>
    <Fill c={color('skyTop')} />
    <Rays cy={620} opacity={0.22} />
    <circle cx={925} cy={425} r={72} fill={color('sunYellow')} {...line} />
    <Cloud x={175} y={440} k={0.9} /><Cloud x={900} y={510} k={0.62} />
    <path d="M110 590 q26 -30 48 0 q24 -30 50 0 M880 640 q20 -24 38 0 q20 -24 40 0" fill="none" {...line} strokeWidth={7} />
    <Waves y={842} r={90} shift={30} fill={light('waterTop', 25)} />
    <g transform="rotate(-3 540 850)">
      {/* flag */}
      <path d="M262 800 V430" {...line} strokeWidth={20} />
      <path d="M262 436 Q200 408 128 444 Q150 480 128 524 Q200 490 262 520Z" fill={color('sunYellow')} {...line} />
      {/* the letter is the captain */}
      <g transform="translate(0 -36)">
      <path d="M385 660 Q318 640 322 566 M700 670 Q756 672 790 706" stroke={INK} strokeWidth={34} fill="none" strokeLinecap="round" />
      <path d="M385 660 Q318 640 322 566 M700 670 Q756 672 790 706" stroke={color('coral')} strokeWidth={18} fill="none" strokeLinecap="round" />
      <Omega x={540} y={660} w={390} />
      <Eyes x={540} y={628} gap={40} r={36} look={[0.6, -0.1]} />
      <path d="M498 716 Q540 778 582 716Z" fill={color('ink')} {...line} />
      <path d="M432 470 C420 390 500 376 540 376 C580 376 660 390 648 470 Q540 500 432 470Z" fill="white" {...line} />
      <path d="M458 466 Q540 492 622 466 L616 518 Q540 540 464 518Z" fill={color('deepTeal')} {...line} />
      <path d="M452 520 Q540 494 628 520 Q540 570 452 520Z" fill={color('ink')} {...line} />
      <Star x={540} y={438} r={34} />
      </g>
      {/* ship's wheel */}
      <path d="M815 830 V740" {...line} strokeWidth={26} />
      <g transform="translate(815 712)">
        {[0, 45, 90, 135].map((a) => <path key={a} d="M-80 0 H80" transform={`rotate(${a})`} {...line} strokeWidth={15} />)}
        <circle r={54} fill="none" stroke={INK} strokeWidth={32} /><circle r={54} fill="none" stroke={color('bankEarth')} strokeWidth={17} />
        <circle r={17} fill={color('sunYellow')} {...line} strokeWidth={6} />
      </g>
      {/* hull */}
      <path d="M130 790 H950 C930 900 880 980 830 1010 H270 C200 960 150 880 130 790Z" fill={color('deepTeal')} {...line} strokeWidth={10} />
      <path d="M120 772 H960 V818 H128Z" fill={color('cream')} {...line} />
      {[270, 400, 680, 810].map((x) => <circle key={x} cx={x} cy={866} r={27} fill={color('mistBlue')} {...line} />)}
      <circle cx={540} cy={852} r={44} fill="none" stroke={INK} strokeWidth={42} /><circle cx={540} cy={852} r={44} fill="none" stroke="white" strokeWidth={27} />
      <circle cx={540} cy={852} r={44} fill="none" stroke={color('coral')} strokeWidth={27} strokeDasharray="34.6 34.5" />
    </g>
    <Splash pts={[[92, 850, 0.8, -28], [50, 800, 0.55, -38], [1000, 830, 0.8, 28], [1040, 780, 0.55, 40]]} fill="white" />
    <Waves y={915} r={90} shift={-40} fill={color('waterTop')} />
    <Waves y={1190} r={90} shift={40} fill={dark('waterTop', 16)} />
    <Waves y={1500} r={90} shift={-20} fill={dark('waterTop', 32)} />
    {[[30, 1080, 1], [1046, 1250, -1]].map(([x, y, s]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s} 1)`} {...line} strokeWidth={6}>
        <path d="M-30 0 L-58 -24 V24Z" fill={color('sunYellow')} /><ellipse rx={40} ry={25} fill={color('sunYellow')} /><circle cx={16} cy={-5} r={4} fill={INK} />
      </g>
    ))}
  </>
);

const Coin: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 34}) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} fill={color('sunYellow')} {...line} strokeWidth={6} /><circle r={r * 0.6} fill="none" stroke={dark('sunYellow', 25)} strokeWidth={5} /></g>
);

const Open: React.FC = () => (
  <>
    <Fill c={color('mistBlue')} />
    <Rays cy={730} opacity={0.4} />
    <rect y={905} width={W} height={H} fill={color('sand')} /><path d={`M0 905 H${W}`} {...line} />
    <ellipse cx={540} cy={962} rx={330} ry={30} fill={INK} opacity={0.2} />
    {/* lid, thrown open */}
    <path d="M300 742 L322 560 Q328 500 390 500 H690 Q752 500 758 560 L780 742Z" fill={color('palmTrunk')} {...line} strokeWidth={10} />
    <path d="M348 742 L366 580 Q370 548 402 548 H678 Q710 548 714 580 L732 742Z" fill={dark('palmTrunk', 50)} {...line} />
    <path d="M540 780 L60 -120 H1020Z" fill={color('sunYellow')} opacity={0.4} /><path d="M540 780 L280 -120 H800Z" fill="white" opacity={0.45} />
    {[[372, 762], [440, 742], [510, 752], [580, 740], [650, 754], [712, 764], [476, 772], [612, 772]].map(([x, y]) => <Coin key={x} x={x} y={y} />)}
    {/* the letter jumps out */}
    <Omega x={540} y={545} w={400} />
    <rect x={292} y={762} width={496} height={196} rx={18} fill={color('bankEarth')} {...line} strokeWidth={10} />
    <path d="M300 822 H780 M300 890 H780" stroke={dark('bankEarth', 22)} strokeWidth={8} />
    {[326, 694].map((x) => <rect key={x} x={x} y={758} width={62} height={204} fill={color('sunYellow')} {...line} />)}
    <rect x={284} y={752} width={512} height={36} rx={12} fill={color('sunYellow')} {...line} />
    <rect x={490} y={775} width={100} height={106} rx={18} fill={color('sunYellow')} {...line} />
    <circle cx={540} cy={815} r={16} fill={INK} /><path d="M540 815 L528 856 H552Z" fill={INK} />
    {/* the key */}
    <g transform="translate(900 780) rotate(28)" {...line}>
      <path d="M-13 40 V190 H13 V164 H48 V138 H13 V118 H38 V94 H13 V40Z" fill={color('coral')} />
      <path d="M0 -58 a54 54 0 1 0 .1 0Z M0 -26 a22 22 0 1 1 -.1 0Z" fill={color('coral')} fillRule="evenodd" />
    </g>
    <Coin x={180} y={930} r={42} /><Coin x={238} y={952} r={34} />
    <Star x={225} y={470} r={46} /><Star x={860} y={440} r={54} /><Star x={180} y={640} r={28} fill="white" /><Star x={855} y={610} r={30} fill="white" /><Star x={300} y={380} r={24} fill="white" />
  </>
);

// ---------------------------------------------------------------- Coptic words

const DROP = 'M0 -290 C70 -130 200 -50 200 90 a200 200 0 0 1 -400 0 C-200 -50 -70 -130 0 -290Z';

export const HappyDrop: React.FC = () => (
  <g>
    <path d={DROP} fill={color('waterTop')} {...line} strokeWidth={11} />
    <path d="M200 90 a200 200 0 0 1 -330 150 C40 270 130 160 110 -80 C170 -30 200 20 200 90Z" fill="black" opacity={0.09} />
    <path d="M-150 90 C-150 10 -110 -40 -72 -90" stroke="white" strokeWidth={24} strokeLinecap="round" fill="none" opacity={0.85} />
    <Eyes x={0} y={36} gap={82} r={42} look={[0, 0.2]} />
    <circle cx={-142} cy={124} r={28} fill={light('coral', 25)} opacity={0.8} /><circle cx={142} cy={124} r={28} fill={light('coral', 25)} opacity={0.8} />
    {/* the letter is the smile */}
    <Omega x={0} y={168} w={190} shadow={false} outline={8} />
  </g>
);

const Water: React.FC = () => (
  <>
    <Fill c={color('leafGreen')} />
    <Rays cy={690} opacity={0.22} />
    {/* Nile bank */}
    <path d={`M0 860 Q260 800 540 850 T1080 840 V${H + 40} H0Z`} fill={dark('leafGreen', 20)} />
    <path d={`M0 930 Q270 880 540 915 T1080 905 V${H + 40} H0Z`} fill={color('waterTop')} {...line} transform={WIDE} />
    {[[100, 1], [985, -1]].map(([x, s]) => (
      <g key={x} transform={`translate(${x} 960) scale(${s} 1)`}>
        <path d="M-40 0 Q-60 -200 -30 -390 M10 0 Q10 -240 44 -470 M55 0 Q80 -150 110 -260" stroke={INK} strokeWidth={24} fill="none" strokeLinecap="round" />
        <path d="M-40 0 Q-60 -200 -30 -390 M10 0 Q10 -240 44 -470 M55 0 Q80 -150 110 -260" stroke={color('reed')} strokeWidth={11} fill="none" strokeLinecap="round" />
        {[[-30, -390, -6], [44, -470, 8], [110, -260, 14]].map(([a, b, r]) => <rect key={a} x={-17} y={-60} width={34} height={104} rx={17} fill={color('palmTrunk')} {...line} strokeWidth={6} transform={`translate(${a} ${b}) rotate(${r})`} />)}
      </g>
    ))}
    {[[360, 46], [270, 30], [180, 15]].map(([a, b]) => <ellipse key={a} cx={540} cy={948} rx={a} ry={b} fill="white" opacity={0.35} />)}
    <g transform="translate(540 660)"><HappyDrop /></g>
    <Splash pts={[[280, 610, 1.3, -14], [240, 760, 0.9, -24], [330, 480, 0.8, -8], [800, 610, 1.3, 14], [845, 750, 0.9, 24], [740, 470, 0.9, 8]]} fill={light('waterTop', 45)} />
    <Waves y={1240} r={90} shift={0} fill={dark('waterTop', 12)} />
    <Waves y={1500} r={90} shift={60} fill={dark('waterTop', 26)} />
  </>
);

export const Tulip: React.FC = () => (
  <>
    <path d="M540 640 C520 740 556 820 540 960" stroke={INK} strokeWidth={42} fill="none" strokeLinecap="round" />
    <path d="M540 640 C520 740 556 820 540 960" stroke={color('palmLeaf')} strokeWidth={24} fill="none" strokeLinecap="round" />
    <path d="M536 900 C440 890 330 820 318 700 C430 710 520 780 536 900Z M544 860 C640 850 744 780 762 650 C650 670 560 740 544 860Z" fill={color('leafGreen')} {...line} />
    <path d="M530 890 C470 830 410 770 350 728 M550 850 C610 790 670 730 730 682" stroke={dark('leafGreen', 25)} strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M388 440 C360 640 430 712 540 712 C650 712 720 640 692 440 C640 480 610 440 540 380 C470 440 440 480 388 440Z" fill={light('coral', 45)} {...line} />
    <Omega x={540} y={560} w={400} />
  </>
);

const Life: React.FC = () => (
  <>
    <Fill c={light('sunYellow', 35)} />
    <Rays cy={620} fill={color('sunYellow')} opacity={0.75} />
    <circle cx={540} cy={620} r={330} fill={color('sunYellow')} opacity={0.75} /><circle cx={540} cy={620} r={265} fill="white" opacity={0.35} />
    <Cloud x={150} y={440} k={0.8} /><Cloud x={950} y={510} k={0.7} />
    <path d={`M0 880 Q300 780 560 860 T1080 830 V${H + 40} H0Z`} fill={light('leafGreen', 25)} />
    <path d={`M0 960 Q540 860 1080 960 V${H + 40} H0Z`} fill={color('leafGreen')} {...line} transform={WIDE} />
    <path d={`M0 1130 Q540 1040 1080 1130 V${H + 40} H0Z`} fill={color('bankEarth')} {...line} transform={WIDE} />
    {[[60, 1250, 30], [1010, 1310, 36], [40, 1480, 24], [1030, 1560, 30], [200, 1800, 34], [860, 1820, 26], [520, 1860, 30]].map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r} ry={r * 0.7} fill={color('pebble')} {...line} strokeWidth={6} />)}
    <Tulip />
    {/* baby sprouts */}
    {[[165, 936, 1], [272, 922, 0.65], [905, 934, 1.05], [800, 920, 0.65]].map(([x, y, k]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`} {...line}>
        <path d="M0 0 V-90" strokeWidth={14} /><path d="M0 -84 C-20 -140 -80 -140 -92 -120 C-80 -80 -40 -70 0 -84Z M0 -84 C20 -150 80 -150 92 -130 C80 -80 40 -70 0 -84Z" fill={color('leafGreen')} />
      </g>
    ))}
    {/* butterfly */}
    <g transform="translate(820 420) rotate(18)" {...line} strokeWidth={6}>
      <path d="M0 0 C-30 -80 -100 -70 -88 -16 C-82 20 -40 20 0 0 C-50 16 -60 66 -26 66 C0 62 4 30 0 0Z M0 0 C30 -80 100 -70 88 -16 C82 20 40 20 0 0 C50 16 60 66 26 66 C0 62 -4 30 0 0Z" fill={color('skyTop')} />
      <path d="M0 -26 V44 M0 -26 q-8 -26 -24 -32 M0 -26 q8 -26 24 -32" strokeWidth={9} fill="none" />
    </g>
  </>
);

// A kid whose raised arms are the letter. Nothing is ever drawn under the chin.
const Kid: React.FC<{x: number; y: number; k: number; skin: string; hair: string; style: 'pigtails' | 'short' | 'curly'}> = ({x, y, k, skin, hair, style}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-62 150 L-70 460 H-8 L0 260 L8 460 H70 L62 150Z" fill={color('deepTeal')} {...line} strokeWidth={9} />
    <path d="M-26 -140 H26 L72 60 V170 H-72 V60Z" fill={light('sunYellow', 20)} {...line} />
    {[-1, 1].map((s) => <circle key={s} cx={s * 142} cy={-176} r={36} fill={skin} {...line} />)}
    <Omega x={0} y={0} w={460} shadow={false} outline={9} />
    <g transform="translate(0 -262)">
      {style === 'pigtails' && [-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * 122} -34) rotate(${s * -24})`}>
          <ellipse cx={s * 18} cy={6} rx={42} ry={62} fill={hair} {...line} />
          <circle cx={s * -14} cy={-14} r={17} fill={color('sunYellow')} {...line} strokeWidth={6} />
        </g>
      ))}
      {[-1, 1].map((s) => <circle key={s} cx={s * 104} cy={14} r={22} fill={skin} {...line} />)}
      {style === 'curly' && [[-98, -44], [-80, -92], [-34, -122], [22, -126], [72, -100], [98, -50]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={40} fill={hair} {...line} />)}
      <circle r={108} fill={skin} {...line} strokeWidth={9} />
      {style === 'pigtails' && <path d="M-108 -4 C-116 -84 -60 -116 0 -114 C60 -116 116 -84 108 -4 C84 -22 62 -50 52 -70 C10 -36 -56 -28 -108 -4Z" fill={hair} {...line} />}
      {style === 'short' && <path d="M-108 -14 C-124 -96 -64 -130 -14 -124 L8 -148 L24 -122 L58 -136 L56 -110 C106 -90 116 -50 108 -14 C92 -34 84 -48 78 -62 L46 -40 L22 -66 L-14 -40 L-40 -64 L-74 -36Z" fill={hair} {...line} />}
      {style === 'curly' && [[-76, -58], [-40, -84], [4, -92], [48, -82], [80, -54]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={29} fill={hair} />)}
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * 40} 14)`}>
          <ellipse rx={15} ry={20} fill={color('ink')} /><circle cx={-5} cy={-7} r={6} fill="white" />
          <circle cx={s * 30} cy={34} r={17} fill={color('coral')} opacity={0.6} />
        </g>
      ))}
      <path d="M-28 50 Q0 92 28 50Z" fill={light('coral', 10)} {...line} strokeWidth={6} />
    </g>
  </g>
);

const Human: React.FC = () => (
  <>
    <Fill c={color('skyTop')} />
    <Rays cy={600} opacity={0.3} />
    <Cloud x={150} y={385} k={0.75} /><Cloud x={935} y={385} k={0.8} />
    <path d={`M0 830 Q280 740 540 800 T1080 790 V${H + 40} H0Z`} fill={color('farBank')} />
    <path d={`M0 930 Q540 850 1080 930 V${H + 40} H0Z`} fill={color('leafGreen')} {...line} transform={WIDE} />
    <Kid x={195} y={775} k={0.7} skin="#F0C39A" hair={color('palmTrunk')} style="short" />
    <Kid x={885} y={775} k={0.7} skin="#7B4B30" hair={color('ink')} style="curly" />
    <Kid x={540} y={738} k={0.88} skin="#DDA67A" hair={color('rodHandle')} style="pigtails" />
    {[[70, 1150], [1010, 1220], [50, 1480], [1035, 1500], [250, 1840], [800, 1860]].map(([x, y]) => (
      <g key={y} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={18 * Math.cos((a * Math.PI) / 180)} cy={18 * Math.sin((a * Math.PI) / 180)} r={13} fill="white" />)}<circle r={11} fill={color('sunYellow')} /></g>
    ))}
  </>
);

export const Bulb: React.FC = () => (
  <>
    <path d="M540 345 C400 345 300 450 300 575 C300 690 400 730 424 830 H656 C680 730 780 690 780 575 C780 450 680 345 540 345Z" fill={light('sunYellow', 45)} {...line} strokeWidth={11} />
    <circle cx={540} cy={575} r={175} fill={color('sunYellow')} opacity={0.6} />
    <path d="M352 580 C352 490 410 420 480 402" stroke="white" strokeWidth={24} strokeLinecap="round" fill="none" />
    {/* the letter is the filament */}
    <path d="M470 640 L500 836 M610 640 L580 836" {...line} strokeWidth={12} />
    <Omega x={540} y={580} w={310} shadow={false} />
    <rect x={418} y={822} width={244} height={42} rx={21} fill={color('mistBlue')} {...line} />
    <rect x={428} y={862} width={224} height={42} rx={21} fill={color('slateTeal')} {...line} />
    <rect x={438} y={902} width={204} height={42} rx={21} fill={color('mistBlue')} {...line} />
    <path d="M470 944 H610 L580 982 H500Z" fill={INK} {...line} />
  </>
);

const Light: React.FC = () => (
  <>
    <Fill c={color('deepTeal')} />
    <Space seed="light" />
    <Rays cy={585} fill={color('sunYellow')} opacity={0.24} n={14} />
    {[520, 420, 320].map((r) => <circle key={r} cx={540} cy={585} r={r} fill={color('sunYellow')} opacity={0.17} />)}
    {[0, 1, 2, 6, 7, 8].map((i) => <rect key={i} x={-11} y={-362} width={22} height={62} rx={11} fill={color('sunYellow')} {...line} strokeWidth={6} transform={`translate(540 585) rotate(${(i - 4) * 27})`} />)}
    {/* sleeping village, windows lit */}
    {[[-20, 180, 940], [140, 150, 885], [790, 160, 895], [930, 180, 945]].map(([x, w, y]) => (
      <g key={x}>
        <rect x={x} y={y} width={w} height={H} fill={dark('deepTeal', 42)} />
        {[0, 1].map((c) => <rect key={c} x={x + 34 + c * (w / 2 - 6)} y={y + 28} width={30} height={40} rx={15} fill={color('sunYellow')} />)}
      </g>
    ))}
    <rect y={1200} width={W} height={H} fill={dark('deepTeal', 42)} />
    <Bulb />
  </>
);

// ---------------------------------------------------------------- the cover

// The two forms on a hill, with the things the letter turns into peeking in.
export const OmegaCover: React.FC = () => (
  <>
    <Fill c={color('sunYellow')} />
    <Rays cy={800} opacity={0.3} />
    <path d={`M0 1010 Q540 860 1080 1010 V${H + 40} H0Z`} fill={color('leafGreen')} {...line} transform={WIDE} />
    <path d={`M0 1500 Q540 1400 1080 1500 V${H + 40} H0Z`} fill={dark('leafGreen', 14)} />
    <g transform="translate(-52 640) scale(0.3)"><Tulip /></g>
    <g transform="translate(812 648) scale(0.29)"><Bulb /></g>
    <Omega capital x={365} y={765} w={285} fill={color('letterGold')} outline={11} />
    <Omega x={715} y={782} w={285} outline={11} />
    <Star x={540} y={650} r={36} fill="white" /><Star x={130} y={660} r={26} fill="white" /><Star x={960} y={640} r={24} fill="white" />
  </>
);

export const COVERS: Record<string, React.FC> = {omega: OmegaCover};
export const SCENES: Record<string, React.FC> = {opera: Opera, sale: Sale, ozone: Ozone, ocean: Ocean, open: Open, water: Water, life: Life, human: Human, light: Light};

// The thread: one line that runs through every slide at the same height, so the
// carousel reads as one picture while swiping. It writes a ⲱ on each slide.
export const Thread: React.FC<{first: boolean; last: boolean; ig?: boolean}> = ({first, last, ig}) => {
  const Y = (y: number) => Math.round(ig ? 1236 + (y - 1590) * 0.52 : y + 22);
  const end = Y(1712);
  const pts = (s: string) => s.replace(/(-?\d+) (\d+)/g, (_, x, y) => `${x} ${Y(Number(y))}`);
  const d = pts(
    (first ? 'M170 1712 C250 1706' : 'M-30 1712 C230 1712') +
      ' 330 1700 352 1628 C364 1588 318 1590 330 1650 C352 1790 530 1800 540 1640 C550 1800 728 1790 750 1650 C762 1590 716 1588 728 1628 C750 1700 ' +
      (last ? '830 1706 900 1712' : '850 1712 1110 1712'),
  );
  return (
    <svg width={W} height={H} style={{position: 'absolute'}} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={ig ? 30 : 36} />
      <path d={d} stroke={color('cream')} strokeWidth={ig ? 16 : 20} />
      {first && <circle cx={170} cy={end} r={28} fill={color('coral')} stroke={INK} strokeWidth={8} />}
      {last && <g transform={`translate(915 ${end})`}><circle r={42} fill={color('coral')} stroke={INK} strokeWidth={8} /><path d="M0 24 C-42 -6 -20 -36 0 -13 C20 -36 42 -6 0 24Z" fill={color('cream')} /></g>}
    </svg>
  );
};
