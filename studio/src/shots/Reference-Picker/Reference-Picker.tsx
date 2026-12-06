// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, mix, ramp, softShadow, FONT } from '../../_fixtures/Polish';
import { LOOKS, Look, TYPE, type, alpha, glow, springAt, stagger, Stage, Sheen } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark, dz, decorList } from '../../_fixtures/Brand';

export const REFERENCE_PICKER_DURATION = 240;

const FALLBACK_IMAGES = [
  'textures/live/projects-full.png',
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
] as const;

// 4x3 picker modal geometry (1920x1080)
const MODAL_W = 1320;
const MODAL_H = 840;
const MODAL_X = (1920 - MODAL_W) / 2; // 300
const MODAL_Y = (1080 - MODAL_H) / 2; // 120
const GRID_X = MODAL_X + 40; // 340
const GRID_Y = MODAL_Y + 100; // 220
const GRID_COLS = 4;
const GRID_GAP = 20;
const GRID_CARD_W = 295;
const GRID_CARD_H = 172;

// Selected cards in click order (matching reference choreography)
const SELECTED_GRID_INDICES = [1, 6, 5, 10] as const;
const CLICK_FRAMES = [40, 56, 68, 80] as const;
const STACK_ROTATIONS = [-9, 5, -4, 7] as const;
const STACK_OFFSETS: ReadonlyArray<{ x: number; y: number }> = [
  { x: -10, y: -4 },
  { x: 8, y: -2 },
  { x: -4, y: 4 },
  { x: 4, y: 2 },
];

// Left reference rail geometry
const RAIL_X = 200;
const RAIL_W = 280;
const RAIL_H = 156;
const RAIL_YS = [152, 356, 560, 764] as const;

// Right generator node geometry
const GEN_X = 880;
const GEN_Y = 120;
const GEN_W = 840;
const GEN_H = 840;
const GEN_PORT_YS = [315, 415, 515, 615] as const;

// CTA button centers for cursor targeting
const MODAL_CTA_POS = { x: 1470, y: 876 };
const GEN_CTA_POS = { x: GEN_X + GEN_W / 2, y: GEN_Y + GEN_H - 59 };

const gridCardRect = (idx: number) => {
  const col = idx % GRID_COLS;
  const row = Math.floor(idx / GRID_COLS);
  const x = GRID_X + col * (GRID_CARD_W + GRID_GAP);
  const y = GRID_Y + row * (GRID_CARD_H + GRID_GAP);
  return { x, y, w: GRID_CARD_W, h: GRID_CARD_H };
};

const gridBadgeCenter = (idx: number) => {
  const r = gridCardRect(idx);
  return { x: r.x + r.w - 24, y: r.y + 24 };
};

// Visual-width aware Chinese/Latin font scaling without truncating text
const estimateVisualUnits = (text: string): number => {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.56;
  }
  return Math.max(1, units);
};

const fitFontSize = (
  text: string,
  maxSize: number,
  minSize: number,
  maxWidth: number,
  maxLines = 2
): number => {
  const units = estimateVisualUnits(text);
  const singleLinePx = maxWidth / units;
  const multiLinePx = (maxWidth * maxLines * 0.92) / units;
  const target = units <= maxWidth / maxSize ? maxSize : Math.max(singleLinePx, multiLinePx);
  return Math.max(minSize, Math.min(maxSize, Math.round(target)));
};

// Deterministic SVG artwork generator for fallback mode (when hasMedia is false)
const makeSceneDataUri = (variant: number, L: Look): string => {
  const palettes: ReadonlyArray<[string, string, string, string]> = [
    ['#0b1b32', '#1c3e66', '#6da8d6', '#d9eeff'], // 0: glass atrium
    ['#071324', '#163252', '#527da3', '#eef6ff'], // 1: moonlit sea (Ref 1)
    ['#0d1e33', '#23476b', '#7ba4c7', '#dcecf8'], // 2: skyline reflection
    ['#0e1726', '#28394f', '#9c8a78', '#e6d3be'], // 3: alpine peak
    ['#102033', '#2c4c6b', '#87a8c4', '#e3eff7'], // 4: horizon figure
    ['#0c2138', '#1e4f78', '#5fa4cf', '#d7efff'], // 5: coastal palms (Ref 3)
    ['#132230', '#334e63', '#8ca5b8', '#e5eef5'], // 6: misty lake (Ref 2)
    ['#0a1929', '#1c3b57', '#6c8ea8', '#dce8f2'], // 7: ocean surf
    ['#081626', '#153859', '#4580ad', '#b8dcf5'], // 8: neon corridor
    ['#171f29', '#384654', '#7a8a99', '#cfd9e3'], // 9: dark dunes
    ['#1c2f42', '#4c6d87', '#9bb5c9', '#e8f1f8'], // 10: calm sail (Ref 4)
    ['#14212e', '#32485c', '#7c93a6', '#d8e3ec'], // 11: fog bridge
    ['#0f1c2e', '#243c54', '#d49a5a', '#ffe0ad'], // 12: dusk concrete house (Hero)
  ];

  const [c0, c1, c2, c3] = palettes[variant % palettes.length];
  const accent = L.accent;

  let body = '';
  if (variant === 12) {
    // Hero: quiet architectural house by the sea at dusk
    body = `
      <rect width="800" height="520" fill="url(#g)" />
      <rect x="0" y="340" width="800" height="180" fill="${c0}" opacity="0.88" />
      <rect x="0" y="340" width="800" height="2" fill="${c2}" opacity="0.45" />
      <polygon points="90,115 585,180 585,465 90,465" fill="#18202b" />
      <polygon points="140,165 535,208 535,425 140,425" fill="#0e141c" />
      <polygon points="245,180 520,210 520,415 245,415" fill="url(#warm)" opacity="0.92" />
      <line x1="390" y1="192" x2="390" y2="418" stroke="#18202b" stroke-width="14" />
      <line x1="245" y1="320" x2="525" y2="335" stroke="#18202b" stroke-width="10" />
      <polygon points="90,425 605,425 565,520 90,520" fill="#121922" />
      <rect x="255" y="428" width="240" height="70" fill="${c2}" opacity="0.22" />
      <circle cx="675" cy="145" r="46" fill="${c3}" opacity="0.14" />
    `;
  } else if (variant === 1) {
    // Moonlit sea
    body = `
      <rect width="320" height="186" fill="url(#g)" />
      <circle cx="96" cy="48" r="14" fill="${c3}" opacity="0.95" />
      <circle cx="96" cy="48" r="32" fill="${c3}" opacity="0.2" />
      <rect x="0" y="96" width="320" height="90" fill="${c0}" opacity="0.72" />
      <ellipse cx="96" cy="136" rx="54" ry="26" fill="${c3}" opacity="0.22" />
      <line x1="50" y1="108" x2="145" y2="108" stroke="${c3}" stroke-width="2" opacity="0.55" />
      <line x1="68" y1="122" x2="128" y2="122" stroke="${c3}" stroke-width="2" opacity="0.45" />
      <line x1="78" y1="138" x2="118" y2="138" stroke="${c3}" stroke-width="2" opacity="0.35" />
    `;
  } else if (variant === 6) {
    // Misty lake & twin peaks
    body = `
      <rect width="320" height="186" fill="url(#g)" />
      <polygon points="0,115 72,56 152,115" fill="${c0}" opacity="0.82" />
      <polygon points="155,115 248,46 320,104 320,115" fill="${c1}" opacity="0.9" />
      <rect x="0" y="114" width="320" height="72" fill="${c2}" opacity="0.32" />
      <polygon points="0,115 72,164 152,115" fill="${c0}" opacity="0.4" />
      <polygon points="155,115 248,172 320,124 320,115" fill="${c1}" opacity="0.42" />
    `;
  } else if (variant === 5) {
    // Coastal horizon with silhouettes
    body = `
      <rect width="320" height="186" fill="url(#g)" />
      <rect x="0" y="122" width="320" height="64" fill="${c0}" opacity="0.7" />
      <rect x="92" y="18" width="7" height="145" fill="#07111c" />
      <path d="M95,28 Q60,12 36,36 M95,28 Q132,10 156,34 M95,30 Q68,46 46,66" stroke="#07111c" stroke-width="5" fill="none" />
      <path d="M0,152 Q115,134 220,152 T320,148 L320,186 L0,186 Z" fill="${c0}" opacity="0.88" />
    `;
  } else if (variant === 10) {
    // Calm sail & sea mist
    body = `
      <rect width="320" height="186" fill="url(#g)" />
      <rect x="0" y="102" width="320" height="84" fill="${c1}" opacity="0.58" />
      <path d="M0,118 Q160,104 320,122 L320,186 L0,186 Z" fill="${c0}" opacity="0.35" />
      <polygon points="274,62 320,174 268,174" fill="${c3}" opacity="0.85" />
    `;
  } else {
    // Abstract architectural / landscape study
    const peakX = 70 + ((variant * 53) % 180);
    const barX = 40 + ((variant * 37) % 140);
    body = `
      <rect width="320" height="186" fill="url(#g)" />
      <circle cx="${peakX}" cy="58" r="24" fill="${c3}" opacity="0.22" />
      <polygon points="0,186 ${peakX},64 320,186" fill="${c0}" opacity="0.58" />
      <rect x="${barX}" y="94" width="96" height="92" fill="${c1}" opacity="0.6" />
      <line x1="0" y1="126" x2="320" y2="126" stroke="${accent}" stroke-width="1.5" opacity="0.28" />
    `;
  }

  const w = variant === 12 ? 800 : 320;
  const h = variant === 12 ? 520 : 186;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="${c0}" />
        <stop offset="58%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
      <linearGradient id="warm" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c2}" />
        <stop offset="100%" stop-color="${c3}" />
      </linearGradient>
    </defs>
    ${body}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

interface CursorProps {
  x: number;
  y: number;
  opacity: number;
  press: number;
}

const PointerCursor: React.FC<CursorProps> = ({ x, y, opacity, press }) => {
  if (opacity <= 0.01) return null;
  const scale = mix(1, 0.86, press);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity,
        transform: `translate(-4px, -3px) scale(${scale})`,
        transformOrigin: '4px 3px',
        pointerEvents: 'none',
        zIndex: 60,
        filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))',
      }}
    >
      <svg width="34" height="38" viewBox="0 0 28 32" fill="none">
        <path
          d="M3 2.5L23.5 16.2L14.2 18.2L18.4 27.6L14.2 29.4L10 20.1L3.5 25.4L3 2.5Z"
          fill="#ffffff"
          stroke="#0b0d12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

interface CardMediaProps {
  L: Look;
  useRealMedia: boolean;
  mediaSlot: number;
  fallbackIndex: number;
  svgVariant: number;
  pickImage: (index: number, fallbackStaticPath: string) => string;
}

const CardMedia: React.FC<CardMediaProps> = ({
  L,
  useRealMedia,
  mediaSlot,
  fallbackIndex,
  svgVariant,
  pickImage,
}) => {
  const backing = L.dark ? '#0b0d12' : L.surface2;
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
      {useRealMedia ? (
        <Img
          src={pickImage(mediaSlot, FALLBACK_IMAGES[fallbackIndex])}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : (
        <img
          src={makeSceneDataUri(svgVariant, L)}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      )}
    </div>
  );
};

export const ReferencePicker: React.FC = () => {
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

  // --- Phase progress calculations (all strictly 0..239, zero useVideoConfig) ---
  const modalIn = ramp(frame, 0, 14, EASE.out);
  const modalExit = ramp(frame, 104, 14, EASE.exit);
  const modalOpacity = modalIn * (1 - modalExit);
  const modalTranslateX = mix(0, -240, modalExit);
  const modalTranslateY = mix(18, 0, modalIn);
  const modalScale = mix(0.94, 1, modalIn) * mix(1, 0.96, modalExit);
  const modalBlur = mix(0, 8, modalExit);

  const circlesIn = ramp(frame, 20, 8, EASE.out);
  const badgeFadeOut = 1 - ramp(frame, 101, 6, EASE.exit);

  // Active selected count (0..4)
  let selectedCount = 0;
  for (let i = 0; i < CLICK_FRAMES.length; i++) {
    if (frame >= CLICK_FRAMES[i]) selectedCount++;
  }

  // Modal CTA button press at f 96
  const modalCtaPress =
    ramp(frame, 96, 3, EASE.out) * (1 - ramp(frame, 99, 5, EASE.smooth));
  const modalCtaActive = ramp(frame, 80, 8, EASE.out);

  // Stack convergence & left-shift when Generator Card enters
  const gatherP = ramp(frame, 104, 14, EASE.snappy);
  const stackShiftP = ramp(frame, 114, 12, EASE.smooth);
  const stackCenterX = mix(960, 850, stackShiftP);
  const stackCenterY = 540;

  // Generator Card entrance (f 114..128)
  const genIn = ramp(frame, 114, 14, EASE.out);
  const genTx = mix(56, 0, genIn);
  const genScale = mix(0.95, 1, genIn);

  // Generator CTA press at f 176
  const genCtaPress =
    ramp(frame, 176, 3, EASE.out) * (1 - ramp(frame, 179, 5, EASE.smooth));

  // Placeholder icon & shimmer & final hero wipe
  const placeholderOp =
    ramp(frame, 146, 8, EASE.out) * (1 - ramp(frame, 176, 5, EASE.exit));
  const sheen1 = ramp(frame, 178, 11, EASE.smooth);
  const sheen2 = ramp(frame, 185, 10, EASE.smooth);
  const shimmerActive = frame >= 178 && frame <= 196;
  const heroReveal = ramp(frame, 188, 16, EASE.out);
  const scanEdgeOp =
    heroReveal > 0.02 && heroReveal < 0.99
      ? Math.sin(heroReveal * Math.PI) * 0.95
      : 0;
  const statusPillP = ramp(frame, 196, 10, EASE.overshoot);

  // --- Cursor trajectory (Segment 1: f 28..106, Segment 2: f 164..184) ---
  const p0 = { x: 1050, y: 680 };
  const p1 = gridBadgeCenter(SELECTED_GRID_INDICES[0]);
  const p2 = gridBadgeCenter(SELECTED_GRID_INDICES[1]);
  const p3 = gridBadgeCenter(SELECTED_GRID_INDICES[2]);
  const p4 = gridBadgeCenter(SELECTED_GRID_INDICES[3]);
  const p5 = MODAL_CTA_POS;

  let cursorX = p0.x;
  let cursorY = p0.y;
  let cursorOp = 0;
  let cursorPress = 0;

  if (frame >= 28 && frame <= 106) {
    cursorOp =
      ramp(frame, 28, 6, EASE.out) * (1 - ramp(frame, 100, 6, EASE.exit));
    const t1 = ramp(frame, 28, 10, EASE.smooth);
    const t2 = ramp(frame, 44, 10, EASE.smooth);
    const t3 = ramp(frame, 58, 8, EASE.smooth);
    const t4 = ramp(frame, 70, 8, EASE.smooth);
    const t5 = ramp(frame, 82, 12, EASE.smooth);

    cursorX = p0.x;
    cursorY = p0.y;
    cursorX = mix(cursorX, p1.x, t1);
    cursorY = mix(cursorY, p1.y, t1);
    cursorX = mix(cursorX, p2.x, t2);
    cursorY = mix(cursorY, p2.y, t2);
    cursorX = mix(cursorX, p3.x, t3);
    cursorY = mix(cursorY, p3.y, t3);
    cursorX = mix(cursorX, p4.x, t4);
    cursorY = mix(cursorY, p4.y, t4);
    cursorX = mix(cursorX, p5.x, t5);
    cursorY = mix(cursorY, p5.y, t5);

    for (const cf of [...CLICK_FRAMES, 96]) {
      if (frame >= cf && frame < cf + 7) {
        cursorPress =
          ramp(frame, cf, 3, EASE.out) * (1 - ramp(frame, cf + 3, 4, EASE.smooth));
      }
    }
  } else if (frame >= 164 && frame <= 184) {
    cursorOp =
      ramp(frame, 164, 6, EASE.out) * (1 - ramp(frame, 179, 5, EASE.exit));
    const tg = ramp(frame, 164, 10, EASE.smooth);
    cursorX = mix(1660, GEN_CTA_POS.x, tg);
    cursorY = mix(1020, GEN_CTA_POS.y, tg);
    cursorPress = genCtaPress;
  }

  // --- Copy & Brand resolution (multi-channel isolated, zero hard slice) ---
  const modalTitleText = kicker.trim() || dz('选取参考素材', 0);
  const modalTabs = decorList(['灵感库', '上传']);
  const genHeaderLabel = kicker.trim() || BRAND.name;
  const heroTitleText = anchorTitle.trim() || dz('多维参考融合生成', 1);
  const heroSubtitleText =
    subtitle.trim() && subtitle.trim() !== heroTitleText ? subtitle.trim() : '';
  const heroTitleSize = fitFontSize(heroTitleText, 34, 22, GEN_W - 72, 2);
  const modalTitleSize = fitFontSize(modalTitleText, 32, 22, 540, 1);

  const statusText = metricValue.trim()
    ? `${metricValue.trim()}${metricLabel.trim() ? ` · ${metricLabel.trim()}` : ''}`
    : metricLabel.trim() || dz('合成已就绪', 4);

  const refLabels = [0, 1, 2, 3].map((i) => {
    const fallback = `${dz('参考素材', i)} ${i + 1}`;
    const raw = pickBullet(i, fallback).trim();
    return raw && raw !== heroTitleText ? raw : fallback;
  });

  // Grid media slot resolver avoiding collision with hero slot 0
  const getSecondarySlot = (seq: number): number => {
    if (mediaCount <= 1) return 0;
    return 1 + (seq % (mediaCount - 1));
  };

  // Subtle architectural grid color matched to theme
  const gridLineColor = alpha(L.line, L.dark ? 0.28 : 0.45);
  const pillSurface = L.dark
    ? 'rgba(13, 17, 24, 0.88)'
    : 'rgba(255, 255, 255, 0.94)';
  const pillInk = L.dark ? '#f4f6fa' : '#12161f';

  return (
    <Stage
      look={L}
      keyLight={{ x: 0.72, y: 0.2 }}
      fill={{ x: 0.2, y: 0.78 }}
      intensity={0.85}
      vignette={0.34}
      grain={0.02}
      breathe={0}
    >
      {/* Subtle radial canvas grid backdrop */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${gridLineColor} 1px, transparent 1px), linear-gradient(90deg, ${gridLineColor} 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
          maskImage:
            'radial-gradient(ellipse 68% 68% at 50% 50%, rgba(0,0,0,0.72) 0%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 68% 68% at 50% 50%, rgba(0,0,0,0.72) 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* PHASE 1 & 2: Picker Modal & 8 unselected background cards */}
      {modalOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: MODAL_X,
            top: MODAL_Y,
            width: MODAL_W,
            height: MODAL_H,
            borderRadius: 28,
            background: L.surface,
            border: `1px solid ${alpha(L.line, 0.9)}`,
            boxShadow: softShadow(4, {
              color: L.shadow,
              strength: L.dark ? 0.65 : 0.18,
            }),
            opacity: modalOpacity,
            transform: `translate(${modalTranslateX}px, ${modalTranslateY}px) scale(${modalScale})`,
            filter: modalBlur > 0.2 ? `blur(${modalBlur}px)` : undefined,
            overflow: 'hidden',
            zIndex: 10,
          }}
        >
          {/* Modal top specular reflection */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `linear-gradient(135deg, ${alpha(L.light, L.dark ? 0.06 : 0.35)} 0%, transparent 45%)`,
              pointerEvents: 'none',
            }}
          />

          {/* Modal Header */}
          <div
            style={{
              position: 'absolute',
              left: 40,
              right: 40,
              top: 28,
              height: 52,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                ...type(modalTitleSize, 600),
                fontFamily: FONT.sans,
                color: L.ink,
                letterSpacing: '-0.02em',
                fontStyle: 'italic',
              }}
            >
              {modalTitleText}
            </div>

            {!hasCustomProps && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: 4,
                  borderRadius: 12,
                  background: L.surface2,
                  border: `1px solid ${alpha(L.line, 0.8)}`,
                }}
              >
                {modalTabs.map((tab, ti) => (
                  <div
                    key={tab}
                    style={{
                      padding: '7px 18px',
                      borderRadius: 8,
                      background: ti === 0 ? L.surface : 'transparent',
                      color: ti === 0 ? L.ink : L.ink3,
                      fontFamily: FONT.sans,
                      fontSize: TYPE.label - 3,
                      fontWeight: ti === 0 ? 600 : 500,
                      boxShadow:
                        ti === 0
                          ? softShadow(1, { color: L.shadow, strength: 0.14 })
                          : undefined,
                    }}
                  >
                    {tab}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 8 Unselected Grid Cards */}
          {Array.from({ length: 12 }).map((_, idx) => {
            if ((SELECTED_GRID_INDICES as ReadonlyArray<number>).includes(idx)) {
              return null;
            }
            const rect = gridCardRect(idx);
            const cardIn = ramp(
              frame,
              4 + stagger(idx, 12, 14, EASE.out),
              10,
              EASE.out
            );
            // 修复：director-index.json 声明本动效 min_images=1（接受最少 1 张真实素材），
            // 但原逻辑要求 mediaCount>=5 才使用真图，导致 1~4 张素材（customs/外贸类常见情况）
            // 时 8 张背景卡全部回退成假山峰SVG占位图。改为与组件自身注释"fallback mode (when
            // hasMedia is false)"一致：只要有素材就用真图（素材不足时 pickImage 内部循环复用）。
            const useReal = hasMedia;
            const slot = getSecondarySlot(idx + 3);

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: rect.x - MODAL_X,
                  top: rect.y - MODAL_Y,
                  width: rect.w,
                  height: rect.h,
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: `1px solid ${alpha(L.line, 0.65)}`,
                  opacity: cardIn,
                  transform: `translateY(${mix(14, 0, cardIn)}px) scale(${mix(0.92, 1, cardIn)})`,
                }}
              >
                <CardMedia
                  L={L}
                  useRealMedia={useReal}
                  mediaSlot={slot}
                  fallbackIndex={1 + (idx % 4)}
                  svgVariant={idx}
                  pickImage={pickImage}
                />
                {/* Unselected corner ring */}
                <div
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    border: '2px solid rgba(255,255,255,0.78)',
                    background: 'rgba(11,13,18,0.42)',
                    opacity: circlesIn * badgeFadeOut,
                    transform: `scale(${mix(0.8, 1, circlesIn)})`,
                  }}
                />
              </div>
            );
          })}

          {/* Modal Footer */}
          <div
            style={{
              position: 'absolute',
              left: 40,
              right: 40,
              bottom: 30,
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                fontFamily: FONT.sans,
                fontSize: TYPE.label,
              }}
            >
              <span
                style={{
                  fontFamily: FONT.mono,
                  fontWeight: 700,
                  color: L.ink,
                  fontSize: TYPE.label + 2,
                }}
              >
                {selectedCount}
              </span>
              <span style={{ color: L.ink2, fontWeight: 500 }}>
                {dz('已选', 2)}
              </span>
            </div>

            <div
              style={{
                width: 224,
                height: 54,
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                background:
                  selectedCount > 0
                    ? alpha(L.accent, mix(0.45, 1, modalCtaActive))
                    : alpha(L.accent, 0.25),
                color: selectedCount > 0 ? L.onAccent : L.ink2,
                fontFamily: FONT.sans,
                fontSize: TYPE.label - 1,
                fontWeight: 600,
                transform: `scale(${mix(1, 0.94, modalCtaPress)})`,
                boxShadow:
                  modalCtaActive > 0.1
                    ? glow(L.accent, 0.42 * modalCtaActive)
                    : undefined,
                border: `1px solid ${alpha(L.accent, 0.45)}`,
              }}
            >
              <span>+</span>
              <span>{dz('添加到画布', 3)}</span>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 4: SVG Bézier Wires connecting Left Reference Rail -> Right Generator Node */}
      {frame >= 142 && (
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 22,
          }}
        >
          {RAIL_YS.map((ry, i) => {
            const x0 = RAIL_X + RAIL_W;
            const y0 = ry + RAIL_H / 2;
            const x1 = GEN_X;
            const y1 = GEN_PORT_YS[i];
            const d = `M ${x0} ${y0} C ${x0 + 185} ${y0}, ${x1 - 185} ${y1}, ${x1} ${y1}`;

            const drawP = ramp(frame, 144 + i * 3, 16, EASE.smooth);
            const portPop = ramp(frame, 156 + i * 3, 8, EASE.overshoot);
            const pulseP = ramp(frame, 176 + i * 2, 16, EASE.smooth);
            const pulseOp =
              frame >= 176 + i * 2 && frame <= 194 + i * 2
                ? Math.sin(pulseP * Math.PI) * 0.95
                : 0;

            return (
              <g key={i}>
                {/* Base Bézier wire */}
                <path
                  d={d}
                  fill="none"
                  stroke={alpha(L.accent, L.dark ? 0.78 : 0.85)}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="100 100"
                  strokeDashoffset={100 * (1 - drawP)}
                />
                {/* Energy pulse along wire during generation */}
                {pulseOp > 0.01 && (
                  <path
                    d={d}
                    fill="none"
                    stroke={L.accent2}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="16 100"
                    strokeDashoffset={100 - pulseP * 116}
                    opacity={pulseOp}
                  />
                )}
                {/* Output port on Reference Card right edge */}
                <circle
                  cx={x0}
                  cy={y0}
                  r={5.5 * ramp(frame, 138 + i * 3, 7, EASE.out)}
                  fill={L.surface}
                  stroke={L.accent}
                  strokeWidth={2.2}
                />
                {/* Input port on Generator Card left edge */}
                <circle
                  cx={x1}
                  cy={y1}
                  r={6 * portPop}
                  fill={L.surface}
                  stroke={L.accent}
                  strokeWidth={2.4}
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* PHASE 3 & 4: Right Generator Node Card */}
      {genIn > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: GEN_X,
            top: GEN_Y,
            width: GEN_W,
            height: GEN_H,
            borderRadius: 28,
            background: L.surface,
            border: `1px solid ${alpha(L.line, 0.9)}`,
            boxShadow: softShadow(4, {
              color: L.shadow,
              strength: L.dark ? 0.65 : 0.2,
            }),
            padding: '28px 32px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: genIn,
            transform: `translateX(${genTx}px) scale(${genScale})`,
            zIndex: 20,
          }}
        >
          {/* Node Brand / Kicker Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShotcraftMark size={26} tone={L.dark ? 'light' : 'dark'} />
            <div
              style={{
                fontFamily: FONT.sans,
                fontSize: TYPE.label,
                fontWeight: 700,
                color: L.ink,
                letterSpacing: '-0.01em',
              }}
            >
              {genHeaderLabel}
            </div>
          </div>

          {/* Anchor Title & Optional Subtitle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                fontFamily: FONT.sans,
                fontSize: heroTitleSize,
                fontWeight: 600,
                lineHeight: 1.25,
                color: L.ink,
                whiteSpace: 'normal',
                wordBreak: 'keep-all',
                overflowWrap: 'break-word',
              }}
            >
              {heroTitleText}
            </div>
            {heroSubtitleText && (
              <div
                style={{
                  fontFamily: FONT.sans,
                  fontSize: TYPE.label - 2,
                  fontWeight: 400,
                  lineHeight: 1.35,
                  color: L.ink2,
                  whiteSpace: 'normal',
                  wordBreak: 'keep-all',
                  overflowWrap: 'break-word',
                }}
              >
                {heroSubtitleText}
              </div>
            )}
          </div>

          {/* Hero Output Preview Frame */}
          <div
            style={{
              flex: 1,
              minHeight: 460,
              borderRadius: 18,
              background: L.dark ? '#0b0d12' : L.surface2,
              border: `1px solid ${alpha(L.line, 0.85)}`,
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Empty Image Placeholder Icon */}
            {placeholderOp > 0.01 && (
              <div style={{ opacity: placeholderOp * 0.45 }}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="16"
                    rx="3"
                    stroke={L.ink3}
                    strokeWidth="1.6"
                  />
                  <circle cx="9" cy="10" r="1.6" fill={L.ink3} />
                  <path
                    d="M5 17L10 12.5L13.5 15.5L16.5 13L19 16"
                    stroke={L.ink3}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}

            {/* Shimmer Sweeps while generating */}
            {shimmerActive && (
              <>
                <Sheen
                  progress={sheen1}
                  color={L.dark ? '#ffffff' : L.accent}
                  width={0.34}
                  angle={22}
                  strength={L.dark ? 0.24 : 0.22}
                />
                <Sheen
                  progress={sheen2}
                  color={L.accent2}
                  width={0.28}
                  angle={22}
                  strength={L.dark ? 0.2 : 0.18}
                />
              </>
            )}

            {/* Revealed Hero Output Media (mediaUrls[0] or videoUrl) */}
            {heroReveal > 0.005 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  clipPath: `inset(0 ${(1 - heroReveal) * 100}% 0 0)`,
                  background: L.dark ? '#0b0d12' : L.surface2,
                }}
              >
                {videoUrl ? (
                  <OffthreadVideo
                    src={videoUrl}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                    }}
                  />
                ) : hasMedia ? (
                  <Img
                    src={pickImage(0, FALLBACK_IMAGES[0])}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                    }}
                  />
                ) : (
                  <img
                    src={makeSceneDataUri(12, L)}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                    }}
                  />
                )}
              </div>
            )}

            {/* Luminous Wipe Scan Edge */}
            {scanEdgeOp > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${heroReveal * 100}%`,
                  width: 3,
                  background: L.accent2,
                  boxShadow: glow(L.accent, 0.9),
                  opacity: scanEdgeOp,
                  transform: 'translateX(-1.5px)',
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Floating Status Pill (bottom-left) */}
            {statusPillP > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  left: 20,
                  bottom: 20,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 18px',
                  borderRadius: 999,
                  background: pillSurface,
                  border: `1px solid ${alpha(L.line, 0.9)}`,
                  boxShadow: softShadow(2, { color: L.shadow, strength: 0.35 }),
                  opacity: Math.min(1, statusPillP),
                  transform: `translateY(${mix(10, 0, statusPillP)}px) scale(${mix(0.84, 1, statusPillP)})`,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: L.accent,
                    color: L.onAccent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    fontFamily: FONT.sans,
                  }}
                >
                  ✓
                </div>
                <span
                  style={{
                    fontFamily: FONT.sans,
                    fontSize: TYPE.label - 3,
                    fontWeight: 600,
                    color: pillInk,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {statusText}
                </span>
              </div>
            )}
          </div>

          {/* Generator Bottom CTA Button */}
          <div
            style={{
              height: 62,
              borderRadius: 15,
              background: `linear-gradient(180deg, ${L.accent} 0%, ${alpha(L.accent, 0.86)} 100%)`,
              color: L.onAccent,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              fontFamily: FONT.sans,
              fontSize: TYPE.label,
              fontWeight: 700,
              boxShadow: glow(L.accent, 0.4),
              transform: `scale(${mix(1, 0.95, genCtaPress)})`,
            }}
          >
            <span>✦</span>
            <span>{dz('生成画面', 5)}</span>
          </div>
        </div>
      )}

      {/* DEDICATED TOP LAYER (zIndex 30): 4 Selected Cards morphing Grid -> Stack -> Left Rail */}
      {SELECTED_GRID_INDICES.map((gridIdx, selIdx) => {
        const gRect = gridCardRect(gridIdx);
        const cardIn = ramp(
          frame,
          4 + stagger(gridIdx, 12, 14, EASE.out),
          10,
          EASE.out
        );

        const clickFrame = CLICK_FRAMES[selIdx];
        const isSelected = frame >= clickFrame;
        const badgeSpring = springAt(frame, clickFrame, {
          damping: 14,
          stiffness: 260,
        });
        const cardPress =
          ramp(frame, clickFrame, 3, EASE.out) *
          (1 - ramp(frame, clickFrame + 3, 4, EASE.smooth));

        // Deal out from stack -> left reference rail
        const dealP = ramp(frame, 122 + selIdx * 3, 14, EASE.snappy);
        const labelIn = ramp(frame, 136 + selIdx * 3, 8, EASE.out);

        // Interpolate X, Y, W, H, Rotation across 3 keyframes: Grid -> Stack -> Rail
        const stackX = stackCenterX - GRID_CARD_W / 2 + STACK_OFFSETS[selIdx].x;
        const stackY = stackCenterY - GRID_CARD_H / 2 + STACK_OFFSETS[selIdx].y;

        const xToStack = mix(gRect.x, stackX, gatherP);
        const yToStack = mix(gRect.y, stackY, gatherP);
        const x = mix(xToStack, RAIL_X, dealP);
        const y = mix(yToStack, RAIL_YS[selIdx], dealP);

        const w = mix(GRID_CARD_W, RAIL_W, dealP);
        const h = mix(GRID_CARD_H, RAIL_H, dealP);

        const rotToStack = mix(0, STACK_ROTATIONS[selIdx], gatherP);
        const rot = mix(rotToStack, 0, dealP);

        const liftScale =
          mix(0.92, 1, cardIn) *
          mix(1, 0.96, cardPress) *
          mix(1, 1.04, gatherP * (1 - dealP));

        const borderActive = isSelected ? badgeFadeOut : 0;
        // 修复：同上——4 张"已选中"大卡同样被要求 mediaCount>1，单张素材时连选中卡
        // 也会退化成假图，与"min_images=1"的素材契约相悖。改为只要有素材就用真图。
        const useReal = hasMedia;
        const slot = getSecondarySlot(selIdx);

        return (
          <React.Fragment key={gridIdx}>
            {/* Left Rail Reference Label */}
            {labelIn > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  left: RAIL_X,
                  top: RAIL_YS[selIdx] - 30,
                  width: RAIL_W,
                  fontFamily: FONT.sans,
                  fontSize: TYPE.label - 3,
                  fontWeight: 600,
                  color: L.ink2,
                  opacity: labelIn,
                  transform: `translateY(${mix(8, 0, labelIn)}px)`,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  zIndex: 28,
                }}
              >
                {refLabels[selIdx]}
              </div>
            )}

            {/* Animated Card */}
            <div
              style={{
                position: 'absolute',
                left: x,
                top: y + mix(14, 0, cardIn) * (1 - gatherP),
                width: w,
                height: h,
                borderRadius: 14,
                overflow: 'hidden',
                opacity: cardIn,
                transform: `rotate(${rot}deg) scale(${liftScale})`,
                border:
                  borderActive > 0.05
                    ? `2.5px solid ${alpha(L.accent, borderActive)}`
                    : `1px solid ${alpha(L.line, 0.85)}`,
                boxShadow:
                  borderActive > 0.05
                    ? `${glow(L.accent, 0.35 * borderActive)}, ${softShadow(2, { color: L.shadow, strength: 0.35 })}`
                    : softShadow(gatherP > 0.05 ? 3 : 1, {
                        color: L.shadow,
                        strength: L.dark ? 0.55 : 0.18,
                      }),
                zIndex: 30 + selIdx,
              }}
            >
              <CardMedia
                L={L}
                useRealMedia={useReal}
                mediaSlot={slot}
                fallbackIndex={selIdx + 1}
                svgVariant={gridIdx}
                pickImage={pickImage}
              />

              {/* Unselected Circle / Selected Number Badge */}
              {circlesIn * badgeFadeOut > 0.01 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: isSelected ? L.accent : 'rgba(11,13,18,0.42)',
                    border: isSelected
                      ? `2px solid ${L.accent}`
                      : '2px solid rgba(255,255,255,0.78)',
                    color: L.onAccent,
                    fontFamily: FONT.mono,
                    fontSize: 13,
                    fontWeight: 700,
                    opacity: circlesIn * badgeFadeOut,
                    transform: isSelected
                      ? `scale(${mix(0.65, 1, badgeSpring)})`
                      : `scale(${mix(0.8, 1, circlesIn)})`,
                  }}
                >
                  {isSelected ? selIdx + 1 : ''}
                </div>
              )}
            </div>
          </React.Fragment>
        );
      })}

      {/* Interactive Pointer Cursor */}
      <PointerCursor
        x={cursorX}
        y={cursorY}
        opacity={cursorOp}
        press={cursorPress}
      />
    </Stage>
  );
};