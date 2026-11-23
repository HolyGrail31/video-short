// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, bezier, mix, ramp, softShadow, FONT } from '../../_fixtures/Polish';
import { LOOKS, alpha, springAt, stagger, Stage, Sheen } from '../../_fixtures/Look';
import type { Look } from '../../_fixtures/Look';

// ============================================================================
// 1. 权威常量与槽位配置（严格字面量，禁止运行时计算）
// ============================================================================
export const SVG_PHOTO_WALL_DURATION = 225; // 7.50s @ 30fps（f190..f224 为 35f 完全静止呼吸段）

const STAGE_W = 1920;
const STAGE_H = 1080;

/** 槽位契约：1 主视觉(0) + 4 上下文辅图(1..4) = 5 槽（与 meta.min_images 严格一致） */
const MAX_SLOTS = 5;
/** studio/public/ 下真实存在的相对路径兜底（绝不传 data:） */
const FALLBACK_STATIC_IMAGE = 'placeholder.png';

// 6 列 x 5 行 = 30 卡作品墙硬参数
const GRID_COLS = 6;
const GRID_ROWS = 5;
const CARD_W = 292;
const CARD_H = 184;
const GAP_X = 16;
const GAP_Y = 16;
const GRID_TOTAL_W = GRID_COLS * CARD_W + (GRID_COLS - 1) * GAP_X; // 1832
const GRID_TOTAL_H = GRID_ROWS * CARD_H + (GRID_ROWS - 1) * GAP_Y; // 984
const GRID_LEFT = (STAGE_W - GRID_TOTAL_W) / 2; // 44
const GRID_TOP = (STAGE_H - GRID_TOTAL_H) / 2; // 48

// 开场主标题卡落位槽 (col=2, row=2) 与高速俯冲主视觉目标槽 (col=0, row=2)
const HERO_COL = 2;
const HERO_ROW = 2;
const DIVE_COL = 0;
const DIVE_ROW = 2;

const DEFAULT_HERO = {
  brandText: 'Claude Motion.',
  line1Prefix: 'The',
  line1Highlight: 'open-source',
  line2Text: 'alternative',
  subPrefix: 'to',
};

const DEFAULT_END = {
  leftText: 'ONE IDEA...',
  bannerText: 'MEANWHILE, IN 1962...',
  yearTop: '1962',
  yearSub: 'POP ART',
  burstText: 'CLICK!',
  wallFeatureText: 'OPEN DESIGN',
};

type CardArchetype =
  | 'retro-arch'
  | 'wire-cube'
  | 'line-chart'
  | 'dark-widget'
  | 'mascot-note'
  | 'mint-metric'
  | 'swiss-clock'
  | 'cobalt-eye'
  | 'lime-poster'
  | 'toggle-ui'
  | 'blue-split'
  | 'paper-prompt'
  | 'cutout-1952'
  | 'future-cobalt'
  | 'hero-slot'
  | 'counter-spark'
  | 'blue-card'
  | 'dark-camera'
  | 'open-design'
  | 'now-future'
  | 'star-emerald'
  | 'check-list'
  | 'minimal-dot'
  | 'big-ideas'
  | 'prism-1978'
  | 'radial-mandala'
  | 'kinetic-word'
  | 'emerald-play'
  | 'dark-quote'
  | 'stamp-collage';

interface WallCardDef {
  id: string;
  col: number;
  row: number;
  archetype: CardArchetype;
  bg: string;
  fg: string;
  accent: string;
  title: string;
  subtitle?: string;
  /** 对应 mediaUrls 槽位：0=主视觉，1..4=上下文辅图，null=纯矢量数据/动效卡片 */
  mediaSlot: number | null;
}

const WALL_CARDS: WallCardDef[] = [
  // Row 0
  { id: 'c0-0', col: 0, row: 0, archetype: 'retro-arch', bg: '#7E57C2', fg: '#FFFFFF', accent: '#FFB74D', title: '00:10', subtitle: 'SYNTH', mediaSlot: 1 },
  { id: 'c1-0', col: 1, row: 0, archetype: 'wire-cube', bg: '#101522', fg: '#E2E8F0', accent: '#3B5BFF', title: 'SIGNAL', subtitle: '3D MESH', mediaSlot: 2 },
  { id: 'c2-0', col: 2, row: 0, archetype: 'line-chart', bg: '#EEF9F4', fg: '#15201B', accent: '#34D399', title: '75K', subtitle: 'GROWTH', mediaSlot: null },
  { id: 'c3-0', col: 3, row: 0, archetype: 'dark-widget', bg: '#F7F7F5', fg: '#18181B', accent: '#EF4444', title: 'LIVE', subtitle: 'AUDIO', mediaSlot: 3 },
  { id: 'c4-0', col: 4, row: 0, archetype: 'mascot-note', bg: '#F5F6FA', fg: '#1F2937', accent: '#3B82F6', title: 'Got something', subtitle: 'to build?', mediaSlot: 4 },
  { id: 'c5-0', col: 5, row: 0, archetype: 'mint-metric', bg: '#C6F8BC', fg: '#112214', accent: '#16A34A', title: '100K', subtitle: 'CREATORS', mediaSlot: 1 },

  // Row 1
  { id: 'c0-1', col: 0, row: 1, archetype: 'swiss-clock', bg: '#DFC7A0', fg: '#1E1B18', accent: '#E04F2E', title: '12:00', subtitle: 'SWISS', mediaSlot: 2 },
  { id: 'c1-1', col: 1, row: 1, archetype: 'cobalt-eye', bg: '#0B0F1A', fg: '#FFFFFF', accent: '#2563EB', title: 'WAKE UP', subtitle: 'VISION', mediaSlot: 1 },
  { id: 'c2-1', col: 2, row: 1, archetype: 'lime-poster', bg: '#86F352', fg: '#111610', accent: '#111610', title: 'OPEN DESIGN', subtitle: 'SYSTEM', mediaSlot: null },
  { id: 'c3-1', col: 3, row: 1, archetype: 'toggle-ui', bg: '#F5F5F3', fg: '#18181B', accent: '#10B981', title: 'AUTO', subtitle: 'TOGGLE', mediaSlot: null },
  { id: 'c4-1', col: 4, row: 1, archetype: 'blue-split', bg: '#2B79FF', fg: '#FFFFFF', accent: '#FCD34D', title: 'STUDIO', subtitle: 'KIT', mediaSlot: 3 },
  { id: 'c5-1', col: 5, row: 1, archetype: 'paper-prompt', bg: '#D7C19C', fg: '#1F1B16', accent: '#EAB308', title: 'OpenDesign,', subtitle: 'what can you design?', mediaSlot: 4 },

  // Row 2（col=0 为 0 号主视觉潜入目标，col=2 为开场主标题卡落位）
  { id: 'c0-2', col: 0, row: 2, archetype: 'cutout-1952', bg: '#F8F4E8', fg: '#191919', accent: '#E83A84', title: '1952', subtitle: 'Cut-outs', mediaSlot: 0 },
  { id: 'c1-2', col: 1, row: 2, archetype: 'future-cobalt', bg: '#1544FF', fg: '#FFFFFF', accent: '#93C5FD', title: 'THE FUTURE', subtitle: '01', mediaSlot: 2 },
  { id: 'c2-2', col: 2, row: 2, archetype: 'hero-slot', bg: '#FAF9F5', fg: '#141413', accent: '#82F24A', title: 'HERO', mediaSlot: null },
  { id: 'c3-2', col: 3, row: 2, archetype: 'counter-spark', bg: '#F8F9FA', fg: '#111827', accent: '#2563EB', title: '84,292', subtitle: 'ACTIVE', mediaSlot: null },
  { id: 'c4-2', col: 4, row: 2, archetype: 'blue-card', bg: '#2C7EF8', fg: '#FFFFFF', accent: '#E0F2FE', title: 'PREVIEW', subtitle: 'NODE', mediaSlot: 3 },
  { id: 'c5-2', col: 5, row: 2, archetype: 'dark-camera', bg: '#1F2430', fg: '#F8FAFC', accent: '#60A5FA', title: 'CAPTURE', subtitle: '4K', mediaSlot: 4 },

  // Row 3
  { id: 'c0-3', col: 0, row: 3, archetype: 'open-design', bg: '#F4F1E8', fg: '#171717', accent: '#D97706', title: 'open design', subtitle: '1965', mediaSlot: 1 },
  { id: 'c1-3', col: 1, row: 3, archetype: 'now-future', bg: '#F3F4F6', fg: '#111827', accent: '#1D4ED8', title: 'NOW FUTURE', subtitle: '2026', mediaSlot: 2 },
  { id: 'c2-3', col: 2, row: 3, archetype: 'star-emerald', bg: '#0E7A26', fg: '#FFFFFF', accent: '#86EFAC', title: 'MOTION', subtitle: 'ENGINE', mediaSlot: 3 },
  { id: 'c3-3', col: 3, row: 3, archetype: 'check-list', bg: '#FFFFFF', fg: '#1F2937', accent: '#22C55E', title: 'TASKS', subtitle: 'READY', mediaSlot: 4 },
  { id: 'c4-3', col: 4, row: 3, archetype: 'minimal-dot', bg: '#F7F8FA', fg: '#111827', accent: '#111827', title: 'PULSE', subtitle: 'SYNC', mediaSlot: 1 },
  { id: 'c5-3', col: 5, row: 3, archetype: 'big-ideas', bg: '#9DBCB1', fg: '#17231F', accent: '#F59E0B', title: 'BIG IDEAS', subtitle: 'websites', mediaSlot: 2 },

  // Row 4
  { id: 'c0-4', col: 0, row: 4, archetype: 'prism-1978', bg: '#111111', fg: '#FFFFFF', accent: '#F97316', title: '1978', subtitle: 'PRISM', mediaSlot: 3 },
  { id: 'c1-4', col: 1, row: 4, archetype: 'radial-mandala', bg: '#F5F4EE', fg: '#141414', accent: '#141414', title: 'FUTURE', subtitle: 'ALREADY', mediaSlot: 4 },
  { id: 'c2-4', col: 2, row: 4, archetype: 'kinetic-word', bg: '#7CF14F', fg: '#0E140C', accent: '#111111', title: 'EASE', subtitle: 'CURVE', mediaSlot: null },
  { id: 'c3-4', col: 3, row: 4, archetype: 'emerald-play', bg: '#118B28', fg: '#FFFFFF', accent: '#BBF7D0', title: 'RENDER', subtitle: '60FPS', mediaSlot: 1 },
  { id: 'c4-4', col: 4, row: 4, archetype: 'dark-quote', bg: '#121316', fg: '#F9FAFB', accent: '#F472B6', title: 'You create.', subtitle: 'We handle.', mediaSlot: 3 },
  { id: 'c5-4', col: 5, row: 4, archetype: 'stamp-collage', bg: '#F3B6C4', fg: '#1E1B18', accent: '#FB923C', title: 'MAKE', subtitle: 'posters', mediaSlot: 4 },
];

// ============================================================================
// 2. 确定性哈希、自适应排版与内联 SVG 占位生成器（零 Math.random / 零外链）
// ============================================================================
const hash01 = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/** 2-14 字主标题自适应折行与字号计算（最多两行，严禁溢出 1920px） */
const layoutAnchorTitle = (
  raw: string
): { line1: string; line2: string; fontSize: number } => {
  const clean = raw.trim().slice(0, 18);
  if (!clean) {
    return { line1: DEFAULT_HERO.line1Highlight, line2: DEFAULT_HERO.line2Text, fontSize: 124 };
  }

  const words = clean.split(/\s+/).filter(Boolean);
  let line1 = clean;
  let line2 = '';

  if (words.length >= 2) {
    const mid = Math.ceil(words.length / 2);
    line1 = words.slice(0, mid).join(' ');
    line2 = words.slice(mid).join(' ');
  } else if (clean.length >= 6) {
    const mid = Math.ceil(clean.length / 2);
    line1 = clean.slice(0, mid);
    line2 = clean.slice(mid);
  }

  // 估算视觉宽度单位（中文按 1.0，ASCII 按 0.58）
  const visualLen = (s: string): number =>
    Array.from(s).reduce((acc, ch) => acc + (ch.charCodeAt(0) > 127 ? 1.0 : 0.58), 0);

  const maxVisual = Math.max(visualLen(line1), visualLen(line2), 1);
  const fontSize = Math.max(66, Math.min(128, Math.floor(1080 / maxVisual)));
  return { line1, line2, fontSize };
};

const toSvgDataUri = (inner: string, bg: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 292 184" width="292" height="184"><rect width="292" height="184" fill="${bg}"/>${inner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const buildCardSvgUri = (card: WallCardDef): string => {
  const { archetype, bg, fg, accent, title, subtitle } = card;
  const fSans = 'system-ui, -apple-system, sans-serif';
  const fMono = 'ui-monospace, monospace';

  switch (archetype) {
    case 'retro-arch':
      return toSvgDataUri(
        `<defs><linearGradient id="g0" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6D48B8"/><stop offset="100%" stop-color="#B06AB3"/></linearGradient></defs>` +
          `<rect width="292" height="184" fill="url(#g0)"/>` +
          `<path d="M0 132 L292 132 M0 148 L292 148 M0 166 L292 166 M146 132 L30 184 M146 132 L110 184 M146 132 L182 184 M146 132 L262 184" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>` +
          `<circle cx="146" cy="90" r="46" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>` +
          `<circle cx="146" cy="90" r="24" fill="${accent}" opacity="0.9"/>` +
          `<polygon points="140,80 158,90 140,100" fill="#FFFFFF"/>` +
          `<text x="146" y="156" text-anchor="middle" font-family="${fMono}" font-size="22" font-weight="800" fill="${fg}">${title}</text>`,
        bg
      );
    case 'wire-cube':
      return toSvgDataUri(
        `<g stroke="${accent}" stroke-width="1.4" opacity="0.58">` +
          `<rect x="92" y="34" width="108" height="108" fill="${accent}" fill-opacity="0.24"/>` +
          `<rect x="112" y="50" width="90" height="90" fill="none"/>` +
          `<line x1="92" y1="34" x2="112" y2="50"/><line x1="200" y1="34" x2="202" y2="50"/>` +
          `<line x1="92" y1="142" x2="112" y2="140"/><line x1="200" y1="142" x2="202" y2="140"/>` +
          `</g>` +
          `<text x="24" y="160" font-family="${fMono}" font-size="13" font-weight="700" fill="${fg}" opacity="0.85">${subtitle ?? ''}</text>`,
        bg
      );
    case 'line-chart':
      return toSvgDataUri(
        `<rect x="20" y="22" width="252" height="140" rx="10" fill="#FFFFFF" stroke="#D1FAE5" stroke-width="1.5"/>` +
          `<path d="M36 136 L78 122 L116 126 L158 92 L198 76 L252 46" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M36 136 L78 122 L116 126 L158 92 L198 76 L252 46 L252 146 L36 146 Z" fill="${accent}" opacity="0.16"/>` +
          `<circle cx="252" cy="46" r="5" fill="${accent}"/>`,
        bg
      );
    case 'dark-widget':
      return toSvgDataUri(
        `<rect x="66" y="42" width="160" height="96" rx="14" fill="#18181B"/>` +
          `<circle cx="88" cy="64" r="5" fill="${accent}"/><circle cx="104" cy="64" r="5" fill="#FBBF24"/><circle cx="120" cy="64" r="5" fill="#22C55E"/>` +
          `<rect x="84" y="84" width="124" height="10" rx="5" fill="#3F3F46"/>` +
          `<rect x="84" y="102" width="84" height="10" rx="5" fill="#52525B"/>` +
          `<rect x="84" y="118" width="44" height="8" rx="4" fill="${accent}"/>`,
        bg
      );
    case 'mascot-note':
      return toSvgDataUri(
        `<text x="24" y="54" font-family="${fSans}" font-size="19" font-weight="800" fill="${fg}">${title}</text>` +
          `<text x="24" y="78" font-family="${fSans}" font-size="15" font-weight="600" fill="#64748B">${subtitle ?? ''}</text>` +
          `<circle cx="216" cy="96" r="44" fill="#E2E8F0"/>` +
          `<polygon points="184,66 196,38 212,62" fill="#94A3B8"/><polygon points="248,66 236,38 220,62" fill="#94A3B8"/>` +
          `<circle cx="202" cy="90" r="6" fill="#0F172A"/><circle cx="230" cy="90" r="6" fill="#0F172A"/>` +
          `<path d="M206 110 Q216 118 226 110" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>`,
        bg
      );
    case 'mint-metric':
      return toSvgDataUri(
        `<defs><linearGradient id="gm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="100%" stop-color="#D9F99D"/></linearGradient></defs>` +
          `<rect width="292" height="184" fill="url(#gm)"/>` +
          `<path d="M0 144 Q74 118 146 138 T292 128 L292 184 L0 184 Z" fill="#16A34A" opacity="0.24"/>` +
          `<text x="26" y="78" font-family="${fSans}" font-size="44" font-weight="900" fill="${fg}">${title}</text>` +
          `<rect x="26" y="92" width="110" height="24" rx="12" fill="${fg}"/><text x="81" y="109" text-anchor="middle" font-family="${fMono}" font-size="11" font-weight="700" fill="#FFFFFF">${subtitle ?? ''}</text>`,
        bg
      );
    case 'swiss-clock':
      return toSvgDataUri(
        `<rect x="16" y="14" width="260" height="156" rx="8" fill="#EFE4CC" stroke="${fg}" stroke-width="2"/>` +
          `<circle cx="146" cy="92" r="56" fill="#FFFFFF" stroke="${fg}" stroke-width="4"/>` +
          `<circle cx="146" cy="92" r="44" fill="none" stroke="${accent}" stroke-width="8" stroke-dasharray="110 180"/>` +
          `<line x1="146" y1="92" x2="146" y2="54" stroke="${fg}" stroke-width="5" stroke-linecap="round"/>` +
          `<line x1="146" y1="92" x2="176" y2="106" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>` +
          `<circle cx="146" cy="92" r="6" fill="${fg}"/>`,
        bg
      );
    case 'cobalt-eye':
      return toSvgDataUri(
        `<path d="M36 92 Q146 18 256 92 Q146 166 36 92 Z" fill="${accent}"/>` +
          `<circle cx="146" cy="92" r="34" fill="#0B0F1A"/>` +
          `<circle cx="146" cy="92" r="14" fill="#60A5FA"/>` +
          `<circle cx="154" cy="84" r="5" fill="#FFFFFF"/>` +
          `<text x="146" y="170" text-anchor="middle" font-family="${fMono}" font-size="11" letter-spacing="3" fill="#93C5FD">${subtitle ?? ''}</text>`,
        bg
      );
    case 'lime-poster':
      return toSvgDataUri(
        `<line x1="48" y1="140" x2="244" y2="140" stroke="${fg}" stroke-width="2" opacity="0.35"/>`,
        bg
      );
    case 'toggle-ui':
      return toSvgDataUri(
        `<rect x="92" y="64" width="108" height="56" rx="28" fill="#E4E4E7" stroke="#D4D4D8" stroke-width="2"/>`,
        bg
      );
    case 'blue-split':
      return toSvgDataUri(
        `<rect x="18" y="20" width="92" height="144" rx="12" fill="#1E40AF"/>` +
          `<circle cx="64" cy="76" r="26" fill="#DBEAFE"/><circle cx="56" cy="72" r="4" fill="#1E3A8A"/><circle cx="72" cy="72" r="4" fill="#1E3A8A"/>` +
          `<rect x="122" y="20" width="152" height="66" rx="10" fill="#FFFFFF"/>` +
          `<rect x="122" y="98" width="70" height="66" rx="10" fill="${accent}"/>` +
          `<rect x="204" y="98" width="70" height="66" rx="10" fill="#93C5FD"/>`,
        bg
      );
    case 'paper-prompt':
      return toSvgDataUri(
        `<rect x="26" y="22" width="240" height="140" rx="12" fill="#FFFDF8" stroke="#A8A29E" stroke-width="1.5"/>` +
          `<rect x="44" y="42" width="90" height="14" rx="4" fill="#FEF08A"/>` +
          `<text x="44" y="54" font-family="${fSans}" font-size="14" font-weight="800" fill="${fg}">${title}</text>` +
          `<text x="44" y="84" font-family="${fSans}" font-size="18" font-weight="700" fill="${fg}">${subtitle ?? ''}</text>` +
          `<rect x="44" y="114" width="204" height="28" rx="8" fill="#F3F4F6" stroke="#D1D5DB"/>`,
        bg
      );
    case 'cutout-1952':
      return toSvgDataUri(
        `<rect x="16" y="14" width="72" height="156" fill="#E83A84"/>` +
          `<path d="M52 162 L52 34 M52 132 L28 112 M52 106 L76 86 M52 80 L30 62 M52 56 L72 42" stroke="#1E9E6E" stroke-width="7" stroke-linecap="round"/>` +
          `<circle cx="34" cy="40" r="8" fill="#FACC15"/>` +
          `<rect x="204" y="14" width="72" height="156" fill="#0F766E"/>` +
          `<path d="M240 162 L240 34 M240 128 L216 108 M240 98 L264 78 M240 68 L218 50" stroke="#F97316" stroke-width="7" stroke-linecap="round"/>` +
          `<circle cx="256" cy="40" r="8" fill="#F9A8D4"/>` +
          `<text x="146" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="800" font-style="italic" fill="#1D4ED8">${title}</text>` +
          `<text x="146" y="48" text-anchor="middle" font-family="${fSans}" font-size="10" font-weight="700" fill="#1D4ED8">${subtitle ?? ''}</text>` +
          `<path d="M114 96 A32 32 0 1 1 146 128 L114 128 Z" fill="#1D4ED8"/>` +
          `<circle cx="146" cy="96" r="20" fill="#F8F4E8"/>` +
          `<polygon points="138,88 158,96 144,100 142,110" fill="#111111"/>`,
        bg
      );
    case 'future-cobalt':
      return toSvgDataUri(
        `<text x="24" y="76" font-family="${fSans}" font-size="40" font-weight="900" letter-spacing="-1.5" fill="${fg}">THE</text>` +
          `<text x="24" y="122" font-family="${fSans}" font-size="42" font-weight="900" letter-spacing="-1.5" fill="${fg}">FUTURE</text>` +
          `<text x="256" y="42" text-anchor="end" font-family="${fMono}" font-size="14" font-weight="700" fill="${accent}">${subtitle ?? ''}</text>` +
          `<rect x="24" y="142" width="120" height="6" rx="3" fill="${accent}"/>`,
        bg
      );
    case 'counter-spark':
      return toSvgDataUri(
        `<rect x="20" y="20" width="252" height="144" rx="12" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>` +
          `<path d="M36 140 L76 130 L118 134 L162 104 L208 112 L252 82" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`,
        bg
      );
    case 'blue-card':
      return toSvgDataUri(
        `<rect x="28" y="28" width="236" height="128" rx="14" fill="#1D64DB"/>` +
          `<circle cx="146" cy="92" r="34" fill="#FFFFFF"/><circle cx="146" cy="92" r="14" fill="#1D64DB"/>` +
          `<rect x="44" y="44" width="44" height="10" rx="5" fill="${accent}" opacity="0.6"/>`,
        bg
      );
    case 'dark-camera':
      return toSvgDataUri(
        `<rect x="86" y="34" width="120" height="116" rx="18" fill="#E5E7EB"/>` +
          `<circle cx="146" cy="96" r="34" fill="#111827"/>` +
          `<circle cx="146" cy="96" r="18" fill="#3B82F6"/>` +
          `<circle cx="154" cy="88" r="5" fill="#FFFFFF"/>` +
          `<rect x="174" y="46" width="18" height="10" rx="4" fill="#EF4444"/>`,
        bg
      );
    case 'open-design':
      return toSvgDataUri(
        `<circle cx="182" cy="94" r="50" fill="#E63946"/>` +
          `<circle cx="182" cy="94" r="32" fill="#F4F1E8"/>` +
          `<polygon points="172,82 200,94 176,106" fill="#1D4ED8"/>` +
          `<text x="24" y="72" font-family="${fSans}" font-size="22" font-weight="900" fill="${fg}">open</text>` +
          `<text x="24" y="96" font-family="${fSans}" font-size="22" font-weight="900" fill="${fg}">design</text>` +
          `<text x="24" y="148" font-family="${fMono}" font-size="13" font-weight="700" fill="${accent}">${subtitle ?? ''}</text>`,
        bg
      );
    case 'now-future':
      return toSvgDataUri(
        `<rect x="18" y="54" width="192" height="58" rx="8" fill="${accent}"/>` +
          `<text x="30" y="94" font-family="${fSans}" font-size="26" font-weight="900" fill="#FFFFFF">${title}</text>` +
          `<text x="270" y="42" text-anchor="end" font-family="${fMono}" font-size="18" font-weight="900" fill="${fg}">${subtitle ?? ''}</text>` +
          `<rect x="18" y="128" width="256" height="18" rx="4" fill="#E5E7EB"/>`,
        bg
      );
    case 'star-emerald':
      return toSvgDataUri(
        `<polygon points="146,34 162,74 206,74 170,98 184,140 146,114 108,140 122,98 86,74 130,74" fill="${fg}"/>` +
          `<circle cx="44" cy="44" r="6" fill="${accent}" opacity="0.65"/>` +
          `<circle cx="248" cy="144" r="6" fill="${accent}" opacity="0.65"/>`,
        bg
      );
    case 'check-list':
      return toSvgDataUri(
        `<rect x="24" y="24" width="244" height="28" rx="6" fill="#F3F4F6"/>` +
          `<circle cx="42" cy="38" r="6" fill="${accent}"/><rect x="58" y="34" width="120" height="8" rx="4" fill="#9CA3AF"/>` +
          `<rect x="24" y="64" width="244" height="28" rx="6" fill="#F3F4F6"/>` +
          `<circle cx="42" cy="78" r="6" fill="${accent}"/><rect x="58" y="74" width="156" height="8" rx="4" fill="#9CA3AF"/>` +
          `<rect x="24" y="104" width="244" height="28" rx="6" fill="#F3F4F6"/>` +
          `<circle cx="42" cy="118" r="6" fill="#D1D5DB"/><rect x="58" y="114" width="98" height="8" rx="4" fill="#D1D5DB"/>`,
        bg
      );
    case 'minimal-dot':
      return toSvgDataUri(
        `<rect x="116" y="78" width="60" height="28" rx="14" fill="${accent}"/>` +
          `<circle cx="132" cy="92" r="6" fill="#FFFFFF"/>`,
        bg
      );
    case 'big-ideas':
      return toSvgDataUri(
        `<rect x="74" y="28" width="144" height="100" rx="10" fill="#F5E6B3" stroke="${fg}" stroke-width="2"/>` +
          `<text x="146" y="72" text-anchor="middle" font-family="${fSans}" font-size="22" font-weight="900" fill="${fg}">BIG</text>` +
          `<text x="146" y="100" text-anchor="middle" font-family="${fSans}" font-size="22" font-weight="900" fill="${fg}">IDEAS</text>` +
          `<text x="146" y="158" text-anchor="middle" font-family="${fMono}" font-size="13" font-weight="700" fill="${fg}">${subtitle ?? ''}</text>`,
        bg
      );
    case 'prism-1978':
      return toSvgDataUri(
        `<line x1="0" y1="112" x2="118" y2="92" stroke="#FFFFFF" stroke-width="4"/>` +
          `<polygon points="146,38 98,132 194,132" fill="#1F2937" stroke="#FFFFFF" stroke-width="3"/>` +
          `<line x1="176" y1="86" x2="292" y2="66" stroke="#EF4444" stroke-width="5"/>` +
          `<line x1="178" y1="92" x2="292" y2="82" stroke="#F59E0B" stroke-width="5"/>` +
          `<line x1="180" y1="98" x2="292" y2="98" stroke="#22C55E" stroke-width="5"/>` +
          `<line x1="182" y1="104" x2="292" y2="114" stroke="#3B82F6" stroke-width="5"/>` +
          `<text x="20" y="164" font-family="${fMono}" font-size="22" font-weight="900" fill="#52525B">${title}</text>`,
        bg
      );
    case 'radial-mandala':
      return toSvgDataUri(
        `<circle cx="146" cy="92" r="76" fill="none" stroke="${fg}" stroke-width="10" stroke-dasharray="18 8"/>` +
          `<circle cx="146" cy="92" r="54" fill="none" stroke="${fg}" stroke-width="8" stroke-dasharray="10 6"/>` +
          `<circle cx="146" cy="92" r="32" fill="none" stroke="${fg}" stroke-width="6" stroke-dasharray="6 4"/>` +
          `<circle cx="146" cy="92" r="14" fill="${fg}"/>`,
        bg
      );
    case 'kinetic-word':
      return toSvgDataUri(
        `<rect x="18" y="18" width="256" height="148" rx="12" fill="none" stroke="${fg}" stroke-width="2" opacity="0.22"/>`,
        bg
      );
    case 'emerald-play':
      return toSvgDataUri(
        `<circle cx="146" cy="92" r="52" fill="#15803D"/>` +
          `<polygon points="132,68 174,92 132,116" fill="#FFFFFF"/>` +
          `<circle cx="62" cy="92" r="5" fill="${accent}"/><circle cx="230" cy="92" r="5" fill="${accent}"/>`,
        bg
      );
    case 'dark-quote':
      return toSvgDataUri(
        `<text x="26" y="84" font-family="${fSans}" font-size="24" font-weight="800" fill="${fg}">${title}</text>` +
          `<text x="26" y="116" font-family="${fSans}" font-size="20" font-weight="600" fill="#9CA3AF">${subtitle ?? ''}</text>` +
          `<circle cx="232" cy="118" r="28" fill="#27272A"/>` +
          `<circle cx="224" cy="112" r="4" fill="#FFFFFF"/><circle cx="240" cy="112" r="4" fill="#FFFFFF"/>`,
        bg
      );
    case 'stamp-collage':
    default:
      return toSvgDataUri(
        `<rect x="86" y="22" width="120" height="136" rx="10" fill="#FFFDF7" stroke="#F97316" stroke-width="3" stroke-dasharray="6 4"/>` +
          `<circle cx="146" cy="78" r="26" fill="${accent}"/>` +
          `<text x="146" y="84" text-anchor="middle" font-family="${fSans}" font-size="14" font-weight="900" fill="#FFFFFF">${title}</text>` +
          `<text x="146" y="138" text-anchor="middle" font-family="${fMono}" font-size="13" font-weight="800" fill="${fg}">${subtitle ?? ''}</text>`,
        bg
      );
  }
};

const CARD_SVG_CACHE: Record<string, string> = Object.fromEntries(
  WALL_CARDS.map((card) => [card.id, buildCardSvgUri(card)])
);

// ============================================================================
// 3. 子组件：星芒图标（严格在 f180 前停转，绝不影响结尾静止段）
// ============================================================================
const SunburstIcon: React.FC<{ size: number; color: string; rotationDeg: number }> = ({
  size,
  color,
  rotationDeg,
}) => {
  const rays = 10;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{
        display: 'block',
        flexShrink: 0,
        transform: `rotate(${rotationDeg}deg)`,
      }}
    >
      {Array.from({ length: rays }).map((_, idx) => {
        const angle = (idx * 360) / rays;
        const len = idx % 2 === 0 ? 38 : 34;
        return (
          <rect
            key={idx}
            x={46}
            y={50 - len}
            width={8}
            height={len - 6}
            rx={4}
            fill={color}
            transform={`rotate(${angle} 50 50)`}
          />
        );
      })}
      <circle cx={50} cy={50} r={8.5} fill={color} />
    </svg>
  );
};

// ============================================================================
// 4. 子组件：开场主标题卡（Phase 1 弧线入场 -> Phase 2 砸落挤压 -> Phase 3 呼吸）
// ============================================================================
const HeroCardContent: React.FC<{
  frame: number;
  look: Look;
  hasCustomProps: boolean;
  anchorTitle: string;
  subtitle: string;
}> = ({ frame, look: L, hasCustomProps, anchorTitle, subtitle }) => {
  const brandText = hasCustomProps
    ? (subtitle || DEFAULT_HERO.brandText).slice(0, 22)
    : DEFAULT_HERO.brandText;
  const chars = Array.from(brandText);

  const customLayout = layoutAnchorTitle(anchorTitle);
  const showPrefix = !hasCustomProps;
  const line1Prefix = hasCustomProps ? '' : DEFAULT_HERO.line1Prefix;
  const line1Highlight = hasCustomProps ? customLayout.line1 : DEFAULT_HERO.line1Highlight;
  const line2Text = hasCustomProps ? customLayout.line2 : DEFAULT_HERO.line2Text;
  const subPrefix = hasCustomProps ? '' : DEFAULT_HERO.subPrefix;
  const titleFontSize = hasCustomProps ? customLayout.fontSize : 132;
  const brandFontSize =
    brandText.length > 14 ? 82 : brandText.length > 10 ? 96 : 108;

  // 高光条配色：保留参考原版亮绿，若外部主题为暗色则自适应 L.accent
  const highlightBg = L.dark ? L.accent : hasCustomProps ? L.accent : '#82F24A';
  const highlightInk = L.dark || hasCustomProps ? L.onAccent : L.ink;
  const sunburstColor = L.accent2 || '#D97757';

  // Phase 1: Logo 弹出 + 受限微旋（f178 后完全冻结）
  const logoPop = ramp(frame, 0, 8, EASE.overshoot);
  const logoRot = Math.min(frame, 178) * 1.15;

  // Phase 1 -> 2: 波浪归平（f14..f23）
  const waveFlatten = 1 - ramp(frame, 14, 9, EASE.smooth);

  // Phase 2: 品牌行缩至 0.54 倍下移（f27..f37）
  const brandDropP = ramp(frame, 27, 10, EASE.snappy);
  const brandScale = mix(1.0, 0.54, brandDropP);
  const brandY = mix(0, 192, brandDropP);

  // 副前缀 "to"（f34..f40）
  const toP = ramp(frame, 34, 6, EASE.out);

  // 前缀 "The" 顶部砸入（f28..f34）
  const theP = ramp(frame, 28, 6, EASE.snappy);
  const theY = mix(-220, 0, theP);
  const theScale = mix(0.9, 1.0, theP);

  // 核心高光词高速砸落 + 撞击纵横挤压（f35..f46）
  const osDropP = ramp(frame, 35, 6, EASE.snappy);
  const osSquashIn = ramp(frame, 38, 3, EASE.out);
  const osSquashOut = ramp(frame, 41, 5, EASE.overshoot);
  const osSquashAmt = Math.max(0, osSquashIn - osSquashOut);
  const osY = mix(-240, 0, osDropP) + osSquashAmt * 18;
  const osScaleY = mix(1.28, 1.0, osDropP) - osSquashAmt * 0.32;
  const osScaleX = mix(0.92, 1.0, osDropP) + osSquashAmt * 0.14;

  // 高光条左向右铺底（f41..f48）
  const hlSweepP = ramp(frame, 41, 7, EASE.snappy);

  // 第二行 2.30x 远景巨幅砸入（f42..f48）
  const altP = ramp(frame, 42, 6, EASE.snappy);
  const altScale = mix(2.3, 1.0, altP);
  const altOpacity = ramp(frame, 42, 5, EASE.out);
  const altY = mix(18, 0, altP);

  return (
    <div
      style={{
        width: STAGE_W,
        height: STAGE_H,
        backgroundColor: L.surface,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        fontFamily: FONT.display,
      }}
    >
      {/* 主标题区（最多两行、字号自适应、严格防溢出） */}
      <div
        style={{
          position: 'absolute',
          top: line2Text ? 286 : 368,
          left: 96,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: showPrefix ? 26 : 0,
            maxWidth: '100%',
            fontSize: titleFontSize,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            lineHeight: 1.06,
            color: L.ink,
          }}
        >
          {showPrefix && (
            <span
              style={{
                display: 'inline-block',
                opacity: theP,
                transform: `translateY(${theY}px) scale(${theScale})`,
                whiteSpace: 'nowrap',
              }}
            >
              {line1Prefix}
            </span>
          )}

          <span
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 28px 12px 28px',
              maxWidth: '100%',
              opacity: osDropP > 0.01 ? 1 : 0,
              transform: `translateY(${osY}px) scaleX(${osScaleX}) scaleY(${osScaleY})`,
              transformOrigin: 'center bottom',
            }}
          >
            <span
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: highlightBg,
                borderRadius: 14,
                transform: `scaleX(${hlSweepP})`,
                transformOrigin: 'left center',
                zIndex: 0,
              }}
            />
            <span
              style={{
                position: 'relative',
                zIndex: 1,
                color: hlSweepP > 0.45 ? highlightInk : L.ink,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {line1Highlight}
            </span>
          </span>
        </div>

        {line2Text && (
          <div
            style={{
              maxWidth: '100%',
              fontSize: titleFontSize,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1.04,
              color: L.ink,
              opacity: altOpacity,
              transform: `translateY(${altY}px) scale(${altScale})`,
              transformOrigin: 'center center',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {line2Text}
          </div>
        )}
      </div>

      {/* 品牌波浪锁标行 */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          maxWidth: 1720,
          transform: `translate(-50%, -50%) translateY(${brandY}px) scale(${brandScale})`,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          whiteSpace: 'nowrap',
        }}
      >
        {subPrefix && (
          <span
            style={{
              fontSize: 78,
              fontWeight: 600,
              color: L.ink2,
              letterSpacing: '-0.02em',
              opacity: toP,
              width: mix(0, 88, brandDropP),
              overflow: 'hidden',
              display: 'inline-block',
              textAlign: 'right',
              transform: `translateX(${mix(16, 0, toP)}px)`,
            }}
          >
            {subPrefix}
          </span>
        )}

        <div
          style={{
            transform: `scale(${logoPop})`,
            opacity: ramp(frame, 0, 5, EASE.out),
          }}
        >
          <SunburstIcon size={102} color={sunburstColor} rotationDeg={logoRot} />
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            fontSize: brandFontSize,
            fontWeight: 900,
            letterSpacing: '-0.035em',
            color: L.ink,
          }}
        >
          {chars.map((ch, idx) => {
            const startF = stagger(idx, chars.length, 13);
            const charP = ramp(frame, startF, 9, EASE.snappy);
            const normIdx = idx / Math.max(1, chars.length - 1);
            const waveArc =
              Math.sin((normIdx * 1.4 - ramp(frame, 0, 17, EASE.linear) * 1.2) * Math.PI) *
              28 *
              waveFlatten;
            const dropOffset = mix(-92, 0, charP);
            const rotOffset = mix(-9, 0, charP) + waveArc * 0.14;
            const displayChar = ch === ' ' ? '\u00A0' : ch;
            return (
              <span
                key={idx}
                style={{
                  display: 'inline-block',
                  opacity: charP,
                  transform: `translateY(${dropOffset + waveArc}px) rotate(${rotOffset}deg)`,
                }}
              >
                {displayChar}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. 子组件：30 卡作品墙单卡（严格区分 hasMedia 真图与内联 SVG 占位）
// ============================================================================
const LiveWallCard: React.FC<{
  card: WallCardDef;
  cardIndex: number;
  frame: number;
  revealP: number;
  look: Look;
  hasMedia: boolean;
  hasCustomProps: boolean;
  metricValue: string;
  metricLabel: string;
  wallFeatureText: string;
  pickImage: (index: number, fallbackStaticPath: string) => string;
}> = ({
  card,
  cardIndex,
  frame,
  revealP,
  look: L,
  hasMedia,
  hasCustomProps,
  metricValue,
  metricLabel,
  wallFeatureText,
  pickImage,
}) => {
  const isHeroTarget = card.mediaSlot === 0;
  const useRealPhoto = hasMedia && card.mediaSlot !== null;
  const slotIdx = card.mediaSlot !== null ? card.mediaSlot % MAX_SLOTS : 0;

  // Phase 5 内部活态演绎（f124..f170 完成后冻结）
  const liveP = ramp(frame, 124, 46, EASE.linear);
  const toggleP = ramp(frame, 134, 10, EASE.snappy);
  const counterVal = Math.round(mix(83189, 84292, ramp(frame, 126, 40, EASE.out)));
  const growthK = Math.round(mix(75, 99, liveP));
  const kineticWord = frame < 142 ? 'EASE' : frame < 156 ? 'OUT.' : 'LINEAR..';
  const kineticDark = frame >= 142 && frame < 156;
  const cobaltWord = frame < 154 ? 'THE FUTURE' : 'HERE';

  // 确定性构图微调：让复用的上下文辅图在 30 格墙中呈现自然差异
  const cropScale = isHeroTarget ? 1.0 : 1.04 + hash01(cardIndex + 31) * 0.1;
  const cropPosX = isHeroTarget ? 50 : Math.round(35 + hash01(cardIndex + 53) * 30);
  const cropPosY = isHeroTarget ? 50 : Math.round(35 + hash01(cardIndex + 71) * 30);

  return (
    <div
      style={{
        position: 'absolute',
        left: GRID_LEFT + card.col * (CARD_W + GAP_X),
        top: GRID_TOP + card.row * (CARD_H + GAP_Y),
        width: CARD_W,
        height: CARD_H,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: useRealPhoto ? L.surface : card.bg,
        border: isHeroTarget
          ? `2px solid ${alpha(L.accent, 0.72)}`
          : `1px solid ${alpha(L.line, 0.6)}`,
        boxShadow: softShadow(isHeroTarget ? 3 : 2, { color: L.shadow, strength: 0.15 }),
        opacity: revealP,
        transform: `scale(${mix(0.92, 1.0, revealP)})`,
        transformOrigin: 'center center',
      }}
    >
      {useRealPhoto ? (
        <Img
          src={pickImage(slotIdx, FALLBACK_STATIC_IMAGE)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: `${cropPosX}% ${cropPosY}%`,
            transform: `scale(${cropScale})`,
            display: 'block',
          }}
        />
      ) : (
        <img
          src={CARD_SVG_CACHE[card.id]}
          alt={card.title}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      )}

      {/* 活态数据与动效叠层（仅非照片槽显示，保持混合媒介墙质感） */}
      {!useRealPhoto && card.archetype === 'counter-spark' && (
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 34,
            right: 28,
          }}
        >
          <div
            style={{
              fontFamily: FONT.mono,
              fontSize: 12,
              fontWeight: 700,
              color: '#6B7280',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {hasCustomProps && metricLabel ? metricLabel : 'ACTIVE'}
          </div>
          <div
            style={{
              marginTop: 4,
              fontFamily: FONT.mono,
              fontSize: 28,
              fontWeight: 900,
              color: '#111827',
              letterSpacing: '-0.03em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {hasCustomProps && metricValue
              ? metricValue
              : counterVal.toLocaleString('en-US')}
          </div>
        </div>
      )}

      {!useRealPhoto && card.archetype === 'line-chart' && (
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 34,
          }}
        >
          <div
            style={{
              fontFamily: FONT.sans,
              fontSize: 13,
              fontWeight: 700,
              color: '#6B7280',
            }}
          >
            {hasCustomProps && metricLabel ? metricLabel : 'GROWTH'}
          </div>
          <div
            style={{
              marginTop: 2,
              fontFamily: FONT.display,
              fontSize: 30,
              fontWeight: 900,
              color: '#0F172A',
            }}
          >
            {hasCustomProps && metricValue ? metricValue : `${growthK}K`}
          </div>
        </div>
      )}

      {!useRealPhoto && card.archetype === 'lime-poster' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '0 22px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontFamily: FONT.display,
            color: '#111610',
          }}
        >
          <div
            style={{
              fontSize: wallFeatureText.length > 8 ? 28 : 34,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {wallFeatureText}
          </div>
          <div
            style={{
              marginTop: 18,
              fontFamily: FONT.mono,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.2em',
            }}
          >
            {hasCustomProps && metricValue ? metricValue : 'SYSTEM'}
          </div>
        </div>
      )}

      {!useRealPhoto && card.archetype === 'toggle-ui' && (
        <div
          style={{
            position: 'absolute',
            left: 92,
            top: 64,
            width: 108,
            height: 56,
            borderRadius: 28,
            backgroundColor: toggleP > 0.5 ? '#10B981' : '#E4E4E7',
            padding: 6,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              transform: `translateX(${mix(0, 52, toggleP)}px)`,
              boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
            }}
          />
        </div>
      )}

      {!useRealPhoto && card.archetype === 'kinetic-word' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: kineticDark ? '#141414' : '#7CF14F',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT.display,
            fontSize: kineticWord.length > 5 ? 40 : 52,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: kineticDark ? '#FFFFFF' : '#111610',
          }}
        >
          {kineticWord}
        </div>
      )}

      {!useRealPhoto && card.archetype === 'future-cobalt' && frame >= 154 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#1544FF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT.display,
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: '#FFFFFF',
          }}
        >
          {cobaltWord}
        </div>
      )}

      {!useRealPhoto && card.archetype === 'star-emerald' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: '50%',
              border: '2px dashed rgba(255,255,255,0.28)',
              transform: `rotate(${liveP * 75}deg)`,
            }}
          />
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. 子组件：Phase 6~7 闪电劈屏 + 波普风海报终卡（f190 起 100% 静止锁死）
// ============================================================================
const PopArtEndCard: React.FC<{
  frame: number;
  look: Look;
  hasCustomProps: boolean;
  hasMedia: boolean;
  kicker: string;
  metricValue: string;
  metricLabel: string;
  leftText: string;
  bannerText: string;
  burstText: string;
  pickImage: (index: number, fallbackStaticPath: string) => string;
}> = ({
  frame,
  look: L,
  hasCustomProps,
  hasMedia,
  kicker,
  metricValue,
  metricLabel,
  leftText,
  bannerText,
  burstText,
  pickImage,
}) => {
  const revealP = ramp(frame, 180, 5, EASE.snappy);
  if (revealP <= 0.001) return null;

  // f188..f190 强制平滑归位锁死，确保 f190..f224（35f）绝对零运动
  const lockP = ramp(frame, 188, 2, EASE.linear);
  const cardSettle = mix(1.04, 1.0, ramp(frame, 180, 6, EASE.snappy));

  const rawBadgeSpring = springAt(frame, 181, { damping: 15, stiffness: 260, mass: 0.75 });
  const badgeScale = mix(mix(0.84, 1.0, rawBadgeSpring), 1.0, lockP);

  const rawBurstSpring = springAt(frame, 183, { damping: 13, stiffness: 280, mass: 0.75 });
  const burstScale = mix(mix(0.55, 1.0, rawBurstSpring), 1.0, lockP);

  // 三点指示器在 f182..f189 完成步进并在 f190 前定格
  const activeDot = frame < 185 ? 0 : frame < 188 ? 1 : 2;

  // 锯齿闪电仅在 f179..f184 划过
  const boltP = ramp(frame, 179, 5, EASE.linear);
  const boltFlash = boltP > 0 && boltP < 1 ? Math.sin(boltP * Math.PI) : 0;

  // 终卡配色跟随 look（浅色保持高饱和波普风，暗色自适应 L 表面与文字）
  const frameBg = L.surface;
  const ink = L.ink;
  const accentRed = hasCustomProps ? L.accent : '#F24423';
  const accentBlue = hasCustomProps ? L.accent2 : '#4396F5';
  const accentYellow = L.dark ? alpha(L.accent, 0.28) : '#FCD42B';
  const panelCream = L.surface2;
  const bannerInk = L.dark ? L.ink : '#141414';

  const stampTop = hasCustomProps && metricValue ? metricValue : DEFAULT_END.yearTop;
  const stampSub = hasCustomProps && metricLabel ? metricLabel : DEFAULT_END.yearSub;
  const stampFontSize = stampTop.length > 5 ? 64 : 92;

  return (
    <AbsoluteFill
      style={{
        zIndex: 50,
        opacity: ramp(frame, 180, 3, EASE.out),
        transform: `scale(${cardSettle})`,
        backgroundColor: frameBg,
      }}
    >
      <svg
        width={STAGE_W}
        height={STAGE_H}
        viewBox="0 0 1920 1080"
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <pattern id="popDotsYellow" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill={accentYellow} />
            <circle cx="9" cy="9" r="3.4" fill={alpha(ink, 0.14)} />
          </pattern>
          <pattern id="popDotsCream" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill={panelCream} />
            <circle cx="9" cy="9" r="3.2" fill={alpha(ink, 0.1)} />
          </pattern>
          <pattern id="popDotsGray" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill={L.bg[1]} />
            <circle cx="9" cy="9" r="3.1" fill={alpha(ink, 0.12)} />
          </pattern>
          <clipPath id="popCenterPanelClip">
            <rect x="412" y="34" width="1096" height="1012" />
          </clipPath>
        </defs>

        {/* 全局画框底 */}
        <rect width="1920" height="1080" fill={frameBg} />

        {/* 左列上格 */}
        <rect
          x="30"
          y="34"
          width="354"
          height="492"
          fill="url(#popDotsYellow)"
          stroke={ink}
          strokeWidth="8"
        />
        <text
          x="207"
          y="296"
          textAnchor="middle"
          fontFamily={FONT.display}
          fontSize={leftText.length > 10 ? 32 : 42}
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="-0.03em"
          fill={bannerInk}
        >
          {leftText.slice(0, 14)}
        </text>

        {/* 左列下格（含非语义 kicker 装饰角标） */}
        <rect
          x="30"
          y="554"
          width="354"
          height="492"
          fill="url(#popDotsCream)"
          stroke={ink}
          strokeWidth="8"
        />
        {hasCustomProps && kicker && (
          <text
            x="56"
            y="1014"
            fontFamily={FONT.mono}
            fontSize="16"
            fontWeight="700"
            letterSpacing="0.08em"
            fill={L.ink3}
          >
            {kicker.slice(0, 26)}
          </text>
        )}

        {/* 右列上格：三点节奏指示器 */}
        <rect
          x="1536"
          y="34"
          width="354"
          height="472"
          fill="url(#popDotsGray)"
          stroke={ink}
          strokeWidth="8"
        />
        {[0, 1, 2].map((dotIdx) => (
          <circle
            key={dotIdx}
            cx={1645 + dotIdx * 68}
            cy={270}
            r={18}
            fill={
              dotIdx === activeDot
                ? ink
                : dotIdx < activeDot
                ? alpha(ink, 0.55)
                : alpha(ink, 0.2)
            }
          />
        ))}

        {/* 右列下格 */}
        <rect
          x="1536"
          y="534"
          width="354"
          height="512"
          fill={accentYellow}
          stroke={ink}
          strokeWidth="8"
        />
        <rect
          x="1554"
          y="552"
          width="318"
          height="476"
          fill="none"
          stroke={frameBg}
          strokeWidth="4"
          opacity="0.7"
        />

        {/* 中央大主格：放射速度线 + 主视觉 */}
        <g clipPath="url(#popCenterPanelClip)">
          <rect x="412" y="34" width="1096" height="1012" fill={frameBg} />
          {Array.from({ length: 28 }).map((_, rayIdx) => {
            const a1 = ((rayIdx * 360) / 28) * (Math.PI / 180);
            const a2 = (((rayIdx + 0.5) * 360) / 28) * (Math.PI / 180);
            const r = 920;
            const cx = 960;
            const cy = 540;
            const x1 = cx + Math.cos(a1) * r;
            const y1 = cy + Math.sin(a1) * r;
            const x2 = cx + Math.cos(a2) * r;
            const y2 = cy + Math.sin(a2) * r;
            return (
              <polygon
                key={rayIdx}
                points={`${cx},${cy} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
                fill={accentBlue}
                opacity={L.dark ? '0.28' : '0.84'}
              />
            );
          })}

          <circle
            cx="960"
            cy="540"
            r="365"
            fill={L.dark ? L.surface2 : '#FEF6B8'}
            opacity="0.92"
          />

          {/* 无真实图片时渲染原版波普红橙指针徽标 */}
          {!hasMedia && (
            <g
              transform={`translate(960 540) scale(${badgeScale}) translate(-960 -540)`}
            >
              <path
                d="M 696 540 A 264 264 0 1 1 960 804 L 740 804 Q 696 804 696 760 Z"
                fill={accentRed}
                stroke={ink}
                strokeWidth="8"
                strokeLinejoin="round"
              />
              <circle
                cx="960"
                cy="540"
                r="192"
                fill={frameBg}
                stroke={ink}
                strokeWidth="7"
              />
              <polygon
                points="864,462 1082,538 972,576 938,672"
                fill={ink}
                stroke={ink}
                strokeWidth="12"
                strokeLinejoin="round"
              />
              <polygon points="888,484 1044,538 960,564 934,634" fill={frameBg} />
            </g>
          )}
        </g>

        {/* 中央大主格粗黑边框 */}
        <rect
          x="412"
          y="34"
          width="1096"
          height="1012"
          fill="none"
          stroke={ink}
          strokeWidth="8"
        />
      </svg>

      {/* 有真实图片时：将 0 号主图无缝嵌于中央波普画框中（完成 0 号槽潜入的 Match-Cut） */}
      {hasMedia && (
        <div
          style={{
            position: 'absolute',
            left: 560,
            top: 230,
            width: 800,
            height: 600,
            borderRadius: 28,
            overflow: 'hidden',
            border: `8px solid ${ink}`,
            boxShadow: `14px 14px 0px ${ink}`,
            backgroundColor: L.surface,
            transform: `scale(${badgeScale})`,
            transformOrigin: 'center center',
          }}
        >
          <Img
            src={pickImage(0, FALLBACK_STATIC_IMAGE)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      )}

      {/* 顶部旁白栏、右上角指标标牌、右下角爆炸贴纸（置于中央画幅之上，确保可读） */}
      <svg
        width={STAGE_W}
        height={STAGE_H}
        viewBox="0 0 1920 1080"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      >
        {/* 左上旁白栏 */}
        <rect
          x="442"
          y="62"
          width="520"
          height="92"
          fill={accentYellow}
          stroke={ink}
          strokeWidth="6"
        />
        <text
          x="468"
          y="122"
          fontFamily={FONT.display}
          fontSize={bannerText.length > 16 ? 28 : 34}
          fontWeight="900"
          fontStyle="italic"
          fill={bannerInk}
        >
          {bannerText.slice(0, 24)}
        </text>

        {/* 右上指标/年份大标 */}
        <text
          x="1478"
          y="128"
          textAnchor="end"
          fontFamily={FONT.display}
          fontSize={stampFontSize}
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="-0.04em"
          fill={ink}
          stroke={frameBg}
          strokeWidth="6"
          paintOrder="stroke"
        >
          {stampTop.slice(0, 10)}
        </text>
        <text
          x="1474"
          y="174"
          textAnchor="end"
          fontFamily={FONT.display}
          fontSize="34"
          fontWeight="900"
          fontStyle="italic"
          fill={ink}
          stroke={frameBg}
          strokeWidth="5"
          paintOrder="stroke"
        >
          {stampSub.slice(0, 14)}
        </text>

        {/* 右下漫画爆炸贴纸 */}
        <g
          transform={`translate(1290 830) scale(${burstScale}) rotate(-8) translate(-1290 -830)`}
          opacity={ramp(frame, 183, 4, EASE.out)}
        >
          <polygon
            points="1290,692 1344,742 1428,708 1418,776 1492,796 1434,848 1480,916 1396,904 1372,970 1308,918 1244,966 1230,900 1144,922 1180,854 1110,814 1184,784 1168,718 1248,748"
            fill={accentYellow}
            stroke={ink}
            strokeWidth="8"
            strokeLinejoin="round"
          />
          <text
            x="1296"
            y="862"
            textAnchor="middle"
            fontFamily={FONT.display}
            fontSize={burstText.length > 6 ? 54 : 78}
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="-0.03em"
            fill={accentRed}
            stroke={ink}
            strokeWidth="4"
            paintOrder="stroke"
          >
            {burstText.slice(0, 10)}
          </text>
        </g>
      </svg>

      {/* 切屏瞬间划过的漫画锯齿闪电（f179..f184） */}
      {boltFlash > 0.02 && (
        <svg
          width={STAGE_W}
          height={STAGE_H}
          viewBox="0 0 1920 1080"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: boltFlash,
          }}
        >
          <polyline
            points="220,0 740,360 640,470 1160,720 1080,840 1560,1080"
            fill="none"
            stroke="#141414"
            strokeWidth="52"
            strokeLinejoin="miter"
          />
          <polyline
            points="220,0 740,360 640,470 1160,720 1080,840 1560,1080"
            fill="none"
            stroke="#FACC15"
            strokeWidth="28"
            strokeLinejoin="miter"
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// 7. 主镜头组件（具名导出、无 props、无 default export）
// ============================================================================
export const SvgPhotoWall: React.FC = () => {
  const frame = useCurrentFrame();

  const {
    look: L,
    hasCustomProps,
    hasMedia,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    videoUrl,
    pickImage,
    pickBullet,
  } = useShotAdapter(LOOKS.paper);

  // 文案注入（严格遵守 hasCustomProps 分支 + bullets <= 4 条）
  const leftText = hasCustomProps
    ? pickBullet(0, DEFAULT_END.leftText)
    : DEFAULT_END.leftText;
  const bannerText = hasCustomProps
    ? pickBullet(1, DEFAULT_END.bannerText)
    : DEFAULT_END.bannerText;
  const burstText = hasCustomProps
    ? pickBullet(2, DEFAULT_END.burstText)
    : DEFAULT_END.burstText;
  const wallFeatureText = hasCustomProps
    ? pickBullet(3, DEFAULT_END.wallFeatureText)
    : DEFAULT_END.wallFeatureText;

  // ---- Phase 4: 开场主卡两段式缩拢入槽 (col=2, row=2) ----
  const heroRectX = GRID_LEFT + HERO_COL * (CARD_W + GAP_X);
  const heroRectY = GRID_TOP + HERO_ROW * (CARD_H + GAP_Y);

  const pullA = ramp(frame, 82, 14, EASE.smooth);
  const midW = STAGE_W * 0.78;
  const midH = STAGE_H * 0.78;
  const midX = (STAGE_W - midW) / 2;
  const midY = (STAGE_H - midH) / 2;

  const pullB = ramp(frame, 96, 18, bezier(0.22, 1, 0.36, 1));

  const heroBoxX = pullB > 0 ? mix(midX, heroRectX, pullB) : mix(0, midX, pullA);
  const heroBoxY = pullB > 0 ? mix(midY, heroRectY, pullB) : mix(0, midY, pullA);
  const heroBoxW = pullB > 0 ? mix(midW, CARD_W, pullB) : mix(STAGE_W, midW, pullA);
  const heroBoxH = pullB > 0 ? mix(midH, CARD_H, pullB) : mix(STAGE_H, midH, pullA);
  const heroRadius = pullB > 0 ? mix(22, 12, pullB) : mix(0, 22, pullA);
  const heroInnerScale = heroBoxW / STAGE_W;
  const heroShadowStrength = pullB > 0 ? mix(0.24, 0.14, pullB) : mix(0, 0.24, pullA);

  // ---- Phase 5 & 6: 30 卡墙 3D 倾斜与高速俯冲潜入 (col=0, row=2) ----
  const tiltIn = ramp(frame, 122, 18, EASE.smooth);
  const tiltDrift = ramp(frame, 140, 30, EASE.linear);
  const tiltUnwind = ramp(frame, 170, 10, EASE.smooth);
  const tiltWeight = Math.max(0, tiltIn - tiltUnwind);

  const rotateX = mix(0, 9.0 + tiltDrift * 1.2, tiltWeight);
  const rotateY = mix(0, -10.5 - tiltDrift * 1.6, tiltWeight);
  const rotateZ = mix(0, -5.0 - tiltDrift * 0.8, tiltWeight);

  const diveCx = GRID_LEFT + DIVE_COL * (CARD_W + GAP_X) + CARD_W / 2;
  const diveCy = GRID_TOP + DIVE_ROW * (CARD_H + GAP_Y) + CARD_H / 2;
  const diveCenterP = ramp(frame, 170, 9, EASE.snappy);
  const diveZoomP = ramp(frame, 170, 11, bezier(0.65, 0, 0.35, 1));

  const baseWallScale = 1.0 + tiltIn * 0.05 + tiltDrift * 0.04;
  const wallScale = mix(baseWallScale, 6.55, diveZoomP);
  const wallTx = mix(0, STAGE_W / 2 - diveCx, diveCenterP);
  const wallTy = mix(0, STAGE_H / 2 - diveCy, diveCenterP);

  const wallSheenP = ramp(frame, 130, 26, EASE.smooth);

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.28, y: 0.16 }}
      fill={{ x: 0.82, y: 0.86 }}
      intensity={0.2}
      vignette={0.08}
      grain={0.015}
      breathe={0}
    >
      {/* 可选底层实拍视频支持 */}
      {videoUrl && (
        <AbsoluteFill style={{ opacity: 0.22 }}>
          <OffthreadVideo
            src={videoUrl}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      )}

      {/* 整面 6x5 作品墙 3D 摄像机容器 */}
      <AbsoluteFill
        style={{
          backgroundColor: videoUrl ? alpha(L.bg[1], 0.84) : L.bg[1],
          overflow: 'hidden',
          perspective: 1800,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '960px 540px',
            transform: `scale(${wallScale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) translate3d(${wallTx}px, ${wallTy}px, 0)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* 29 张环绕卡：f95 起以 (HERO_COL, HERO_ROW) 为圆心径向浮现 */}
          {frame >= 94 &&
            WALL_CARDS.filter((c) => c.archetype !== 'hero-slot').map((card, idx) => {
              const dist = Math.hypot(card.col - HERO_COL, card.row - HERO_ROW);
              const jitter = hash01(idx + 17) * 2.2;
              const startF = 95 + (dist / 3.65) * 9 + jitter;
              const revealP = ramp(frame, startF, 10, EASE.out);
              return (
                <LiveWallCard
                  key={card.id}
                  card={card}
                  cardIndex={idx}
                  frame={frame}
                  revealP={revealP}
                  look={L}
                  hasMedia={hasMedia}
                  hasCustomProps={hasCustomProps}
                  metricValue={metricValue}
                  metricLabel={metricLabel}
                  wallFeatureText={wallFeatureText}
                  pickImage={pickImage}
                />
              );
            })}

          {/* 开场主标题卡：f0..f82 全屏 -> f82..f114 无缝收拢嵌入 (2, 2) */}
          <div
            style={{
              position: 'absolute',
              left: heroBoxX,
              top: heroBoxY,
              width: heroBoxW,
              height: heroBoxH,
              borderRadius: heroRadius,
              overflow: 'hidden',
              backgroundColor: L.surface,
              border:
                pullA > 0.05
                  ? `1px solid ${alpha(L.line, mix(0, 0.55, pullA))}`
                  : 'none',
              boxShadow:
                heroShadowStrength > 0.01
                  ? softShadow(pullB > 0.8 ? 2 : 5, {
                      color: L.shadow,
                      strength: heroShadowStrength,
                    })
                  : 'none',
              zIndex: pullB < 0.98 ? 30 : 2,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: '50%',
                width: STAGE_W,
                height: STAGE_H,
                transform: `translateY(-50%) scale(${heroInnerScale})`,
                transformOrigin: 'left center',
              }}
            >
              <HeroCardContent
                frame={frame}
                look={L}
                hasCustomProps={hasCustomProps}
                anchorTitle={anchorTitle}
                subtitle={subtitle}
              />
            </div>
          </div>

          {/* Phase 5 倾斜巡礼斜向扫光 */}
          {frame >= 130 && frame <= 160 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                zIndex: 35,
              }}
            >
              <Sheen progress={wallSheenP} angle={-22} strength={0.12} width={0.28} />
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* Phase 6~7 漫画锯齿闪电切屏 + 波普风主视觉终卡 */}
      <PopArtEndCard
        frame={frame}
        look={L}
        hasCustomProps={hasCustomProps}
        hasMedia={hasMedia}
        kicker={kicker}
        metricValue={metricValue}
        metricLabel={metricLabel}
        leftText={leftText}
        bannerText={bannerText}
        burstText={burstText}
        pickImage={pickImage}
      />
    </Stage>
  );
};