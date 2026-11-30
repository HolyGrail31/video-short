// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, mix, ramp, softShadow, FONT } from '../../_fixtures/Polish';
import { LOOKS, Look, TYPE, type, alpha, glow, Stage, Sheen } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark, dz } from '../../_fixtures/Brand';

export const BRAND_KIT_DURATION = 234;

const FALLBACK_IMAGES = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
] as const;

const svgToUri = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const HERO_FALLBACK_SVG = svgToUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#172c54"/>
      <stop offset="52%" stop-color="#2c4470"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="sunFace" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f3d7b3"/>
      <stop offset="55%" stop-color="#c39a76"/>
      <stop offset="100%" stop-color="#5d4c49"/>
    </linearGradient>
    <linearGradient id="shadeFace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#354663"/>
      <stop offset="65%" stop-color="#182235"/>
      <stop offset="100%" stop-color="#0b101b"/>
    </linearGradient>
    <linearGradient id="ridge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0e1626"/>
      <stop offset="50%" stop-color="#1d2b44"/>
      <stop offset="100%" stop-color="#0a0f1a"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <polygon points="0,780 310,495 540,620 820,210 1075,550 1320,660 1600,560 1600,900 0,900" fill="url(#shadeFace)"/>
  <polygon points="820,210 885,340 835,445 960,555 865,670 675,760 555,610 695,430" fill="url(#sunFace)" opacity="0.92"/>
  <polygon points="820,210 745,390 660,510 535,640 420,760 675,760 765,575 835,445" fill="#1b263b" opacity="0.86"/>
  <polygon points="820,210 885,340 1040,560 1230,720 1450,820 1600,720 1600,900 845,900 960,555" fill="#0d1422" opacity="0.92"/>
  <polygon points="0,740 240,565 470,695 690,820 0,900" fill="url(#ridge)"/>
  <polygon points="1030,780 1280,625 1480,715 1600,660 1600,900 940,900" fill="#090e18"/>
  <polygon points="820,210 848,275 805,315 780,285" fill="#fff3e2" opacity="0.9"/>
  <polygon points="885,340 942,425 890,468 855,410" fill="#e7caa7" opacity="0.72"/>
  <polygon points="695,430 742,482 688,540 645,495" fill="#c7d5e8" opacity="0.45"/>
</svg>
`);

const CARD_FALLBACK_SVGS = [
  svgToUri(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <defs>
      <linearGradient id="c1bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9ca6b3"/>
        <stop offset="50%" stop-color="#6d7885"/>
        <stop offset="100%" stop-color="#3c434d"/>
      </linearGradient>
      <linearGradient id="c1glow" x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0%" stop-color="#e5b98e" stop-opacity="0.78"/>
        <stop offset="100%" stop-color="#7d6452" stop-opacity="0.25"/>
      </linearGradient>
    </defs>
    <rect width="560" height="560" fill="url(#c1bg)"/>
    <polygon points="0,0 245,82 245,468 0,560" fill="#3a414a"/>
    <polygon points="245,82 560,120 560,445 245,468" fill="url(#c1glow)"/>
    <rect x="255" y="102" width="115" height="346" fill="#232933" opacity="0.32"/>
    <rect x="384" y="114" width="128" height="324" fill="#232933" opacity="0.24"/>
    <line x1="245" y1="82" x2="245" y2="468" stroke="#1e242c" stroke-width="10"/>
    <line x1="376" y1="98" x2="376" y2="458" stroke="#1e242c" stroke-width="8"/>
    <polygon points="0,468 245,468 560,445 560,560 0,560" fill="#292e36"/>
    <polygon points="150,468 380,468 480,560 70,560" fill="#d3a67c" opacity="0.22"/>
  </svg>
  `),
  svgToUri(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <defs>
      <linearGradient id="c2sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6084a6"/>
        <stop offset="48%" stop-color="#87a6c2"/>
        <stop offset="50%" stop-color="#2c4561"/>
        <stop offset="82%" stop-color="#53687e"/>
        <stop offset="100%" stop-color="#3c4654"/>
      </linearGradient>
    </defs>
    <rect width="560" height="560" fill="url(#c2sky)"/>
    <rect x="0" y="270" width="560" height="110" fill="#29435f" opacity="0.65"/>
    <path d="M0,360 Q140,348 280,362 T560,356 L560,395 L0,395 Z" fill="#c7d7e6" opacity="0.35"/>
    <path d="M0,415 Q180,404 350,418 T560,410 L560,560 L0,560 Z" fill="#46515f"/>
    <circle cx="280" cy="212" r="20" fill="#18202c"/>
    <rect x="242" y="236" width="76" height="106" rx="18" fill="#e6ecf2"/>
    <rect x="255" y="340" width="22" height="118" rx="8" fill="#141a24"/>
    <rect x="283" y="340" width="22" height="118" rx="8" fill="#141a24"/>
    <ellipse cx="280" cy="466" rx="46" ry="10" fill="#0d131c" opacity="0.4"/>
  </svg>
  `),
  svgToUri(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <defs>
      <linearGradient id="c3sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0b1d35"/>
        <stop offset="52%" stop-color="#204a73"/>
        <stop offset="100%" stop-color="#0a1626"/>
      </linearGradient>
    </defs>
    <rect width="560" height="560" fill="url(#c3sky)"/>
    <polygon points="0,0 210,115 210,330 0,385" fill="#132b47"/>
    <polygon points="560,0 350,115 350,330 560,385" fill="#10253e"/>
    <polygon points="0,385 210,330 210,560 0,560" fill="#0c1c30"/>
    <polygon points="560,385 350,330 350,560 560,560" fill="#0a1829"/>
    <rect x="210" y="330" width="140" height="230" fill="#1c4066" opacity="0.6"/>
    <g stroke="#7bb6e8" stroke-opacity="0.38" stroke-width="3">
      <line x1="28" y1="70" x2="180" y2="140"/>
      <line x1="28" y1="125" x2="180" y2="185"/>
      <line x1="28" y1="180" x2="180" y2="230"/>
      <line x1="28" y1="235" x2="180" y2="275"/>
      <line x1="532" y1="70" x2="380" y2="140"/>
      <line x1="532" y1="125" x2="380" y2="185"/>
      <line x1="532" y1="180" x2="380" y2="230"/>
      <line x1="532" y1="235" x2="380" y2="275"/>
    </g>
    <g stroke="#5ea3db" stroke-opacity="0.22" stroke-width="2">
      <line x1="245" y1="340" x2="245" y2="555"/>
      <line x1="280" y1="340" x2="280" y2="555"/>
      <line x1="315" y1="340" x2="315" y2="555"/>
    </g>
  </svg>
  `),
] as const;

const visualWidth = (text: string): number => {
  let w = 0;
  for (const ch of text) {
    w += ch.charCodeAt(0) > 255 ? 1.0 : 0.56;
  }
  return Math.max(1, w);
};

const fitFontSize = (
  text: string,
  maxPx: number,
  maxSize: number,
  minSize: number,
  maxLines = 1,
): number => {
  const vw = visualWidth(text);
  const raw = (maxPx * maxLines) / (vw * 1.06);
  return Math.round(Math.max(minSize, Math.min(maxSize, raw)));
};

interface ParsedMetric {
  isNumeric: boolean;
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
  gaugePct: number;
  raw: string;
}

const parseMetric = (rawInput: string): ParsedMetric => {
  const raw = rawInput.trim() || '86%';
  const m = raw.match(/^([^0-9.\-+]*)([+-]?\d+(?:\.\d+)?)(.*)$/);
  if (!m) {
    return {
      isNumeric: false,
      prefix: '',
      target: 86,
      decimals: 0,
      suffix: '',
      gaugePct: 86,
      raw,
    };
  }
  const prefix = m[1] || '';
  const numStr = m[2];
  const suffix = m[3] || '';
  const target = parseFloat(numStr);
  const dotIdx = numStr.indexOf('.');
  const decimals = dotIdx >= 0 ? numStr.length - dotIdx - 1 : 0;

  let gaugePct = 86;
  const absVal = Math.abs(target);
  if (suffix.includes('%')) {
    gaugePct = Math.max(14, Math.min(96, absVal));
  } else if (suffix.includes('分') && absVal <= 10) {
    gaugePct = Math.max(18, Math.min(96, absVal * 10));
  } else if (absVal > 0 && absVal <= 100 && suffix.trim() === '') {
    gaugePct = Math.max(18, Math.min(96, absVal));
  }

  return {
    isNumeric: Number.isFinite(target),
    prefix,
    target,
    decimals,
    suffix,
    gaugePct,
    raw,
  };
};

const isDarkHex = (hex: string): boolean => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 145;
};

interface SocialIconsProps {
  L: Look;
  liked: boolean;
  heartScale: number;
}

const SocialIcons: React.FC<SocialIconsProps> = ({ L, liked, heartScale }) => {
  const strokeColor = L.ink2;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill={liked ? L.accent : 'none'}
        stroke={liked ? L.accent : strokeColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          transform: `scale(${heartScale})`,
          transformOrigin: 'center',
          filter: liked ? glow(L.accent, 0.4) : 'none',
        }}
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
      <svg
        width="25"
        height="25"
        viewBox="0 0 24 24"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
    </div>
  );
};

interface GaugeWidgetProps {
  L: Look;
  frame: number;
  parsed: ParsedMetric;
  metricLabel: string;
  statusTag: string;
  secondaryValue: string;
  secondaryNote: string;
}

const GaugeWidget: React.FC<GaugeWidgetProps> = ({
  L,
  frame,
  parsed,
  metricLabel,
  statusTag,
  secondaryValue,
  secondaryNote,
}) => {
  const tickCount = 48;
  const startDeg = 135;
  const sweepDeg = 270;

  const arcProgress = ramp(frame, 110, 32, EASE.smooth);
  const numProgress = ramp(frame, 112, 24, EASE.out);
  const topReveal = ramp(frame, 113, 10, EASE.out);
  const divReveal = ramp(frame, 117, 9, EASE.out);
  const botReveal = ramp(frame, 120, 10, EASE.out);

  const activeFraction = mix(0.08, parsed.gaugePct / 100, arcProgress);
  const litTicks = Math.round(activeFraction * tickCount);

  let displayNum = parsed.raw;
  let displaySuffix = '';
  if (parsed.isNumeric) {
    const startNum = parsed.target * 0.14;
    const currentVal = mix(startNum, parsed.target, numProgress);
    const formatted =
      parsed.decimals > 0
        ? currentVal.toFixed(parsed.decimals)
        : Math.round(currentVal).toString();
    displayNum = `${parsed.prefix}${formatted}`;
    displaySuffix = parsed.suffix;
  }

  const gaugeNumSize = fitFontSize(displayNum + displaySuffix, 210, 106, 46, 1);
  const gaugeSuffixSize = Math.round(gaugeNumSize * 0.46);
  const labelSize = fitFontSize(metricLabel, 410, 42, 26, 1);
  const secValSize = fitFontSize(secondaryValue, 410, 56, 30, 1);
  const inactiveTickColor = L.dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        padding: '38px 56px 38px 44px',
        boxSizing: 'border-box',
        gap: 34,
      }}
    >
      {/* Left Segmented Radial Gauge */}
      <div
        style={{
          position: 'relative',
          width: 396,
          height: 396,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="396" height="396" viewBox="0 0 396 396">
          {Array.from({ length: tickCount }).map((_, i) => {
            const frac = i / (tickCount - 1);
            const deg = startDeg + frac * sweepDeg;
            const rad = (deg * Math.PI) / 180;
            const rInner = 144;
            const rOuter = 176;
            const x1 = 198 + rInner * Math.cos(rad);
            const y1 = 198 + rInner * Math.sin(rad);
            const x2 = 198 + rOuter * Math.cos(rad);
            const y2 = 198 + rOuter * Math.sin(rad);
            const isLit = i < litTicks;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isLit ? L.accent : inactiveTickColor}
                strokeWidth={5.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            paddingTop: 146,
            gap: 4,
          }}
        >
          <span
            style={{
              ...type(gaugeNumSize, 700),
              fontFamily: FONT.sans,
              fontStyle: 'italic',
              fontVariantNumeric: 'tabular-nums',
              color: L.ink,
              letterSpacing: '-0.03em',
              lineHeight: 1,
            }}
          >
            {displayNum}
          </span>
          {displaySuffix ? (
            <span
              style={{
                ...type(gaugeSuffixSize, 600),
                fontFamily: FONT.sans,
                fontStyle: 'italic',
                color: L.ink2,
                lineHeight: 1,
              }}
            >
              {displaySuffix}
            </span>
          ) : null}
        </div>
      </div>

      {/* Right Telemetry Readouts */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        <div
          style={{
            opacity: topReveal,
            transform: `translateY(${mix(16, 0, topReveal)}px)`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div
            style={{
              ...type(labelSize, 700),
              fontFamily: FONT.sans,
              fontStyle: 'italic',
              color: L.ink,
              lineHeight: 1.18,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {metricLabel}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
                fill={L.accent}
              />
            </svg>
            <span
              style={{
                ...type(26, 500),
                fontFamily: FONT.sans,
                fontStyle: 'italic',
                color: L.accent,
                lineHeight: 1.25,
                whiteSpace: 'normal',
                wordBreak: 'break-word',
              }}
            >
              {statusTag}
            </span>
          </div>
        </div>

        <div
          style={{
            height: 1.5,
            width: `${mix(0, 100, divReveal)}%`,
            background: L.line,
            opacity: divReveal,
          }}
        />

        <div
          style={{
            opacity: botReveal,
            transform: `translateY(${mix(16, 0, botReveal)}px)`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            style={{
              ...type(secValSize, 700),
              fontFamily: FONT.sans,
              fontStyle: 'italic',
              color: L.ink,
              lineHeight: 1.15,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {secondaryValue}
          </div>
          <div
            style={{
              ...type(25, 400),
              fontFamily: FONT.sans,
              fontStyle: 'italic',
              color: L.ink2,
              lineHeight: 1.3,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {secondaryNote}
          </div>
        </div>
      </div>
    </div>
  );
};

interface LogoFanCardProps {
  L: Look;
  brandTitle: string;
  tagLabel: string;
}

const LogoFanCard: React.FC<LogoFanCardProps> = ({ L, brandTitle, tagLabel }) => {
  const titleSize = fitFontSize(brandTitle, 320, 66, 30, 2);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: L.surface,
        border: `1.5px solid ${L.line}`,
        borderRadius: 28,
        boxShadow: softShadow(3, { color: L.shadow, strength: L.dark ? 0.55 : 0.18 }),
        padding: '30px 115px 34px 40px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div
        style={{
          ...type(TYPE.label, 600, { mono: true, caps: true }),
          color: L.ink3,
          letterSpacing: '0.14em',
        }}
      >
        {tagLabel}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          marginBottom: 42,
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: alpha(L.accent, L.dark ? 0.18 : 0.12),
            border: `1px solid ${alpha(L.accent, 0.35)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <ShotcraftMark size={38} tone={L.dark ? 'light' : 'dark'} />
        </div>
        <div
          style={{
            ...type(titleSize, 700),
            fontFamily: FONT.sans,
            fontStyle: 'italic',
            color: L.ink,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            whiteSpace: 'normal',
            wordBreak: 'break-word',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {brandTitle}
        </div>
      </div>
    </div>
  );
};

interface ColorFanCardProps {
  L: Look;
  tagLabel: string;
}

const ColorFanCard: React.FC<ColorFanCardProps> = ({ L, tagLabel }) => {
  const swatches = [
    { bg: L.accent, border: alpha(L.accent, 0.4) },
    {
      bg: L.dark ? alpha(L.accent2, 0.62) : alpha(L.accent, 0.24),
      border: alpha(L.accent, 0.28),
    },
    {
      bg: L.dark ? '#e8ecf4' : L.ink,
      border: L.line,
    },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: L.surface,
        border: `1.5px solid ${L.line}`,
        borderRadius: 28,
        boxShadow: softShadow(3, { color: L.shadow, strength: L.dark ? 0.55 : 0.18 }),
        padding: '30px 40px 34px 118px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      <div
        style={{
          ...type(TYPE.label, 600, { mono: true, caps: true }),
          color: L.ink3,
          letterSpacing: '0.14em',
        }}
      >
        {tagLabel}
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 16, alignItems: 'stretch' }}>
        {swatches.map((sw, idx) => (
          <div
            key={idx}
            style={{
              flex: 1,
              borderRadius: 18,
              background: sw.bg,
              border: `1px solid ${sw.border}`,
              boxShadow: idx === 0 ? glow(L.accent, 0.25) : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const BrandKit: React.FC = () => {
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

  // Copy resolution with deduplication & brand isolation
  const heroTitle = (anchorTitle || '').trim() || BRAND.name || dz('统一体系', 0);
  const cleanSubtitleRaw = (subtitle || '').trim();
  const heroSubtitle =
    cleanSubtitleRaw && cleanSubtitleRaw !== heroTitle
      ? cleanSubtitleRaw
      : (kicker || '').trim() && (kicker || '').trim() !== heroTitle
        ? (kicker || '').trim()
        : dz('全端一致视觉与体验标准', 1);

  const rawBullet0 = pickBullet(0, '核心架构 · 稳定高效输出');
  const rawBullet1 = pickBullet(1, '多端联动 · 实时数据同步');
  const rawBullet2 = pickBullet(2, '统一规范 · 全场景无缝适配');
  const cardCaptions = [rawBullet0, rawBullet1, rawBullet2].map((b, idx) => {
    const trimmed = (b || '').trim();
    if (!trimmed || trimmed === heroTitle) {
      const defaults = [
        '核心架构 · 稳定高效输出',
        '多端联动 · 实时数据同步',
        '统一规范 · 全场景无缝适配',
      ];
      return defaults[idx];
    }
    return trimmed;
  });

  const parsedMetric = parseMetric(metricValue || '86%');
  const resolvedMetricLabel = (metricLabel || '').trim() || dz('核心就绪指数', 2);
  const resolvedStatusTag =
    (kicker || '').trim() && (kicker || '').trim() !== resolvedMetricLabel
      ? (kicker || '').trim()
      : dz('全链路实时同步中', 3);
  const resolvedSecondaryVal = hasCustomProps
    ? heroSubtitle !== resolvedStatusTag
      ? heroSubtitle
      : cardCaptions[0]
    : '99.4%';
  const resolvedSecondaryNote = hasCustomProps
    ? cardCaptions[1] !== resolvedSecondaryVal
      ? cardCaptions[1]
      : dz('跨终端一致性校验通过', 4)
    : dz('跨终端一致性校验通过', 4);

  const lockupLeft = heroTitle;
  const lockupRight =
    cleanSubtitleRaw && cleanSubtitleRaw !== lockupLeft
      ? cleanSubtitleRaw
      : (kicker || '').trim() && (kicker || '').trim() !== lockupLeft
        ? (kicker || '').trim()
        : dz('全端一致呈现', 5);

  // Slot mapping avoiding adjacent card collisions
  const cardSlotIndices: [number, number, number] =
    mediaCount >= 4
      ? [1, 2, 3]
      : mediaCount === 3
        ? [1, 0, 2]
        : mediaCount === 2
          ? [1, 0, 1]
          : [0, 0, 0];

  // Act 1 & Act 2 Backdrop animations (f0..f112)
  const heroResolve = ramp(frame, 0, 8, EASE.out);
  const heroTitleIn = ramp(frame, 4, 10, EASE.out);
  const heroSubIn = ramp(frame, 9, 9, EASE.out);
  const heroMetaOut = ramp(frame, 34, 10, EASE.exit);
  const heroBlurP = ramp(frame, 34, 13, EASE.smooth);
  const heroFadeOut = ramp(frame, 101, 11, EASE.smooth);

  const showHeroBackdrop = frame < 114;
  const heroCardOpacity = mix(0.48, 1, heroResolve) * (1 - heroFadeOut);
  const heroCardScale = mix(1.02, 1, heroResolve) * mix(1, 0.96, heroBlurP) * mix(1, 0.98, heroFadeOut);
  const heroBlurPx = mix(0, 22, heroBlurP);

  const heroTitleChars = Array.from(heroTitle);
  const heroTitleSize = fitFontSize(heroTitle, 920, 118, 52, 1);
  const heroSubSize = fitFontSize(heroSubtitle, 900, 34, 22, 1);

  // Act 2 Social Cards (f45..f114)
  const showSocialCards = frame >= 44 && frame < 115;
  const heartPop = ramp(frame, 62, 8, EASE.overshoot);
  const middleLiked = frame >= 62;
  const heartScale = middleLiked ? mix(0.75, 1, heartPop) : 1;

  // Act 3 & Act 4 Telemetry Card + Fan Cards (f108..f233)
  const showMetricAct = frame >= 107;
  const metricIn = ramp(frame, 108, 10, EASE.out);
  const fanCenterP = ramp(frame, 172, 18, EASE.smooth);
  const fanLeftP = ramp(frame, 173, 18, EASE.out);
  const fanRightP = ramp(frame, 174, 18, EASE.out);
  const sheenP = frame >= 175 && frame <= 191 ? ramp(frame, 175, 16, EASE.smooth) : -1;

  const lockupLeftP = ramp(frame, 176, 12, EASE.out);
  const lockupRightP = ramp(frame, 181, 11, EASE.out);

  const centerCardScale = mix(0.93, 1, metricIn) * mix(1, 0.73, fanCenterP);
  const centerCardY = mix(16, 0, metricIn) + mix(0, 92, fanCenterP);

  const lockupCombined = `${lockupLeft}  ${lockupRight}`;
  const lockupFontSize = fitFontSize(lockupCombined, 1480, 94, 46, 2);

  const avatarMarkTone: 'light' | 'dark' = isDarkHex(L.accent) ? 'light' : 'dark';
  const socialCardBg = L.dark ? 'rgba(20, 25, 36, 0.92)' : 'rgba(248, 250, 254, 0.94)';
  const socialCardBorder = L.dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.10)';
  const socialHeaderBg = L.dark
    ? `linear-gradient(180deg, ${alpha(L.accent, 0.22)}, rgba(20,25,36,0.92))`
    : `linear-gradient(180deg, ${alpha(L.accent, 0.16)}, rgba(248,250,254,0.94))`;
  const mediaContainerBg = L.dark ? '#0b0d12' : L.surface2;

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.5, y: 0.2 }}
      fill={{ x: 0.85, y: 0.82 }}
      intensity={0.45}
      vignette={L.dark ? 0.26 : 0.08}
      grain={0.02}
      breathe={0}
    >
      {/* ACT 1 & ACT 2 BACKDROP: HERO CARD */}
      {showHeroBackdrop ? (
        <AbsoluteFill
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1640,
              height: 910,
              borderRadius: 28,
              overflow: 'hidden',
              background: '#0b111e',
              opacity: heroCardOpacity,
              transform: `scale(${heroCardScale})`,
              boxShadow: softShadow(4, { color: L.shadow, strength: L.dark ? 0.6 : 0.24 }),
            }}
          >
            {/* Visual Layer (Video or Hero Image or Vector Fallback) */}
            <div
              style={{
                position: 'absolute',
                inset: -28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#0b111e',
                filter: heroBlurPx > 0.1 ? `blur(${heroBlurPx}px)` : 'none',
                transform: `scale(${mix(1, 1.06, heroBlurP)})`,
              }}
            >
              {videoUrl ? (
                <OffthreadVideo
                  src={videoUrl}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : hasMedia ? (
                <Img
                  src={pickImage(0, FALLBACK_IMAGES[0])}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <img
                  src={HERO_FALLBACK_SVG}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
            </div>

            {/* Dark Scrim for Guaranteed White Text Contrast */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(8,14,26,0.34) 0%, rgba(8,14,26,0.52) 55%, rgba(6,10,18,0.68) 100%)',
                opacity: mix(0.25, 1, heroResolve),
              }}
            />

            {/* Act 1 Brand Mark + Sweeping Title + Subtitle */}
            {frame < 46 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 120px',
                  gap: 22,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 26,
                    transform: `translateY(${mix(18, 0, heroTitleIn)}px)`,
                  }}
                >
                  <div
                    style={{
                      opacity: heroTitleIn * (1 - heroMetaOut),
                      transform: `translateY(${mix(0, -8, heroMetaOut)}px)`,
                      filter: `blur(${mix(10, 0, heroTitleIn)}px)`,
                      width: 82,
                      height: 82,
                      borderRadius: 20,
                      background: 'rgba(10, 16, 28, 0.56)',
                      border: '1.5px solid rgba(255, 255, 255, 0.24)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <ShotcraftMark size={48} tone="light" />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      alignItems: 'center',
                      ...type(heroTitleSize, 700),
                      fontFamily: FONT.sans,
                      fontStyle: 'italic',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.08,
                    }}
                  >
                    {heroTitleChars.map((ch, i) => {
                      const charCount = Math.max(1, heroTitleChars.length - 1);
                      const sweepStart = 28 + (i / charCount) * 10;
                      const sweepOut = ramp(frame, sweepStart, 5, EASE.swift);
                      const highlightAccent = frame >= sweepStart - 2 && sweepOut < 0.95;
                      const charOpacity = heroTitleIn * (1 - sweepOut);
                      const charBlur = mix(10, 0, heroTitleIn) + mix(0, 6, sweepOut);
                      return (
                        <span
                          key={i}
                          style={{
                            display: 'inline-block',
                            color: highlightAccent ? L.accent : '#f4f6fa',
                            opacity: charOpacity,
                            filter: charBlur > 0.2 ? `blur(${charBlur}px)` : 'none',
                            transform: `translateY(${mix(0, -8, sweepOut)}px)`,
                            textShadow: highlightAccent
                              ? glow(L.accent, 0.55)
                              : '0 8px 28px rgba(0, 0, 0, 0.42)',
                            whiteSpace: ch === ' ' ? 'pre' : 'normal',
                          }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    ...type(heroSubSize, 500),
                    fontFamily: FONT.sans,
                    fontStyle: 'italic',
                    color: '#dce4f0',
                    opacity: heroSubIn * (1 - heroMetaOut),
                    transform: `translateY(${mix(14, 0, heroSubIn) + mix(0, -8, heroMetaOut)}px)`,
                    textShadow: '0 4px 18px rgba(0, 0, 0, 0.48)',
                    textAlign: 'center',
                    maxWidth: 1080,
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                  }}
                >
                  {heroSubtitle}
                </div>
              </div>
            ) : null}
          </div>
        </AbsoluteFill>
      ) : null}

      {/* ACT 2: THREE STAGGERED SOCIAL / SHOWCASE CARDS */}
      {showSocialCards ? (
        <AbsoluteFill
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
            {[0, 1, 2].map((idx) => {
              // Right card enters first (f45), then Mid (f48), then Left (f51)
              const enterStart = 45 + (2 - idx) * 3;
              const enterP = ramp(frame, enterStart, 11, EASE.out);
              // Left card exits first (f96), then Mid (f99), then Right (f102)
              const exitStart = 96 + idx * 3;
              const exitP = ramp(frame, exitStart, 11, EASE.exit);

              const ty = mix(280, 0, enterP) + mix(0, -520, exitP);
              const opacity = enterP * (1 - exitP);
              const blurPx = mix(6, 0, enterP);
              const slotIdx = cardSlotIndices[idx];
              const fallbackPath = FALLBACK_IMAGES[idx + 1];
              const captionText = cardCaptions[idx];
              const capSize = fitFontSize(captionText, 404, 24, 18, 2);

              return (
                <div
                  key={idx}
                  style={{
                    width: 452,
                    height: 672,
                    borderRadius: 20,
                    overflow: 'hidden',
                    background: socialCardBg,
                    border: `1.5px solid ${socialCardBorder}`,
                    boxShadow: softShadow(4, { color: L.shadow, strength: L.dark ? 0.65 : 0.3 }),
                    opacity,
                    transform: `translateY(${ty}px)`,
                    filter: blurPx > 0.2 ? `blur(${blurPx}px)` : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Card Header */}
                  <div
                    style={{
                      height: 68,
                      padding: '0 20px',
                      background: socialHeaderBg,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: L.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <ShotcraftMark size={20} tone={avatarMarkTone} />
                    </div>
                    <div
                      style={{
                        ...type(22, 600),
                        fontFamily: FONT.sans,
                        color: L.ink,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {hasCustomProps ? heroTitle : BRAND.name || dz('统一体系', 0)}
                    </div>
                  </div>

                  {/* Card Media Container (Strict contain) */}
                  <div
                    style={{
                      width: 452,
                      height: 452,
                      background: mediaContainerBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {hasMedia ? (
                      <Img
                        src={pickImage(slotIdx, fallbackPath)}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <img
                        src={CARD_FALLBACK_SVGS[idx]}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    )}
                  </div>

                  {/* Card Footer */}
                  <div
                    style={{
                      flex: 1,
                      padding: '18px 22px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      gap: 12,
                    }}
                  >
                    <SocialIcons
                      L={L}
                      liked={idx === 1 && middleLiked}
                      heartScale={idx === 1 ? heartScale : 1}
                    />
                    <div
                      style={{
                        ...type(capSize, 500),
                        fontFamily: FONT.sans,
                        color: L.ink2,
                        lineHeight: 1.32,
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {captionText}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      ) : null}

      {/* ACT 3 & ACT 4: DASHBOARD WIDGET + BRAND KIT FAN-OUT + HEADLINE */}
      {showMetricAct ? (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {/* Act 4 Top Dual-Color Lockup Headline */}
          {frame >= 175 ? (
            <div
              style={{
                position: 'absolute',
                top: 118,
                left: 160,
                width: 1600,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'center',
                columnGap: 26,
                rowGap: 8,
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  ...type(lockupFontSize, 700),
                  fontFamily: FONT.sans,
                  fontStyle: 'italic',
                  color: L.ink,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  opacity: lockupLeftP,
                  transform: `translateY(${mix(14, 0, lockupLeftP)}px)`,
                  filter: lockupLeftP < 0.99 ? `blur(${mix(14, 0, lockupLeftP)}px)` : 'none',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                }}
              >
                {lockupLeft}
              </span>
              <span
                style={{
                  ...type(lockupFontSize, 700),
                  fontFamily: FONT.sans,
                  fontStyle: 'italic',
                  color: L.accent,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  opacity: lockupRightP,
                  transform: `translateY(${mix(14, 0, lockupRightP)}px)`,
                  filter: lockupRightP < 0.99 ? `blur(${mix(14, 0, lockupRightP)}px)` : 'none',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                }}
              >
                {lockupRight}
              </span>
            </div>
          ) : null}

          {/* Left Fan Card: Identity / Logo */}
          {frame >= 173 ? (
            <div
              style={{
                position: 'absolute',
                left: 650,
                top: 345,
                width: 620,
                height: 410,
                zIndex: 1,
                opacity: ramp(frame, 173, 5, EASE.out),
                transform: `translate(${mix(0, -485, fanLeftP)}px, ${mix(0, 112, fanLeftP)}px) rotate(${mix(0, -5.5, fanLeftP)}deg) scale(${mix(0.72, 0.88, fanLeftP)})`,
                transformOrigin: 'center center',
              }}
            >
              <LogoFanCard
                L={L}
                brandTitle={hasCustomProps ? heroTitle : BRAND.name || dz('统一体系', 0)}
                tagLabel={dz('标识规范', 6)}
              />
            </div>
          ) : null}

          {/* Right Fan Card: Theme Color Swatches */}
          {frame >= 174 ? (
            <div
              style={{
                position: 'absolute',
                left: 650,
                top: 345,
                width: 620,
                height: 410,
                zIndex: 1,
                opacity: ramp(frame, 174, 5, EASE.out),
                transform: `translate(${mix(0, 485, fanRightP)}px, ${mix(0, 112, fanRightP)}px) rotate(${mix(0, 5.5, fanRightP)}deg) scale(${mix(0.72, 0.88, fanRightP)})`,
                transformOrigin: 'center center',
              }}
            >
              <ColorFanCard L={L} tagLabel={dz('主题色板', 7)} />
            </div>
          ) : null}

          {/* Center Foreground Card: Telemetry Metric Gauge */}
          <div
            style={{
              position: 'absolute',
              left: 450,
              top: 265,
              width: 1020,
              height: 550,
              zIndex: 3,
              borderRadius: 30,
              overflow: 'hidden',
              background: L.surface,
              border: `1.5px solid ${L.line}`,
              boxShadow: softShadow(4, { color: L.shadow, strength: L.dark ? 0.65 : 0.22 }),
              opacity: metricIn,
              transform: `translateY(${centerCardY}px) scale(${centerCardScale})`,
              transformOrigin: 'center center',
            }}
          >
            <GaugeWidget
              L={L}
              frame={frame}
              parsed={parsedMetric}
              metricLabel={resolvedMetricLabel}
              statusTag={resolvedStatusTag}
              secondaryValue={resolvedSecondaryVal}
              secondaryNote={resolvedSecondaryNote}
            />
            {sheenP >= 0 ? (
              <Sheen
                progress={sheenP}
                color={L.dark ? '#ffffff' : L.accent}
                width={0.28}
                angle={22}
                strength={L.dark ? 0.14 : 0.08}
              />
            ) : null}
          </div>
        </AbsoluteFill>
      ) : null}
    </Stage>
  );
};