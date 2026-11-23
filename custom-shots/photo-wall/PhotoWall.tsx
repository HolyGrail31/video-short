// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, FONT, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { alpha, LOOKS, springAt, Stage, stagger } from '../../_fixtures/Look';

export const PHOTO_WALL_DURATION = 250;

const SLOT_COUNT = 5;
const FALLBACK_MEDIA_PATHS = [
  'images/photo-wall-0.jpg',
  'images/photo-wall-1.jpg',
  'images/photo-wall-2.jpg',
  'images/photo-wall-3.jpg',
  'images/photo-wall-4.jpg',
] as const;

type CategoryName = 'Coast' | 'Cities' | 'Mountains' | 'Night' | 'Cars';

interface WordToken {
  text: string;
  accent?: boolean;
}

interface PhotoCardItem {
  id: string;
  row: number;
  col: number;
  category: CategoryName;
  variant: number;
  slot: number;
  isHero: boolean;
}

const DEFAULT_OPENING_TOKENS: WordToken[] = [
  { text: 'Every' },
  { text: 'shot,' },
  { text: 'ready', accent: true },
  { text: 'to', accent: true },
  { text: 'use.', accent: true },
];

const DEFAULT_OVERLAY_TOKENS: WordToken[] = [
  { text: '12,000' },
  { text: 'photos' },
  { text: '&', accent: true },
  { text: 'clips', accent: true },
];

const DEFAULT_CATEGORIES: CategoryName[] = ['Coast', 'Cities', 'Mountains', 'Night', 'Cars'];
const ACTIVE_CATEGORY: CategoryName = 'Coast';

const GRID_ROWS = 7;
const GRID_COLS = 7;
const HERO_ROW = 3;
const HERO_COL = 3;
const CARD_W = 384;
const CARD_H = 216;
const CARD_GAP = 20;
const PITCH_X = CARD_W + CARD_GAP;
const PITCH_Y = CARD_H + CARD_GAP;
const TARGET_ZOOM = 5;
const WALL_TILT_DEG = -13.5;
const ROW_STAGGER = [-76, 38, -48, 0, 56, -34, 44];

const CATEGORY_MATRIX: CategoryName[][] = [
  ['Mountains', 'Coast', 'Cities', 'Night', 'Mountains', 'Coast', 'Cities'],
  ['Coast', 'Mountains', 'Coast', 'Mountains', 'Cities', 'Coast', 'Mountains'],
  ['Cities', 'Coast', 'Cars', 'Coast', 'Cities', 'Mountains', 'Coast'],
  ['Mountains', 'Coast', 'Night', 'Coast', 'Mountains', 'Coast', 'Cities'],
  ['Coast', 'Cities', 'Mountains', 'Mountains', 'Coast', 'Night', 'Coast'],
  ['Night', 'Coast', 'Cities', 'Mountains', 'Cities', 'Coast', 'Mountains'],
  ['Cities', 'Mountains', 'Coast', 'Night', 'Mountains', 'Cities', 'Coast'],
];

const hash01 = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const toSvgUri = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

const parseHexRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const blendHex = (fromHex: string, toHex: string, t: number, opacity = 1): string => {
  const [r1, g1, b1] = parseHexRgb(fromHex);
  const [r2, g2, b2] = parseHexRgb(toHex);
  const r = Math.round(mix(r1, r2, t));
  const g = Math.round(mix(g1, g2, t));
  const b = Math.round(mix(b1, b2, t));
  return opacity >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${opacity.toFixed(3)})`;
};

const hasCjk = (text: string): boolean => /[\u4e00-\u9fff]/.test(text);

const fitFontSize = (
  text: string,
  maxPx: number,
  minPx: number,
  softLen: number,
  hardLen: number,
): number => {
  const weightedLen = Array.from(text).reduce((acc, ch) => acc + (hasCjk(ch) ? 1.55 : 0.85), 0);
  if (weightedLen <= softLen) return maxPx;
  const ratio = Math.min(1, (weightedLen - softLen) / Math.max(1, hardLen - softLen));
  return Math.round(mix(maxPx, minPx, ratio));
};

const tokenizeHeadline = (text: string): WordToken[] => {
  const trimmed = text.trim();
  if (!trimmed) return DEFAULT_OPENING_TOKENS;
  const parts = /\s+/.test(trimmed)
    ? trimmed.split(/\s+/).filter(Boolean)
    : Array.from(trimmed).length <= 6
      ? Array.from(trimmed)
      : trimmed.match(/.{1,2}/g) ?? [trimmed];
  const splitIdx = Math.max(1, Math.ceil(parts.length * 0.52));
  return parts.map((part, idx) => ({
    text: part,
    accent: idx >= splitIdx,
  }));
};

const buildHeroShoreSvg = (): string =>
  toSvgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22364d"/>
          <stop offset="48%" stop-color="#486684"/>
          <stop offset="82%" stop-color="#7696b3"/>
          <stop offset="100%" stop-color="#9cb5c9"/>
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0d233a"/>
          <stop offset="55%" stop-color="#173b5c"/>
          <stop offset="100%" stop-color="#275678"/>
        </linearGradient>
        <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#607384"/>
          <stop offset="35%" stop-color="#3a4a58"/>
          <stop offset="100%" stop-color="#1d262f"/>
        </linearGradient>
        <linearGradient id="shirt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e9eff5"/>
          <stop offset="65%" stop-color="#cfd9e3"/>
          <stop offset="100%" stop-color="#aebdcb"/>
        </linearGradient>
      </defs>
      <rect width="960" height="208" fill="url(#sky)"/>
      <path d="M0 44 Q220 12 460 58 T960 36 L960 112 Q680 132 420 96 T0 124 Z" fill="#1b2d42" opacity="0.34"/>
      <path d="M0 98 Q280 76 540 114 T960 92 L960 164 Q640 148 340 166 T0 156 Z" fill="#b4cadb" opacity="0.24"/>
      <path d="M620 206 L695 190 L768 188 L835 174 L910 156 L960 144 L960 208 Z" fill="#0d1926"/>
      <path d="M510 208 L578 197 L646 202 L680 208 Z" fill="#182b3f" opacity="0.72"/>
      <rect y="206" width="960" height="162" fill="url(#sea)"/>
      <path d="M0 228 Q140 220 290 230 T580 226 T960 232 L960 242 Q760 236 520 243 T0 238 Z" fill="#6f95b5" opacity="0.22"/>
      <path d="M0 264 Q180 250 360 266 T720 260 T960 268 L960 280 Q740 272 480 282 T0 276 Z" fill="#c9deee" opacity="0.32"/>
      <path d="M0 304 Q160 288 330 308 T680 300 T960 310 L960 326 Q720 318 440 328 T0 320 Z" fill="#e2eff8" opacity="0.56"/>
      <path d="M0 338 Q190 322 390 344 T760 334 T960 346 L960 374 L0 374 Z" fill="#eaf3fa" opacity="0.76"/>
      <rect y="366" width="960" height="174" fill="url(#sand)"/>
      <path d="M0 366 Q240 352 480 372 T960 360 L960 396 Q700 412 450 394 T0 404 Z" fill="#d7e6f2" opacity="0.46"/>
      <ellipse cx="480" cy="508" rx="68" ry="11" fill="#0f1720" opacity="0.48"/>
      <g>
        <path d="M466 150 C464 134 475 124 486 126 C496 128 504 134 510 132 C504 140 500 144 497 154 C495 162 488 167 480 167 C471 167 467 160 466 150 Z" fill="#10161e"/>
        <rect x="474" y="164" width="14" height="14" rx="5" fill="#c7b2a3"/>
        <path d="M446 184 C452 174 468 171 481 171 C494 171 510 175 516 186 L530 258 C532 270 526 286 520 296 L508 294 L506 318 C490 324 471 324 454 318 L451 294 L439 296 C433 284 431 268 434 254 Z" fill="url(#shirt)"/>
        <path d="M454 198 L451 294" stroke="#99abbc" stroke-width="2" opacity="0.55"/>
        <path d="M506 198 L508 294" stroke="#99abbc" stroke-width="2" opacity="0.55"/>
        <path d="M481 176 L480 321" stroke="#b6c5d4" stroke-width="2" opacity="0.42"/>
        <path d="M455 316 L505 316 L502 412 L497 488 L484 488 L480 398 L475 488 L462 488 L458 412 Z" fill="#0f151d"/>
        <rect x="464" y="488" width="9" height="14" rx="3" fill="#bfa797"/>
        <rect x="486" y="488" width="9" height="14" rx="3" fill="#bfa797"/>
        <ellipse cx="468" cy="503" rx="8" ry="3.5" fill="#b49a89"/>
        <ellipse cx="491" cy="503" rx="8" ry="3.5" fill="#b49a89"/>
      </g>
    </svg>
  `);

const buildSceneSvg = (category: CategoryName, seed: number): string => {
  const h1 = hash01(seed * 3.17);
  const h2 = hash01(seed * 7.31);
  const h3 = hash01(seed * 13.7);

  if (category === 'Coast') {
    const mode = seed % 4;
    if (mode === 0) {
      const ripples = Array.from({ length: 18 }, (_, i) => {
        const y = 38 + i * 11 + hash01(seed + i) * 6;
        const x = 18 + hash01(seed * 2 + i) * 140;
        const w = 45 + hash01(seed * 5 + i) * 110;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="2.4" rx="1.2" fill="#d9ecff" opacity="${(0.18 + hash01(i + seed) * 0.45).toFixed(2)}"/>`;
      }).join('');
      return toSvgUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stop-color="#3c546e"/>
              <stop offset="45%" stop-color="#19334d"/>
              <stop offset="100%" stop-color="#0b1a2b"/>
            </linearGradient>
          </defs>
          <rect width="384" height="216" fill="url(#g)"/>
          <ellipse cx="${(140 + h1 * 100).toFixed(0)}" cy="86" rx="135" ry="52" fill="#89b0d1" opacity="0.22"/>
          ${ripples}
        </svg>
      `);
    }
    if (mode === 1) {
      return toSvgUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0b1d30"/>
              <stop offset="55%" stop-color="#1d4566"/>
              <stop offset="100%" stop-color="#2c5f82"/>
            </linearGradient>
          </defs>
          <rect width="384" height="216" fill="url(#g)"/>
          <path d="M0 0 L130 0 Q168 78 96 144 T48 216 L0 216 Z" fill="#172430"/>
          <path d="M126 0 Q176 74 114 148 T72 216 L106 216 Q150 154 202 82 T164 0 Z" fill="#d6e9f7" opacity="0.72"/>
          <path d="M188 0 Q238 80 176 156 T134 216 L154 216 Q198 156 254 84 T214 0 Z" fill="#eef6fc" opacity="0.48"/>
        </svg>
      `);
    }
    if (mode === 2) {
      return toSvgUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#4e79a6"/>
              <stop offset="54%" stop-color="#8bb1d1"/>
              <stop offset="100%" stop-color="#17314a"/>
            </linearGradient>
          </defs>
          <rect width="384" height="216" fill="url(#g)"/>
          <rect y="118" width="384" height="98" fill="#14324f"/>
          <path d="M220 132 Q300 126 384 152 L384 216 L160 216 Q216 172 220 132 Z" fill="#0d1b28"/>
          <circle cx="290" cy="146" r="2.2" fill="#f7c873"/>
          <circle cx="318" cy="154" r="2" fill="#f7c873"/>
          <circle cx="348" cy="164" r="2.4" fill="#f7c873"/>
          <path d="M62 216 Q76 130 68 48" stroke="#0b131c" stroke-width="6" fill="none"/>
          <path d="M68 50 Q28 38 12 64 M68 50 Q42 18 22 24 M68 50 Q106 32 126 56 M68 50 Q98 16 122 24" stroke="#0b131c" stroke-width="4" fill="none"/>
          <path d="M116 216 Q124 148 118 82" stroke="#0b131c" stroke-width="4.5" fill="none"/>
          <path d="M118 84 Q88 74 74 96 M118 84 Q146 72 162 92 M118 84 Q102 58 84 62" stroke="#0b131c" stroke-width="3.2" fill="none"/>
        </svg>
      `);
    }
    return toSvgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c9d7e3"/>
            <stop offset="56%" stop-color="#e3ebf2"/>
            <stop offset="57%" stop-color="#607b94"/>
            <stop offset="100%" stop-color="#2c445c"/>
          </linearGradient>
        </defs>
        <rect width="384" height="216" fill="url(#g)"/>
        <path d="M214 126 L214 54 L250 122 Z" fill="#f7fafc"/>
        <path d="M210 126 L210 70 L186 122 Z" fill="#dce6ef"/>
        <path d="M180 126 L256 126 L246 136 L190 136 Z" fill="#182736"/>
      </svg>
    `);
  }

  if (category === 'Cities') {
    const mode = seed % 3;
    if (mode === 0) {
      return toSvgUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
          <rect width="384" height="216" fill="#0d1e30"/>
          <polygon points="154,64 230,64 218,148 166,148" fill="#7da7cc"/>
          <polygon points="0,0 154,64 166,148 0,216" fill="#1c3c5c"/>
          <polygon points="384,0 230,64 218,148 384,216" fill="#15324e"/>
          <polygon points="0,0 384,0 230,64 154,64" fill="#234b70"/>
          <polygon points="0,216 166,148 218,148 384,216" fill="#122940"/>
          <path d="M0 36 L157 86 M0 86 L161 112 M0 144 L164 134 M384 36 L227 86 M384 86 L223 112 M384 144 L220 134" stroke="#85b5dc" stroke-width="1.5" opacity="0.45"/>
        </svg>
      `);
    }
    if (mode === 1) {
      return toSvgUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#87a1b8"/>
              <stop offset="60%" stop-color="#b4c4d1"/>
              <stop offset="100%" stop-color="#3e4952"/>
            </linearGradient>
          </defs>
          <rect width="384" height="216" fill="url(#g)"/>
          <polygon points="94,38 308,58 308,184 94,184" fill="#2b2623"/>
          <rect x="116" y="68" width="166" height="94" fill="#d4a36e" opacity="0.88"/>
          <rect x="116" y="68" width="64" height="94" fill="#70533c" opacity="0.52"/>
          <rect x="86" y="34" width="234" height="14" fill="#1a1d21"/>
          <rect x="200" y="68" width="6" height="96" fill="#1a1d21"/>
        </svg>
      `);
    }
    const towers = Array.from({ length: 14 }, (_, i) => {
      const w = 16 + Math.floor(hash01(seed + i * 2) * 20);
      const h = 42 + Math.floor(hash01(seed * 3 + i) * 96);
      const x = 10 + i * 26;
      return `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}" fill="#142333"/>
              <rect x="${x}" y="152" width="${w}" height="${Math.floor(h * 0.45)}" fill="#1d354c" opacity="0.55"/>`;
    }).join('');
    return toSvgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#39526b"/>
            <stop offset="68%" stop-color="#9cb2c4"/>
            <stop offset="70%" stop-color="#22364a"/>
            <stop offset="100%" stop-color="#0f1b28"/>
          </linearGradient>
        </defs>
        <rect width="384" height="216" fill="url(#g)"/>
        ${towers}
      </svg>
    `);
  }

  if (category === 'Mountains') {
    const peakX = Math.round(130 + h1 * 120);
    const snowTone = h2 > 0.5 ? '#d8e3ed' : '#c3d3e0';
    return toSvgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c4d3df"/>
            <stop offset="55%" stop-color="#e3ebf2"/>
            <stop offset="100%" stop-color="#4e6375"/>
          </linearGradient>
        </defs>
        <rect width="384" height="216" fill="url(#g)"/>
        <polygon points="-20,216 ${peakX - 95},76 ${peakX + 35},216" fill="#2c3e4f"/>
        <polygon points="${peakX - 95},76 ${peakX - 58},112 ${peakX - 88},122 ${peakX - 118},116" fill="${snowTone}"/>
        <polygon points="${peakX - 40},216 ${peakX + 44},46 ${peakX + 188},216" fill="#1c2a38"/>
        <polygon points="${peakX + 44},46 ${peakX + 94},114 ${peakX + 60},108 ${peakX + 40},126 ${peakX + 14},104" fill="#edf4fa"/>
        <path d="M0 156 Q120 140 240 162 T384 152 L384 216 L0 216 Z" fill="#dce7f0" opacity="0.32"/>
      </svg>
    `);
  }

  if (category === 'Night') {
    const windows = Array.from({ length: 28 }, (_, i) => {
      const x = 18 + (i % 7) * 52 + Math.floor(hash01(seed + i) * 14);
      const y = 24 + Math.floor(i / 7) * 38 + Math.floor(hash01(seed * 4 + i) * 10);
      const lit = hash01(seed * 9 + i) > 0.35;
      return lit
        ? `<rect x="${x}" y="${y}" width="18" height="7" rx="1" fill="${h3 > 0.5 ? '#66c2ff' : '#9ed4ff'}" opacity="${(0.28 + hash01(i) * 0.55).toFixed(2)}"/>`
        : '';
    }).join('');
    return toSvgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#071321"/>
            <stop offset="60%" stop-color="#0e2a45"/>
            <stop offset="100%" stop-color="#050d17"/>
          </linearGradient>
        </defs>
        <rect width="384" height="216" fill="url(#g)"/>
        <rect x="14" y="14" width="110" height="202" fill="#0c2035"/>
        <rect x="142" y="34" width="96" height="182" fill="#102b46"/>
        <rect x="256" y="18" width="114" height="198" fill="#0b1d30"/>
        ${windows}
        <rect y="176" width="384" height="40" fill="#071320" opacity="0.72"/>
      </svg>
    `);
  }

  return toSvgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 216">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09101a"/>
          <stop offset="62%" stop-color="#142336"/>
          <stop offset="100%" stop-color="#070c14"/>
        </linearGradient>
        <linearGradient id="body" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="#1b4378"/>
          <stop offset="48%" stop-color="#2c66b0"/>
          <stop offset="100%" stop-color="#0f2542"/>
        </linearGradient>
      </defs>
      <rect width="384" height="216" fill="url(#bg)"/>
      <ellipse cx="192" cy="166" rx="146" ry="18" fill="#03070d" opacity="0.88"/>
      <path d="M56 146 L74 118 Q132 78 214 78 L272 104 L326 118 Q336 132 328 148 L56 148 Z" fill="url(#body)"/>
      <path d="M126 106 Q168 82 222 86 L256 106 Z" fill="#0b1624"/>
      <path d="M84 126 Q180 112 316 124" stroke="#85beff" stroke-width="2" fill="none" opacity="0.58"/>
      <circle cx="114" cy="146" r="24" fill="#090e14" stroke="#5b7899" stroke-width="4"/>
      <circle cx="114" cy="146" r="10" fill="#2b425c"/>
      <circle cx="274" cy="146" r="24" fill="#090e14" stroke="#5b7899" stroke-width="4"/>
      <circle cx="274" cy="146" r="10" fill="#2b425c"/>
      <ellipse cx="76" cy="128" rx="14" ry="5" fill="#b8e2ff" opacity="0.92"/>
    </svg>
  `);
};

const HERO_FALLBACK_SVG = buildHeroShoreSvg();

const PHOTO_ITEMS: PhotoCardItem[] = (() => {
  const items: PhotoCardItem[] = [];
  let auxCounter = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const isHero = r === HERO_ROW && c === HERO_COL;
      const slot = isHero ? 0 : 1 + (auxCounter++ % (SLOT_COUNT - 1));
      items.push({
        id: `cell-${r}-${c}`,
        row: r,
        col: c,
        category: CATEGORY_MATRIX[r][c],
        variant: r * GRID_COLS + c + 1,
        slot,
        isHero,
      });
    }
  }
  return items;
})();

const PHOTO_FALLBACK_URIS: Record<string, string> = PHOTO_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item.isHero ? HERO_FALLBACK_SVG : buildSceneSvg(item.category, item.variant);
    return acc;
  },
  {} as Record<string, string>,
);

export const PhotoWall: React.FC = () => {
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

  void kicker;
  void videoUrl;
  void clipIndex;

  // --- 文案注入解析（所有节点均受 hasCustomProps 守卫） ---
  const customCjk = hasCustomProps && hasCjk(`${anchorTitle}${subtitle}${metricLabel}`);

  const openingTitleText = hasCustomProps
    ? anchorTitle.trim() || 'Every shot, ready to use.'
    : 'Every shot, ready to use.';
  const openingTokens = hasCustomProps
    ? tokenizeHeadline(openingTitleText)
    : DEFAULT_OPENING_TOKENS;
  const openingFontSize = hasCustomProps ? fitFontSize(openingTitleText, 78, 52, 16, 30) : 78;

  const overlayTokens: WordToken[] = (() => {
    if (!hasCustomProps) return DEFAULT_OVERLAY_TOKENS;
    const mv = metricValue.trim();
    const ml = metricLabel.trim();
    if (mv && ml) {
      return [
        { text: mv, accent: false },
        { text: ml, accent: true },
      ];
    }
    if (mv) return [{ text: mv, accent: false }];
    if (ml) return tokenizeHeadline(ml);
    const fallbackLine = subtitle.trim() || anchorTitle.trim() || '12,000 photos & clips';
    return tokenizeHeadline(fallbackLine);
  })();
  const overlayRawText = overlayTokens.map((t) => t.text).join(' ');
  const overlayFontSize = hasCustomProps ? fitFontSize(overlayRawText, 78, 48, 16, 32) : 80;

  const pillLabels: string[] = (() => {
    if (!hasCustomProps) return DEFAULT_CATEGORIES;
    if (bullets.length > 0) {
      const count = Math.min(bullets.length, 4);
      return Array.from({ length: count }, (_, i) => pickBullet(i, DEFAULT_CATEGORIES[i]));
    }
    return DEFAULT_CATEGORIES;
  })();

  const detailTagText = hasCustomProps
    ? bullets.length > 0
      ? pickBullet(0, 'Coast')
      : metricLabel.trim() || 'Coast · Photo'
    : 'Coast · Photo';

  const detailTitleText = hasCustomProps
    ? anchorTitle.trim() || 'Blue hour shore'
    : 'Blue hour shore';
  const detailTitleSize = hasCustomProps ? fitFontSize(detailTitleText, 62, 38, 12, 24) : 64;

  const specRow0Label = hasCustomProps
    ? metricLabel.trim() || (customCjk ? '核心数据' : 'Metric')
    : 'Size';
  const specRow0Value = hasCustomProps
    ? metricValue.trim() || (bullets.length > 1 ? pickBullet(1, '6000 × 4000') : '6000 × 4000')
    : '6000 × 4000';

  const specRow1Label = hasCustomProps
    ? customCjk
      ? '说明'
      : 'Summary'
    : 'License';
  const specRow1Value = hasCustomProps
    ? subtitle.trim() || (bullets.length > 2 ? pickBullet(2, 'Commercial use') : 'Commercial use')
    : 'Commercial use';

  const ctaText = hasCustomProps
    ? bullets.length > 3
      ? pickBullet(3, 'Download 4K')
      : customCjk
        ? '查看高清原图'
        : 'Download 4K'
    : 'Download 4K';

  // --- 运动骨骼驱动（严格 0..249，与骨骼表逐帧一致，零 durationInFrames） ---
  const openingExit = ramp(frame, 40, 8, EASE.smooth);
  const openingVisible = frame < 50;

  const wallEnterP = ramp(frame, 29, 24, EASE.snappy);
  const wallEnterY = mix(1280, 0, wallEnterP);
  const wallDriftP = ramp(frame, 52, 83, EASE.linear);
  const rawDriftX = mix(32, -32, wallDriftP);

  const overlayInP = ramp(frame, 67, 9, EASE.out);
  const overlayOutP = ramp(frame, 125, 9, EASE.smooth);
  const overlayOpacity = overlayInP * (1 - overlayOutP);
  const overlayScale = mix(0.96, 1, overlayInP) * mix(1, 0.96, overlayOutP);
  const overlayY = mix(16, 0, overlayInP) + mix(0, -6, overlayOutP);

  const filterActiveP = ramp(frame, 96, 12, EASE.smooth);
  const pillSpring = springAt(frame, 96, { damping: 16, stiffness: 240, mass: 0.85 });

  const heroBorderFade = 1 - ramp(frame, 135, 6, EASE.out);
  const zoomP = ramp(frame, 136, 21, EASE.swift);
  const wallAngle = mix(WALL_TILT_DEG, 0, zoomP);
  const wallScale = Math.pow(TARGET_ZOOM, zoomP);
  const activeDriftX = mix(rawDriftX, 0, zoomP);
  const heroRadiusInWall = mix(16, 0, ramp(frame, 145, 12, EASE.smooth));

  const showDetailStage = frame >= 157;
  const morphP = ramp(frame, 176, 16, EASE.swift);
  const cardShellP = ramp(frame, 179, 13, EASE.out);

  const heroBoxLeft = mix(0, 172, morphP);
  const heroBoxTop = mix(0, 162, morphP);
  const heroBoxWidth = mix(1920, 1040, morphP);
  const heroBoxHeight = mix(1080, 756, morphP);
  const heroBoxRadius = mix(0, 22, morphP);

  const metaTagP = ramp(frame, 191, 8, EASE.out);
  const metaTitleP = ramp(frame, 193, 9, EASE.out);
  const metaRow0P = ramp(frame, 197, 8, EASE.out);
  const metaRow1P = ramp(frame, 200, 7, EASE.out);
  const metaCtaInP = ramp(frame, 201, 7, EASE.snappy);
  const metaCtaFillP = ramp(frame, 203, 7, EASE.out);

  const glassBg = alpha(L.surface, L.dark ? 0.78 : 0.74);
  const glassBorder = alpha('#FFFFFF', L.dark ? 0.16 : 0.86);
  const ctaBg = blendHex(L.surface2, L.ink, metaCtaFillP);
  const ctaFg = blendHex(L.ink3, L.surface, metaCtaFillP);

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.24, y: 0.14 }}
      fill={{ x: 0.86, y: 0.88 }}
      intensity={0.32}
      vignette={0.05}
      grain={0.01}
      breathe={0}
    >
      {/* ===================== ACT 1: 开场标语层 ===================== */}
      {openingVisible && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 140px',
            opacity: 1 - openingExit,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'baseline',
              columnGap: hasCjk(openingTitleText) && !/\s+/.test(openingTitleText) ? 2 : 18,
              rowGap: 8,
              maxWidth: 1560,
              maxHeight: openingFontSize * 2.35,
              overflow: 'hidden',
              textAlign: 'center',
              fontFamily: FONT.display,
              fontSize: openingFontSize,
              fontWeight: 500,
              fontStyle: 'italic',
              letterSpacing: '-0.032em',
              lineHeight: 1.12,
            }}
          >
            {openingTokens.map((word, idx) => {
              const tokenDelay = openingTokens.length <= 5 ? idx * 3 : stagger(idx, openingTokens.length, 11);
              const p = ramp(frame, 2 + tokenDelay, 9, EASE.out);
              return (
                <span
                  key={`${word.text}-${idx}`}
                  style={{
                    display: 'inline-block',
                    color: word.accent ? L.accent : L.ink,
                    opacity: p,
                    filter: `blur(${mix(12, 0, p).toFixed(2)}px)`,
                    transform: `translateY(${mix(8, 0, p).toFixed(2)}px)`,
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* ===================== ACT 2–4: 倾斜照片墙与推镜层 ===================== */}
      {!showDetailStage && frame >= 29 && (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 960,
              top: 540,
              width: 0,
              height: 0,
              transform: `translate3d(${activeDriftX.toFixed(2)}px, ${wallEnterY.toFixed(2)}px, 0) scale(${wallScale.toFixed(5)}) rotate(${wallAngle.toFixed(3)}deg)`,
              transformOrigin: '0 0',
              willChange: 'transform',
            }}
          >
            {PHOTO_ITEMS.map((item) => {
              const isMatch = item.category === ACTIVE_CATEGORY;
              const rowParity = item.row % 2 === 0 ? 1 : -1;
              const rowParallaxX =
                item.row === HERO_ROW
                  ? 0
                  : rowParity * mix(0, 14, wallDriftP) * (1 - zoomP);

              const cx = (item.col - HERO_COL) * PITCH_X + ROW_STAGGER[item.row] + rowParallaxX;
              const cy = (item.row - HERO_ROW) * PITCH_Y;

              const cardOpacity = isMatch ? 1 : mix(1, 0.18, filterActiveP);
              const cardGrayscale = isMatch ? 0 : filterActiveP;
              const highlightStrength = isMatch
                ? item.isHero
                  ? filterActiveP * heroBorderFade
                  : filterActiveP
                : 0;

              const radius = item.isHero ? heroRadiusInWall : 16;
              const resolvedSlot = item.isHero
                ? 0
                : mediaCount > 1
                  ? 1 + ((item.slot - 1) % (mediaCount - 1))
                  : 0;
              const useInjectedImg = hasMedia && (item.isHero || mediaCount > 1);

              return (
                <div
                  key={item.id}
                  style={{
                    position: 'absolute',
                    left: cx - CARD_W / 2,
                    top: cy - CARD_H / 2,
                    width: CARD_W,
                    height: CARD_H,
                    borderRadius: radius,
                    overflow: 'hidden',
                    backgroundColor: L.surface2,
                    opacity: cardOpacity,
                    filter:
                      cardGrayscale > 0.005
                        ? `grayscale(${(cardGrayscale * 100).toFixed(1)}%) brightness(${mix(1, 1.08, cardGrayscale).toFixed(3)})`
                        : 'none',
                    boxShadow:
                      highlightStrength > 0.01
                        ? `0 0 0 ${(3.2 * highlightStrength).toFixed(2)}px ${L.accent}, 0 12px 26px ${alpha(L.accent, 0.24 * highlightStrength)}`
                        : `0 8px 20px ${alpha(L.ink, 0.08 * (1 - zoomP))}`,
                    zIndex: item.isHero ? 5 : 1,
                  }}
                >
                  {useInjectedImg ? (
                    <Img
                      src={pickImage(resolvedSlot, FALLBACK_MEDIA_PATHS[item.slot])}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <img
                      src={PHOTO_FALLBACK_URIS[item.id]}
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* ===================== ACT 3: 毛玻璃分类筛选浮窗 ===================== */}
          {overlayOpacity > 0.005 && (
            <AbsoluteFill
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  width: 1210,
                  minHeight: 376,
                  padding: '44px 64px',
                  borderRadius: 28,
                  background: glassBg,
                  backdropFilter: 'blur(26px) saturate(1.18)',
                  WebkitBackdropFilter: 'blur(26px) saturate(1.18)',
                  border: `1.5px solid ${glassBorder}`,
                  boxShadow: `${softShadow(26, { strength: 0.78 })}, inset 0 1px 0 ${alpha('#FFFFFF', L.dark ? 0.14 : 0.9)}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 34,
                  opacity: overlayOpacity,
                  filter:
                    overlayOutP > 0.01 ? `blur(${mix(0, 6, overlayOutP).toFixed(2)}px)` : 'none',
                  transform: `translateY(${overlayY.toFixed(2)}px) scale(${overlayScale.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    alignItems: 'baseline',
                    columnGap: 18,
                    rowGap: 6,
                    maxWidth: 1080,
                    maxHeight: overlayFontSize * 2.3,
                    overflow: 'hidden',
                    textAlign: 'center',
                    fontFamily: FONT.display,
                    fontSize: overlayFontSize,
                    fontWeight: 500,
                    fontStyle: 'italic',
                    letterSpacing: '-0.032em',
                    lineHeight: 1.08,
                  }}
                >
                  {overlayTokens.map((word, idx) => {
                    const tokenDelay = stagger(idx, overlayTokens.length, 8);
                    const wp = ramp(frame, 72 + tokenDelay, 8, EASE.out);
                    return (
                      <span
                        key={`${word.text}-${idx}`}
                        style={{
                          display: 'inline-block',
                          color: word.accent ? L.accent : L.ink,
                          opacity: wp,
                          filter: `blur(${mix(10, 0, wp).toFixed(2)}px)`,
                          transform: `translateY(${mix(8, 0, wp).toFixed(2)}px)`,
                        }}
                      >
                        {word.text}
                      </span>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: 18,
                    maxWidth: 1080,
                  }}
                >
                  {pillLabels.map((label, idx) => {
                    const enterDelay = stagger(idx, pillLabels.length, 10);
                    const pillIn = ramp(frame, 79 + enterDelay, 7, EASE.snappy);
                    const isSelected = idx === 0;
                    const activeT = isSelected ? filterActiveP : 0;
                    const popScale = isSelected
                      ? mix(1, 1.03, Math.sin(Math.min(pillSpring, 1) * Math.PI) * 0.45)
                      : 1;

                    return (
                      <div
                        key={`${label}-${idx}`}
                        style={{
                          padding: '13px 32px',
                          borderRadius: 999,
                          fontFamily: FONT.sans,
                          fontSize: 23,
                          fontWeight: isSelected && activeT > 0.5 ? 600 : 500,
                          letterSpacing: '-0.01em',
                          color: activeT > 0.45 ? L.onAccent : L.ink2,
                          backgroundColor: blendHex(L.surface, L.accent, activeT, mix(0.88, 1, activeT)),
                          border: `1px solid ${activeT > 0.5 ? L.accent : alpha(L.ink, 0.08)}`,
                          boxShadow:
                            activeT > 0.05
                              ? `0 10px 24px ${alpha(L.accent, 0.34 * activeT)}`
                              : `0 4px 12px ${alpha(L.ink, 0.06)}`,
                          opacity: pillIn,
                          transform: `translateY(${mix(10, 0, pillIn).toFixed(2)}px) scale(${(mix(0.92, 1, pillIn) * popScale).toFixed(4)})`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* ===================== ACT 5 & 6: 全屏收束与详情卡落定 ===================== */}
      {showDetailStage && (
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              left: 124,
              top: 114,
              width: 1672,
              height: 852,
              borderRadius: 32,
              backgroundColor: L.surface,
              border: `1px solid ${alpha(L.ink, 0.06)}`,
              boxShadow: softShadow(24, { strength: 0.72 }),
              opacity: cardShellP,
              transform: `scale(${mix(0.985, 1, cardShellP).toFixed(4)})`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 1144,
                top: 0,
                width: 472,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              {/* 分类标签 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  color: L.accent,
                  fontFamily: FONT.sans,
                  fontSize: 22,
                  fontWeight: 500,
                  letterSpacing: '-0.01em',
                  marginBottom: 16,
                  opacity: metaTagP,
                  transform: `translateY(${mix(10, 0, metaTagP).toFixed(2)}px)`,
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="4.5"
                    width="18"
                    height="15"
                    rx="2.5"
                    stroke={L.accent}
                    strokeWidth="1.9"
                  />
                  <circle cx="9" cy="10" r="1.6" fill={L.accent} />
                  <path
                    d="M5.5 17L10.5 12L14 15.2L16.4 13L19 16.5"
                    stroke={L.accent}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {detailTagText}
                </span>
              </div>

              {/* 详情主标题（自适应字号、最多两行、禁止溢出） */}
              <div
                style={{
                  fontFamily: FONT.display,
                  fontSize: detailTitleSize,
                  fontWeight: 500,
                  fontStyle: 'italic',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                  color: L.ink,
                  marginBottom: 40,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  wordBreak: 'break-word',
                  opacity: metaTitleP,
                  filter: `blur(${mix(6, 0, metaTitleP).toFixed(2)}px)`,
                  transform: `translateY(${mix(12, 0, metaTitleP).toFixed(2)}px)`,
                }}
              >
                {detailTitleText}
              </div>

              {/* 参数属性表 */}
              <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 42 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    padding: '18px 0',
                    borderBottom: `1px solid ${L.line}`,
                    fontFamily: FONT.sans,
                    fontSize: 23,
                    opacity: metaRow0P,
                    transform: `translateY(${mix(10, 0, metaRow0P).toFixed(2)}px)`,
                  }}
                >
                  <span style={{ color: L.ink3, fontWeight: 400, flexShrink: 0 }}>
                    {specRow0Label}
                  </span>
                  <span
                    style={{
                      color: L.ink,
                      fontWeight: 500,
                      letterSpacing: '-0.01em',
                      textAlign: 'right',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {specRow0Value}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    padding: '18px 0',
                    fontFamily: FONT.sans,
                    fontSize: 23,
                    opacity: metaRow1P,
                    transform: `translateY(${mix(10, 0, metaRow1P).toFixed(2)}px)`,
                  }}
                >
                  <span style={{ color: L.ink3, fontWeight: 400, flexShrink: 0 }}>
                    {specRow1Label}
                  </span>
                  <span
                    style={{
                      color: L.ink,
                      fontWeight: 500,
                      letterSpacing: '-0.01em',
                      textAlign: 'right',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {specRow1Value}
                  </span>
                </div>
              </div>

              {/* 主 CTA 按钮（浅灰显影 → 深色落定） */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 82,
                  borderRadius: 999,
                  backgroundColor: ctaBg,
                  color: ctaFg,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 12,
                  fontFamily: FONT.sans,
                  fontSize: 24,
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  overflow: 'hidden',
                  boxShadow: `0 18px 34px ${alpha(L.ink, 0.22 * metaCtaFillP)}`,
                  opacity: metaCtaInP,
                  transform: `translateY(${mix(12, 0, metaCtaInP).toFixed(2)}px) scale(${mix(0.97, 1, metaCtaInP).toFixed(4)})`,
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 4.5V15.5M12 15.5L7.5 11M12 15.5L16.5 11M5 19.5H19"
                    stroke={ctaFg}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{ctaText}</span>
              </div>
            </div>
          </div>

          {/* 丝滑变形主视觉（1920×1080 全屏 → 详情卡左侧圆角图框） */}
          <div
            style={{
              position: 'absolute',
              left: heroBoxLeft,
              top: heroBoxTop,
              width: heroBoxWidth,
              height: heroBoxHeight,
              borderRadius: heroBoxRadius,
              overflow: 'hidden',
              boxShadow:
                morphP > 0.05 ? `0 10px 28px ${alpha(L.ink, 0.1 * morphP)}` : 'none',
            }}
          >
            {hasMedia ? (
              <Img
                src={pickImage(0, FALLBACK_MEDIA_PATHS[0])}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center center',
                  display: 'block',
                }}
              />
            ) : (
              <img
                src={HERO_FALLBACK_SVG}
                alt=""
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center center',
                  display: 'block',
                }}
              />
            )}
          </div>
        </AbsoluteFill>
      )}
    </Stage>
  );
};