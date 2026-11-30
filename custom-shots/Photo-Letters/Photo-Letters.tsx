// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, bezier, mix, ramp, softShadow, FONT } from '../../_fixtures/Polish';
import { LOOKS, Look, type, alpha, glow, Stage, Sheen, TextReveal } from '../../_fixtures/Look';
import { dz } from '../../_fixtures/Brand';

export const PHOTO_LETTERS_DURATION = 240;

const STAGE_W = 1920;
const STAGE_H = 1080;

const COLS = 4;
const CARD_W = 396;
const CARD_H = 344;
const GAP_X = 24;
const GAP_Y = 24;
const GRID_W = COLS * CARD_W + (COLS - 1) * GAP_X;
const GRID_H = 2 * CARD_H + GAP_Y;
const GRID_LEFT = (STAGE_W - GRID_W) / 2;
const GRID_TOP = (STAGE_H - GRID_H) / 2;

const TARGET_IDX = 5;
const TARGET_COL = TARGET_IDX % COLS;
const TARGET_ROW = Math.floor(TARGET_IDX / COLS);
const TARGET_X = GRID_LEFT + TARGET_COL * (CARD_W + GAP_X);
const TARGET_Y = GRID_TOP + TARGET_ROW * (CARD_H + GAP_Y);
const TARGET_CX = TARGET_X + CARD_W / 2;
const TARGET_CY = TARGET_Y + CARD_H / 2;

const FINAL_W = 1260;
const FINAL_H = 708;
const FINAL_X = (STAGE_W - FINAL_W) / 2;
const FINAL_Y = 146;

const ENTER_STARTS = [11, 3, 5, 13, 15, 7, 9, 17] as const;
const DEFAULT_GLYPHS = ['B', 'L', 'U', 'E', 'H', 'O', 'U', 'R'] as const;
const GRID_FALLBACKS = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
  'textures/live/card1.png',
  'textures/live/card2.png',
] as const;
const HERO_FALLBACK = 'textures/live/projects-full.png';

const ZOOM_EASE = bezier(0.22, 1, 0.36, 1);

const isCjkChar = (ch: string): boolean => /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch);

const hasCjk = (text: string): boolean => /[\u4e00-\u9fff]/.test(text);

const visualWidth = (text: string): number => {
  let w = 0;
  for (const ch of Array.from(text)) {
    if (isCjkChar(ch)) w += 1;
    else if (ch === ' ') w += 0.32;
    else if (/[A-Z0-9]/.test(ch)) w += 0.64;
    else w += 0.52;
  }
  return w;
};

const fitFontSize = (text: string, base: number, min: number, threshold: number): number => {
  const vw = visualWidth(text);
  if (vw <= threshold) return base;
  const scaled = Math.round(base * (threshold / vw));
  return Math.max(min, Math.min(base, scaled));
};

const pickGridMediaSlot = (cardIdx: number, mediaCount: number): number => {
  if (mediaCount <= 1) return 0;
  if (mediaCount >= 9) return cardIdx + 1;
  const avail = mediaCount - 1;
  const rowShift = cardIdx >= 4 && avail > 1 ? 1 : 0;
  return 1 + ((cardIdx + rowShift) % avail);
};

const buildCellGlyphs = (
  title: string,
  secondary: string,
  hasCustom: boolean,
): string[] => {
  if (!hasCustom) {
    return [...DEFAULT_GLYPHS];
  }
  const primaryChars = Array.from(title.replace(/\s+/g, ''));
  const secondaryChars = Array.from(secondary.replace(/\s+/g, ''));
  const pool: string[] = [];

  for (const ch of primaryChars) {
    if (pool.length < 8) pool.push(isCjkChar(ch) ? ch : ch.toUpperCase());
  }
  if (pool.length < 8) {
    for (const ch of secondaryChars) {
      if (pool.length < 8) pool.push(isCjkChar(ch) ? ch : ch.toUpperCase());
    }
  }
  const padTokens = ['0', '1', '0', '2', '0', '3', '0', '4'];
  let p = 0;
  while (pool.length < 8) {
    pool.push(padTokens[p % padTokens.length]);
    p += 1;
  }
  return pool;
};

const makeGlyphMaskUri = (glyph: string): string => {
  const cjk = isCjkChar(glyph);
  const fontSize = cjk ? 268 : 316;
  const fontStyle = cjk ? 'normal' : 'italic';
  const yPos = cjk ? '53%' : '54%';
  const safeGlyph = glyph
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}">
    <text
      x="50%"
      y="${yPos}"
      text-anchor="middle"
      dominant-baseline="central"
      fill="white"
      font-family="Inter, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif"
      font-weight="900"
      font-style="${fontStyle}"
      font-size="${fontSize}"
    >${safeGlyph}</text>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const makeProceduralCardUri = (idx: number, L: Look): string => {
  const a1 = L.accent;
  const a2 = L.accent2;
  const baseDark = L.dark ? '#0a1220' : '#182436';
  const baseMid = L.dark ? '#13233b' : '#253956';
  const sky = L.dark ? '#233b5e' : '#3d5a82';

  const scenes: string[] = [
    // 01: Night skyline reflection
    `<rect width="400" height="350" fill="${baseDark}"/>
     <rect x="28" y="20" width="44" height="310" fill="${baseMid}"/>
     <rect x="92" y="48" width="52" height="282" fill="${sky}"/>
     <rect x="256" y="34" width="48" height="296" fill="${sky}"/>
     <rect x="320" y="18" width="52" height="312" fill="${baseMid}"/>
     <rect x="168" y="88" width="64" height="242" fill="${a1}" opacity="0.28"/>
     <g fill="${a1}" opacity="0.72">
       <rect x="40" y="42" width="18" height="6"/><rect x="40" y="64" width="18" height="6"/>
       <rect x="106" y="70" width="24" height="6"/><rect x="106" y="96" width="24" height="6"/>
       <rect x="268" y="56" width="22" height="6"/><rect x="268" y="84" width="22" height="6"/>
       <rect x="334" y="44" width="24" height="6"/><rect x="334" y="72" width="24" height="6"/>
     </g>
     <line x1="0" y1="220" x2="400" y2="220" stroke="${a2}" stroke-width="2" opacity="0.45"/>`,
    // 02: Misty cable-stayed bridge
    `<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#9cb2c9"/><stop offset="65%" stop-color="#455d75"/><stop offset="100%" stop-color="${baseDark}"/></linearGradient></defs>
     <rect width="400" height="350" fill="url(#g2)"/>
     <path d="M276 300 L294 68 L314 300" stroke="#162230" stroke-width="10" fill="none"/>
     <g stroke="#1f3145" stroke-width="2.2" opacity="0.82">
       <line x1="294" y1="86" x2="108" y2="256"/><line x1="294" y1="108" x2="146" y2="256"/>
       <line x1="294" y1="132" x2="188" y2="256"/><line x1="294" y1="158" x2="226" y2="256"/>
       <line x1="294" y1="110" x2="386" y2="256"/>
     </g>
     <rect x="0" y="252" width="400" height="12" fill="#182738"/>`,
    // 03: Concrete lakeside pavilion
    `<defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${sky}"/><stop offset="100%" stop-color="${baseDark}"/></linearGradient></defs>
     <rect width="400" height="350" fill="url(#g3)"/>
     <polygon points="0,42 250,92 250,280 0,322" fill="#2c3947"/>
     <polygon points="90,94 226,118 226,256 90,264" fill="#d9a066" opacity="0.72"/>
     <line x1="158" y1="104" x2="158" y2="262" stroke="#1e2730" stroke-width="10"/>
     <rect x="0" y="276" width="400" height="74" fill="${baseMid}" opacity="0.88"/>`,
    // 04: Twilight sand dunes
    `<defs><linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${a1}" stop-opacity="0.75"/><stop offset="100%" stop-color="${baseDark}"/></linearGradient></defs>
     <rect width="400" height="350" fill="url(#g4)"/>
     <path d="M-20 265 Q125 96 260 158 T420 220 L420 350 L-20 350 Z" fill="#4f6075"/>
     <path d="M-20 315 Q170 150 288 188 T420 320 L420 350 L-20 350 Z" fill="#101a28"/>`,
    // 05: Looking up architectural towers
    `<rect width="400" height="350" fill="${sky}"/>
     <polygon points="0,0 164,126 164,224 0,350" fill="${baseMid}"/>
     <polygon points="400,0 236,126 236,224 400,350" fill="${baseDark}"/>
     <polygon points="0,0 400,0 236,126 164,126" fill="#29466b"/>
     <polygon points="0,350 400,350 236,224 164,224" fill="#1d3554"/>
     <rect x="164" y="126" width="72" height="98" fill="${a1}" opacity="0.52"/>`,
    // 06: Cobalt organic ribbon wave
    `<rect width="400" height="350" fill="#050912"/>
     <path d="M18 350 C42 178 134 38 308 32 C264 134 316 218 368 350 Z" fill="${a1}"/>
     <path d="M68 350 C96 210 176 92 288 86 C248 180 280 250 322 350 Z" fill="${a2}" opacity="0.65"/>
     <path d="M120 350 C142 240 202 156 266 156 C242 224 252 280 278 350 Z" fill="#0d234a" opacity="0.72"/>`,
    // 07: Full moon over dark sea
    `<defs><linearGradient id="g7" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#192a40"/><stop offset="48%" stop-color="#4d647d"/><stop offset="52%" stop-color="#142233"/><stop offset="100%" stop-color="#070d16"/></linearGradient></defs>
     <rect width="400" height="350" fill="url(#g7)"/>
     <circle cx="96" cy="96" r="22" fill="#eef4ff"/>
     <g fill="#d7e6ff" opacity="0.55">
       <rect x="70" y="192" width="52" height="4" rx="2"/><rect x="54" y="212" width="84" height="4" rx="2"/>
       <rect x="42" y="236" width="108" height="5" rx="2"/><rect x="64" y="264" width="70" height="4" rx="2"/>
       <rect x="52" y="294" width="92" height="4" rx="2"/>
     </g>`,
    // 08: Midnight studio coupe silhouette
    `<rect width="400" height="350" fill="#090d14"/>
     <rect x="24" y="42" width="352" height="6" fill="#d9e5f7" opacity="0.85"/>
     <path d="M44 236 L98 180 L236 166 L342 204 L366 236 Z" fill="${baseMid}" stroke="${a1}" stroke-width="3"/>
     <circle cx="114" cy="242" r="28" fill="#06090f" stroke="${a2}" stroke-width="5"/>
     <circle cx="294" cy="242" r="28" fill="#06090f" stroke="${a2}" stroke-width="5"/>
     <ellipse cx="200" cy="284" rx="164" ry="18" fill="${a1}" opacity="0.22"/>`,
  ];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 350">${scenes[idx % scenes.length]}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const makeProceduralHeroUri = (L: Look): string => {
  const skyTop = '#07224d';
  const skyMid = '#134785';
  const accentGlow = L.accent;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="hsky" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="55%" stop-color="${skyMid}"/>
        <stop offset="100%" stop-color="#35689e"/>
      </linearGradient>
      <linearGradient id="hsnow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2f6fb"/>
        <stop offset="100%" stop-color="#b7c6d8"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#hsky)"/>
    <ellipse cx="980" cy="430" rx="340" ry="110" fill="#d9e7f5" opacity="0.45"/>
    <ellipse cx="300" cy="360" rx="260" ry="80" fill="${accentGlow}" opacity="0.22"/>
    <polygon points="-40,720 492,154 612,186 1120,720" fill="url(#hsnow)"/>
    <polygon points="-40,720 492,154 456,368 238,720" fill="#182230" opacity="0.72"/>
    <polygon points="492,154 612,186 588,332 764,720 510,720 456,368" fill="#233142" opacity="0.46"/>
    <polygon points="84,720 264,458 430,720" fill="#1b2634" opacity="0.88"/>
    <polygon points="736,720 890,518 1180,720" fill="#121d2b" opacity="0.78"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

interface CornerBracketsProps {
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  scale: number;
  L: Look;
}

const CornerBrackets: React.FC<CornerBracketsProps> = ({ x, y, w, h, opacity, scale, L }) => {
  if (opacity <= 0.001) return null;
  const arm = 28;
  const stroke = 3.5;
  const pad = 12;
  const color = L.accent;

  const cornerBase: React.CSSProperties = {
    position: 'absolute',
    width: arm,
    height: arm,
    borderColor: color,
    borderStyle: 'solid',
    boxShadow: glow(color, 0.3),
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: x - pad,
        top: y - pad,
        width: w + pad * 2,
        height: h + pad * 2,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
        pointerEvents: 'none',
      }}
    >
      <div style={{ ...cornerBase, top: 0, left: 0, borderWidth: `${stroke}px 0 0 ${stroke}px` }} />
      <div style={{ ...cornerBase, top: 0, right: 0, borderWidth: `${stroke}px ${stroke}px 0 0` }} />
      <div style={{ ...cornerBase, bottom: 0, left: 0, borderWidth: `0 0 ${stroke}px ${stroke}px` }} />
      <div style={{ ...cornerBase, bottom: 0, right: 0, borderWidth: `0 ${stroke}px ${stroke}px 0` }} />
    </div>
  );
};

interface MediaLayerProps {
  src: string;
  hasMedia: boolean;
  L: Look;
  scale?: number;
}

const MediaLayer: React.FC<MediaLayerProps> = ({ src, hasMedia, L, scale = 1 }) => {
  const backing = L.dark ? '#0b0d12' : L.surface2;
  const imgStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
    transform: scale === 1 ? undefined : `scale(${scale})`,
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: backing,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {hasMedia ? <Img src={src} style={imgStyle} /> : <img src={src} alt="" style={imgStyle} />}
    </div>
  );
};

export const PhotoLetters: React.FC = () => {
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
  } = useShotAdapter(LOOKS.midnight);

  const titleText = hasCustomProps && anchorTitle.trim() ? anchorTitle.trim() : 'Blue Hour';
  const rawSub = hasCustomProps ? subtitle.trim() : '';
  const safeSub = rawSub && rawSub !== titleText ? rawSub : '';
  const rawBullet0 = hasCustomProps ? pickBullet(0, '').trim() : '';
  const safeBullet0 = rawBullet0 && rawBullet0 !== titleText && rawBullet0 !== safeSub ? rawBullet0 : '';
  const safeKicker = hasCustomProps ? kicker.trim() : '';
  const safeMetricVal = hasCustomProps ? metricValue.trim() : '';
  const safeMetricLabel = hasCustomProps ? metricLabel.trim() : '';

  const secondarySource = safeSub || safeKicker || safeBullet0 || safeMetricVal;
  const cellGlyphs = buildCellGlyphs(titleText, secondarySource, hasCustomProps);

  const heroSrc = hasMedia ? pickImage(0, HERO_FALLBACK) : makeProceduralHeroUri(L);

  // Phase 3: Viewfinder brackets around Cell 06 (index 5)
  const bracketIn = ramp(frame, 95, 9, EASE.snappy);
  const bracketOut = ramp(frame, 118, 7, EASE.smooth);
  const bracketOpacity = bracketIn * (1 - bracketOut);
  const bracketScale = mix(1.18, 1.0, bracketIn) * mix(1.0, 1.18, bracketOut);

  // Phase 3b: Hero image pops into Cell 06
  const heroPopP = ramp(frame, 106, 8, EASE.out);

  // Phase 4: Zoom from Cell 06 -> Fullscreen
  const zoomP = ramp(frame, 118, 16, ZOOM_EASE);
  const gridAwayScale = mix(1, 2.4, zoomP);
  const gridAwayOpacity = 1 - ramp(frame, 118, 12, EASE.smooth);

  // Phase 5: Pull back from Fullscreen -> Framed Hero Card
  const pullP = ramp(frame, 180, 16, EASE.smooth);

  // Unified Hero Container Geometry
  const xFull = mix(TARGET_X, 0, zoomP);
  const yFull = mix(TARGET_Y, 0, zoomP);
  const wFull = mix(CARD_W, STAGE_W, zoomP);
  const hFull = mix(CARD_H, STAGE_H, zoomP);
  const rFull = mix(16, 0, zoomP);

  const heroX = frame < 180 ? xFull : mix(0, FINAL_X, pullP);
  const heroY = frame < 180 ? yFull : mix(0, FINAL_Y, pullP);
  const heroW = frame < 180 ? wFull : mix(STAGE_W, FINAL_W, pullP);
  const heroH = frame < 180 ? hFull : mix(STAGE_H, FINAL_H, pullP);
  const heroR = frame < 180 ? rFull : mix(0, 24, pullP);

  const heroVisible = frame >= 106;
  const heroPopScale = frame < 118 ? mix(0.9, 1.0, heroPopP) : 1;
  const heroInnerDrift = frame >= 134 ? mix(1.03, 1.0, ramp(frame, 134, 44, EASE.out)) : 1.03;

  // Phase 4 Center Title (136f ~ 179f)
  const centerOut = ramp(frame, 171, 8, EASE.smooth);
  const showCenterTitle = frame >= 135 && frame <= 180;
  const titleIsCjk = hasCjk(titleText);
  const centerTitleSize = fitFontSize(titleText, titleIsCjk ? 124 : 142, 68, titleIsCjk ? 6.5 : 7.5);

  // Phase 5 Lower-Left Card Title (194f ~ 204f)
  const cardTitleP = ramp(frame, 194, 10, EASE.out);
  const cardTitleSize = fitFontSize(titleText, titleIsCjk ? 76 : 86, 46, titleIsCjk ? 6.5 : 7.8);

  // Phase 5 Bottom Caption (198f ~ 208f)
  const captionP = ramp(frame, 198, 10, EASE.out);

  const captionPrefix = hasCustomProps
    ? safeMetricLabel || (safeMetricVal ? safeKicker : '')
    : dz('Opens', 0);
  const captionAccent = hasCustomProps
    ? safeMetricVal || safeKicker
    : dz('May 14', 1);
  const captionTrail = hasCustomProps
    ? safeSub || safeBullet0
    : dz('Gallery Four', 2);
  const hasCaption = Boolean(captionPrefix || captionAccent || captionTrail);

  const gridLineColor = alpha(L.line, L.dark ? 0.34 : 0.42);
  const cardShadow = softShadow(0.55, { color: L.shadow, strength: L.dark ? 0.52 : 0.16 });
  const finalHeroShadow = softShadow(0.95, { color: L.shadow, strength: L.dark ? 0.65 : 0.22 });

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.5, y: 0.44 }}
      fill={{ x: 0.18, y: 0.82 }}
      intensity={0.82}
      vignette={L.dark ? 0.52 : 0.18}
      grain={0.03}
      breathe={0}
    >
      {/* Subtle architectural center grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`,
          backgroundSize: '44px 44px',
          backgroundPosition: 'center center',
          WebkitMaskImage:
            'radial-gradient(ellipse 46% 42% at 50% 50%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.28) 58%, rgba(0,0,0,0) 100%)',
          maskImage:
            'radial-gradient(ellipse 46% 42% at 50% 50%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.28) 58%, rgba(0,0,0,0) 100%)',
          opacity: frame < 134 ? gridAwayOpacity : mix(0, 0.55, pullP),
          pointerEvents: 'none',
        }}
      />

      {/* Phase 1 & 2: 4x2 Photo Grid -> Photo-Letters Mosaic */}
      {frame < 134 && (
        <AbsoluteFill
          style={{
            transform: `scale(${gridAwayScale})`,
            transformOrigin: `${TARGET_CX}px ${TARGET_CY}px`,
            opacity: gridAwayOpacity,
          }}
        >
          {ENTER_STARTS.map((enterStart, idx) => {
            const col = idx % COLS;
            const row = Math.floor(idx / COLS);
            const x = GRID_LEFT + col * (CARD_W + GAP_X);
            const y = GRID_TOP + row * (CARD_H + GAP_Y);

            const enterP = ramp(frame, enterStart, 10, EASE.out);
            const morphStart = 55 + idx * 3;
            const morphP = ramp(frame, morphStart, 10, EASE.smooth);

            const cardOpacity = enterP * (1 - ramp(frame, morphStart, 7, EASE.smooth));
            const cardScale = mix(0.86, 1.0, enterP) * mix(1.0, 0.94, morphP);
            const cardBlur = mix(16, 0, enterP) + mix(0, 8, morphP);

            const letterHideForHero = idx === TARGET_IDX ? 1 - heroPopP : 1;
            const letterOpacity = morphP * letterHideForHero;
            const letterScale = mix(0.9, 1.0, morphP);
            const letterBlur = mix(6, 0, morphP);

            const slotIdx = pickGridMediaSlot(idx, mediaCount);
            const cardSrc = hasMedia
              ? pickImage(slotIdx, GRID_FALLBACKS[idx])
              : makeProceduralCardUri(idx, L);

            const glyphMask = makeGlyphMaskUri(cellGlyphs[idx]);
            const badgeNum = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: CARD_W,
                  height: CARD_H,
                }}
              >
                {/* Photo Card Layer */}
                {cardOpacity > 0.002 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: `1px solid ${alpha(L.line, L.dark ? 0.52 : 0.72)}`,
                      boxShadow: cardShadow,
                      opacity: cardOpacity,
                      transform: `scale(${cardScale})`,
                      filter: cardBlur > 0.15 ? `blur(${cardBlur.toFixed(2)}px)` : undefined,
                    }}
                  >
                    <MediaLayer src={cardSrc} hasMedia={hasMedia} L={L} />
                    <div
                      style={{
                        position: 'absolute',
                        top: 14,
                        left: 14,
                        padding: '4px 9px',
                        borderRadius: 7,
                        background: L.dark ? 'rgba(8, 12, 20, 0.68)' : 'rgba(248, 250, 253, 0.84)',
                        border: `1px solid ${alpha(L.line, 0.55)}`,
                        color: L.ink,
                        fontFamily: FONT.mono,
                        fontSize: 16,
                        fontWeight: 600,
                        letterSpacing: '0.06em',
                        lineHeight: 1,
                      }}
                    >
                      {badgeNum}
                    </div>
                  </div>
                )}

                {/* Photo-Masked Letter Layer */}
                {letterOpacity > 0.002 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      opacity: letterOpacity,
                      transform: `scale(${letterScale})`,
                      filter:
                        letterBlur > 0.15
                          ? `blur(${letterBlur.toFixed(2)}px)`
                          : `drop-shadow(0 12px 24px ${alpha(L.shadow, L.dark ? 0.55 : 0.18)})`,
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        WebkitMaskImage: glyphMask,
                        maskImage: glyphMask,
                        WebkitMaskSize: '100% 100%',
                        maskSize: '100% 100%',
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                        background: L.dark ? '#131d2e' : L.surface2,
                      }}
                    >
                      <MediaLayer src={cardSrc} hasMedia={hasMedia} L={L} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {frame >= 30 && frame <= 52 && (
            <Sheen
              progress={ramp(frame, 30, 22, EASE.smooth)}
              color={L.accent}
              width={260}
              angle={-18}
              strength={L.dark ? 0.16 : 0.12}
            />
          )}

          <CornerBrackets
            x={TARGET_X}
            y={TARGET_Y}
            w={CARD_W}
            h={CARD_H}
            opacity={bracketOpacity}
            scale={bracketScale}
            L={L}
          />
        </AbsoluteFill>
      )}

      {/* Phase 3b, 4 & 5: Hero Media Container (Cell 06 -> Fullscreen -> Framed Card) */}
      {heroVisible && (
        <div
          style={{
            position: 'absolute',
            left: heroX,
            top: heroY,
            width: heroW,
            height: heroH,
            borderRadius: heroR,
            overflow: 'hidden',
            opacity: heroPopP,
            transform: heroPopScale === 1 ? undefined : `scale(${heroPopScale})`,
            transformOrigin: 'center center',
            border:
              heroR > 0.5
                ? `1px solid ${alpha(L.line, L.dark ? 0.58 : 0.78)}`
                : 'none',
            boxShadow:
              frame >= 180
                ? finalHeroShadow
                : heroR > 0.5
                  ? cardShadow
                  : 'none',
          }}
        >
          {videoUrl ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: L.dark ? '#0b0d12' : L.surface2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <OffthreadVideo
                src={videoUrl}
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  transform: `scale(${heroInnerDrift})`,
                }}
              />
            </div>
          ) : (
            <MediaLayer src={heroSrc} hasMedia={hasMedia} L={L} scale={heroInnerDrift} />
          )}

          {/* Protective dark radial scrim for Phase 4 centered title */}
          {showCenterTitle && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'radial-gradient(ellipse 64% 48% at 50% 50%, rgba(6, 10, 18, 0.56) 0%, rgba(6, 10, 18, 0.14) 68%, rgba(6, 10, 18, 0) 100%)',
                opacity: ramp(frame, 135, 10, EASE.out) * (1 - centerOut),
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Phase 4: Center Fullscreen Title */}
          {showCenterTitle && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 180px',
                opacity: 1 - centerOut,
                transform: `scale(${mix(1, 0.97, centerOut)})`,
                filter: centerOut > 0.01 ? `blur(${(centerOut * 8).toFixed(2)}px)` : undefined,
                pointerEvents: 'none',
              }}
            >
              <TextReveal
                text={titleText}
                start={136}
                by={titleIsCjk ? 'char' : 'word'}
                variant="blur"
                each={8}
                gap={titleIsCjk ? 2 : 4}
                ease={EASE.out}
                style={{
                  ...type(centerTitleSize, 700),
                  fontFamily: FONT.sans,
                  fontStyle: titleIsCjk ? 'normal' : 'italic',
                  color: '#f4f6fa',
                  textAlign: 'center',
                  lineHeight: 1.12,
                  whiteSpace: 'normal',
                  wordBreak: 'keep-all',
                  overflowWrap: 'break-word',
                  textShadow: '0 8px 32px rgba(4, 8, 16, 0.62)',
                  maxWidth: 1520,
                }}
              />
            </div>
          )}

          {/* Phase 5: Bottom-left protective scrim + lower-left title */}
          {frame >= 192 && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: '44%',
                background:
                  'linear-gradient(180deg, rgba(6, 10, 18, 0) 0%, rgba(6, 10, 18, 0.76) 100%)',
                opacity: cardTitleP,
                pointerEvents: 'none',
              }}
            />
          )}

          {frame >= 194 && (
            <div
              style={{
                position: 'absolute',
                left: 44,
                right: 44,
                bottom: 34,
                opacity: cardTitleP,
                transform: `translateY(${mix(18, 0, cardTitleP)}px)`,
                filter:
                  cardTitleP < 0.99 ? `blur(${mix(6, 0, cardTitleP).toFixed(2)}px)` : undefined,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  ...type(cardTitleSize, 700),
                  fontFamily: FONT.sans,
                  fontStyle: titleIsCjk ? 'normal' : 'italic',
                  color: '#f4f6fa',
                  lineHeight: 1.12,
                  whiteSpace: 'normal',
                  wordBreak: 'keep-all',
                  overflowWrap: 'break-word',
                  textShadow: '0 6px 24px rgba(4, 8, 16, 0.65)',
                  maxWidth: 1080,
                }}
              >
                {titleText}
              </div>
            </div>
          )}

          {/* Subtle finish sheen on framed card */}
          {frame >= 192 && frame <= 208 && (
            <Sheen
              progress={ramp(frame, 192, 16, EASE.smooth)}
              color={L.accent}
              width={240}
              angle={-20}
              strength={0.14}
            />
          )}
        </div>
      )}

      {/* Phase 5: Bottom Caption on adaptive Stage */}
      {frame >= 198 && hasCaption && (
        <div
          style={{
            position: 'absolute',
            left: FINAL_X,
            width: FINAL_W,
            top: FINAL_Y + FINAL_H + 38,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 10,
            opacity: captionP,
            transform: `translateY(${mix(14, 0, captionP)}px)`,
            fontFamily: FONT.sans,
            fontSize: 28,
            fontWeight: 500,
            letterSpacing: '0.01em',
            lineHeight: 1.35,
            textAlign: 'center',
          }}
        >
          {captionPrefix && <span style={{ color: L.ink2 }}>{captionPrefix}</span>}
          {captionAccent && (
            <span style={{ color: L.accent, fontWeight: 700 }}>{captionAccent}</span>
          )}
          {(captionPrefix || captionAccent) && captionTrail && (
            <span style={{ color: L.ink3 }}>·</span>
          )}
          {captionTrail && <span style={{ color: L.ink2 }}>{captionTrail}</span>}
        </div>
      )}
    </Stage>
  );
};