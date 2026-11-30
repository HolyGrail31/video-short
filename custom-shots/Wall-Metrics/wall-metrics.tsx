// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, bezier, mix, ramp, softShadow, FONT, SpeedBlur, velocity } from '../../_fixtures/Polish';
import { LOOKS, Look, TYPE, type, alpha, glow, springAt, stagger, Stage, Sheen, Dust } from '../../_fixtures/Look';
import { dz } from '../../_fixtures/Brand';

export const WALL_METRICS_DURATION = 228;

const FALLBACK_IMAGES = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
  'textures/live/projects-full.png',
] as const;

const EASE_ROLL = bezier(0.16, 1, 0.3, 1);
const EASE_CAM = bezier(0.22, 1, 0.36, 1);
const EASE_CUT = bezier(0.32, 0, 0.2, 1);

const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const visualUnits = (text: string): number => {
  let u = 0;
  for (let i = 0; i < text.length; i++) {
    u += text.charCodeAt(i) > 0x2e7f ? 2 : 1;
  }
  return u;
};

interface ParsedMetricCard {
  label: string;
  value: string;
  badge: string;
  hasNumeric: boolean;
  darkCard: boolean;
}

const parseBulletIntoMetric = (
  raw: string,
  fallbackLabel: string,
  fallbackValue: string,
  fallbackBadge: string,
  darkCard: boolean,
  isCustom: boolean,
): ParsedMetricCard => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      label: fallbackLabel,
      value: fallbackValue,
      badge: fallbackBadge,
      hasNumeric: /\d/.test(fallbackValue),
      darkCard,
    };
  }
  const numMatch = trimmed.match(/([+\-$¥€£]?\d[\d,.]*(?:\s*(?:%|万亿|亿|万|倍|分|天|年|次|人|K|M|B))?)/i);
  if (numMatch && numMatch[1]) {
    const val = numMatch[1].trim();
    const rest = trimmed
      .replace(numMatch[1], ' ')
      .replace(/[:：|｜/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      label: rest || fallbackLabel,
      value: val,
      badge: fallbackBadge,
      hasNumeric: true,
      darkCard,
    };
  }
  return {
    label: fallbackLabel,
    value: isCustom ? trimmed : fallbackValue,
    badge: fallbackBadge,
    hasNumeric: !isCustom,
    darkCard,
  };
};

const makeCardSvgUri = (variant: number, darkCard: boolean, accent: string, accent2: string): string => {
  const bg = darkCard ? '#0f1623' : '#ffffff';
  const sub = darkCard ? '#1c2638' : '#eef2f7';
  const line = darkCard ? '#26344a' : '#dbe3ee';
  const textCol = darkCard ? '#e2e8f0' : '#1e293b';
  const muted = darkCard ? '#64748b' : '#94a3b8';

  let body = '';
  const kind = variant % 4;
  if (kind === 0) {
    // Rising bar chart widget
    const heights = [42, 64, 52, 84, 72, 92, 112];
    const bars = heights
      .map((h, idx) => {
        const x = 34 + idx * 44;
        const y = 176 - h;
        const fill = idx === heights.length - 1 ? accent : idx >= 4 ? accent2 : sub;
        return `<rect x="${x}" y="${y}" width="26" height="${h}" rx="6" fill="${fill}" opacity="${idx === heights.length - 1 ? 1 : 0.85}" />`;
      })
      .join('');
    body = `
      <rect x="28" y="24" width="96" height="12" rx="6" fill="${line}" />
      <rect x="28" y="44" width="54" height="8" rx="4" fill="${muted}" opacity="0.5" />
      ${bars}
    `;
  } else if (kind === 1) {
    // Sparkline area chart widget
    body = `
      <defs>
        <linearGradient id="g${variant}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.42" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <rect x="28" y="24" width="110" height="14" rx="6" fill="${textCol}" opacity="0.82" />
      <rect x="28" y="46" width="66" height="8" rx="4" fill="${muted}" opacity="0.55" />
      <path d="M 28 158 L 78 142 L 126 148 L 176 116 L 228 124 L 278 88 L 332 66 L 332 178 L 28 178 Z" fill="url(#g${variant})" />
      <path d="M 28 158 L 78 142 L 126 148 L 176 116 L 228 124 L 278 88 L 332 66" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="332" cy="66" r="6" fill="${accent}" />
    `;
  } else if (kind === 2) {
    // Mini structured list / rows widget
    const rows = [0, 1, 2, 3]
      .map((r) => {
        const y = 58 + r * 30;
        const badgeFill = r % 2 === 0 ? accent : sub;
        return `
          <circle cx="38" cy="${y + 7}" r="6" fill="${r === 0 ? accent : line}" />
          <rect x="54" y="${y + 2}" width="${120 - r * 10}" height="10" rx="5" fill="${textCol}" opacity="0.72" />
          <rect x="268" y="${y}" width="56" height="14" rx="7" fill="${badgeFill}" opacity="${r % 2 === 0 ? 0.9 : 0.8}" />
        `;
      })
      .join('');
    body = `
      <rect x="28" y="22" width="76" height="12" rx="6" fill="${textCol}" opacity="0.85" />
      <rect x="114" y="22" width="44" height="12" rx="6" fill="${sub}" />
      ${rows}
    `;
  } else {
    // Split KPI + thumbnail preview card
    body = `
      <rect x="24" y="24" width="160" height="152" rx="12" fill="${sub}" />
      <path d="M 24 146 L 78 104 L 120 132 L 154 96 L 184 134 L 184 176 L 24 176 Z" fill="${accent}" opacity="0.28" />
      <circle cx="104" cy="100" r="18" fill="${accent}" opacity="0.88" />
      <polygon points="99,92 114,100 99,108" fill="#ffffff" />
      <rect x="204" y="34" width="118" height="16" rx="6" fill="${textCol}" opacity="0.85" />
      <rect x="204" y="62" width="84" height="10" rx="5" fill="${muted}" opacity="0.55" />
      <rect x="204" y="96" width="128" height="28" rx="8" fill="${sub}" />
      <rect x="204" y="136" width="104" height="28" rx="8" fill="${sub}" />
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" width="360" height="200"><rect width="360" height="200" rx="16" fill="${bg}"/>${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

interface WallSlotDef {
  row: number;
  col: number;
  dark: boolean;
  mediaSlot: number | null;
  svgVariant: number;
}

const WALL_ROWS = 4;
const WALL_COLS = 5;

const buildWallGrid = (): WallSlotDef[] => {
  const items: WallSlotDef[] = [];
  for (let r = 0; r < WALL_ROWS; r++) {
    for (let c = 0; c < WALL_COLS; c++) {
      let mediaSlot: number | null = null;
      if (r === 1 && c === 2) mediaSlot = 0;
      else if (r === 0 && c === 3) mediaSlot = 1;
      else if (r === 2 && c === 1) mediaSlot = 2;
      else if (r === 2 && c === 3) mediaSlot = 3;

      const dark = (r + c) % 2 === 1;
      items.push({
        row: r,
        col: c,
        dark,
        mediaSlot,
        svgVariant: r * WALL_COLS + c,
      });
    }
  }
  return items;
};

const WALL_GRID = buildWallGrid();

interface OdometerValueProps {
  value: string;
  hasNumeric: boolean;
  startFrame: number;
  duration: number;
  frame: number;
  seed: number;
  textColor: string;
  fontSize: number;
}

const OdometerValue: React.FC<OdometerValueProps> = ({
  value,
  hasNumeric,
  startFrame,
  duration,
  frame,
  seed,
  textColor,
  fontSize,
}) => {
  if (!hasNumeric) {
    const textP = ramp(frame, startFrame, Math.min(20, duration), EASE.out);
    return (
      <div
        style={{
          ...type(fontSize, 700),
          fontFamily: FONT.sans,
          color: textColor,
          lineHeight: 1.24,
          letterSpacing: '-0.02em',
          whiteSpace: 'normal',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          opacity: textP,
          transform: `translateY(${mix(16, 0, textP)}px)`,
        }}
      >
        {value}
      </div>
    );
  }

  const chars = Array.from(value);
  const digitHeight = Math.round(fontSize * 1.16);
  let digitOrdinal = 0;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        flexWrap: 'nowrap',
        color: textColor,
        fontFamily: FONT.sans,
        fontWeight: 700,
        fontStyle: 'italic',
        fontSize,
        lineHeight: `${digitHeight}px`,
        letterSpacing: '-0.035em',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {chars.map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        if (!isDigit) {
          return (
            <span
              key={`sym-${idx}`}
              style={{
                display: 'inline-block',
                height: digitHeight,
                lineHeight: `${digitHeight}px`,
                paddingRight: ch === ',' || ch === '.' ? 1 : 2,
              }}
            >
              {ch}
            </span>
          );
        }

        const colIdx = digitOrdinal++;
        const targetDigit = parseInt(ch, 10);
        const startDigit = Math.floor(hash(seed * 41 + colIdx * 19 + 7) * 10);
        const steps = 10 + ((targetDigit - startDigit + 10) % 10);

        const colDelay = Math.min(colIdx * 1.15, duration * 0.32);
        const colDur = Math.max(10, duration - colDelay);
        const p = ramp(frame, startFrame + colDelay, colDur, EASE_ROLL);
        const translateY = -p * steps * digitHeight;
        const motionBlur = p > 0.02 && p < 0.98 ? Math.sin(p * Math.PI) * 1.8 : 0;

        const strip: number[] = [];
        for (let s = 0; s <= steps; s++) {
          strip.push((startDigit + s) % 10);
        }

        return (
          <span
            key={`dig-${idx}`}
            style={{
              display: 'inline-block',
              height: digitHeight,
              overflow: 'hidden',
              position: 'relative',
              width: '0.62em',
              textAlign: 'center',
            }}
          >
            <span
              style={{
                display: 'flex',
                flexDirection: 'column',
                transform: `translateY(${translateY}px)`,
                filter: motionBlur > 0.05 ? `blur(${motionBlur.toFixed(2)}px)` : undefined,
                willChange: 'transform',
              }}
            >
              {strip.map((d, si) => (
                <span
                  key={si}
                  style={{
                    height: digitHeight,
                    lineHeight: `${digitHeight}px`,
                    display: 'block',
                  }}
                >
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </div>
  );
};

interface TrendPillProps {
  text: string;
  darkCard: boolean;
  L: Look;
  progress: number;
}

const TrendPill: React.FC<TrendPillProps> = ({ text, darkCard, L, progress }) => {
  const s = mix(0.76, 1, progress);
  const y = mix(10, 0, progress);
  const pillBg = darkCard ? alpha(L.accent, 0.22) : alpha(L.accent, 0.14);
  const pillBorder = darkCard ? alpha(L.accent, 0.44) : alpha(L.accent, 0.34);
  const pillText = darkCard ? '#f1f5f9' : '#0f172a';
  const strokeColor = darkCard ? L.accent : L.dark ? '#0f172a' : L.accent;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 18px',
        borderRadius: 999,
        background: pillBg,
        border: `1px solid ${pillBorder}`,
        color: pillText,
        ...type(TYPE.label, 600),
        fontFamily: FONT.sans,
        letterSpacing: '0.01em',
        opacity: Math.max(0, Math.min(1, progress)),
        transform: `translateY(${y}px) scale(${s})`,
        whiteSpace: 'nowrap',
        maxWidth: 340,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
        <path
          d="M3 14L8.2 8.8L11.5 12.1L17 6.5M17 6.5H12.5M17 6.5V11"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{text}</span>
    </div>
  );
};

interface MetricCardRowProps {
  card: ParsedMetricCard;
  cardIndex: number;
  rollStart: number;
  rollDur: number;
  pillStart: number;
  sheenStart: number | null;
  frame: number;
  L: Look;
}

const MetricCardRow: React.FC<MetricCardRowProps> = ({
  card,
  cardIndex,
  rollStart,
  rollDur,
  pillStart,
  sheenStart,
  frame,
  L,
}) => {
  const pillSpring = springAt(frame, pillStart, { damping: 15, stiffness: 190, mass: 0.9 });
  const sheenP = sheenStart !== null ? ramp(frame, sheenStart, 16, EASE.smooth) : 0;

  const units = visualUnits(card.value);
  const fontSize = card.hasNumeric
    ? units <= 10
      ? 92
      : units <= 14
        ? 76
        : units <= 20
          ? 60
          : 48
    : units <= 18
      ? 52
      : units <= 28
        ? 44
        : 36;

  const cardBg = card.darkCard
    ? 'linear-gradient(180deg, #111827 0%, #0a0f1a 100%)'
    : L.dark
      ? 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)'
      : '#ffffff';

  const cardBorder = card.darkCard
    ? L.dark
      ? `1.5px solid ${alpha(L.accent, 0.34)}`
      : '1.5px solid rgba(15, 23, 42, 0.14)'
    : L.dark
      ? '1.5px solid rgba(255, 255, 255, 0.32)'
      : '1.5px solid rgba(15, 23, 42, 0.08)';

  const primaryText = card.darkCard ? '#f4f7fc' : '#0b111c';
  const labelText = card.darkCard ? '#94a3b8' : '#5b667a';

  return (
    <div
      style={{
        width: 1140,
        height: 226,
        borderRadius: 26,
        background: cardBg,
        border: cardBorder,
        boxShadow: card.darkCard
          ? `${softShadow(26, { color: '#020617', strength: L.dark ? 0.58 : 0.24 })}, inset 0 1px 0 rgba(255,255,255,0.08)`
          : `${softShadow(22, { color: '#0f172a', strength: L.dark ? 0.44 : 0.12 })}, inset 0 1px 0 rgba(255,255,255,0.9)`,
        position: 'relative',
        overflow: 'hidden',
        padding: '32px 46px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Subtle top-left accent corner glow on dark cards */}
      {card.darkCard && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(480px 180px at 88% 12%, ${alpha(L.accent, 0.12)} 0%, transparent 72%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Top Row: Label + Trend Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div
          style={{
            ...type(TYPE.small - 4, 500),
            fontFamily: FONT.sans,
            color: labelText,
            letterSpacing: '0.01em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 660,
          }}
        >
          {card.label}
        </div>
        {card.badge ? (
          <TrendPill text={card.badge} darkCard={card.darkCard} L={L} progress={pillSpring} />
        ) : null}
      </div>

      {/* Main Odometer Value */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center' }}>
        <OdometerValue
          value={card.value}
          hasNumeric={card.hasNumeric}
          startFrame={rollStart}
          duration={rollDur}
          frame={frame}
          seed={cardIndex + 1}
          textColor={primaryText}
          fontSize={fontSize}
        />
      </div>

      {/* Sheen highlight sweep */}
      {sheenP > 0 && sheenP < 1 && (
        <Sheen
          progress={sheenP}
          color={card.darkCard ? '#ffffff' : L.accent}
          width={0.32}
          angle={-22}
          strength={card.darkCard ? 0.14 : 0.12}
        />
      )}
    </div>
  );
};

const camYAt = (f: number): number => {
  const pan1 = ramp(f, 126, 20, EASE_CAM);
  const pan2 = ramp(f, 162, 22, EASE_CAM);
  return mix(mix(140, -4, pan1), 0, pan2);
};

const camScaleAt = (f: number): number => {
  const z1 = ramp(f, 126, 20, EASE_CAM);
  const z2 = ramp(f, 162, 22, EASE_CAM);
  return mix(mix(1.18, 1.13, z1), 1.0, z2);
};

export const WallMetrics: React.FC = () => {
  const frame = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    hasMedia,
    mediaCount,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    videoUrl,
    pickImage,
    pickBullet,
  } = useShotAdapter(LOOKS.porcelain);

  // ---- Copy & Data Mapping (Zero destructive slicing, zero duplication) ----
  const wallMain = anchorTitle?.trim() || dz('全景矩阵', 0);
  const wallSubCandidate =
    subtitle?.trim() && subtitle.trim() !== wallMain
      ? subtitle.trim()
      : kicker?.trim() && kicker.trim() !== wallMain
        ? kicker.trim()
        : dz('核心数据一览', 1);

  const mainUnits = visualUnits(wallMain);
  const subUnits = visualUnits(wallSubCandidate);
  const headlineSize =
    Math.max(mainUnits, subUnits) <= 10
      ? 92
      : Math.max(mainUnits, subUnits) <= 16
        ? 76
        : Math.max(mainUnits, subUnits) <= 22
          ? 62
          : 50;

  const rawB0 = pickBullet(0, hasCustomProps ? '' : '$24,850.00');
  const rawB1 = pickBullet(1, hasCustomProps ? '' : '128,310');

  const safeKickerBadge =
    kicker?.trim() && kicker.trim() !== metricLabel?.trim() && visualUnits(kicker.trim()) <= 20
      ? kicker.trim()
      : hasCustomProps
        ? dz('核心跃升', 2)
        : '+113% YoY';

  const card0: ParsedMetricCard = {
    label: metricLabel?.trim() || dz('核心总量', 0),
    value: metricValue?.trim() || '$175,265.78',
    badge: safeKickerBadge,
    hasNumeric: /\d/.test(metricValue?.trim() || '$175,265.78'),
    darkCard: true,
  };

  const card1 = parseBulletIntoMetric(
    rawB0 === wallMain ? '' : rawB0,
    dz('阶段增长', 1),
    '$24,850.00',
    hasCustomProps ? dz('持续放量', 3) : '+99% MoM',
    false,
    hasCustomProps && Boolean(rawB0 && rawB0 !== wallMain),
  );

  const card2 = parseBulletIntoMetric(
    rawB1 === wallMain || rawB1 === rawB0 ? '' : rawB1,
    dz('活跃规模', 2),
    '128,310',
    hasCustomProps ? dz('稳步扩张', 4) : '+33% QoQ',
    true,
    hasCustomProps && Boolean(rawB1 && rawB1 !== wallMain && rawB1 !== rawB0),
  );

  const metricCards: ParsedMetricCard[] = [card0, card1, card2];

  // ---- Act 1: Wall Kinematics (f0 .. f94) ----
  const wallDriftP = ramp(frame, 0, 94, EASE.smooth);
  const wallExitP = ramp(frame, 80, 14, EASE_CUT);
  const wallVisible = frame < 96;

  const wallRotate = mix(-11, -3, wallExitP);
  const wallScale = mix(mix(1.0, 1.05, wallDriftP), 1.24, wallExitP);
  const wallBlur = mix(0, 16, wallExitP);
  const wallOpacity = mix(1, 0, wallExitP);

  // Center Headline (f22 .. f86)
  const titleInP = ramp(frame, 22, 16, EASE.out);
  const titleOutP = ramp(frame, 76, 10, EASE.exit);
  const titleOpacity = titleInP * (1 - titleOutP);
  const titleY = mix(24, 0, titleInP);
  const titleScale = mix(1, 1.04, titleOutP);
  const titleBlur = mix(12, 0, titleInP) + mix(0, 10, titleOutP);
  const titleSheenP = ramp(frame, 44, 24, EASE.smooth);

  // ---- Act 2: Metrics Stack Kinematics (f86 .. f227) ----
  const stackInP = ramp(frame, 86, 16, EASE.out);
  const stackVisible = frame >= 84;
  const stackEnterY = mix(90, 0, stackInP);
  const stackEnterBlur = mix(10, 0, stackInP);

  const camY = camYAt(frame);
  const camScale = camScaleAt(frame);
  const camVy = frame >= 124 && frame <= 188 ? velocity(camYAt, frame) : 0;

  // Card dimensions for 4x5 tilted wall
  const CARD_W = 410;
  const CARD_H = 248;
  const GAP_X = 32;
  const GAP_Y = 30;
  const gridTotalW = WALL_COLS * CARD_W + (WALL_COLS - 1) * GAP_X;
  const gridTotalH = WALL_ROWS * CARD_H + (WALL_ROWS - 1) * GAP_Y;

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.28, y: 0.18 }}
      fill={{ x: 0.82, y: 0.84 }}
      intensity={0.95}
      vignette={0.22}
      grain={0.03}
      breathe={0}
    >
      {/* Optional ambient live footage backdrop */}
      {videoUrl ? (
        <AbsoluteFill style={{ opacity: 0.14, filter: 'blur(10px) saturate(0.88)' }}>
          <OffthreadVideo
            src={videoUrl}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : null}

      {/* Static subtle dust texture for depth without end-frame drift */}
      <Dust look={L} count={20} seed={42} drift={0} opacity={0.24} />

      {/* =========================================================
          ACT 1: TILTED MULTI-CARD WALL + CENTER KINETIC HEADLINE
         ========================================================= */}
      {wallVisible && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            opacity: wallOpacity,
            filter: wallBlur > 0.1 ? `blur(${wallBlur.toFixed(2)}px)` : undefined,
          }}
        >
          <div
            style={{
              width: gridTotalW,
              height: gridTotalH,
              position: 'relative',
              transform: `rotate(${wallRotate}deg) scale(${wallScale})`,
              transformOrigin: '50% 50%',
            }}
          >
            {WALL_GRID.map((item, idx) => {
              const distFromCenter = Math.hypot(item.row - 1.5, item.col - 2);
              const delay = stagger(Math.min(distFromCenter * 2, 6), 7, 16, EASE.out);
              const pop = springAt(frame, delay, { damping: 16, stiffness: 150, mass: 0.9 });
              const rowDir = item.row % 2 === 0 ? 1 : -1;
              const driftX = mix(-26 * rowDir, 26 * rowDir, wallDriftP);
              const cardScale = mix(0.82, 1.0, pop);
              const cardY = mix(26, 0, pop);
              const cardAlpha = Math.max(0, Math.min(1, pop * 1.15));

              const left = item.col * (CARD_W + GAP_X);
              const top = item.row * (CARD_H + GAP_Y);

              const useRealMedia =
                item.mediaSlot !== null &&
                hasMedia &&
                (item.mediaSlot === 0 || mediaCount > item.mediaSlot);

              const mediaFallbackPath =
                item.mediaSlot !== null
                  ? FALLBACK_IMAGES[item.mediaSlot % FALLBACK_IMAGES.length]
                  : FALLBACK_IMAGES[0];

              const svgUri = makeCardSvgUri(item.svgVariant, item.dark, L.accent, L.accent2);

              const cardBg = item.dark
                ? '#0f1623'
                : L.dark
                  ? '#f3f6fb'
                  : '#ffffff';

              const cardBorder = item.dark
                ? L.dark
                  ? `1px solid ${alpha(L.accent, 0.25)}`
                  : '1px solid rgba(15, 23, 42, 0.14)'
                : L.dark
                  ? '1px solid rgba(255, 255, 255, 0.24)'
                  : '1px solid rgba(15, 23, 42, 0.08)';

              return (
                <div
                  key={`wall-${idx}`}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: CARD_W,
                    height: CARD_H,
                    borderRadius: 20,
                    background: cardBg,
                    border: cardBorder,
                    boxShadow: softShadow(18, {
                      color: item.dark ? '#020617' : '#0f172a',
                      strength: L.dark ? 0.42 : 0.13,
                    }),
                    overflow: 'hidden',
                    opacity: cardAlpha,
                    transform: `translate3d(${driftX}px, ${cardY}px, 0) scale(${cardScale})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: useRealMedia ? 12 : 0,
                    boxSizing: 'border-box',
                  }}
                >
                  {useRealMedia && item.mediaSlot !== null ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: 12,
                        overflow: 'hidden',
                        background: L.dark ? '#0b0d12' : L.surface2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Img
                        src={pickImage(item.mediaSlot, mediaFallbackPath)}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </div>
                  ) : (
                    <img
                      src={svgUri}
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Center Frosted Scrim + Two-Tone Italic Headline */}
          {titleOpacity > 0.005 && (
            <AbsoluteFill
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                pointerEvents: 'none',
                opacity: titleOpacity,
              }}
            >
              {/* Soft radial backdrop using L.bg[0] for guaranteed 8-theme contrast */}
              <div
                style={{
                  position: 'absolute',
                  width: 1580,
                  height: 360,
                  borderRadius: 999,
                  background: `radial-gradient(ellipse at center, ${alpha(L.bg[0], 0.94)} 0%, ${alpha(L.bg[0], 0.84)} 48%, ${alpha(L.bg[0], 0)} 82%)`,
                  filter: 'blur(18px)',
                }}
              />

              <div
                style={{
                  position: 'relative',
                  maxWidth: 1480,
                  padding: '28px 56px',
                  borderRadius: 28,
                  overflow: 'hidden',
                  textAlign: 'center',
                  transform: `translateY(${titleY}px) scale(${titleScale})`,
                  filter: titleBlur > 0.1 ? `blur(${titleBlur.toFixed(2)}px)` : undefined,
                }}
              >
                <div
                  style={{
                    ...type(headlineSize, 700),
                    fontFamily: FONT.sans,
                    fontStyle: 'italic',
                    lineHeight: 1.18,
                    letterSpacing: '-0.03em',
                    whiteSpace: 'normal',
                    wordBreak: 'keep-all',
                    overflowWrap: 'break-word',
                  }}
                >
                  <span style={{ color: L.ink }}>{wallMain}</span>
                  <span style={{ display: 'inline-block', width: 22 }} />
                  <span
                    style={{
                      color: L.accent,
                      textShadow: glow(L.accent, L.dark ? 0.35 : 0.14),
                    }}
                  >
                    {wallSubCandidate}
                  </span>
                </div>

                {titleSheenP > 0 && titleSheenP < 1 && (
                  <Sheen
                    progress={titleSheenP}
                    color={L.dark ? '#ffffff' : L.accent}
                    width={0.28}
                    angle={-20}
                    strength={0.18}
                  />
                )}
              </div>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* =========================================================
          ACT 2: 3-CARD STACKED ODOMETER METRICS SHOWCASE
         ========================================================= */}
      {stackVisible && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            opacity: stackInP,
            filter: stackEnterBlur > 0.1 ? `blur(${stackEnterBlur.toFixed(2)}px)` : undefined,
          }}
        >
          {/* Ambient center glow behind metric stack */}
          <div
            style={{
              position: 'absolute',
              width: 1280,
              height: 820,
              borderRadius: '50%',
              background: `radial-gradient(ellipse at center, ${alpha(L.accent, L.dark ? 0.12 : 0.08)} 0%, transparent 70%)`,
              pointerEvents: 'none',
            }}
          />

          <SpeedBlur vx={0} vy={camVy} amount={0.34} max={10}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 32,
                transform: `translate3d(0, ${camY + stackEnterY}px, 0) scale(${camScale})`,
                transformOrigin: '50% 50%',
              }}
            >
              <MetricCardRow
                card={metricCards[0]}
                cardIndex={0}
                rollStart={98}
                rollDur={28}
                pillStart={110}
                sheenStart={116}
                frame={frame}
                L={L}
              />
              <MetricCardRow
                card={metricCards[1]}
                cardIndex={1}
                rollStart={134}
                rollDur={28}
                pillStart={146}
                sheenStart={null}
                frame={frame}
                L={L}
              />
              <MetricCardRow
                card={metricCards[2]}
                cardIndex={2}
                rollStart={166}
                rollDur={26}
                pillStart={176}
                sheenStart={180}
                frame={frame}
                L={L}
              />
            </div>
          </SpeedBlur>
        </AbsoluteFill>
      )}
    </Stage>
  );
};