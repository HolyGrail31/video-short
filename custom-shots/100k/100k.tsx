// @shotcraft-adapted
import React, { useMemo } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, bezier, mix, ramp, softShadow, FONT, Grain } from '../../_fixtures/Polish';
import { LOOKS, alpha, springAt, stagger, Stage, Sheen, TextReveal } from '../../_fixtures/Look';

export const SHOT_100K_DURATION = 336;

const FALLBACK_IMAGE_PATH = 'images/placeholder.png';
const CLICK_FRAME = 87;
const BRUSH_START = 96;
const SETTLE_FRAME = 302;
const GLOBE_HERO_INDEX = 42;
const HERO_ZOOM_ORIGIN = '53% 47%';

const DEFAULTS = {
  brandName: 'OpenDesign',
  brandHandle: '@OpenDesignHQ',
  repoOwner: 'nexu-io',
  repoName: 'open-design',
  visibility: 'Public',
  postText: 'We did it!',
  postMeta: '6:21 PM · Oct 10, 2026',
  postViews: '13.4K',
  dateLabel: 'Oct 10, 2026',
  stats: { replies: '4', reposts: '1', likes: '29', bookmarks: '8' },
  metricValue: '100K',
  metricLabel: 'GitHub stars',
  preClickRepoStars: '99.9k',
  postClickRepoStars: '100k',
  spanCaption: 'May  →  Oct · 163 days',
  months: ['May', 'June', 'July', 'August', 'September', 'October'],
  yTicks: ['0', '20K', '40K', '60K', '80K', '100K'],
  watermark: 'star-history.com',
  taglinePrefix: 'the',
  taglineHighlight: 'open-source',
  taglineSuffix: 'AI design workspace',
  builtPrefix: 'Built by',
  contributorsStart: 130,
  contributorsTarget: 436,
  contributorsLabel: 'contributors',
  usedPrefix: 'Used by',
  usedHighlight: 'millions.',
  appWindowTitle: 'Open Design',
  testimonialAuthor: 'Josh',
  testimonialHandle: '@RightSideOfAI',
  testimonialDate: 'Jun 3',
  testimonialQuote: 'You would not believe how excited I am to have found Open Design.',
};

const CHART_POINTS: Array<[number, number, number]> = [
  [0.0, 0.0, 1],
  [0.055, 0.34, 8],
  [0.14, 0.46, 22],
  [0.24, 0.56, 39],
  [0.36, 0.67, 58],
  [0.5, 0.76, 82],
  [0.64, 0.83, 108],
  [0.78, 0.89, 134],
  [0.9, 0.96, 152],
  [1.0, 0.995, 163],
];

const APP_CARDS = [
  { tag: 'SYSTEM 01', title: 'Pop Art Health', desc: 'Bold chromatic blocks for wellness telemetry.', swatches: ['#ff3b6b', '#ffd426', '#21b8ff', '#1b1d21', '#f7f8fa'] },
  { tag: 'SYSTEM 02', title: 'Streetwear Juice', desc: 'High-contrast brutalist retail drops & badges.', swatches: ['#121316', '#3ee800', '#ff5b2e', '#f3f4f6', '#7a8490'] },
  { tag: 'SYSTEM 03', title: 'Memphis Medicine', desc: 'Playful geometric tokens for calm patient care.', swatches: ['#ff7a59', '#45d1b6', '#ffd166', '#2c365e', '#f9f5ee'] },
  { tag: 'SYSTEM 04', title: 'Neo-Tropical Wellness', desc: 'Botanical greens balanced with sun-bleached sand.', swatches: ['#1d8a56', '#8be068', '#f2c94c', '#183a37', '#eef6f0'] },
  { tag: 'SYSTEM 05', title: 'Y2K Juice Bar', desc: 'Glossy chrome pills and hyper-citrus gradients.', swatches: ['#ff47a3', '#a6ff00', '#00d2ff', '#4c1d95', '#fff8fb'] },
  { tag: 'SYSTEM 06', title: 'Sunset Wellness', desc: 'Warm apricot surfaces and tranquil serif rhythm.', swatches: ['#ff8552', '#ffb563', '#f4d58d', '#4a2c2a', '#fff7f0'] },
  { tag: 'SYSTEM 07', title: 'Graffiti Garden', desc: 'Raw marker accents paired with crisp grid rails.', swatches: ['#22c55e', '#ec4899', '#eab308', '#18181b', '#f4f4f5'] },
  { tag: 'SYSTEM 08', title: 'Bubble Pop', desc: 'Tactile clay radii and airy pastel elevation.', swatches: ['#7c3aed', '#f472b6', '#38bdf8', '#fde047', '#f8fafc'] },
  { tag: 'SYSTEM 09', title: 'Electric Health', desc: 'Clinical precision accented with voltage lime.', swatches: ['#0f172a', '#38bdf8', '#4ade80', '#e2e8f0', '#ffffff'] },
  { tag: 'SYSTEM 10', title: 'Vinyl Health Club', desc: 'Analog warmth, deep groove neutrals, tactile dials.', swatches: ['#b91c1c', '#f59e0b', '#1f2937', '#d6d3d1', '#fafaf9'] },
  { tag: 'SYSTEM 11', title: 'Coastal Studio', desc: 'Watercolor sky washes and crisp ink typography.', swatches: ['#0ea5e9', '#34d399', '#fde68a', '#0f172a', '#f0f9ff'] },
  { tag: 'SYSTEM 12', title: 'Mono Lab UI', desc: 'Strict hairline architecture for developer tools.', swatches: ['#111827', '#4b5563', '#9ca3af', '#e5e7eb', '#3ee800'] },
];

// ============================================================================
// 确定性工具函数 & 占位 SVG DataURI 生成器
// ============================================================================

const hash = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const svgToDataUri = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

const BRAND_LOGO_URI = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
  <circle cx="40" cy="40" r="40" fill="#181b1d"/>
  <path d="M22 44 C22 28, 36 22, 48 25 C57 27, 60 36, 56 46 C52 55, 38 59, 28 53" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="40" cy="39" r="7.5" fill="#ffffff"/>
</svg>
`);

const JOSH_PORTRAIT_URI = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c6f3ff"/>
      <stop offset="55%" stop-color="#e9fae0"/>
      <stop offset="100%" stop-color="#69b842"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" fill="url(#sky)"/>
  <ellipse cx="32" cy="72" rx="34" ry="26" fill="#4f9a33" opacity="0.85"/>
  <ellipse cx="132" cy="78" rx="38" ry="28" fill="#5da93a" opacity="0.8"/>
  <rect x="0" y="96" width="160" height="64" fill="#7ec94e"/>
  <path d="M0 108 Q80 92 160 112 L160 160 L0 160 Z" fill="#63b138"/>
  <circle cx="88" cy="58" r="13" fill="#f3c5a2"/>
  <path d="M77 54 Q88 42 100 53 Q97 45 88 45 Q79 45 77 54 Z" fill="#4b3629"/>
  <rect x="75" y="73" width="26" height="36" rx="10" fill="#ffffff"/>
  <path d="M78 108 L74 148 L84 148 L88 118 L93 148 L103 148 L98 108 Z" fill="#3a453b"/>
  <path d="M76 78 L62 102" stroke="#f3c5a2" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M100 78 L112 96" stroke="#f3c5a2" stroke-width="6.5" stroke-linecap="round"/>
  <line x1="60" y1="103" x2="46" y2="144" stroke="#2d3a2f" stroke-width="3" stroke-linecap="round"/>
</svg>
`);

const AVATAR_PALETTES = [
  ['#e0f2fe', '#0284c7', '#0f172a'],
  ['#dcfce7', '#16a34a', '#14532d'],
  ['#fef3c7', '#d97706', '#451a03'],
  ['#fce7f3', '#db2777', '#500724'],
  ['#ede9fe', '#7c3aed', '#2e1065'],
  ['#ffedd5', '#ea580c', '#431407'],
  ['#f1f5f9', '#475569', '#0f172a'],
  ['#ecfccb', '#65a30d', '#1a2e05'],
  ['#cffafe', '#0891b2', '#164e63'],
  ['#fee2e2', '#dc2626', '#450a0a'],
];

const SKIN_TONES = ['#f6d0b1', '#e8b38c', '#c98a5b', '#8d5524', '#fae1cc'];

const makeContributorAvatarUri = (idx: number, seedOffset: number): string => {
  const s = idx + seedOffset * 17;
  const pal = AVATAR_PALETTES[s % AVATAR_PALETTES.length];
  const kind = s % 4;
  if (kind === 0) {
    let rects = '';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (hash(s * 31 + r * 7 + c * 13) > 0.45) {
          const x1 = 12 + c * 8;
          const x2 = 12 + (4 - c) * 8;
          const y = 12 + r * 8;
          rects += `<rect x="${x1}" y="${y}" width="8" height="8" fill="${pal[1]}"/>`;
          if (x1 !== x2) rects += `<rect x="${x2}" y="${y}" width="8" height="8" fill="${pal[1]}"/>`;
        }
      }
    }
    return svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${pal[0]}"/>${rects}</svg>`);
  }
  if (kind === 1 || kind === 2) {
    const skin = SKIN_TONES[Math.floor(hash(s * 19 + 5) * SKIN_TONES.length)];
    const hat = hash(s * 41) > 0.7;
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" fill="${pal[0]}"/>
        <circle cx="32" cy="58" r="21" fill="${pal[1]}"/>
        <circle cx="32" cy="28" r="13" fill="${skin}"/>
        <path d="M19 27 C19 15, 45 15, 45 27 C42 20, 22 20, 19 27 Z" fill="${pal[2]}"/>
        ${hat ? `<rect x="18" y="13" width="28" height="7" rx="3.5" fill="${pal[1]}"/>` : ''}
        <circle cx="27.5" cy="29" r="1.5" fill="#181b1d"/>
        <circle cx="36.5" cy="29" r="1.5" fill="#181b1d"/>
      </svg>
    `);
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ch = letters[s % letters.length];
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="${pal[1]}"/>
      <circle cx="48" cy="16" r="18" fill="${pal[0]}" opacity="0.22"/>
      <text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="25" fill="#ffffff">${ch}</text>
    </svg>
  `);
};

const parseMetric = (raw: string) => {
  const trimmed = raw.trim();
  const match = trimmed.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (!match) {
    return { prefix: '', value: 100, decimals: 0, suffix: trimmed || 'K', hasNumeric: false };
  }
  const numStr = match[2];
  const dotIdx = numStr.indexOf('.');
  return {
    prefix: match[1] ?? '',
    value: parseFloat(numStr),
    decimals: dotIdx >= 0 ? numStr.length - dotIdx - 1 : 0,
    suffix: match[3] ?? '',
    hasNumeric: true,
  };
};

const splitQuoteToLines = (text: string, isDefault: boolean): Array<{ plain: string; highlight: string }> => {
  if (isDefault) {
    return [
      { plain: 'You would not believe ', highlight: 'how' },
      { plain: '', highlight: 'excited I am to have found' },
      { plain: '', highlight: 'Open Design.' },
    ];
  }
  const cleaned = text.trim();
  const len = cleaned.length;
  if (len <= 14) {
    const cut = Math.max(2, Math.floor(len * 0.45));
    return [{ plain: cleaned.slice(0, cut), highlight: cleaned.slice(cut) }];
  }
  const hasSpaces = cleaned.includes(' ');
  if (hasSpaces) {
    const words = cleaned.split(/\s+/);
    const perLine = Math.max(2, Math.ceil(words.length / 3));
    const l1 = words.slice(0, perLine).join(' ');
    const l2 = words.slice(perLine, perLine * 2).join(' ');
    const l3 = words.slice(perLine * 2).join(' ');
    const l1Words = l1.split(' ');
    const l1Split = Math.max(1, l1Words.length - 1);
    const out: Array<{ plain: string; highlight: string }> = [
      { plain: `${l1Words.slice(0, l1Split).join(' ')} `, highlight: l1Words.slice(l1Split).join(' ') },
    ];
    if (l2) out.push({ plain: '', highlight: l2 });
    if (l3) out.push({ plain: '', highlight: l3 });
    return out;
  }
  const chunk = Math.ceil(len / 3);
  const s1 = cleaned.slice(0, chunk);
  const s2 = cleaned.slice(chunk, chunk * 2);
  const s3 = cleaned.slice(chunk * 2);
  const cut1 = Math.max(2, Math.floor(s1.length * 0.65));
  const out: Array<{ plain: string; highlight: string }> = [
    { plain: s1.slice(0, cut1), highlight: s1.slice(cut1) },
  ];
  if (s2) out.push({ plain: '', highlight: s2 });
  if (s3) out.push({ plain: '', highlight: s3 });
  return out;
};

const fitAdaptiveFontSize = (text: string, maxPx: number, minPx: number, threshold: number): number => {
  const len = text.trim().length;
  if (len <= threshold) return maxPx;
  const ratio = threshold / Math.max(threshold, len);
  return Math.max(minPx, Math.round(maxPx * Math.pow(ratio, 0.65)));
};

const sampleChartAt = (t: number): { x: number; y: number; day: number } => {
  const ct = clamp01(t);
  const segCount = CHART_POINTS.length - 1;
  const scaled = ct * segCount;
  const i = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - i;
  const p0 = CHART_POINTS[i];
  const p1 = CHART_POINTS[i + 1];
  return {
    x: mix(p0[0], p1[0], localT),
    y: mix(p0[1], p1[1], localT),
    day: Math.round(mix(p0[2], p1[2], localT)),
  };
};

const buildChartPathUpTo = (t: number, x0: number, y0: number, w: number, h: number): string => {
  const ct = clamp01(t);
  if (ct <= 0.001) return '';
  const steps = 48;
  const parts: string[] = [];
  for (let s = 0; s <= steps; s++) {
    const st = (s / steps) * ct;
    const pt = sampleChartAt(st);
    const px = x0 + pt.x * w;
    const py = y0 + h - pt.y * h;
    parts.push(`${s === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return parts.join(' ');
};

// ============================================================================
// 视觉原子子组件
// ============================================================================

const PainterlyBackdrop: React.FC<{
  frame: number;
  dark: boolean;
  bg: [string, string, string];
  accent: string;
}> = ({ frame, dark, bg, accent }) => {
  // 在 SETTLE_FRAME 处完全冻结漂移，确保最后 34f 及末帧绝对静止
  const driftT = ramp(frame, 0, SETTLE_FRAME, EASE.linear);
  const driftScale = 1.02 + driftT * 0.055;
  const driftX = mix(0, -26, ramp(frame, 0, SETTLE_FRAME, EASE.smooth));
  const driftY = mix(0, -12, ramp(frame, 0, SETTLE_FRAME, EASE.smooth));

  const sky0 = dark ? bg[0] : '#d9f3f7';
  const sky1 = dark ? bg[1] : '#f3f9fa';
  const sky2 = dark ? bg[2] : '#fcf7ec';
  const sea0 = dark ? alpha(accent, 0.34) : '#6dc8d9';
  const sea1 = dark ? alpha(accent, 0.2) : '#9ce2e8';
  const meadow0 = dark ? alpha(accent, 0.26) : '#8ed390';
  const meadow1 = dark ? bg[2] : '#c7e6a3';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{
          width: '100%',
          height: '100%',
          transform: `translate3d(${driftX}px, ${driftY}px, 0) scale(${driftScale})`,
          transformOrigin: '50% 50%',
        }}
      >
        <defs>
          <linearGradient id="shot100kSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={sky0} />
            <stop offset="40%" stopColor={sky1} />
            <stop offset="72%" stopColor={sky2} />
            <stop offset="100%" stopColor={sky0} />
          </linearGradient>
          <radialGradient id="shot100kGlow" cx="62%" cy="46%" r="48%">
            <stop offset="0%" stopColor={dark ? alpha(accent, 0.16) : '#fff8e8'} stopOpacity="0.95" />
            <stop offset="55%" stopColor={sky1} stopOpacity="0.38" />
            <stop offset="100%" stopColor={sky0} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="shot100kSea" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={sea0} />
            <stop offset="42%" stopColor={sea1} />
            <stop offset="72%" stopColor={sea0} />
            <stop offset="100%" stopColor={dark ? bg[0] : '#4c9fa8'} />
          </linearGradient>
          <linearGradient id="shot100kMeadow" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor={meadow0} />
            <stop offset="35%" stopColor={meadow1} />
            <stop offset="68%" stopColor={meadow0} />
            <stop offset="100%" stopColor={dark ? bg[1] : '#4f9d79'} />
          </linearGradient>
          <filter id="shot100kBlur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <filter id="shot100kSoft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>

        <rect width="1920" height="1080" fill="url(#shot100kSky)" />
        <rect width="1920" height="1080" fill="url(#shot100kGlow)" />

        <g filter="url(#shot100kBlur)" opacity={dark ? 0.35 : 0.65}>
          <ellipse cx="260" cy="200" rx="440" ry="180" fill={dark ? alpha(accent, 0.25) : '#c7edf4'} />
          <ellipse cx="1520" cy="180" rx="520" ry="210" fill={dark ? alpha(accent, 0.2) : '#d4eff6'} />
          <ellipse cx="980" cy="360" rx="560" ry="190" fill={dark ? bg[1] : '#ffffff'} />
          <ellipse cx="1640" cy="480" rx="380" ry="160" fill={dark ? alpha(accent, 0.14) : '#fbe9d2'} opacity="0.7" />
        </g>

        <g filter="url(#shot100kSoft)">
          <path
            d="M-40 680 Q380 640 760 675 T1520 660 T1980 685 L1980 860 L-40 860 Z"
            fill="url(#shot100kSea)"
            opacity="0.72"
          />
          <path
            d="M-40 735 Q280 710 620 742 T1380 726 T1980 748 L1980 845 L-40 845 Z"
            fill={sea1}
            opacity="0.75"
          />
        </g>

        <g filter="url(#shot100kSoft)">
          <path
            d="M-40 812 Q340 774 740 822 T1480 806 T1980 832 L1980 1100 L-40 1100 Z"
            fill={dark ? bg[2] : '#e8dca9'}
            opacity="0.76"
          />
          <path
            d="M-40 860 Q420 825 880 882 T1640 850 T1980 890 L1980 1100 L-40 1100 Z"
            fill="url(#shot100kMeadow)"
            opacity="0.88"
          />
          <path
            d="M-40 940 Q520 905 980 965 T1980 935 L1980 1100 L-40 1100 Z"
            fill={dark ? bg[0] : '#5eb686'}
            opacity="0.58"
          />
        </g>

        <g filter="url(#shot100kSoft)" opacity={dark ? 0.45 : 0.88}>
          <path
            d="M1590 790 C1635 725, 1715 708, 1765 735 C1805 660, 1895 628, 1960 665 L1960 885 L1540 885 Z"
            fill={dark ? bg[0] : '#347e85'}
          />
          <path
            d="M1685 815 C1745 755, 1825 740, 1955 752 L1955 920 L1645 920 Z"
            fill={dark ? bg[0] : '#245f69'}
            opacity="0.82"
          />
        </g>

        <rect width="1920" height="680" fill="url(#shot100kSky)" opacity="0.32" />
      </svg>
    </AbsoluteFill>
  );
};

const VerifiedBadge: React.FC<{ size?: number; color?: string }> = ({ size = 22, color = '#1d9bf0' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10.5" fill={color} />
    <path
      d="M7.6 12.2 L10.5 15.1 L16.6 8.9"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SparkleStar: React.FC<{
  size: number;
  color: string;
  opacity?: number;
  rotate?: number;
  style?: React.CSSProperties;
}> = ({ size, color, opacity = 1, rotate = 0, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    style={{
      opacity,
      transform: `rotate(${rotate}deg)`,
      pointerEvents: 'none',
      ...style,
    }}
  >
    <path
      d="M12 0 C12.8 8.2 15.8 11.2 24 12 C15.8 12.8 12.8 15.8 12 24 C11.2 15.8 8.2 12.8 0 12 C8.2 11.2 11.2 8.2 12 0 Z"
      fill={color}
    />
  </svg>
);

const OdometerDigit: React.FC<{ value: number; fontSize: number; height: number }> = ({
  value,
  fontSize,
  height,
}) => {
  const digitFloor = Math.floor(value);
  const frac = value - digitFloor;
  const current = ((digitFloor % 10) + 10) % 10;
  const next = (current + 1) % 10;

  return (
    <span
      style={{
        display: 'inline-block',
        position: 'relative',
        height,
        width: fontSize * 0.64,
        overflow: 'hidden',
        verticalAlign: 'top',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          lineHeight: `${height}px`,
          textAlign: 'center',
          transform: `translateY(${-frac * height}px)`,
        }}
      >
        {current}
      </span>
      <span
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: height,
          lineHeight: `${height}px`,
          textAlign: 'center',
          transform: `translateY(${-frac * height}px)`,
        }}
      >
        {next}
      </span>
    </span>
  );
};

const PointerCursor: React.FC<{ x: number; y: number; scale?: number; opacity?: number }> = ({
  x,
  y,
  scale = 1,
  opacity = 1,
}) => (
  <svg
    width="56"
    height="56"
    viewBox="0 0 36 36"
    style={{
      position: 'absolute',
      left: x,
      top: y,
      opacity,
      transform: `scale(${scale})`,
      transformOrigin: '4px 4px',
      filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.28))',
      pointerEvents: 'none',
    }}
  >
    <path
      d="M4 3 L4 27 L11.5 20.5 L16.8 31 L21 28.8 L15.8 18.5 L25.5 18.5 Z"
      fill="#111315"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
  </svg>
);

// ============================================================================
// 主组件：Shot100k（无 props，具名导出，全接口适配）
// ============================================================================

export const Shot100k: React.FC = () => {
  const frame = useCurrentFrame();

  const {
    look: L,
    hasCustomProps,
    hasMedia,
    mediaCount,
    anchorTitle,
    subtitle,
    kicker,
    bullets,
    metricValue,
    metricLabel,
    videoUrl,
    clipIndex,
    pickImage,
    pickBullet,
  } = useShotAdapter(LOOKS.porcelain);

  // 主题自适应强调色：默认 porcelain 1:1 复刻电光绿，切换 --theme 时自动跟随 L.accent
  const isPorcelain = L.name === 'porcelain';
  const palette = {
    neon: isPorcelain ? '#3ee800' : L.accent,
    neonBright: isPorcelain ? '#54f614' : L.accent,
    neonText: isPorcelain ? '#239e00' : L.accent,
    neonSoft: isPorcelain ? '#cbf9a4' : alpha(L.accent, 0.32),
    neonHighlight: isPorcelain ? '#c9f99e' : alpha(L.accent, 0.34),
    curveRed: '#c6352e',
    linkBlue: isPorcelain ? '#0969da' : L.accent,
    starGold: '#f0b429',
    cardBg: L.surface,
    cardBg2: L.surface2,
    border: L.line,
    ink: L.ink,
    ink2: L.ink2,
    ink3: L.ink3,
  };

  // 文案注入节点（严格执行 hasCustomProps 分支 + pickBullet ≤ 4 条）
  const resolvedTitle = hasCustomProps && anchorTitle ? anchorTitle : DEFAULTS.postText;
  const resolvedHeroTagline = hasCustomProps && anchorTitle ? anchorTitle : '';
  const resolvedWindowTitle = hasCustomProps && anchorTitle ? anchorTitle : DEFAULTS.appWindowTitle;
  const resolvedSubtitle = hasCustomProps && subtitle ? subtitle : `${DEFAULTS.repoOwner}/${DEFAULTS.repoName}`;
  const resolvedBrandName = hasCustomProps && subtitle ? subtitle : DEFAULTS.brandName;
  const resolvedMetricRaw = hasCustomProps && metricValue ? metricValue : DEFAULTS.metricValue;
  const resolvedMetricLabel = hasCustomProps && metricLabel ? metricLabel : DEFAULTS.metricLabel;
  const resolvedEyebrowRight = hasCustomProps && kicker ? kicker : DEFAULTS.dateLabel;

  const parsedMetric = useMemo(() => parseMetric(resolvedMetricRaw), [resolvedMetricRaw]);
  const isDefaultMetric = !hasCustomProps || !metricValue;

  const bullet0 = pickBullet(0, `${DEFAULTS.builtPrefix} ${DEFAULTS.contributorsTarget}. ${DEFAULTS.contributorsLabel}`);
  const bullet1 = pickBullet(1, `${DEFAULTS.usedPrefix} ${DEFAULTS.usedHighlight}`);
  const bullet2 = pickBullet(2, DEFAULTS.testimonialQuote);
  const bullet3 = pickBullet(3, DEFAULTS.spanCaption);
  const hasInjectedBullets = hasCustomProps && bullets.length > 0;

  const quoteLines = useMemo(
    () => splitQuoteToLines(bullet2, !hasInjectedBullets),
    [bullet2, hasInjectedBullets],
  );

  // 3 槽图片解析（0=主视觉产品画面，1=品牌Logo/辅图A，2=好评肖像/辅图B）
  const slot0Src = hasMedia ? pickImage(0, FALLBACK_IMAGE_PATH) : '';
  const slot1Src = hasMedia ? pickImage(mediaCount > 1 ? 1 : 0, FALLBACK_IMAGE_PATH) : '';
  const slot2Src = hasMedia ? pickImage(mediaCount > 2 ? 2 : 0, FALLBACK_IMAGE_PATH) : '';

  // 162 枚确定性贡献者头像（由 clipIndex 与下标决定）
  const contributorAvatars = useMemo(() => {
    const cols = 18;
    const rows = 9;
    return Array.from({ length: cols * rows }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const dx = (col - (cols - 1) / 2) / (cols / 2);
      const dy = (row - (rows - 1) / 2) / (rows / 2);
      return {
        id: i,
        dist: Math.sqrt(dx * dx + dy * dy),
        uri: makeContributorAvatarUri(i, clipIndex),
      };
    });
  }, [clipIndex]);

  // 240 颗 3D 斐波那契球面点阵
  const globePoints = useMemo(() => {
    const count = 240;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dotColors = ['#7aa2b8', '#d49a89', '#88b49c', '#9da6b5', '#c8b482', '#6c8aa3', '#b38e9c'];
    return Array.from({ length: count }, (_, i) => {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      if (i === GLOBE_HERO_INDEX) {
        return { x: 0.44, y: -0.22, z: 0.87, color: palette.neonBright, isHero: true };
      }
      return {
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        color: dotColors[i % dotColors.length],
        isHero: false,
      };
    });
  }, [palette.neonBright]);

  // ==========================================================================
  // 冻结骨骼时间轴（仅基于 useCurrentFrame()，严格 0..335，302f 起完全静止）
  // ==========================================================================

  // Act 1: 贴文卡 & 悬浮胶囊 (0f - 42f)
  const act1In = ramp(frame, 0, 14, EASE.snappy);
  const act1PillFocus = ramp(frame, 0, 10, EASE.snappy);
  const act1Exit = ramp(frame, 28, 12, EASE.smooth);
  const showAct1 = frame < 44;

  // Act 1 -> Act 2 图表展开与回撤 (28f - 47f)
  const chartExpand = ramp(frame, 28, 14, EASE.smooth);
  const chartRetract = ramp(frame, 34, 13, EASE.snappy);

  // Act 2: 曲线竞速 + 滚轮 + 87f 点击 (28f - 102f)
  const showAct2 = frame >= 28 && frame < 103;
  const raceEase = bezier(0.16, 0.72, 0.36, 1.0);
  const raceProgress = ramp(frame, 50, 30, raceEase);
  const leftMeterIn = ramp(frame, 46, 8, EASE.snappy);

  const pillReturn = springAt(frame, 76, { damping: 16, stiffness: 170, mass: 0.9 });
  const chartDimBlur = ramp(frame, 82, 9, EASE.smooth);
  const cursorMove = ramp(frame, 76, 9, EASE.snappy);
  const clickPress =
    ramp(frame, CLICK_FRAME, 3, EASE.snappy) * (1 - ramp(frame, CLICK_FRAME + 3, 5, EASE.out));
  const starred = frame >= CLICK_FRAME;
  const starFlip = ramp(frame, CLICK_FRAME, 6, EASE.snappy);
  const burstProgress = ramp(frame, CLICK_FRAME, 12, EASE.out);
  const finalSnapMetric = ramp(frame, CLICK_FRAME, 6, EASE.snappy);

  const liveChartProgress =
    frame < 34 ? 1 : frame < 48 ? 1 - chartRetract : raceProgress;

  const odometerNumeric =
    frame < 50
      ? Math.min(1, parsedMetric.value * 0.01)
      : frame < CLICK_FRAME
        ? sampleChartAt(raceProgress).y * (parsedMetric.value * 0.99)
        : mix(parsedMetric.value * 0.99, parsedMetric.value, finalSnapMetric);

  const currentDay =
    frame < 50
      ? 1
      : Math.min(163, Math.max(1, sampleChartAt(raceProgress).day));

  // Transition 2: 荧光绿笔刷横扫 (96f - 116f)
  const showBrush = frame >= BRUSH_START && frame < BRUSH_START + 20;

  // 100K 跨场景衔接 (98f - 110f)
  const morph100kToCenter = ramp(frame, 98, 12, EASE.smooth);

  // Act 3: 英雄海报定格 (106f - 181f)
  const showHero100k = frame >= 46 && frame < 181;
  const heroChromeIn = ramp(frame, 108, 10, EASE.out);
  const heroTaglineIn = ramp(frame, 110, 10, EASE.snappy);
  const underlineDraw = ramp(frame, 122, 10, EASE.snappy);
  const heroBreath = ramp(frame, 132, 32, EASE.linear);
  const heroChromeOut = ramp(frame, 164, 5, EASE.exit);

  // Act 4: 穿 '0' 镜头 + 贡献者头像墙 (164f - 222f)
  const zoomThroughZero = ramp(frame, 164, 15, bezier(0.55, 0.0, 0.85, 0.25));
  const showAvatarWall = frame >= 166 && frame < 223;
  const wallEnter = ramp(frame, 166, 14, EASE.snappy);
  const wallShrinkToGlobe = ramp(frame, 212, 10, EASE.smooth);
  const builtCardSpring = springAt(frame, 178, { damping: 16, stiffness: 210, mass: 0.85 });
  const contribCountProgress = ramp(frame, 178, 18, EASE.snappy);
  const displayedContributors = Math.round(
    mix(DEFAULTS.contributorsStart, DEFAULTS.contributorsTarget, contribCountProgress),
  );

  // Act 5: 3D 点阵球 + 绿点传送门 (212f - 264f)
  const showGlobe = frame >= 212 && frame < 264;
  const globeAppear = ramp(frame, 212, 10, EASE.snappy);
  const cardTextSwap = ramp(frame, 213, 8, EASE.smooth);
  const cardExitToDot = ramp(frame, 234, 6, EASE.exit);
  const greenDotIgnite = ramp(frame, 226, 8, EASE.snappy);
  const dotZoomIn = ramp(frame, 236, 16, bezier(0.42, 0.0, 0.22, 1.0));
  const portraitReveal = ramp(frame, 252, 10, EASE.smooth);

  // Act 6: 3D 产品展示窗 + 好评卡 + 荧光笔高亮 + 302f–335f 完全静止 Hold
  const showAct6 = frame >= 260;
  const avatarDockToCard = ramp(frame, 262, 12, EASE.smooth);
  const appWindowIn = ramp(frame, 264, 16, EASE.snappy);
  const appSheenProgress = ramp(frame, 274, 24, EASE.smooth);
  const testimonialCardExpand = springAt(frame, 268, { damping: 17, stiffness: 185, mass: 0.9 });
  const hiLine1 = ramp(frame, 286, 5, EASE.snappy);
  const hiLine2 = ramp(frame, 290, 6, EASE.snappy);
  const hiLine3 = ramp(frame, 296, 6, EASE.snappy);

  // 主数字字号自适应（防止长数字如 1.55万亿 溢出）
  const heroMetricFontSize = fitAdaptiveFontSize(resolvedMetricRaw, 280, 150, 4);
  const leftMeterScale = Math.min(0.68, 520 / Math.max(520, resolvedMetricRaw.length * heroMetricFontSize * 0.62));

  const hero100kX = mix(348, 960, morph100kToCenter);
  const hero100kY = mix(495, 455, morph100kToCenter);
  const hero100kBaseScale = mix(leftMeterScale, 1.0 + heroBreath * 0.028, morph100kToCenter);
  const hero100kZoomScale = hero100kBaseScale * mix(1, 15.0, zoomThroughZero);
  const hero100kOpacity = frame < 98 ? leftMeterIn : 1 - ramp(frame, 176, 4, EASE.exit);

  // 3D 点阵球实时投影（保证镜头与绿点完全死锁）
  const globeRotY = -0.35 + Math.min(frame - 212, 52) * 0.017;
  const globeBaseRadius = 295 * mix(0.62, 1, globeAppear);

  const projectedGlobe = useMemo(() => {
    const cosY = Math.cos(globeRotY);
    const sinY = Math.sin(globeRotY);
    return globePoints
      .map((p, idx) => {
        const rx = p.x * cosY + p.z * sinY;
        const rz = -p.x * sinY + p.z * cosY;
        const persp = 1 / (1 - rz * 0.24);
        return {
          idx,
          sx: rx * globeBaseRadius * persp,
          sy: p.y * globeBaseRadius * persp,
          rz,
          scale: persp,
          color: p.color,
          isHero: p.isHero,
        };
      })
      .sort((a, b) => a.rz - b.rz);
  }, [globePoints, globeRotY, globeBaseRadius]);

  const heroDotProj = projectedGlobe.find((p) => p.isHero) ?? { sx: 110, sy: -60, scale: 1 };

  // 内联辅助渲染：图表 SVG
  const renderStarHistoryChart = (progress: number, showTipGlow: boolean, compact = false) => {
    const W = compact ? 520 : 940;
    const H = compact ? 360 : 680;
    const padL = compact ? 66 : 110;
    const padR = compact ? 26 : 44;
    const padT = compact ? 48 : 84;
    const padB = compact ? 54 : 88;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const linePath = buildChartPathUpTo(progress, padL, padT, plotW, plotH);
    const tip = sampleChartAt(progress);
    const tipX = padL + tip.x * plotW;
    const tipY = padT + plotH - tip.y * plotH;

    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <radialGradient id={`tipGlow_${compact ? 'c' : 'f'}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.neonBright} stopOpacity="0.95" />
            <stop offset="45%" stopColor={palette.neonBright} stopOpacity="0.4" />
            <stop offset="100%" stopColor={palette.neonBright} stopOpacity="0" />
          </radialGradient>
        </defs>

        <text
          x={W / 2}
          y={compact ? 28 : 42}
          textAnchor="middle"
          fontFamily={FONT.sans}
          fontWeight="700"
          fontSize={compact ? 16 : 26}
          fill={palette.ink}
        >
          ◷  {hasCustomProps && metricLabel ? metricLabel : 'Star History'}
        </text>

        <path
          d={`M ${padL} ${padT} L ${padL - 1.5} ${padT + plotH * 0.5} L ${padL} ${padT + plotH + 1} L ${padL + plotW * 0.52} ${padT + plotH - 0.8} L ${padL + plotW} ${padT + plotH + 0.5}`}
          fill="none"
          stroke={palette.ink}
          strokeWidth={compact ? 1.8 : 2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {DEFAULTS.yTicks.map((label, idx) => {
          const y = padT + plotH - (idx / (DEFAULTS.yTicks.length - 1)) * plotH;
          const displayTick =
            !isDefaultMetric && idx === DEFAULTS.yTicks.length - 1 ? resolvedMetricRaw : label;
          return (
            <g key={label}>
              <line x1={padL - 7} y1={y} x2={padL} y2={y} stroke={palette.ink} strokeWidth={compact ? 1.4 : 2} />
              <text
                x={padL - 14}
                y={y + (compact ? 4 : 7)}
                textAnchor="end"
                fontFamily={FONT.mono}
                fontSize={compact ? 11 : 19}
                fontWeight="600"
                fill={palette.ink2}
              >
                {displayTick}
              </text>
            </g>
          );
        })}

        {DEFAULTS.months.map((m, idx) => {
          const x = padL + (idx / (DEFAULTS.months.length - 1)) * plotW;
          return (
            <g key={m}>
              <line x1={x} y1={padT + plotH} x2={x} y2={padT + plotH + 7} stroke={palette.ink} strokeWidth={compact ? 1.4 : 2} />
              <text
                x={x}
                y={padT + plotH + (compact ? 22 : 34)}
                textAnchor="middle"
                fontFamily={FONT.sans}
                fontSize={compact ? 11 : 19}
                fontWeight="600"
                fill={palette.ink2}
              >
                {m}
              </text>
            </g>
          );
        })}

        <text
          x={compact ? 18 : 28}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90, ${compact ? 18 : 28}, ${padT + plotH / 2})`}
          fontFamily={FONT.sans}
          fontSize={compact ? 12 : 20}
          fontWeight="600"
          fill={palette.ink2}
        >
          {resolvedMetricLabel}
        </text>
        <text
          x={padL + plotW / 2}
          y={H - (compact ? 8 : 16)}
          textAnchor="middle"
          fontFamily={FONT.sans}
          fontSize={compact ? 12 : 20}
          fontWeight="600"
          fill={palette.ink2}
        >
          Date
        </text>

        <g transform={`translate(${padL + (compact ? 12 : 18)}, ${padT + (compact ? 10 : 14)})`}>
          <rect
            width={compact ? 156 : 264}
            height={compact ? 26 : 44}
            rx={compact ? 6 : 10}
            fill={palette.cardBg}
            stroke={palette.ink}
            strokeWidth={compact ? 1.4 : 2.1}
          />
          <rect
            x={compact ? 10 : 16}
            y={compact ? 8 : 15}
            width={compact ? 10 : 14}
            height={compact ? 10 : 14}
            rx="2"
            fill={palette.curveRed}
          />
          <text
            x={compact ? 26 : 40}
            y={compact ? 17 : 29}
            fontFamily={FONT.mono}
            fontSize={compact ? 10 : 16}
            fontWeight="600"
            fill={palette.ink}
          >
            {resolvedSubtitle.slice(0, 22)}
          </text>
        </g>

        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={palette.curveRed}
            strokeWidth={compact ? 2.6 : 4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {showTipGlow && progress > 0.005 && (
          <g>
            <circle cx={tipX} cy={tipY} r={34} fill={`url(#tipGlow_${compact ? 'c' : 'f'})`} />
            <circle cx={tipX} cy={tipY} r={8.5} fill={palette.neonBright} stroke={palette.ink} strokeWidth="2.2" />
            {[0.035, 0.068, 0.1].map((lag, idx) => {
              if (progress - lag <= 0.01) return null;
              const prev = sampleChartAt(progress - lag);
              const px = padL + prev.x * plotW;
              const py = padT + plotH - prev.y * plotH - (idx + 1) * 4;
              return (
                <circle
                  key={idx}
                  cx={px}
                  cy={py}
                  r={4.2 - idx}
                  fill={palette.neonBright}
                  opacity={0.7 - idx * 0.2}
                />
              );
            })}
          </g>
        )}

        <g transform={`translate(${padL + plotW - (compact ? 102 : 172)}, ${H - (compact ? 12 : 20)})`}>
          <SparkleStar size={compact ? 12 : 18} color={palette.neon} style={{ display: 'inline-block' }} />
          <text
            x={compact ? 16 : 24}
            y={compact ? 10 : 14}
            fontFamily={FONT.mono}
            fontSize={compact ? 10 : 16}
            fontWeight="600"
            fill={palette.ink3}
          >
            {DEFAULTS.watermark}
          </text>
        </g>
      </svg>
    );
  };

  // 内联辅助渲染：GitHub 仓库胶囊
  const renderRepoPill = (
    isStarred: boolean,
    flipP: number,
    pressP: number,
    burstP: number,
  ) => {
    const preLabel = isDefaultMetric ? DEFAULTS.preClickRepoStars : `${(parsedMetric.value * 0.99).toFixed(parsedMetric.decimals)}${parsedMetric.suffix}`;
    const postLabel = isDefaultMetric ? DEFAULTS.postClickRepoStars : resolvedMetricRaw;
    const btnScale = 1 - pressP * 0.08;
    return (
      <div
        style={{
          position: 'relative',
          background: palette.cardBg,
          borderRadius: 24,
          padding: '26px 34px',
          border: `1.5px solid ${palette.border}`,
          boxShadow: softShadow(32, { color: L.shadow, strength: 0.16 }),
          fontFamily: FONT.sans,
          width: 580,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, overflow: 'hidden' }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={palette.ink2} strokeWidth="1.9" style={{ flexShrink: 0 }}>
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
            <path d="M6.5 19H19v2H6.5a2 2 0 0 1 0-4" />
          </svg>
          {hasCustomProps && subtitle ? (
            <span
              style={{
                fontSize: fitAdaptiveFontSize(subtitle, 28, 20, 16),
                color: palette.linkBlue,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {subtitle}
            </span>
          ) : (
            <>
              <span style={{ fontSize: 30, color: palette.ink, fontWeight: 500, letterSpacing: '-0.02em' }}>
                {DEFAULTS.repoOwner}
              </span>
              <span style={{ fontSize: 30, color: palette.ink3, fontWeight: 400 }}>/</span>
              <span style={{ fontSize: 30, color: palette.linkBlue, fontWeight: 700, letterSpacing: '-0.02em' }}>
                {DEFAULTS.repoName}
              </span>
            </>
          )}
          <span
            style={{
              marginLeft: 'auto',
              padding: '4px 14px',
              borderRadius: 999,
              border: `1.5px solid ${palette.border}`,
              fontSize: 18,
              fontWeight: 600,
              color: palette.ink2,
              flexShrink: 0,
            }}
          >
            {DEFAULTS.visibility}
          </span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', position: 'relative' }}>
          {burstP > 0.001 && burstP < 0.99 && (
            <div style={{ position: 'absolute', left: 34, top: 26, width: 0, height: 0, pointerEvents: 'none' }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i / 12) * Math.PI * 2 + 0.2;
                const radius = mix(14, 96 + (i % 3) * 18, EASE.snappy(burstP));
                const sx = Math.cos(angle) * radius;
                const sy = Math.sin(angle) * radius;
                const op = 1 - EASE.smooth(burstP);
                const size = mix(18, 8, burstP) * (i % 2 === 0 ? 1.15 : 0.85);
                return (
                  <SparkleStar
                    key={i}
                    size={size}
                    color={i % 2 === 0 ? palette.neonBright : palette.starGold}
                    opacity={op}
                    rotate={burstP * 90 + i * 24}
                    style={{ position: 'absolute', left: sx - size / 2, top: sy - size / 2 }}
                  />
                );
              })}
              <div
                style={{
                  position: 'absolute',
                  left: -mix(16, 72, burstP),
                  top: -mix(16, 72, burstP),
                  width: mix(32, 144, burstP),
                  height: mix(32, 144, burstP),
                  borderRadius: '50%',
                  border: `4px solid ${palette.neonBright}`,
                  opacity: (1 - burstP) * 0.75,
                }}
              />
            </div>
          )}

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 12,
              border: `1.5px solid ${palette.border}`,
              background: palette.cardBg2,
              overflow: 'hidden',
              transform: `scale(${btnScale})`,
              transformOrigin: 'left center',
              boxShadow: isStarred ? `0 0 0 3px ${alpha(palette.neonBright, 0.25)}` : 'none',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 20px',
                borderRight: `1.5px solid ${palette.border}`,
                fontSize: 24,
                fontWeight: 600,
                color: palette.ink,
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24">
                <path
                  d="M12 2.4 L14.95 8.38 L21.55 9.34 L16.77 14 L17.9 20.57 L12 17.46 L6.1 20.57 L7.23 14 L2.45 9.34 L9.05 8.38 Z"
                  fill={isStarred ? palette.starGold : 'none'}
                  stroke={isStarred ? '#d99b0e' : palette.ink2}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Star</span>
            </div>

            <div
              style={{
                position: 'relative',
                background: palette.cardBg,
                padding: '10px 22px',
                minWidth: 112,
                height: 50,
                overflow: 'hidden',
                fontSize: 24,
                fontWeight: 700,
                color: palette.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `translateY(${mix(0, -100, flipP)}%)`,
                  opacity: 1 - flipP,
                }}
              >
                {preLabel}
              </div>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `translateY(${mix(100, 0, flipP)}%)`,
                  opacity: flipP,
                }}
              >
                {postLabel}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Stage
      look={L}
      keyLight={{ x: 64, y: 26 }}
      fill={{ x: 18, y: 78 }}
      intensity={0.42}
      vignette={0.14}
      grain={0}
      breathe={0}
    >
      {/* 底层画布：可选实拍视频或水彩海天矢量画布 */}
      {videoUrl ? (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <OffthreadVideo
            src={videoUrl}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
          />
          <AbsoluteFill style={{ background: alpha(L.bg[1], L.dark ? 0.45 : 0.25) }} />
        </AbsoluteFill>
      ) : (
        <PainterlyBackdrop frame={frame} dark={L.dark} bg={L.bg} accent={palette.neon} />
      )}

      {/* ====================================================================
          ACT 1: 3D 官宣贴文卡 + 悬浮仓库胶囊 (0f - 42f)
          ==================================================================== */}
      {showAct1 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            perspective: 1450,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: 660,
              background: palette.cardBg,
              borderRadius: 30,
              padding: '32px 34px 26px',
              border: `1.5px solid ${palette.border}`,
              boxShadow: softShadow(38, { color: L.shadow, strength: 0.16 }),
              fontFamily: FONT.sans,
              opacity: act1In * (1 - act1Exit),
              transform: `translate3d(${mix(-26, -6, act1In)}px, ${mix(42, 0, act1In) - act1Exit * 24}px, 0) rotateY(${mix(-11, -3, act1In)}deg) rotateX(${mix(7, 2.5, act1In)}deg) rotateZ(${mix(-2.2, -0.6, act1In)}deg) scale(${mix(0.95, 1, act1In) * mix(1, 0.96, act1Exit)})`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {hasMedia ? (
                  <Img
                    src={slot1Src}
                    style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <img
                    src={BRAND_LOGO_URI}
                    alt=""
                    style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 24, fontWeight: 800, color: palette.ink }}>
                    <span>{resolvedBrandName.slice(0, 18)}</span>
                    <VerifiedBadge size={21} />
                  </div>
                  <div style={{ fontSize: 19, color: palette.ink2, fontWeight: 500 }}>
                    {hasCustomProps && kicker ? kicker : DEFAULTS.brandHandle}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 24, letterSpacing: 2, color: palette.ink3, fontWeight: 700 }}>•••</div>
            </div>

            <div
              style={{
                minHeight: 54,
                marginBottom: 18,
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              <TextReveal
                text={resolvedTitle}
                by="word"
                start={3}
                each={5}
                variant="fade"
                style={{
                  fontSize: fitAdaptiveFontSize(resolvedTitle, 38, 24, 10),
                  fontWeight: 600,
                  color: palette.ink,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.2,
                }}
              />
            </div>

            <div
              style={{
                borderRadius: 20,
                border: `1.5px solid ${palette.border}`,
                background: palette.cardBg,
                padding: '14px 16px',
                marginBottom: 18,
                opacity: 1 - ramp(frame, 28, 5, EASE.exit),
              }}
            >
              {renderStarHistoryChart(1, false, true)}
            </div>

            <div style={{ fontSize: 18, color: palette.ink2, paddingBottom: 16, borderBottom: `1px solid ${palette.border}` }}>
              {hasInjectedBullets ? bullet3 : DEFAULTS.postMeta} · <strong style={{ color: palette.ink }}>{DEFAULTS.postViews}</strong> Views
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 14,
                color: palette.ink2,
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              <span>💬 {DEFAULTS.stats.replies}</span>
              <span>↻ {DEFAULTS.stats.reposts}</span>
              <span>♡ {DEFAULTS.stats.likes}</span>
              <span>🔖 {DEFAULTS.stats.bookmarks}</span>
              <span>↗</span>
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 1020,
              top: 190,
              opacity: act1In * (1 - act1Exit),
              filter: `blur(${mix(10, 0, act1PillFocus) + act1Exit * 14}px)`,
              transform: `translate3d(${mix(65, 0, act1In) + act1Exit * 130}px, ${mix(24, 0, act1In) - act1Exit * 140}px, 0) rotateY(${mix(-10, -2, act1In)}deg) rotateZ(${mix(-3.2, -0.8, act1In)}deg)`,
            }}
          >
            {renderRepoPill(false, 0, 0, 0)}
          </div>
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 2: 曲线竞速 + 滚轮里程表 + 87f 爆发点击 (28f - 103f)
          ==================================================================== */}
      {showAct2 && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              left: mix(665, 675, chartExpand),
              top: mix(310, 118, chartExpand),
              width: mix(590, 1100, chartExpand),
              height: mix(410, 820, chartExpand),
              borderRadius: 32,
              background: palette.cardBg,
              border: `1.5px solid ${palette.border}`,
              boxShadow: softShadow(36, { color: L.shadow, strength: 0.14 }),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: ramp(frame, 28, 5, EASE.out) * (1 - ramp(frame, 82, 9, EASE.smooth)),
              filter: `blur(${chartDimBlur * 14}px)`,
              transform: `scale(${mix(0.92, 1, chartExpand) * mix(1, 0.96, chartDimBlur)})`,
            }}
          >
            {renderStarHistoryChart(liveChartProgress, frame >= 49 && frame < 85, false)}
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              width: 696,
              top: 608,
              textAlign: 'center',
              fontFamily: FONT.sans,
              fontSize: 44,
              fontWeight: 700,
              color: palette.ink,
              letterSpacing: '-0.02em',
              opacity: leftMeterIn * (1 - ramp(frame, 91, 5, EASE.exit)),
              transform: `translateY(${mix(18, 0, leftMeterIn)}px)`,
            }}
          >
            Day {currentDay}
          </div>

          {frame >= 75 && (
            <div
              style={{
                position: 'absolute',
                left: 790,
                top: 342,
                opacity: clamp01(pillReturn) * (1 - ramp(frame, 96, 5, EASE.exit)),
                transform: `translate3d(${mix(220, 0, pillReturn)}px, ${mix(-120, 0, pillReturn)}px, 0) scale(${mix(0.88, 1.32, pillReturn)})`,
                transformOrigin: 'left top',
              }}
            >
              {renderRepoPill(starred, starFlip, clickPress, burstProgress)}
            </div>
          )}

          {frame >= 76 && frame < 97 && (
            <PointerCursor
              x={mix(780, 916, cursorMove)}
              y={mix(690, 514, cursorMove)}
              scale={1 - clickPress * 0.14}
              opacity={ramp(frame, 76, 4, EASE.out) * (1 - ramp(frame, 93, 4, EASE.exit))}
            />
          )}
        </AbsoluteFill>
      )}

      {/* ====================================================================
          TRANSITION 2: 三道荧光绿笔刷横扫清屏 (96f - 116f)
          ==================================================================== */}
      {showBrush && (
        <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
          {[
            { top: -30, h: 420, color: palette.neonSoft, delay: 0, dir: 1 },
            { top: 270, h: 460, color: palette.neonBright, delay: 2, dir: -1 },
            { top: 640, h: 470, color: palette.neonSoft, delay: 3, dir: 1 },
          ].map((band, idx) => {
            const pIn = ramp(frame, BRUSH_START + band.delay, 8, EASE.swift);
            const pOut = ramp(frame, BRUSH_START + 8 + band.delay, 9, EASE.swift);
            const xOffset =
              band.dir > 0
                ? mix(-2250, 0, pIn) + mix(0, 2250, pOut)
                : mix(2250, 0, pIn) - mix(0, 2250, pOut);
            return (
              <svg
                key={idx}
                width="2200"
                height={band.h}
                viewBox="0 0 2200 400"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  left: -140,
                  top: band.top,
                  transform: `translate3d(${xOffset}px, 0, 0)`,
                }}
              >
                <path
                  d="M40 36 L240 18 L510 30 L820 12 L1190 28 L1560 14 L1890 32 L2165 20 L2185 110 L2135 190 L2195 275 L2150 374 L1840 388 L1490 368 L1110 390 L740 370 L390 388 L65 372 L18 280 L55 195 L12 115 Z"
                  fill={band.color}
                />
              </svg>
            );
          })}
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 4 背景层：162 枚贡献者圆形头像墙 (166f - 223f)
          ==================================================================== */}
      {showAvatarWall && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            opacity: wallEnter * (1 - wallShrinkToGlobe),
            transform: `scale(${mix(1.18, 1.0, wallEnter) * mix(1.0, 0.42, wallShrinkToGlobe)})`,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(18, 76px)',
              gridTemplateRows: 'repeat(9, 76px)',
              gap: 18,
              padding: 36,
            }}
          >
            {contributorAvatars.map((av) => {
              const localStart = 166 + av.dist * 9;
              const p = ramp(frame, localStart, 9, EASE.snappy);
              const isSpotlightMedia = hasMedia && (av.id === 39 || av.id === 50 || av.id === 111 || av.id === 122);
              return (
                <div
                  key={av.id}
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: palette.cardBg,
                    border: `2.5px solid ${isSpotlightMedia ? palette.neonBright : '#ffffff'}`,
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
                    transform: `scale(${mix(0.35, 1, p)})`,
                    opacity: p,
                  }}
                >
                  {isSpotlightMedia ? (
                    <Img
                      src={av.id % 2 === 0 ? slot1Src : slot2Src}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <img
                      src={av.uri}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {[
            { x: 140, y: 120, color: palette.neon, dx: 45, dy: -22 },
            { x: 1740, y: 180, color: '#0ea5e9', dx: -40, dy: 30 },
            { x: 220, y: 920, color: '#f97316', dx: 55, dy: -18 },
            { x: 1640, y: 930, color: '#ec4899', dx: -48, dy: -28 },
          ].map((c, idx) => {
            const p = ramp(frame, 168 + idx * 2, 34, EASE.smooth);
            return (
              <svg
                key={idx}
                width="34"
                height="34"
                viewBox="0 0 24 24"
                style={{
                  position: 'absolute',
                  left: c.x + c.dx * p,
                  top: c.y + c.dy * p,
                  opacity: wallEnter * (1 - wallShrinkToGlobe),
                  filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.22))',
                }}
              >
                <path d="M3 2 L3 20 L8.5 15 L12.5 22 L15.5 20.4 L11.5 13.5 L18.5 13.5 Z" fill={c.color} stroke="#ffffff" strokeWidth="1.6" />
              </svg>
            );
          })}
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 2 -> ACT 3 -> ACT 4 贯通核心：里程碑巨型数字 & 英雄海报定格
          ==================================================================== */}
      {showHero100k && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {frame >= 106 && frame < 172 && (
            <div
              style={{
                position: 'absolute',
                left: 88,
                right: 88,
                top: 64,
                opacity: heroChromeIn * (1 - heroChromeOut),
                transform: `translateY(${mix(-14, 0, heroChromeIn)}px)`,
                fontFamily: FONT.mono,
                fontSize: 22,
                fontWeight: 600,
                color: palette.ink2,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: palette.starGold, fontSize: 24 }}>★</span>
                  <span>{resolvedSubtitle}</span>
                </div>
                <span>{resolvedEyebrowRight}</span>
              </div>
              <div style={{ height: 1.5, background: palette.border }} />
            </div>
          )}

          {/* 贯通主数字 */}
          <div
            style={{
              position: 'absolute',
              left: hero100kX,
              top: hero100kY,
              opacity: hero100kOpacity,
              transform: `translate(-50%, -50%) scale(${hero100kZoomScale})`,
              transformOrigin: HERO_ZOOM_ORIGIN,
              fontFamily: FONT.display,
              fontSize: heroMetricFontSize,
              fontWeight: 900,
              letterSpacing: '-0.045em',
              color: palette.ink,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {frame < 95 && isDefaultMetric ? (
              <>
                {odometerNumeric >= 99.01 ? (
                  <>
                    <OdometerDigit value={Math.min(1, odometerNumeric - 99)} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                    <OdometerDigit value={Math.floor(odometerNumeric / 10)} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                    <OdometerDigit value={odometerNumeric} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                  </>
                ) : odometerNumeric >= 10 ? (
                  <>
                    <OdometerDigit value={Math.floor(odometerNumeric / 10)} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                    <OdometerDigit value={odometerNumeric} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                  </>
                ) : (
                  <OdometerDigit value={odometerNumeric} fontSize={heroMetricFontSize} height={heroMetricFontSize + 8} />
                )}
                <span>K</span>
              </>
            ) : frame < 95 && parsedMetric.hasNumeric ? (
              <span>
                {parsedMetric.prefix}
                {odometerNumeric.toFixed(parsedMetric.decimals)}
                {parsedMetric.suffix}
              </span>
            ) : (
              <span>{resolvedMetricRaw}</span>
            )}
          </div>

          {frame >= 105 && frame < 172 && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 632,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                opacity: 1 - heroChromeOut,
                fontFamily: FONT.sans,
                padding: '0 120px',
              }}
            >
              <TextReveal
                text={resolvedMetricLabel}
                by="word"
                start={108}
                each={4}
                variant="rise"
                style={{
                  fontSize: fitAdaptiveFontSize(resolvedMetricLabel, 52, 34, 16),
                  fontWeight: 700,
                  color: palette.ink,
                  letterSpacing: '-0.02em',
                  marginBottom: 24,
                }}
              />

              {/* 自适应主标语（2-14 字最多两行，禁止溢出） */}
              {hasCustomProps && resolvedHeroTagline ? (
                <div
                  style={{
                    position: 'relative',
                    maxWidth: 1480,
                    textAlign: 'center',
                    fontSize: fitAdaptiveFontSize(resolvedHeroTagline, 58, 36, 10),
                    fontWeight: 800,
                    color: palette.ink,
                    letterSpacing: '-0.025em',
                    lineHeight: 1.24,
                    opacity: heroTaglineIn,
                    transform: `translateY(${mix(22, 0, heroTaglineIn)}px)`,
                    paddingBottom: 14,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  <span>{resolvedHeroTagline}</span>
                  <svg
                    width="340"
                    height="24"
                    viewBox="0 0 340 24"
                    style={{
                      position: 'absolute',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      bottom: -4,
                      width: 360,
                      height: 22,
                    }}
                  >
                    <path
                      d="M6 14 Q95 7 178 13 T334 11"
                      fill="none"
                      stroke={palette.neonBright}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray="360"
                      strokeDashoffset={360 * (1 - underlineDraw)}
                    />
                  </svg>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 16,
                    fontSize: 52,
                    fontWeight: 700,
                    color: palette.ink,
                    letterSpacing: '-0.025em',
                    opacity: heroTaglineIn,
                    transform: `translateY(${mix(22, 0, heroTaglineIn)}px)`,
                  }}
                >
                  <span>{DEFAULTS.taglinePrefix}</span>
                  <span
                    style={{
                      position: 'relative',
                      color: palette.neonText,
                      fontStyle: 'italic',
                      fontWeight: 800,
                      paddingBottom: 8,
                    }}
                  >
                    {DEFAULTS.taglineHighlight}
                    <svg
                      width="340"
                      height="24"
                      viewBox="0 0 340 24"
                      style={{
                        position: 'absolute',
                        left: -6,
                        bottom: -8,
                        width: 'calc(100% + 12px)',
                        height: 22,
                      }}
                    >
                      <path
                        d="M6 14 Q95 7 178 13 T334 11"
                        fill="none"
                        stroke={palette.neonBright}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray="360"
                        strokeDashoffset={360 * (1 - underlineDraw)}
                      />
                    </svg>
                  </span>
                  <span>{DEFAULTS.taglineSuffix}</span>
                </div>
              )}

              <div
                style={{
                  marginTop: 146,
                  paddingTop: 16,
                  borderTop: `1.5px solid ${palette.border}`,
                  minWidth: 340,
                  textAlign: 'center',
                  fontFamily: FONT.mono,
                  fontSize: 22,
                  fontWeight: 600,
                  color: palette.ink2,
                  opacity: ramp(frame, 116, 8, EASE.out),
                }}
              >
                {bullet3}
              </div>
            </div>
          )}

          {frame >= 112 && frame < 168 && (
            <>
              {[
                { x: 265, y: 315, size: 22, color: palette.neonBright, phase: 0 },
                { x: 1690, y: 270, size: 18, color: palette.starGold, phase: 1.2 },
                { x: 1615, y: 785, size: 26, color: palette.neonText, phase: 2.1 },
                { x: 350, y: 760, size: 16, color: palette.neon, phase: 0.7 },
              ].map((sp, i) => {
                const twinkle = 0.65 + 0.35 * Math.cos((frame - 112) * 0.12 + sp.phase);
                return (
                  <SparkleStar
                    key={i}
                    size={sp.size}
                    color={sp.color}
                    opacity={heroChromeIn * (1 - heroChromeOut) * twinkle}
                    rotate={(frame - 112) * 1.2 + i * 22}
                    style={{ position: 'absolute', left: sp.x, top: sp.y }}
                  />
                );
              })}
            </>
          )}
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 5: 3D 斐波那契点阵球 + 荧光绿光点传送门 (212f - 264f)
          ==================================================================== */}
      {showGlobe && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              left: 960,
              top: 540,
              width: 0,
              height: 0,
              transform: `translate3d(${-heroDotProj.sx * mix(0, 5.2, dotZoomIn)}px, ${-heroDotProj.sy * mix(0, 5.2, dotZoomIn)}px, 0) scale(${mix(1, 5.2, dotZoomIn)})`,
              opacity: globeAppear * (1 - ramp(frame, 249, 5, EASE.exit)),
            }}
          >
            {projectedGlobe.map((pt) => {
              if (pt.isHero) return null;
              const depthOpacity = mix(0.2, 0.92, clamp01((pt.rz + 1) / 2));
              const dotSize = 11.5 * pt.scale;
              return (
                <div
                  key={pt.idx}
                  style={{
                    position: 'absolute',
                    left: pt.sx - dotSize / 2,
                    top: pt.sy - dotSize / 2,
                    width: dotSize,
                    height: dotSize,
                    borderRadius: '50%',
                    background: pt.color,
                    opacity: depthOpacity * (1 - ramp(frame, 242, 8, EASE.smooth)),
                  }}
                />
              );
            })}
          </div>

          {frame >= 226 && frame < 263 && (
            <div
              style={{
                position: 'absolute',
                left: 960 + heroDotProj.sx * (1 - dotZoomIn),
                top: 540 + heroDotProj.sy * (1 - dotZoomIn),
                width: mix(18, 360, dotZoomIn) * mix(1, 0.64, portraitReveal),
                height: mix(18, 360, dotZoomIn) * mix(1, 0.64, portraitReveal),
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                background: palette.neonBright,
                boxShadow: `0 0 ${mix(24, 90, dotZoomIn)}px ${alpha(palette.neonBright, 0.65)}`,
                opacity: greenDotIgnite,
                overflow: 'hidden',
                border: `${mix(0, 9, portraitReveal)}px solid ${palette.neonBright}`,
              }}
            >
              {portraitReveal > 0.01 &&
                (hasMedia ? (
                  <Img
                    src={slot2Src}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: portraitReveal,
                    }}
                  />
                ) : (
                  <img
                    src={JOSH_PORTRAIT_URI}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: portraitReveal,
                      filter: `saturate(${mix(0.4, 1.05, portraitReveal)})`,
                    }}
                  />
                ))}
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 4 & ACT 5 居中白卡（Built by 436. -> Used by millions.）
          ==================================================================== */}
      {frame >= 178 && frame < 241 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 960,
              height: 310,
              borderRadius: 30,
              background: palette.cardBg,
              border: `1.5px solid ${palette.border}`,
              boxShadow: softShadow(36, { color: L.shadow, strength: 0.16 }),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT.sans,
              opacity: clamp01(builtCardSpring) * (1 - cardExitToDot),
              transform: `scale(${mix(0.84, 1, builtCardSpring) * mix(1, 0.18, cardExitToDot)})`,
            }}
          >
            {/* 态 A：Built by 436. contributors 或 bullet0 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                padding: '0 48px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: 1 - cardTextSwap,
                filter: `blur(${cardTextSwap * 10}px)`,
                transform: `scale(${mix(1, 0.94, cardTextSwap)})`,
              }}
            >
              {hasInjectedBullets ? (
                <div
                  style={{
                    fontSize: fitAdaptiveFontSize(bullet0, 76, 42, 10),
                    fontWeight: 900,
                    letterSpacing: '-0.03em',
                    color: palette.ink,
                    lineHeight: 1.18,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {bullet0}
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 118, fontWeight: 900, letterSpacing: '-0.04em', color: palette.ink, lineHeight: 1.05 }}>
                    <span>{DEFAULTS.builtPrefix} </span>
                    <span style={{ color: palette.neonText, fontStyle: 'italic', fontVariantNumeric: 'tabular-nums' }}>
                      {displayedContributors}.
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: 14,
                      fontSize: 34,
                      fontWeight: 600,
                      color: palette.ink2,
                      opacity: ramp(frame, 185, 8, EASE.out),
                    }}
                  >
                    {DEFAULTS.contributorsLabel}
                  </div>
                </>
              )}
            </div>

            {/* 态 B：Used by millions. 或 bullet1 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                padding: '0 48px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: cardTextSwap,
                filter: `blur(${(1 - cardTextSwap) * 10}px)`,
                transform: `scale(${mix(1.06, 1, cardTextSwap)})`,
              }}
            >
              {hasInjectedBullets ? (
                <div
                  style={{
                    fontSize: fitAdaptiveFontSize(bullet1, 76, 42, 10),
                    fontWeight: 900,
                    letterSpacing: '-0.03em',
                    color: palette.neonText,
                    fontStyle: 'italic',
                    lineHeight: 1.18,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {bullet1}
                </div>
              ) : (
                <div style={{ fontSize: 96, fontWeight: 900, letterSpacing: '-0.035em', color: palette.ink }}>
                  <span>{DEFAULTS.usedPrefix} </span>
                  <span style={{ color: palette.neonText, fontStyle: 'italic' }}>
                    {DEFAULTS.usedHighlight}
                  </span>
                </div>
              )}
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ====================================================================
          ACT 6: 3D 产品展示窗口(Slot 0) + 用户好评卡(Slot 2) + 302f–335f 静止 Hold
          ==================================================================== */}
      {showAct6 && (
        <AbsoluteFill style={{ perspective: 1600, pointerEvents: 'none' }}>
          {/* 左侧 3D 透视产品应用窗 */}
          <div
            style={{
              position: 'absolute',
              left: 118,
              top: 108,
              width: 1040,
              height: 825,
              borderRadius: 24,
              background: palette.cardBg,
              overflow: 'hidden',
              border: `1.5px solid ${palette.border}`,
              boxShadow: softShadow(42, { color: L.shadow, strength: 0.22 }),
              opacity: appWindowIn,
              filter: `blur(${mix(14, 0, appWindowIn)}px)`,
              transform: `translate3d(${mix(-55, 0, appWindowIn)}px, ${mix(24, 0, appWindowIn)}px, 0) rotateY(${mix(15, 10.5, appWindowIn)}deg) rotateX(${mix(4, 2.5, appWindowIn)}deg) scale(${mix(0.94, 1.0, appWindowIn)})`,
              transformOrigin: 'left center',
              fontFamily: FONT.sans,
            }}
          >
            {/* 深色浏览器顶栏 */}
            <div
              style={{
                height: 170,
                background: 'linear-gradient(135deg, #1d1f23 0%, #2a2e34 100%)',
                padding: '22px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f57' }} />
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#febc2e' }} />
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#28c840' }} />
                  <span style={{ marginLeft: 14, fontSize: 18, fontWeight: 700, color: '#e5e7eb' }}>
                    {resolvedWindowTitle.slice(0, 24)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 13, color: '#9ca3af', fontFamily: FONT.mono }}>
                  <span>{resolvedEyebrowRight}</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <div style={{ fontSize: 13, color: '#9ca3af', fontFamily: FONT.mono, marginBottom: 4 }}>
                    COMMUNITY GALLERY
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {hasCustomProps && subtitle ? subtitle : 'Curated AI Design Workspaces'}
                  </div>
                </div>
                <div
                  style={{
                    padding: '7px 14px',
                    borderRadius: 999,
                    background: alpha(palette.neonBright, 0.16),
                    border: `1px solid ${alpha(palette.neonBright, 0.5)}`,
                    color: palette.neonBright,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {resolvedMetricRaw} {resolvedMetricLabel}
                </div>
              </div>
            </div>

            {/* 槽位 0（主图 Hero）：有素材时展示主图大图，无素材时展示 4×3 设计系统色板网格 */}
            {hasMedia ? (
              <div style={{ position: 'relative', width: '100%', height: 655, background: palette.cardBg2 }}>
                <Img
                  src={slot0Src}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 16,
                  padding: 24,
                  background: palette.cardBg2,
                  height: 655,
                }}
              >
                {APP_CARDS.map((card, idx) => {
                  const cIn = ramp(frame, 266 + stagger(idx, APP_CARDS.length, 10, EASE.out), 10, EASE.out);
                  return (
                    <div
                      key={card.title}
                      style={{
                        background: palette.cardBg,
                        borderRadius: 14,
                        padding: '16px 16px 14px',
                        border: `1px solid ${palette.border}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        opacity: cIn,
                        transform: `translateY(${mix(12, 0, cIn)}px)`,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 10, fontFamily: FONT.mono, color: palette.ink3, fontWeight: 700, marginBottom: 5 }}>
                          {card.tag}
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 800, color: palette.ink, marginBottom: 6, letterSpacing: '-0.02em' }}>
                          {card.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: palette.ink2, lineHeight: 1.35 }}>
                          {card.desc}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 5, marginTop: 12 }}>
                        {card.swatches.map((hex, sIdx) => (
                          <span
                            key={sIdx}
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 5,
                              background: hex,
                              border: '1px solid rgba(0,0,0,0.08)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PointerCursor
              x={mix(410, 520, ramp(frame, 274, 26, EASE.smooth))}
              y={mix(240, 295, ramp(frame, 274, 26, EASE.smooth))}
              scale={0.62}
              opacity={ramp(frame, 274, 8, EASE.out) * 0.85}
            />
            <Sheen progress={appSheenProgress} angle={24} color="#ffffff" width={22} strength={0.28} />
          </div>

          {/* 右侧前景：好评卡片 */}
          <div
            style={{
              position: 'absolute',
              left: 960,
              top: 486,
              width: 846,
              minHeight: 468,
              borderRadius: 30,
              background: palette.cardBg,
              border: `1.5px solid ${palette.border}`,
              boxShadow: softShadow(40, { color: L.shadow, strength: 0.2 }),
              padding: '38px 46px 42px',
              fontFamily: FONT.sans,
              opacity: clamp01(testimonialCardExpand),
              transform: `scale(${mix(0.32, 1, testimonialCardExpand)})`,
              transformOrigin: '86px 76px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 30 }}>
              <div style={{ width: 92, height: 92, flexShrink: 0, opacity: frame >= 274 ? 1 : 0 }}>
                <div
                  style={{
                    width: 92,
                    height: 92,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `4px solid ${palette.neonBright}`,
                    boxShadow: `0 0 18px ${alpha(palette.neonBright, 0.35)}`,
                  }}
                >
                  {hasMedia ? (
                    <Img src={slot2Src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <img src={JOSH_PORTRAIT_URI} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                </div>
              </div>
              <div style={{ opacity: ramp(frame, 272, 9, EASE.out) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 32, fontWeight: 800, color: palette.ink }}>
                  <span>{hasCustomProps && subtitle ? subtitle.slice(0, 16) : DEFAULTS.testimonialAuthor}</span>
                  <VerifiedBadge size={26} />
                </div>
                <div style={{ fontSize: 24, color: palette.ink2, fontWeight: 500, marginTop: 2 }}>
                  {hasCustomProps && kicker ? kicker : `${DEFAULTS.testimonialHandle} · ${DEFAULTS.testimonialDate}`}
                </div>
              </div>
            </div>

            <div
              style={{
                fontSize: fitAdaptiveFontSize(bullet2, 52, 34, 62),
                fontWeight: 500,
                color: palette.ink,
                lineHeight: 1.38,
                letterSpacing: '-0.025em',
              }}
            >
              {quoteLines.map((line, idx) => {
                const lineReveal = ramp(frame, 274 + idx * 5, 9, EASE.snappy);
                const hiProgress = idx === 0 ? hiLine1 : idx === 1 ? hiLine2 : hiLine3;
                return (
                  <div
                    key={idx}
                    style={{
                      opacity: lineReveal,
                      transform: `translateY(${mix(16, 0, lineReveal)}px)`,
                      clipPath: `inset(0 ${(1 - lineReveal) * 100}% 0 0)`,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {line.plain && <span>{line.plain}</span>}
                    <span style={{ position: 'relative', display: 'inline-block', padding: '0 4px' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          right: -4,
                          top: 6,
                          bottom: 4,
                          background: palette.neonHighlight,
                          borderRadius: 10,
                          transformOrigin: 'left center',
                          transform: `scaleX(${hiProgress})`,
                          zIndex: 0,
                        }}
                      />
                      <span style={{ position: 'relative', zIndex: 1 }}>{line.highlight}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 262f - 274f：绿环头像平滑停靠至好评卡片头像槽位 */}
          {frame >= 262 && frame < 274 && (
            <div
              style={{
                position: 'absolute',
                left: mix(960, 1052, avatarDockToCard),
                top: mix(540, 570, avatarDockToCard),
                width: mix(230, 92, avatarDockToCard),
                height: mix(230, 92, avatarDockToCard),
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                overflow: 'hidden',
                border: `${mix(8, 4, avatarDockToCard)}px solid ${palette.neonBright}`,
                boxShadow: `0 0 ${mix(48, 18, avatarDockToCard)}px ${alpha(palette.neonBright, 0.5)}`,
              }}
            >
              {hasMedia ? (
                <Img src={slot2Src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <img src={JOSH_PORTRAIT_URI} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
            </div>
          )}
        </AbsoluteFill>
      )}

      <Grain opacity={0.018} />
    </Stage>
  );
};