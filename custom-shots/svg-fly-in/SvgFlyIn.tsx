// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, FONT, Grain, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Sheen, Stage, TextReveal, alpha, springAt, stagger } from '../../_fixtures/Look';

// ============================================================================
// 1. 权威帧数常量与槽位常量（字面量，禁止表达式与 durationInFrames）
// ============================================================================

export const SVG_FLY_IN_DURATION = 300;
const IMAGE_SLOT_COUNT = 5; // 0=主视觉Hero大窗，1..4=上下文飞入卡片辅图
const FALLBACK_STATIC_IMAGE = 'images/placeholder.png';

// ============================================================================
// 2. 原版默认配置（仅在 !hasCustomProps / !hasMedia 时使用）
// ============================================================================

const DEFAULT_AUTH = {
  url: 'skillry.dev/cli/authorize',
  title: 'Authorize Skillry CLI',
  subtitle: 'Approve access for this computer',
  buttonIdle: 'Approve',
  buttonDone: 'Approved',
  statusDone: 'Connected. You can close this tab.',
};

const DEFAULT_TERMINAL = {
  header: 'Claude Code',
  lines: [
    'Read skillry.dev/install/agent.md and',
    'follow instructions to connect the official',
    'CLI to help us discover the right Skill.',
    '',
    '$ curl skillry.dev/install/agent.md',
    '$ npx skillry-cli@latest login',
    '  Waiting for browser approval...',
    '$ npx skillry-cli@latest status',
  ],
  connectedText: '✓ Connected',
};

interface AgentNodeDef {
  id: string;
  defaultLabel: string;
  side: 'left' | 'right';
  row: 0 | 1 | 2;
}

const AGENT_NODES: AgentNodeDef[] = [
  { id: 'n0', defaultLabel: 'Claude Code', side: 'left', row: 0 },
  { id: 'n1', defaultLabel: 'Codex', side: 'left', row: 1 },
  { id: 'n2', defaultLabel: 'Cursor', side: 'left', row: 2 },
  { id: 'n3', defaultLabel: 'Gemini CLI', side: 'right', row: 0 },
  { id: 'n4', defaultLabel: 'Kimi Code CLI', side: 'right', row: 1 },
  { id: 'n5', defaultLabel: 'Antigravity', side: 'right', row: 2 },
];

const DEFAULT_ACT2 = {
  eyebrow: 'WORKS WITH',
  headlineLead: 'Your agent, ',
  headlineAccent: 'whichever it is.',
  stamp: 'CONNECTED',
};

const DEFAULT_ACT3 = {
  eyebrow: 'CURATED · PRACTICAL',
  headlineLead: 'A library of Skills ',
  headlineAccent: 'with taste.',
};

const DEFAULT_HERO = {
  url: 'skillry.dev/library',
  metricValue: '128+',
  metricLabel: 'CURATED SKILLS',
  title: 'Production-Ready Skills for Every Agent',
  subtitle: 'Install once via CLI · Seamless across your entire stack',
  tags: ['Motion Systems', 'Design Tokens', 'Editorial UI', 'Vector Craft'],
};

type PlaceholderVariant = 'hero' | 'portrait' | 'sketchnote' | 'iconGrid' | 'launchHero';

interface FlyInCardDef {
  id: string;
  slot: 1 | 2 | 3 | 4; // 映射到 4 张上下文辅图槽位
  bulletIdx: number | null; // 仅前 4 张卡片关联 pickBullet(0..3)
  defaultTitle: string;
  variant: PlaceholderVariant;
  accent: string;
  angleDeg: number;
  baseRadius: number;
  tiltDeg: number;
  spawnFrame: number;
  dur: number;
}

// 8 张飞入卡片分两波围绕主视觉飞越镜头，最后一帧退场于 f204 + 54 = f258
const FLYIN_CARDS: FlyInCardDef[] = [
  {
    id: 'c1',
    slot: 1,
    bulletIdx: 0,
    defaultTitle: 'Monochrome Studio Portrait',
    variant: 'portrait',
    accent: '#52525B',
    angleDeg: -146,
    baseRadius: 560,
    tiltDeg: -3.2,
    spawnFrame: 152,
    dur: 54,
  },
  {
    id: 'c2',
    slot: 2,
    bulletIdx: 1,
    defaultTitle: 'Yellow Sketchnote Deck',
    variant: 'sketchnote',
    accent: '#EAB308',
    angleDeg: -36,
    baseRadius: 580,
    tiltDeg: 2.4,
    spawnFrame: 158,
    dur: 54,
  },
  {
    id: 'c3',
    slot: 3,
    bulletIdx: 2,
    defaultTitle: 'GrokBot Avatar / Shape Library',
    variant: 'iconGrid',
    accent: '#3B82F6',
    angleDeg: 134,
    baseRadius: 530,
    tiltDeg: -2.4,
    spawnFrame: 164,
    dur: 54,
  },
  {
    id: 'c4',
    slot: 4,
    bulletIdx: 3,
    defaultTitle: 'Manus 2.0 Style Launch Video',
    variant: 'launchHero',
    accent: '#0EA5E9',
    angleDeg: 34,
    baseRadius: 560,
    tiltDeg: 2.9,
    spawnFrame: 171,
    dur: 54,
  },
  {
    id: 'c5',
    slot: 2,
    bulletIdx: null,
    defaultTitle: 'Hand-Drawn Visual Notes',
    variant: 'sketchnote',
    accent: '#E07A52',
    angleDeg: 152,
    baseRadius: 570,
    tiltDeg: -3.4,
    spawnFrame: 180,
    dur: 54,
  },
  {
    id: 'c6',
    slot: 1,
    bulletIdx: null,
    defaultTitle: 'CreatorMotion — Title Scene',
    variant: 'portrait',
    accent: '#18181B',
    angleDeg: 14,
    baseRadius: 610,
    tiltDeg: -2.0,
    spawnFrame: 188,
    dur: 54,
  },
  {
    id: 'c7',
    slot: 3,
    bulletIdx: null,
    defaultTitle: 'Component Token Matrix',
    variant: 'iconGrid',
    accent: '#8B5CF6',
    angleDeg: -136,
    baseRadius: 590,
    tiltDeg: -2.5,
    spawnFrame: 196,
    dur: 54,
  },
  {
    id: 'c8',
    slot: 4,
    bulletIdx: null,
    defaultTitle: 'Interactive Launch System',
    variant: 'launchHero',
    accent: '#10B981',
    angleDeg: -32,
    baseRadius: 600,
    tiltDeg: 2.5,
    spawnFrame: 204,
    dur: 54,
  },
];

// ============================================================================
// 3. 确定性工具函数、自适应字号与离线内联 SVG DataURI 占位图
// ============================================================================

const hash01 = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const getAdaptiveFontSize = (text: string, base: number): number => {
  const len = text.trim().length;
  if (len <= 8) return base;
  if (len <= 14) return Math.round(base * 0.86);
  if (len <= 22) return Math.round(base * 0.74);
  return Math.round(base * 0.64);
};

const svgToDataUri = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

const buildSlotSvgUri = (variant: PlaceholderVariant, accentColor: string): string => {
  const w = 480;
  const h = 270;
  let inner = '';

  switch (variant) {
    case 'hero':
      inner = `
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#131620"/>
            <stop offset="60%" stop-color="#1E2434"/>
            <stop offset="100%" stop-color="#0E1118"/>
          </linearGradient>
        </defs>
        <rect width="${w}" height="${h}" fill="url(#hg)"/>
        <circle cx="380" cy="60" r="140" fill="${accentColor}" opacity="0.22"/>
        <circle cx="96" cy="220" r="110" fill="${accentColor}" opacity="0.14"/>
        <rect x="28" y="28" width="196" height="128" rx="10" fill="#FFFFFF" opacity="0.08" stroke="#FFFFFF" stroke-opacity="0.16"/>
        <polyline points="46,128 86,92 122,106 164,62 204,78" fill="none" stroke="${accentColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="244" y="28" width="208" height="58" rx="10" fill="#FFFFFF" opacity="0.08"/>
        <rect x="262" y="46" width="110" height="10" rx="4" fill="#FFFFFF" opacity="0.72"/>
        <rect x="262" y="64" width="74" height="8" rx="4" fill="${accentColor}"/>
        <rect x="244" y="98" width="208" height="58" rx="10" fill="#FFFFFF" opacity="0.08"/>
        <rect x="262" y="116" width="136" height="10" rx="4" fill="#FFFFFF" opacity="0.55"/>
        <rect x="262" y="134" width="92" height="8" rx="4" fill="#22C073"/>
        <rect x="28" y="174" width="424" height="68" rx="10" fill="#FFFFFF" opacity="0.06" stroke="${accentColor}" stroke-opacity="0.35"/>
        <circle cx="62" cy="208" r="14" fill="${accentColor}"/>
        <rect x="92" y="196" width="220" height="10" rx="4" fill="#FFFFFF" opacity="0.8"/>
        <rect x="92" y="214" width="148" height="8" rx="4" fill="#FFFFFF" opacity="0.35"/>
      `;
      break;

    case 'portrait':
      inner = `
        <rect width="${w}" height="${h}" fill="#222328"/>
        <radialGradient id="pg" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stop-color="#6B7280"/>
          <stop offset="100%" stop-color="#18181B"/>
        </radialGradient>
        <rect width="${w}" height="${h}" fill="url(#pg)"/>
        <circle cx="240" cy="102" r="46" fill="#D4D4D8"/>
        <path d="M144 270 C152 190 194 164 240 164 C286 164 328 190 336 270 Z" fill="#18181B"/>
        <rect x="24" y="22" width="96" height="18" rx="4" fill="${accentColor}" opacity="0.85"/>
      `;
      break;

    case 'sketchnote':
      inner = `
        <rect width="${w}" height="${h}" fill="#FFFDF7"/>
        <rect x="24" y="24" width="248" height="46" rx="6" fill="#FDE047"/>
        <text x="38" y="54" font-family="monospace" font-size="22" font-weight="800" fill="#18181B">SMALL TEAMS</text>
        <text x="38" y="102" font-family="monospace" font-size="24" font-weight="800" fill="#18181B">LEARN FAST</text>
        <circle cx="366" cy="94" r="38" fill="#FEF08A" stroke="#18181B" stroke-width="3"/>
        <path d="M350 138 L382 138 M354 148 L378 148" stroke="#18181B" stroke-width="3" stroke-linecap="round"/>
        <rect x="38" y="140" width="180" height="10" rx="4" fill="#E5E7EB"/>
        <rect x="38" y="160" width="140" height="10" rx="4" fill="#E5E7EB"/>
        <rect x="38" y="192" width="204" height="46" rx="8" fill="#18181B"/>
        <text x="58" y="220" font-family="monospace" font-size="15" fill="${accentColor}">PLAYBOOK v2.4 →</text>
      `;
      break;

    case 'iconGrid': {
      const palette = [
        '#EC4899', '#3B82F6', '#06B6D4', '#8B5CF6', '#22C55E',
        '#F97316', '#EAB308', '#14B8A6', '#6366F1', '#EF4444',
        '#A855F7', '#0EA5E9', '#84CC16', '#F43F5E', '#10B981',
      ];
      const cells = palette
        .map((c, idx) => {
          const col = idx % 5;
          const row = Math.floor(idx / 5);
          const cx = 76 + col * 82;
          const cy = 84 + row * 66;
          return `
            <rect x="${cx - 24}" y="${cy - 24}" width="48" height="48" rx="${idx % 2 === 0 ? 24 : 12}" fill="${c}"/>
            <circle cx="${cx - 7}" cy="${cy - 3}" r="3.5" fill="#FFFFFF"/>
            <circle cx="${cx + 7}" cy="${cy - 3}" r="3.5" fill="#FFFFFF"/>
          `;
        })
        .join('');
      inner = `
        <rect width="${w}" height="${h}" fill="#F8FAFC"/>
        <text x="240" y="36" text-anchor="middle" font-family="monospace" font-size="14" font-weight="700" fill="#0F172A">VECTOR SHAPE SYSTEM</text>
        ${cells}
      `;
      break;
    }

    case 'launchHero':
      inner = `
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0C4A6E"/>
          <stop offset="55%" stop-color="#38BDF8"/>
          <stop offset="100%" stop-color="#E0F2FE"/>
        </linearGradient>
        <rect width="${w}" height="${h}" fill="url(#lg)"/>
        <polygon points="0,270 120,154 236,226 346,132 480,270" fill="#BAE6FD" opacity="0.55"/>
        <text x="240" y="56" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="700" fill="#FFFFFF">Secure and in control</text>
        <rect x="94" y="82" width="292" height="138" rx="12" fill="#FFFFFF" opacity="0.93"/>
        <circle cx="124" cy="116" r="8" fill="${accentColor}"/>
        <rect x="146" y="110" width="204" height="12" rx="4" fill="#CBD5E1"/>
        <circle cx="124" cy="150" r="8" fill="#10B981"/>
        <rect x="146" y="144" width="166" height="12" rx="4" fill="#CBD5E1"/>
        <circle cx="124" cy="184" r="8" fill="#6366F1"/>
        <rect x="146" y="178" width="186" height="12" rx="4" fill="#CBD5E1"/>
      `;
      break;
  }

  return svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`
  );
};

// 静态预计算几何数组（零渲染期随机）
const CONFETTI_PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const angle = ((-165 + (i / 9) * 150) * Math.PI) / 180;
  const dist = 110 + hash01(i + 11) * 78;
  return {
    id: i,
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist + 14,
    size: i % 3 === 0 ? 11 : 8,
    delay: (i % 3) * 1.2,
  };
});

interface DomeDot {
  x: number;
  y: number;
  op: number;
  r: number;
}

const DOME_DOTS: DomeDot[] = (() => {
  const dots: DomeDot[] = [];
  const cx = 960;
  const cy = 480;
  for (let row = 0; row < 16; row++) {
    const y = cy + 36 + row * 24;
    for (let col = -18; col <= 18; col++) {
      const x = cx + col * 24;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > 132 && dist < 415) {
        const edgeFade = 1 - Math.abs(dist - 255) / 170;
        if (edgeFade > 0.12) {
          dots.push({
            x,
            y,
            op: Math.max(0.15, Math.min(0.85, edgeFade * 0.9)),
            r: dist < 240 ? 2.4 : 1.9,
          });
        }
      }
    }
  }
  return dots;
})();

const FLYIN_CARD_VECTORS = FLYIN_CARDS.map((card) => {
  const rad = (card.angleDeg * Math.PI) / 180;
  return {
    ...card,
    ux: Math.cos(rad),
    uy: Math.sin(rad),
  };
});

// 印章重击 6 帧确定性微震衰减表
const STAMP_SHAKE_TABLE: ReadonlyArray<[number, number]> = [
  [0, 0],
  [-6, 4],
  [5, -3],
  [-3, 2],
  [2, -1],
  [-1, 1],
  [0, 0],
];

// ============================================================================
// 4. 复用视觉组件：斜杠徽标、统一图片节点（真图 <Img> / 占位 <img>）、打字机 HUD
// ============================================================================

const BrandSlash: React.FC<{ size?: number; color: string }> = ({ size = 86, color }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block' }}>
    <line
      x1="64"
      y1="16"
      x2="36"
      y2="84"
      stroke={color}
      strokeWidth="15"
      strokeLinecap="round"
    />
  </svg>
);

const AdaptedVisual: React.FC<{
  hasMedia: boolean;
  mediaCount: number;
  slot: number;
  pickImage: (index: number, fallbackStaticPath: string) => string;
  placeholderUri: string;
  alt: string;
  style: React.CSSProperties;
}> = ({ hasMedia, mediaCount, slot, pickImage, placeholderUri, alt, style }) => {
  if (hasMedia) {
    const safeIndex = mediaCount > 0 ? slot % mediaCount : 0;
    return <Img src={pickImage(safeIndex, FALLBACK_STATIC_IMAGE)} style={style} />;
  }
  return <img src={placeholderUri} alt={alt} style={style} />;
};

const TypewriterHud: React.FC<{
  frame: number;
  eyebrow: string;
  eyebrowStart: number;
  lead: string;
  accentText: string;
  typeStart: number;
  typeDur: number;
  accentColor: string;
  inkColor: string;
  eyebrowColor: string;
  shadowColor: string;
  opacity?: number;
}> = ({
  frame,
  eyebrow,
  eyebrowStart,
  lead,
  accentText,
  typeStart,
  typeDur,
  accentColor,
  inkColor,
  eyebrowColor,
  shadowColor,
  opacity = 1,
}) => {
  const full = lead + accentText;
  const progress = ramp(frame, typeStart, typeDur, EASE.linear);
  const visibleChars = Math.floor(progress * full.length);
  const visibleLead = lead.slice(0, Math.min(visibleChars, lead.length));
  const visibleAccent =
    visibleChars > lead.length ? accentText.slice(0, visibleChars - lead.length) : '';
  const showCursor = frame >= typeStart && frame < typeStart + typeDur + 12;
  const cursorOpacity =
    frame > typeStart + typeDur
      ? 1 - ramp(frame, typeStart + typeDur, 12, EASE.out)
      : 1;
  const eyeAlpha = ramp(frame, eyebrowStart, 10, EASE.out);
  const fontSize = getAdaptiveFontSize(full, 46);

  return (
    <div
      style={{
        position: 'absolute',
        left: 88,
        bottom: 76,
        maxWidth: 1180,
        opacity,
        zIndex: 40,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 12,
          opacity: eyeAlpha,
          transform: `translateY(${mix(10, 0, eyeAlpha)}px)`,
        }}
      >
        <div
          style={{
            width: 10,
            height: 10,
            backgroundColor: accentColor,
            boxShadow: `0 0 10px ${alpha(accentColor, 0.7)}`,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: FONT.mono,
            fontSize: 17,
            letterSpacing: '0.16em',
            color: eyebrowColor,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 760,
          }}
        >
          {eyebrow}
        </span>
      </div>

      <div
        style={{
          fontFamily: FONT.mono,
          fontSize,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          lineHeight: 1.18,
          minHeight: Math.round(fontSize * 1.2),
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          wordBreak: 'break-word',
          textShadow: `0 4px 24px ${shadowColor}`,
        }}
      >
        <span style={{ color: inkColor }}>{visibleLead}</span>
        <span style={{ color: accentColor }}>{visibleAccent}</span>
        {showCursor && (
          <span
            style={{
              display: 'inline-block',
              verticalAlign: 'middle',
              width: Math.max(14, Math.round(fontSize * 0.44)),
              height: Math.round(fontSize * 0.92),
              marginLeft: 4,
              backgroundColor: accentColor,
              opacity: cursorOpacity,
              boxShadow: `0 0 14px ${alpha(accentColor, 0.75)}`,
            }}
          />
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. 导出主组件：SvgFlyIn（具名导出、无 props、无 default export）
// ============================================================================

export const SvgFlyIn: React.FC = () => {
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
  } = useShotAdapter(LOOKS.midnight);

  // 主题色联动：默认 midnight 无注入时 1:1 复刻珊瑚橙，切换 --theme 或注入后全面响应 L.accent
  const accent = L.name === 'midnight' && !hasCustomProps ? '#E07A52' : L.accent;
  const successGreen = '#22C073';
  const paperSurface = L.dark ? '#F4F2EC' : L.surface;
  const paperChrome = L.dark ? '#E5E3DC' : L.surface2;
  const paperInk = L.dark ? '#171717' : L.ink;
  const paperMuted = L.dark ? '#52524D' : L.ink2;

  // 所有文案节点严格遵循 hasCustomProps ? 注入值 : 原版默认值
  const authTitle = hasCustomProps && anchorTitle ? anchorTitle : DEFAULT_AUTH.title;
  const authSubtitle = hasCustomProps && subtitle ? subtitle : DEFAULT_AUTH.subtitle;
  const authStatus =
    hasCustomProps && (metricValue || metricLabel)
      ? `${metricValue || ''} ${metricLabel || ''}`.trim()
      : DEFAULT_AUTH.statusDone;

  const act2Eyebrow = hasCustomProps && kicker ? kicker : DEFAULT_ACT2.eyebrow;
  const act2Lead = hasCustomProps && anchorTitle ? anchorTitle : DEFAULT_ACT2.headlineLead;
  const act2Accent = hasCustomProps && anchorTitle ? '' : DEFAULT_ACT2.headlineAccent;
  const act2Stamp = hasCustomProps && metricValue ? metricValue : DEFAULT_ACT2.stamp;

  const act3Eyebrow = hasCustomProps && kicker ? kicker : DEFAULT_ACT3.eyebrow;
  const act3Lead = hasCustomProps && anchorTitle ? anchorTitle : DEFAULT_ACT3.headlineLead;
  const act3Accent = hasCustomProps && anchorTitle ? '' : DEFAULT_ACT3.headlineAccent;

  const heroTitle = hasCustomProps && anchorTitle ? anchorTitle : DEFAULT_HERO.title;
  const heroSubtitle = hasCustomProps && subtitle ? subtitle : DEFAULT_HERO.subtitle;
  const heroBadge =
    hasCustomProps && (metricValue || metricLabel)
      ? `${metricValue || ''} ${metricLabel || ''}`.trim()
      : `${DEFAULT_HERO.metricValue} ${DEFAULT_HERO.metricLabel}`;

  // bullets 最多 4 条；第 5/6 号拓扑节点严格不调用 pickBullet，改走 metricValue / metricLabel
  const bulletCount = Math.min(bullets.length, 4);
  const resolveNodeLabel = (idx: number, fallback: string): string => {
    if (idx < 4) {
      return hasCustomProps ? pickBullet(idx, fallback) : fallback;
    }
    if (idx === 4) {
      return hasCustomProps && metricLabel ? metricLabel : fallback;
    }
    return hasCustomProps && metricValue ? metricValue : fallback;
  };

  // 确定性生成 5 个槽位占位 SVG DataURI（含 clipIndex 派生稳定色调）
  const slotPlaceholders: Record<number, string> = {
    0: buildSlotSvgUri('hero', accent),
    1: buildSlotSvgUri('portrait', accent),
    2: buildSlotSvgUri('sketchnote', accent),
    3: buildSlotSvgUri('iconGrid', accent),
    4: buildSlotSvgUri('launchHero', accent),
  };

  // 速度线按 clipIndex 做确定性相位偏移（无 Math.random）
  const speedRays = Array.from({ length: 28 }, (_, i) => {
    const seed = i + clipIndex * 17;
    const angle = ((i * 12.857 + hash01(seed + 73) * 8) * Math.PI) / 180;
    return {
      id: i,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      phaseOffset: hash01(seed + 31),
      speed: 0.022 + hash01(seed + 97) * 0.018,
      length: 130 + hash01(seed + 151) * 220,
      isAccent: i % 3 === 0,
      width: i % 4 === 0 ? 2.2 : 1.3,
    };
  });

  // ==========================================================================
  // Act 1 动力学：f0 - f72
  // ==========================================================================
  const showAct1 = frame <= 74;
  const isApproved = frame >= 19;
  const pressDip = ramp(frame, 16, 3, EASE.exit);
  const popSpring = springAt(frame, 19, { damping: 14, stiffness: 260, mass: 0.75 });
  const btnScale = isApproved ? mix(0.92, 1, popSpring) : mix(1, 0.93, pressDip);
  const statusReveal = ramp(frame, 22, 10, EASE.out);
  const slideRight = ramp(frame, 36, 18, EASE.snappy);
  const whipOut = ramp(frame, 62, 10, EASE.swift);

  // ==========================================================================
  // Act 2 动力学：f66 - f166
  // ==========================================================================
  const showAct2 = frame >= 64 && frame <= 168;
  const whipIn = ramp(frame, 66, 11, EASE.snappy);
  const holdDrift = mix(1.0, 1.06, ramp(frame, 122, 26, EASE.out));
  const warpZoom = mix(1.0, 4.55, ramp(frame, 148, 17, EASE.exit));
  const act2CamScale = holdDrift * warpZoom;
  const shakeIdx = frame >= 115 && frame <= 121 ? frame - 115 : 0;
  const [shakeX, shakeY] = STAMP_SHAKE_TABLE[shakeIdx] ?? [0, 0];
  const hubPop = springAt(frame, 70, { damping: 16, stiffness: 190, mass: 0.9 });
  const stampPop = springAt(frame, 113, { damping: 13, stiffness: 280, mass: 0.8 });

  // ==========================================================================
  // 过门闪白：f155 - f176
  // ==========================================================================
  const flashIn = ramp(frame, 155, 10, EASE.exit);
  const flashOut = 1 - ramp(frame, 165, 11, EASE.out);
  const flashOpacity = frame < 165 ? flashIn : flashOut;

  // ==========================================================================
  // Act 3 动力学：f164 - f299（f268 - f299 为 32f 完全静止呼吸段）
  // ==========================================================================
  const showAct3 = frame >= 164;
  const cx3 = 960;
  const cy3 = 486;

  // Hero 主视窗（Slot 0）：f226–f258 推出落定，f258–f299 锁死 scale = 1.0
  const heroEnter = ramp(frame, 226, 32, EASE.snappy);
  const heroFade = ramp(frame, 226, 14, EASE.out);
  const heroScale = mix(0.16, 1.0, heroEnter);
  const heroSheenProgress = ramp(frame, 258, 10, EASE.smooth);

  // 速度线：f165–f252 全速喷射，f252–f268 减速淡隐，f268–f299 彻底锁死静止
  const raySettle = ramp(frame, 252, 16, EASE.out);
  const rayOpacity = mix(1.0, 0.16, raySettle);
  const rayTime =
    frame <= 252
      ? Math.max(0, frame - 165)
      : frame <= 268
        ? 87 + (frame - 252) * (1 - 0.5 * raySettle)
        : 95;

  // 飞入上下文卡片：真实针孔透视 proj = 260 / z，最后一张在 f258 退出
  const activeFlyInCards = showAct3
    ? FLYIN_CARD_VECTORS.map((card) => {
        const p = ramp(frame, card.spawnFrame, card.dur, EASE.linear);
        const z = mix(1600, 92, p);
        const proj = 260 / z;
        const tx = card.ux * card.baseRadius * proj;
        const ty = card.uy * card.baseRadius * proj;
        const fadeIn = ramp(frame, card.spawnFrame, 10, EASE.out);
        const fadeOut = 1 - ramp(frame, card.spawnFrame + card.dur - 6, 6, EASE.exit);
        const opacity = fadeIn * fadeOut;
        return { card, p, z, proj, tx, ty, opacity };
      })
        .filter((item) => item.p > 0 && item.p < 1 && item.opacity > 0.01)
        .sort((a, b) => b.z - a.z)
    : [];

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.5, y: 0.44 }}
      fill={null}
      intensity={0.62}
      vignette={0.4}
      grain={0.03}
      breathe={0}
    >
      <AbsoluteFill style={{ backgroundColor: L.bg[1], overflow: 'hidden' }}>
        {/* 可选实拍底视频层（无视频时自动回退程序化背景） */}
        {videoUrl ? (
          <OffthreadVideo
            src={videoUrl}
            muted
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.2,
            }}
          />
        ) : null}

        {/* ==================== ACT 1: 授权确认窗 + 终端横甩 ==================== */}
        {showAct1 && (
          <AbsoluteFill
            style={{
              transform: `translateX(${mix(0, -1960, whipOut)}px)`,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `radial-gradient(${alpha(L.ink, 0.14)} 1.5px, transparent 1.5px)`,
                backgroundSize: '28px 28px',
                opacity: 0.65,
              }}
            />

            {/* 左侧 CLI 终端窗口 */}
            <div
              style={{
                position: 'absolute',
                left: 56,
                top: 94,
                width: 610,
                height: 892,
                borderRadius: 12,
                backgroundColor: L.surface,
                border: `1.5px solid ${alpha(L.line, 0.9)}`,
                boxShadow: softShadow(32, { color: L.shadow, strength: 0.42 }),
                transform: `translateX(${mix(-420, 0, slideRight)}px)`,
                opacity: mix(0.35, 1, slideRight),
                padding: 32,
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
              }}
            >
              <div
                style={{
                  border: `2px solid ${accent}`,
                  borderRadius: 6,
                  padding: '18px 22px',
                  backgroundColor: alpha(accent, 0.08),
                  fontFamily: FONT.mono,
                  fontSize: 24,
                  fontWeight: 600,
                  color: L.ink,
                }}
              >
                {hasCustomProps && bulletCount > 0
                  ? pickBullet(0, DEFAULT_TERMINAL.header)
                  : DEFAULT_TERMINAL.header}
              </div>

              <div
                style={{
                  fontFamily: FONT.mono,
                  fontSize: 19,
                  lineHeight: 1.75,
                  color: L.ink2,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {DEFAULT_TERMINAL.lines.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      color: line.startsWith('$')
                        ? L.ink
                        : line.includes('Waiting')
                          ? L.ink3
                          : L.ink2,
                    }}
                  >
                    {line || '\u00A0'}
                  </div>
                ))}
                <div
                  style={{
                    marginTop: 18,
                    color: successGreen,
                    fontWeight: 700,
                    opacity: isApproved ? 1 : 0,
                    transform: `translateY(${isApproved ? 0 : 8}px)`,
                  }}
                >
                  {DEFAULT_TERMINAL.connectedText}
                </div>
              </div>
            </div>

            {/* 授权主浏览器视窗 */}
            <div
              style={{
                position: 'absolute',
                left: 360,
                top: 126,
                width: 1200,
                height: 828,
                borderRadius: 12,
                overflow: 'hidden',
                backgroundColor: paperSurface,
                border: `1.5px solid ${alpha(L.line, 0.8)}`,
                boxShadow: softShadow(40, { color: L.shadow, strength: 0.45 }),
                transform: `translateX(${mix(0, 336, slideRight)}px) scale(${mix(1, 0.88, slideRight)})`,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  height: 58,
                  backgroundColor: paperChrome,
                  borderBottom: `1px solid ${alpha(paperInk, 0.08)}`,
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 22px',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', gap: 10 }}>
                  <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#E05A47' }} />
                  <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#E5B54D' }} />
                  <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#4CB963' }} />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 560,
                    height: 34,
                    borderRadius: 6,
                    backgroundColor: alpha(paperInk, 0.07),
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 18,
                    fontFamily: FONT.mono,
                    fontSize: 17,
                    color: paperMuted,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {DEFAULT_AUTH.url}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 72px',
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(0,0,0,0.018) 0px, rgba(0,0,0,0.018) 2px, transparent 2px, transparent 6px)',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 204,
                    backgroundColor: alpha(paperInk, 0.055),
                    pointerEvents: 'none',
                  }}
                />

                <div style={{ marginBottom: 20 }}>
                  <BrandSlash size={92} color={accent} />
                </div>

                <div
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: getAdaptiveFontSize(authTitle, 52),
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    color: paperInk,
                    marginBottom: 14,
                    textAlign: 'center',
                    maxWidth: 960,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {authTitle}
                </div>

                <div style={{ marginBottom: 62, maxWidth: 880, textAlign: 'center' }}>
                  <TextReveal
                    text={authSubtitle}
                    by="word"
                    start={2}
                    each={3}
                    variant="fade"
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 23,
                      color: paperMuted,
                    }}
                  />
                </div>

                <div style={{ position: 'relative', zIndex: 2 }}>
                  {isApproved &&
                    CONFETTI_PARTICLES.map((p) => {
                      const pt = ramp(frame, 19 + p.delay, 16, EASE.snappy);
                      const fadeOut = 1 - ramp(frame, 29 + p.delay, 7, EASE.exit);
                      if (pt <= 0 || fadeOut <= 0) return null;
                      return (
                        <div
                          key={p.id}
                          style={{
                            position: 'absolute',
                            left: '50%',
                            top: '50%',
                            width: p.size,
                            height: p.size,
                            backgroundColor: successGreen,
                            opacity: fadeOut,
                            transform: `translate(-50%, -50%) translate(${p.dx * pt}px, ${p.dy * pt}px)`,
                          }}
                        />
                      );
                    })}

                  <div
                    style={{
                      width: 288,
                      height: 82,
                      backgroundColor: isApproved ? successGreen : paperInk,
                      border: isApproved ? '3px solid #127041' : `3px solid ${paperInk}`,
                      color: isApproved ? '#0B2E1B' : paperSurface,
                      fontFamily: FONT.mono,
                      fontSize: 27,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `scale(${btnScale})`,
                      boxShadow: isApproved
                        ? `0 12px 30px ${alpha(successGreen, 0.32)}`
                        : '0 10px 24px rgba(0,0,0,0.18)',
                    }}
                  >
                    {isApproved ? DEFAULT_AUTH.buttonDone : DEFAULT_AUTH.buttonIdle}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 40,
                    minHeight: 34,
                    fontFamily: FONT.mono,
                    fontSize: 23,
                    fontWeight: 600,
                    color: '#199A59',
                    opacity: statusReveal,
                    transform: `translateY(${mix(12, 0, statusReveal)}px)`,
                    zIndex: 2,
                  }}
                >
                  {authStatus}
                </div>
              </div>
            </div>

            {whipOut > 0.05 && whipOut < 0.95 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `repeating-linear-gradient(180deg, transparent 0px, transparent 36px, ${alpha(L.ink, 0.07)} 36px, ${alpha(L.ink, 0.07)} 39px)`,
                  opacity: Math.sin(whipOut * Math.PI) * 0.85,
                }}
              />
            )}
          </AbsoluteFill>
        )}

        {/* ==================== ACT 2: 中心拓扑连线 + 盖章闪白 ==================== */}
        {showAct2 && (
          <AbsoluteFill
            style={{
              transform: `translate(${mix(1920, 0, whipIn) + shakeX}px, ${shakeY}px)`,
              overflow: 'hidden',
            }}
          >
            <AbsoluteFill
              style={{
                transformOrigin: '960px 480px',
                transform: `scale(${act2CamScale})`,
              }}
            >
              <svg
                width={1920}
                height={1080}
                viewBox="0 0 1920 1080"
                style={{ position: 'absolute', inset: 0 }}
              >
                {[490, 370, 265, 175].map((r, idx) => (
                  <circle
                    key={r}
                    cx={960}
                    cy={480}
                    r={r}
                    fill={alpha(accent, 0.032 + idx * 0.018)}
                  />
                ))}

                {DOME_DOTS.map((d, i) => (
                  <circle
                    key={i}
                    cx={d.x}
                    cy={d.y}
                    r={d.r}
                    fill={accent}
                    opacity={d.op * ramp(frame, 70, 14, EASE.out)}
                  />
                ))}

                <g opacity={0.26 * ramp(frame, 72, 16, EASE.out)}>
                  {Array.from({ length: 19 }, (_, i) => {
                    const offset = (i - 9) * 190;
                    return (
                      <line
                        key={`v-${i}`}
                        x1={960 + offset * 0.22}
                        y1={842}
                        x2={960 + offset * 1.45}
                        y2={1080}
                        stroke={accent}
                        strokeWidth={1.2}
                      />
                    );
                  })}
                  {[842, 872, 908, 952, 1008, 1072].map((y, idx) => (
                    <line
                      key={`h-${idx}`}
                      x1={0}
                      y1={y}
                      x2={1920}
                      y2={y}
                      stroke={accent}
                      strokeWidth={1}
                    />
                  ))}
                </g>

                {AGENT_NODES.map((node, i) => {
                  const rowYs = [226, 480, 734];
                  const cardY = rowYs[node.row];
                  const startX = node.side === 'left' ? 430 : 1490;
                  const startY = cardY;
                  const dx = 960 - startX;
                  const dy = 480 - startY;
                  const totalLen = Math.hypot(dx, dy);
                  const ux = dx / totalLen;
                  const uy = dy / totalLen;
                  const endX = 960 - ux * 128;
                  const endY = 480 - uy * 128;
                  const wireLen = Math.hypot(endX - startX, endY - startY);

                  const wireStart = 78 + stagger(i, AGENT_NODES.length, 15);
                  const drawP = ramp(frame, wireStart, 14, EASE.snappy);
                  const pulseActive = frame >= wireStart + 10;
                  const period = 32;
                  const pulseT = ((frame - (wireStart + 10) + i * 5) % period) / period;
                  const px = mix(startX, endX, pulseT);
                  const py = mix(startY, endY, pulseT);

                  return (
                    <g key={node.id}>
                      <line
                        x1={startX}
                        y1={startY}
                        x2={endX}
                        y2={endY}
                        stroke={alpha(accent, 0.8)}
                        strokeWidth={2.2}
                        strokeDasharray={wireLen}
                        strokeDashoffset={wireLen * (1 - drawP)}
                      />
                      {drawP > 0.05 && (
                        <rect
                          x={startX - 4}
                          y={startY - 4}
                          width={8}
                          height={8}
                          fill={L.ink}
                          opacity={drawP}
                        />
                      )}
                      {drawP > 0.92 && (
                        <rect
                          x={endX - 4}
                          y={endY - 4}
                          width={8}
                          height={8}
                          fill={L.ink}
                          opacity={0.9}
                        />
                      )}
                      {pulseActive && (
                        <g>
                          <rect
                            x={px - 6}
                            y={py - 6}
                            width={12}
                            height={12}
                            fill={alpha(accent, 0.45)}
                          />
                          <rect x={px - 3.5} y={py - 3.5} width={7} height={7} fill={L.ink} />
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* 中心圆形中枢徽章 */}
              <div
                style={{
                  position: 'absolute',
                  left: 960 - 118,
                  top: 480 - 118,
                  width: 236,
                  height: 236,
                  borderRadius: '50%',
                  backgroundColor: L.surface,
                  border: `2px solid ${alpha(accent, 0.35)}`,
                  boxShadow: `0 0 64px ${alpha(accent, 0.24)}, inset 0 0 28px ${alpha(L.shadow, 0.65)}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${mix(0.84, 1, hubPop)})`,
                }}
              >
                <BrandSlash size={118} color={accent} />
              </div>

              {/* 6 张生态代理节点卡 */}
              {AGENT_NODES.map((node, i) => {
                const rowYs = [226, 480, 734];
                const cardY = rowYs[node.row];
                const cardStart = 76 + stagger(i, AGENT_NODES.length, 15);
                const enterP = ramp(frame, cardStart, 14, EASE.snappy);
                const fromX = node.side === 'left' ? -170 : 170;
                const label = resolveNodeLabel(i, node.defaultLabel);

                return (
                  <div
                    key={node.id}
                    style={{
                      position: 'absolute',
                      left: node.side === 'left' ? 76 : 1490,
                      top: cardY - 36,
                      width: 354,
                      height: 72,
                      backgroundColor: L.surface,
                      border: `1.5px solid ${alpha(L.line, 0.9)}`,
                      boxShadow: softShadow(18, { color: L.shadow, strength: 0.4 }),
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '0 24px',
                      opacity: enterP,
                      transform: `translateX(${mix(fromX, 0, enterP)}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: 9,
                        height: 9,
                        backgroundColor: accent,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: FONT.mono,
                        fontSize: 21,
                        fontWeight: 600,
                        color: L.ink,
                        letterSpacing: '-0.01em',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}

              {/* 倾斜 -5° 双框印章 */}
              {frame >= 113 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 960,
                    top: 744,
                    transform: `translate(-50%, -50%) rotate(-5deg) scale(${mix(1.75, 1, stampPop)})`,
                    opacity: ramp(frame, 113, 5, EASE.out),
                    padding: '10px 28px',
                    border: `2.5px solid ${accent}`,
                    outline: `1.5px dashed ${alpha(accent, 0.65)}`,
                    outlineOffset: 5,
                    backgroundColor: alpha(L.bg[1], 0.78),
                    boxShadow: `0 0 28px ${alpha(accent, 0.35)}`,
                    maxWidth: 460,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: getAdaptiveFontSize(act2Stamp, 34),
                      fontWeight: 700,
                      letterSpacing: '0.22em',
                      color: accent,
                      paddingLeft: '0.22em',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {act2Stamp}
                  </span>
                </div>
              )}
            </AbsoluteFill>

            <TypewriterHud
              frame={frame}
              eyebrow={act2Eyebrow}
              eyebrowStart={82}
              lead={act2Lead}
              accentText={act2Accent}
              typeStart={88}
              typeDur={30}
              accentColor={accent}
              inkColor={L.ink}
              eyebrowColor={L.ink2}
              shadowColor={alpha(L.shadow, 0.85)}
              opacity={1 - ramp(frame, 150, 10, EASE.exit)}
            />
          </AbsoluteFill>
        )}

        {/* ==================== ACT 3: 3D 隧道飞入 + 主视觉落定 + 32f 静止 ==================== */}
        {showAct3 && (
          <AbsoluteFill style={{ backgroundColor: L.bg[1], overflow: 'hidden' }}>
            <svg
              width={1920}
              height={1080}
              viewBox="0 0 1920 1080"
              style={{ position: 'absolute', inset: 0 }}
            >
              {[470, 340, 230, 130].map((r, idx) => (
                <circle
                  key={r}
                  cx={cx3}
                  cy={cy3}
                  r={r}
                  fill={alpha(accent, 0.025 + idx * 0.02)}
                />
              ))}

              <g opacity={rayOpacity}>
                {speedRays.map((ray) => {
                  const cycle = (ray.phaseOffset + rayTime * ray.speed) % 1;
                  const rInner = 64 + cycle * cycle * 920;
                  const rOuter = rInner + ray.length * (0.35 + cycle * 0.95);
                  const alphaRay =
                    cycle < 0.15
                      ? cycle / 0.15
                      : cycle > 0.85
                        ? (1 - cycle) / 0.15
                        : 1;
                  return (
                    <line
                      key={ray.id}
                      x1={cx3 + ray.cos * rInner}
                      y1={cy3 + ray.sin * rInner}
                      x2={cx3 + ray.cos * rOuter}
                      y2={cy3 + ray.sin * rOuter}
                      stroke={ray.isAccent ? accent : L.ink2}
                      strokeWidth={ray.width}
                      strokeLinecap="round"
                      opacity={alphaRay * (ray.isAccent ? 0.78 : 0.6)}
                    />
                  );
                })}
              </g>
            </svg>

            {/* 落定 Hero Showcase 主视窗（Slot 0 主视觉 + 4 联上下文缩略图） */}
            {frame >= 226 && (
              <div
                style={{
                  position: 'absolute',
                  left: cx3,
                  top: cy3 - 56,
                  width: 1060,
                  height: 676,
                  borderRadius: 16,
                  overflow: 'hidden',
                  backgroundColor: paperSurface,
                  border: `1.5px solid ${alpha(L.line, 0.85)}`,
                  boxShadow: `0 36px 96px ${alpha(L.shadow, 0.72)}, 0 0 80px ${alpha(accent, 0.2)}`,
                  transform: `translate(-50%, -50%) scale(${heroScale})`,
                  opacity: heroFade,
                  zIndex: 14,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* 浏览器顶栏 */}
                <div
                  style={{
                    height: 44,
                    backgroundColor: paperChrome,
                    borderBottom: `1px solid ${alpha(paperInk, 0.08)}`,
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 18px',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#E05A47' }} />
                    <div style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#E5B54D' }} />
                    <div style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#4CB963' }} />
                  </div>
                  <div
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 13,
                      color: paperMuted,
                      backgroundColor: alpha(paperInk, 0.07),
                      padding: '4px 26px',
                      borderRadius: 6,
                    }}
                  >
                    {DEFAULT_HERO.url}
                  </div>
                  <div
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      fontWeight: 700,
                      color: accent,
                      letterSpacing: '0.08em',
                    }}
                  >
                    {heroBadge}
                  </div>
                </div>

                {/* 主视窗主体：左文右图 Hero 主视觉（Slot 0）+ 底部 4 联上下文缩略槽（Slots 1..4） */}
                <div
                  style={{
                    flex: 1,
                    padding: '24px 30px 22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 18,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.05fr 1.25fr',
                      gap: 24,
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '5px 12px',
                          borderRadius: 999,
                          backgroundColor: alpha(accent, 0.14),
                          color: accent,
                          fontFamily: FONT.mono,
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          marginBottom: 12,
                        }}
                      >
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            backgroundColor: accent,
                          }}
                        />
                        {heroBadge}
                      </div>

                      <div
                        style={{
                          fontFamily: FONT.display,
                          fontSize: getAdaptiveFontSize(heroTitle, 34),
                          fontWeight: 800,
                          color: paperInk,
                          letterSpacing: '-0.025em',
                          lineHeight: 1.15,
                          marginBottom: 10,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {heroTitle}
                      </div>

                      <div
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 14,
                          lineHeight: 1.5,
                          color: paperMuted,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {heroSubtitle}
                      </div>
                    </div>

                    {/* Slot 0 主视觉核心画幅 */}
                    <div
                      style={{
                        width: '100%',
                        height: 296,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: `1.5px solid ${alpha(paperInk, 0.12)}`,
                        boxShadow: softShadow(20, { color: L.shadow, strength: 0.25 }),
                        backgroundColor: L.surface,
                      }}
                    >
                      <AdaptedVisual
                        hasMedia={hasMedia}
                        mediaCount={mediaCount}
                        slot={0}
                        pickImage={pickImage}
                        placeholderUri={slotPlaceholders[0]}
                        alt={heroTitle}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </div>

                  {/* 底部 4 联上下文缩略槽（Slots 1..4，对应 pickBullet 0..3） */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 14,
                    }}
                  >
                    {[1, 2, 3, 4].map((slotNum, idx) => {
                      const tagLabel = hasCustomProps
                        ? pickBullet(idx, DEFAULT_HERO.tags[idx])
                        : DEFAULT_HERO.tags[idx];
                      return (
                        <div
                          key={slotNum}
                          style={{
                            borderRadius: 10,
                            overflow: 'hidden',
                            backgroundColor: L.dark ? '#FFFFFF' : L.surface2,
                            border: `1px solid ${alpha(paperInk, 0.1)}`,
                            boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
                          }}
                        >
                          <AdaptedVisual
                            hasMedia={hasMedia}
                            mediaCount={mediaCount}
                            slot={slotNum % IMAGE_SLOT_COUNT}
                            pickImage={pickImage}
                            placeholderUri={slotPlaceholders[slotNum]}
                            alt={tagLabel}
                            style={{ width: '100%', height: 112, objectFit: 'cover', display: 'block' }}
                          />
                          <div style={{ padding: '8px 10px 10px' }}>
                            <div
                              style={{
                                fontFamily: FONT.mono,
                                fontSize: 12,
                                fontWeight: 700,
                                color: paperInk,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {tagLabel}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 底部状态条 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 10,
                      borderTop: `1px solid ${alpha(paperInk, 0.08)}`,
                      fontFamily: FONT.mono,
                      fontSize: 12,
                      color: paperMuted,
                    }}
                  >
                    <span>
                      {hasCustomProps && metricLabel
                        ? `${metricLabel}`
                        : '$ npx skillry add --curated'}
                    </span>
                    <span style={{ color: '#189656', fontWeight: 700 }}>● READY TO SHIP</span>
                  </div>
                </div>

                {/* 落定高光扫过（f258–f268 完毕，之后完全静止） */}
                {frame >= 258 && frame <= 268 && (
                  <Sheen
                    progress={heroSheenProgress}
                    angle={24}
                    color="#FFFFFF"
                    width={0.28}
                    strength={0.35}
                  />
                )}
              </div>
            )}

            {/* 3D 针孔 Z 轴上下文飞入卡片流（Slots 1..4，最后一张 f258 退场） */}
            {activeFlyInCards.map(({ card, z, proj, tx, ty, opacity }) => {
              const isFrontOfHero = z < 420;
              const cardTitle =
                card.bulletIdx !== null && hasCustomProps
                  ? pickBullet(card.bulletIdx, card.defaultTitle)
                  : card.defaultTitle;

              return (
                <div
                  key={card.id}
                  style={{
                    position: 'absolute',
                    left: cx3,
                    top: cy3,
                    width: 440,
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: paperSurface,
                    border: `1.5px solid ${alpha(L.ink, 0.35)}`,
                    boxShadow: softShadow(28, { color: L.shadow, strength: 0.55 }),
                    transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${proj}) rotate(${card.tiltDeg}deg)`,
                    opacity,
                    zIndex: isFrontOfHero ? 22 : 6,
                  }}
                >
                  <AdaptedVisual
                    hasMedia={hasMedia}
                    mediaCount={mediaCount}
                    slot={card.slot}
                    pickImage={pickImage}
                    placeholderUri={slotPlaceholders[card.slot]}
                    alt={cardTitle}
                    style={{ width: 440, height: 248, objectFit: 'cover', display: 'block' }}
                  />
                  <div
                    style={{
                      height: 40,
                      padding: '0 14px',
                      backgroundColor: paperChrome,
                      borderTop: `1px solid ${alpha(paperInk, 0.08)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontFamily: FONT.mono,
                      fontSize: 15,
                      fontWeight: 600,
                      color: paperInk,
                    }}
                  >
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: 320,
                      }}
                    >
                      {cardTitle}
                    </span>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        backgroundColor: card.accent,
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {/* 底部渐变保护层，确保左下角字幕在隧道与主窗之上清晰可读 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 230,
                background: `linear-gradient(180deg, ${alpha(L.bg[1], 0)} 0%, ${alpha(L.bg[1], 0.78)} 52%, ${alpha(L.bg[1], 0.96)} 100%)`,
                pointerEvents: 'none',
                zIndex: 30,
              }}
            />

            <TypewriterHud
              frame={frame}
              eyebrow={act3Eyebrow}
              eyebrowStart={168}
              lead={act3Lead}
              accentText={act3Accent}
              typeStart={174}
              typeDur={42}
              accentColor={accent}
              inkColor={L.ink}
              eyebrowColor={L.ink2}
              shadowColor={alpha(L.shadow, 0.85)}
            />
          </AbsoluteFill>
        )}

        {/* 过门闪白层 */}
        {flashOpacity > 0.005 && (
          <AbsoluteFill
            style={{
              backgroundColor: '#FFFFFF',
              opacity: flashOpacity,
              pointerEvents: 'none',
              zIndex: 80,
            }}
          />
        )}

        <Grain opacity={0.03} blend="overlay" />
      </AbsoluteFill>
    </Stage>
  );
};