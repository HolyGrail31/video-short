// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, bezier, mix, ramp, softShadow, FONT } from '../../_fixtures/Polish';
import { LOOKS, Look, TYPE, type, alpha, glow, springAt, Stage, Sheen } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark, dz } from '../../_fixtures/Brand';

export const ENDLESS_ZOOM_DURATION = 240;

const STAGE_W = 1920;
const STAGE_H = 1080;
const BASE_SCALE = 0.76;
const ZOOM_EASE = bezier(0.65, 0, 0.35, 1);
const MORPH_EASE = bezier(0.22, 1, 0.36, 1);

interface PortalSpec {
  cx: number;
  cy: number;
  r: number;
}

const PORTALS: readonly PortalSpec[] = [
  { cx: 0.33, cy: 0.65, r: 0.24 }, // Portal 1 inside Level 0 (lower-left)
  { cx: 0.23, cy: 0.26, r: 0.22 }, // Portal 2 inside Level 1 (upper-left)
  { cx: 0.75, cy: 0.57, r: 0.20 }, // Portal 3 inside Level 2 (middle-right)
];

const FALLBACK_PATHS: readonly string[] = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
];

interface LevelBox {
  cx: number;
  cy: number;
  scale: number;
}

const computeLevelBoxes = (frame: number): { boxes: LevelBox[]; activeHudIndex: number; rawZoom: number } => {
  const boxes: LevelBox[] = [
    { cx: 0.5, cy: 0.5, scale: BASE_SCALE },
    { cx: 0.5, cy: 0.5, scale: BASE_SCALE * PORTALS[0].r },
    { cx: 0.5, cy: 0.5, scale: BASE_SCALE * PORTALS[0].r * PORTALS[1].r },
    { cx: 0.5, cy: 0.5, scale: BASE_SCALE * PORTALS[0].r * PORTALS[1].r * PORTALS[2].r },
  ];

  const propagateFrom = (anchorIndex: number) => {
    for (let i = anchorIndex - 1; i >= 0; i--) {
      const p = PORTALS[i];
      const child = boxes[i + 1];
      const scale = child.scale / p.r;
      boxes[i] = {
        scale,
        cx: child.cx - scale * (p.cx - 0.5),
        cy: child.cy - scale * (p.cy - 0.5),
      };
    }
    for (let i = anchorIndex; i < 3; i++) {
      const p = PORTALS[i];
      const parent = boxes[i];
      const scale = parent.scale * p.r;
      boxes[i + 1] = {
        scale,
        cx: parent.cx + parent.scale * (p.cx - 0.5),
        cy: parent.cy + parent.scale * (p.cy - 0.5),
      };
    }
  };

  if (frame < 66) {
    // Segment 0: Level 0 resting (f0..f44) -> Zoom Dive 1 into Portal 1 (f44..f66)
    const p0 = ramp(frame, 44, 22, ZOOM_EASE);
    const wStart = BASE_SCALE * PORTALS[0].r;
    const xStart = 0.5 + BASE_SCALE * (PORTALS[0].cx - 0.5);
    const yStart = 0.5 + BASE_SCALE * (PORTALS[0].cy - 0.5);
    const s1 = Math.pow(wStart, 1 - p0);
    const lam = (1 - s1) / (1 - wStart);
    boxes[1] = {
      scale: s1,
      cx: 0.5 + (xStart - 0.5) * lam,
      cy: 0.5 + (yStart - 0.5) * lam,
    };
    propagateFrom(1);
    const activeHudIndex = frame < 55 ? 0 : 1;
    const rawZoom = boxes[0].scale / BASE_SCALE;
    return { boxes, activeHudIndex, rawZoom };
  }

  if (frame < 106) {
    // Segment 1: Level 1 hold micro-drift (f66..f84) -> Zoom Dive 2 into Portal 2 (f84..f106)
    const drift = 0.045 * ramp(frame, 66, 18, EASE.linear);
    const dive = 0.955 * ramp(frame, 84, 22, ZOOM_EASE);
    const p1 = drift + dive;
    const wStart = PORTALS[1].r;
    const xStart = PORTALS[1].cx;
    const yStart = PORTALS[1].cy;
    const s2 = Math.pow(wStart, 1 - p1);
    const lam = (1 - s2) / (1 - wStart);
    boxes[2] = {
      scale: s2,
      cx: 0.5 + (xStart - 0.5) * lam,
      cy: 0.5 + (yStart - 0.5) * lam,
    };
    propagateFrom(2);
    const activeHudIndex = frame < 95 ? 1 : 2;
    const rawZoom = boxes[0].scale / BASE_SCALE;
    return { boxes, activeHudIndex, rawZoom };
  }

  if (frame < 148) {
    // Segment 2: Level 2 hold micro-drift (f106..f124) -> Zoom Dive 3 into Portal 3 (f124..f148)
    const drift = 0.04 * ramp(frame, 106, 18, EASE.linear);
    const dive = 0.96 * ramp(frame, 124, 24, ZOOM_EASE);
    const p2 = drift + dive;
    const wStart = PORTALS[2].r;
    const xStart = PORTALS[2].cx;
    const yStart = PORTALS[2].cy;
    const s3 = Math.pow(wStart, 1 - p2);
    const lam = (1 - s3) / (1 - wStart);
    boxes[3] = {
      scale: s3,
      cx: 0.5 + (xStart - 0.5) * lam,
      cy: 0.5 + (yStart - 0.5) * lam,
    };
    propagateFrom(3);
    const activeHudIndex = frame < 136 ? 2 : 3;
    const rawZoom = boxes[0].scale / BASE_SCALE;
    return { boxes, activeHudIndex, rawZoom };
  }

  // Segment 3: Level 3 full-bleed hold & gentle creep (f148..f164), then morph (f164+)
  const creep = mix(1, 1.045, ramp(frame, 148, 16, EASE.linear));
  boxes[3] = { cx: 0.5, cy: 0.5, scale: 1 };
  propagateFrom(3);
  const rawZoom = (boxes[0].scale / BASE_SCALE) * creep;
  return { boxes, activeHudIndex: 3, rawZoom };
};

const visualUnits = (text: string): number => {
  let u = 0;
  for (const ch of text) {
    u += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 2 : 1.05;
  }
  return u;
};

const splitHeadline = (raw: string): [string, string] => {
  const s = raw.trim();
  if (!s) return ['', ''];

  // Prefer natural punctuation split near the middle
  const punctMatches: number[] = [];
  for (let i = 1; i < s.length - 1; i++) {
    if (/[，,、：:—\-|]/.test(s[i])) {
      punctMatches.push(i);
    }
  }
  if (punctMatches.length > 0) {
    const mid = s.length / 2;
    let best = punctMatches[0];
    for (const idx of punctMatches) {
      if (Math.abs(idx - mid) < Math.abs(best - mid)) best = idx;
    }
    return [s.slice(0, best + 1), s.slice(best + 1)];
  }

  // Space-delimited phrasing (e.g. English or spaced Chinese)
  if (s.includes(' ')) {
    const words = s.split(' ');
    if (words.length >= 2) {
      const half = Math.ceil(words.length / 2);
      return [`${words.slice(0, half).join(' ')} `, words.slice(half).join(' ')];
    }
  }

  // Pure compact CJK string: split cleanly at midpoint without losing any char
  const chars = Array.from(s);
  if (chars.length <= 3) return [s, ''];
  const cut = Math.floor(chars.length / 2);
  return [chars.slice(0, cut).join(''), chars.slice(cut).join('')];
};

const buildFallbackSvg = (levelIndex: number, L: Look): string => {
  const accent = L.accent;
  const accent2 = L.accent2;

  if (levelIndex === 0) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
      <defs>
        <linearGradient id="sky0" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dfe8f0"/>
          <stop offset="48%" stop-color="#c4d4e0"/>
          <stop offset="50%" stop-color="#7c98ad"/>
          <stop offset="100%" stop-color="#2a4458"/>
        </linearGradient>
        <linearGradient id="mist0" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
          <stop offset="50%" stop-color="#ffffff" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0.25"/>
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#sky0)"/>
      <path d="M0 445 Q240 360 480 415 T980 405 T1600 320 L1600 460 L0 460 Z" fill="#89a3b5" opacity="0.65"/>
      <path d="M980 455 Q1220 330 1440 340 L1600 280 L1600 465 L980 465 Z" fill="#4f6c82" opacity="0.78"/>
      <rect y="450" width="1600" height="450" fill="url(#mist0)" opacity="0.28"/>
      <g opacity="0.28" stroke="#d8e7f2" stroke-width="2">
        <line x1="120" y1="530" x2="540" y2="530"/>
        <line x1="780" y1="610" x2="1320" y2="610"/>
        <line x1="340" y1="710" x2="960" y2="710"/>
        <line x1="920" y1="790" x2="1480" y2="790"/>
      </g>
      <g transform="translate(1110, 210)">
        <polygon points="10,0 10,360 -118,352" fill="#f2f6fa" opacity="0.95"/>
        <polygon points="22,22 138,348 22,356" fill="#d8e3ec" opacity="0.92"/>
        <rect x="12" y="-12" width="5" height="385" fill="#63788a"/>
        <path d="M-135 362 L170 362 L145 408 L-108 408 Z" fill="#f7fafc"/>
        <path d="M-112 396 L152 396 L145 408 L-108 408 Z" fill="#233747"/>
        <ellipse cx="18" cy="414" rx="165" ry="12" fill="#172836" opacity="0.32"/>
      </g>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (levelIndex === 1) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
      <defs>
        <linearGradient id="fog1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c3d3df"/>
          <stop offset="65%" stop-color="#9db2c2"/>
          <stop offset="100%" stop-color="#768d9f"/>
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#fog1)"/>
      <g stroke="#506475" stroke-width="3" opacity="0.55">
        <line x1="1200" y1="70" x2="540" y2="690"/>
        <line x1="1200" y1="125" x2="620" y2="670"/>
        <line x1="1200" y1="180" x2="700" y2="652"/>
        <line x1="1200" y1="235" x2="780" y2="635"/>
        <line x1="1200" y1="290" x2="860" y2="618"/>
        <line x1="1200" y1="345" x2="940" y2="602"/>
        <line x1="1260" y1="110" x2="1580" y2="540"/>
        <line x1="1260" y1="185" x2="1580" y2="585"/>
        <line x1="1260" y1="260" x2="1580" y2="630"/>
      </g>
      <path d="M1160 0 L1215 0 L1155 900 L1085 900 Z" fill="#465766"/>
      <path d="M1245 0 L1305 0 L1395 900 L1315 900 Z" fill="#3a4a58"/>
      <rect x="1150" y="210" width="165" height="32" fill="#3e4e5c"/>
      <path d="M350 755 Q860 585 1600 540 L1600 592 Q860 632 350 788 Z" fill="#32404d"/>
      <g fill="#516576" opacity="0.65">
        <rect x="470" y="730" width="16" height="170"/>
        <rect x="610" y="685" width="18" height="215"/>
        <rect x="765" y="645" width="22" height="255"/>
        <rect x="935" y="610" width="26" height="290"/>
      </g>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (levelIndex === 2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
      <rect width="1600" height="900" fill="#090a0d"/>
      <g fill="#e5e9f0" opacity="0.55">
        <circle cx="140" cy="70" r="2"/>
        <circle cx="380" cy="110" r="1.5"/>
        <circle cx="690" cy="52" r="2.2"/>
        <circle cx="940" cy="95" r="1.6"/>
        <circle cx="1220" cy="64" r="2"/>
        <circle cx="1470" cy="120" r="1.8"/>
      </g>
      <ellipse cx="800" cy="1080" rx="1260" ry="860" fill="#b4b8be"/>
      <ellipse cx="800" cy="1080" rx="1260" ry="860" fill="none" stroke="#dde1e7" stroke-width="5"/>
      <g stroke="#7c8087" stroke-width="4" stroke-linecap="round" opacity="0.45">
        <line x1="160" y1="360" x2="340" y2="360"/>
        <line x1="520" y1="420" x2="780" y2="420"/>
        <line x1="910" y1="340" x2="1150" y2="340"/>
        <line x1="250" y1="620" x2="510" y2="620"/>
        <line x1="680" y1="710" x2="990" y2="710"/>
      </g>
      <ellipse cx="420" cy="450" rx="135" ry="26" fill="#6b7077" stroke="#2c3036" stroke-width="5"/>
      <ellipse cx="420" cy="456" rx="112" ry="15" fill="#4d5157"/>
      <ellipse cx="95" cy="590" rx="110" ry="22" fill="#737880" stroke="#2c3036" stroke-width="4"/>
      <ellipse cx="1010" cy="795" rx="220" ry="48" fill="#888d94" stroke="#2c3036" stroke-width="5"/>
      <ellipse cx="1010" cy="806" rx="180" ry="30" fill="#656a71"/>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
    <defs>
      <radialGradient id="core3" cx="50%" cy="50%" r="45%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
        <stop offset="28%" stop-color="${accent}" stop-opacity="0.42"/>
        <stop offset="68%" stop-color="${accent2}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0b0d12" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1600" height="900" fill="#0d1017"/>
    <circle cx="800" cy="450" r="460" fill="url(#core3)"/>
    <g fill="none" stroke="#d9e2ec" opacity="0.42">
      <ellipse cx="800" cy="450" rx="210" ry="470" stroke-width="3" transform="rotate(-14 800 450)"/>
      <ellipse cx="800" cy="450" rx="330" ry="590" stroke-width="2.5" transform="rotate(8 800 450)"/>
      <ellipse cx="800" cy="450" rx="480" ry="700" stroke-width="2" transform="rotate(-4 800 450)"/>
    </g>
    <g fill="#f5f8fc">
      <path d="M800 375 L816 434 L875 450 L816 466 L800 525 L784 466 L725 450 L784 434 Z"/>
      <path d="M510 610 L516 636 L542 642 L516 648 L510 674 L504 648 L478 642 L504 636 Z" opacity="0.8"/>
      <circle cx="628" cy="672" r="22" fill="#e6edf5" stroke="#0d1017" stroke-width="5"/>
      <circle cx="1175" cy="238" r="28" fill="#8b96a6"/>
      <ellipse cx="1175" cy="238" rx="68" ry="14" fill="none" stroke="#cbd5e1" stroke-width="4" transform="rotate(-22 1175 238)"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

interface LevelMediaProps {
  levelIndex: number;
  L: Look;
  hasMedia: boolean;
  videoUrl: string;
  pickImage: (index: number, fallbackStaticPath: string) => string;
  innerScale?: number;
}

const LevelMedia: React.FC<LevelMediaProps> = ({
  levelIndex,
  L,
  hasMedia,
  videoUrl,
  pickImage,
  innerScale = 1,
}) => {
  const substrate = L.dark ? '#0b0d12' : L.surface2;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: substrate,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: innerScale !== 1 ? `scale(${innerScale})` : undefined,
          transformOrigin: '50% 50%',
        }}
      >
        {levelIndex === 0 && videoUrl ? (
          <OffthreadVideo
            src={videoUrl}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : hasMedia ? (
          <Img
            src={pickImage(levelIndex, FALLBACK_PATHS[levelIndex])}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : (
          <img
            src={buildFallbackSvg(levelIndex, L)}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        )}
      </div>
    </div>
  );
};

interface HudPillProps {
  L: Look;
  label: string;
  zoomMultiplier: number;
  opacity: number;
  offsetY: number;
}

const HudPill: React.FC<HudPillProps> = ({ L, label, zoomMultiplier, opacity, offsetY }) => {
  if (opacity <= 0.005) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 44,
        transform: `translate(-50%, ${offsetY}px)`,
        opacity,
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '10px 12px 10px 26px',
        borderRadius: 999,
        background: alpha(L.surface, L.dark ? 0.88 : 0.94),
        border: `1.5px solid ${alpha(L.ink, L.dark ? 0.2 : 0.12)}`,
        boxShadow: softShadow(16, { color: L.shadow, strength: L.dark ? 0.52 : 0.2 }),
        maxWidth: 720,
      }}
    >
      <span
        style={{
          ...type(26, 600),
          fontFamily: FONT.sans,
          color: L.ink,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: 520,
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...type(24, 700, { mono: true }),
          fontFamily: FONT.mono,
          color: L.onAccent,
          background: L.accent,
          padding: '6px 18px',
          borderRadius: 999,
          minWidth: 78,
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
          boxShadow: `0 2px 10px ${alpha(L.accent, 0.35)}`,
        }}
      >
        ×{zoomMultiplier}
      </span>
    </div>
  );
};

export const EndlessZoom: React.FC = () => {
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
  } = useShotAdapter(LOOKS.porcelain);

  // Entrance & HUD curves
  const enterT = ramp(frame, 0, 14, EASE.out);
  const enterScaleMul = mix(0.93, 1, enterT);
  const enterBlur = mix(16, 0, enterT);
  const enterOpacity = mix(0.25, 1, ramp(frame, 0, 10, EASE.out));

  const portal1Spring = springAt(frame, 12, { damping: 20, stiffness: 220, mass: 0.85 });
  const portal1Opacity = ramp(frame, 12, 10, EASE.out);
  const portal1Ring = ramp(frame, 16, 8, EASE.out) * (1 - ramp(frame, 42, 6, EASE.swift));

  const hudIn = ramp(frame, 14, 12, EASE.out);
  const hudOut = ramp(frame, 156, 10, EASE.exit);
  const hudOpacity = hudIn * (1 - hudOut);
  const hudOffsetY = mix(20, 0, hudIn) + mix(0, 16, hudOut);

  // Compute flat screen-space boxes for all 4 zoom levels
  const { boxes, activeHudIndex, rawZoom } = computeLevelBoxes(frame);
  const zoomMultiplier = Math.max(1, Math.round(Math.pow(rawZoom, 1.15)));

  const hudLabels = [
    pickBullet(0, dz('全景视野', 0)),
    pickBullet(1, dz('结构切片', 1)),
    pickBullet(2, dz('核心细节', 2)),
    pickBullet(3, dz('底层真相', 3)),
  ];
  const currentHudLabel = hudLabels[activeHudIndex] || dz('层层深入', activeHudIndex);

  // Squircle morph & end-card curves (all strictly settled at f208 -> 32f static hold!)
  const isMorphStage = frame >= 148;
  const morphT = ramp(frame, 164, 22, MORPH_EASE);
  const morphRadius = mix(0, 48, ramp(frame, 165, 20, EASE.out));
  const l3InnerCreep = mix(1, 1.045, ramp(frame, 148, 16, EASE.linear));
  const squircleW = mix(STAGE_W, 212, morphT);
  const squircleH = mix(STAGE_H, 212, morphT);
  const squircleCenterY = mix(STAGE_H / 2, 326, morphT);
  const squircleSheen = ramp(frame, 186, 20, EASE.out);

  // End-card typography curves
  const kickerT = ramp(frame, 184, 11, EASE.out);
  const headLeadT = ramp(frame, 187, 12, EASE.out);
  const headAccentT = ramp(frame, 192, 13, EASE.out);
  const pillT = ramp(frame, 196, 12, EASE.out);

  // End-card content adaptation (anti-truncation + multi-channel isolation)
  const titleText = anchorTitle || '每一帧里，都藏着新世界';
  const [titleLead, titleAccent] = splitHeadline(titleText);
  const titleUnits = visualUnits(titleText);
  const titleFontSize =
    titleUnits <= 12 ? 92 : titleUnits <= 18 ? 78 : titleUnits <= 26 ? 64 : 52;

  const kickerText = kicker || BRAND.name;
  const showBrandMark = !kicker && !hasCustomProps;

  const cleanSubtitle = subtitle && subtitle.trim() !== titleText.trim() ? subtitle.trim() : '';
  const pillText = metricValue
    ? metricLabel
      ? `${metricValue} · ${metricLabel}`
      : metricValue
    : cleanSubtitle
      ? cleanSubtitle
      : !hasCustomProps
        ? `${dz('继续探索', 5)} →`
        : '';
  const pillUnits = visualUnits(pillText);
  const pillFontSize = pillUnits > 30 ? 24 : 28;

  return (
    <Stage look={L} intensity={0.42} vignette={0.16} grain={0.014} breathe={0}>
      {/* Zooming multi-level nested viewport (f0 .. f147) */}
      {!isMorphStage && (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {boxes.map((box, idx) => {
            // Cull zoomed-past or microscopic boxes
            if (box.scale > 5.8 || box.scale < 0.012) return null;

            const isLevel0 = idx === 0;
            const applyEnter = isLevel0 && frame < 16;
            const effectiveScale = applyEnter ? box.scale * enterScaleMul : box.scale;
            const w = effectiveScale * STAGE_W;
            const h = effectiveScale * STAGE_H;
            const left = box.cx * STAGE_W - w / 2;
            const top = box.cy * STAGE_H - h / 2;

            // Smooth radius: rounded as card/portal, sharpens to 0px at fullscreen
            let borderRadius = 0;
            if (isLevel0) {
              const fullT = ramp(effectiveScale, 0.76, 0.24, EASE.out);
              borderRadius = mix(22, 0, fullT);
            } else {
              const baseR = Math.max(4, Math.min(18, effectiveScale * 64));
              const fullT = ramp(effectiveScale, 0.78, 0.21, EASE.out);
              borderRadius = mix(baseR, 0, fullT);
            }

            // Opacity for nested portals on initial reveal
            let opacity = 1;
            if (isLevel0 && frame < 14) {
              opacity = enterOpacity;
            } else if (idx >= 1 && frame < 24) {
              opacity = portal1Opacity;
            }

            const portalPopScale = idx === 1 && frame < 28 ? mix(0.92, 1, portal1Spring) : 1;
            const frameFadeOut = 1 - ramp(effectiveScale, 0.82, 0.16, EASE.out);

            // Accent focus ring on Portal 1 before Dive 1
            const isHighlightedPortal = idx === 1 && portal1Ring > 0.01;
            const borderColor = isHighlightedPortal
              ? alpha(L.accent, 0.92 * portal1Ring + 0.2 * (1 - portal1Ring))
              : alpha(L.dark ? '#ffffff' : '#ffffff', (idx === 0 ? 0.24 : 0.78) * frameFadeOut);

            const borderWidth = isHighlightedPortal
              ? mix(1.5, 3, portal1Ring)
              : idx === 0
                ? 1.5 * frameFadeOut
                : Math.max(1, Math.min(2.5, effectiveScale * 8)) * frameFadeOut;

            const cardShadow = isHighlightedPortal
              ? `0 0 0 ${mix(0, 3, portal1Ring)}px ${alpha(L.accent, 0.45 * portal1Ring)}, ${glow(L.accent, 0.35 * portal1Ring)}, ${softShadow(16, { color: L.shadow, strength: 0.35 })}`
              : frameFadeOut > 0.02
                ? softShadow(idx === 0 ? 28 : 14, {
                    color: L.shadow,
                    strength: (L.dark ? 0.55 : 0.24) * frameFadeOut,
                  })
                : 'none';

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width: w,
                  height: h,
                  borderRadius,
                  overflow: 'hidden',
                  opacity,
                  transform: portalPopScale !== 1 ? `scale(${portalPopScale})` : undefined,
                  transformOrigin: '50% 50%',
                  border: borderWidth > 0.05 ? `${borderWidth}px solid ${borderColor}` : 'none',
                  boxShadow: cardShadow,
                  filter: applyEnter && enterBlur > 0.1 ? `blur(${enterBlur}px)` : undefined,
                  zIndex: 10 + idx,
                }}
              >
                <LevelMedia
                  levelIndex={idx}
                  L={L}
                  hasMedia={hasMedia}
                  videoUrl={videoUrl}
                  pickImage={pickImage}
                />
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      {/* Level 3 fullscreen hold -> centered squircle morph (f148 .. f239) */}
      {isMorphStage && (
        <div
          style={{
            position: 'absolute',
            left: STAGE_W / 2 - squircleW / 2,
            top: squircleCenterY - squircleH / 2,
            width: squircleW,
            height: squircleH,
            borderRadius: morphRadius,
            overflow: 'hidden',
            zIndex: 20,
            border:
              morphT > 0.02
                ? `1.5px solid ${alpha(L.ink, (L.dark ? 0.22 : 0.12) * morphT)}`
                : 'none',
            boxShadow:
              morphT > 0.02
                ? softShadow(24, { color: L.shadow, strength: (L.dark ? 0.55 : 0.22) * morphT })
                : 'none',
          }}
        >
          <LevelMedia
            levelIndex={3}
            L={L}
            hasMedia={hasMedia}
            videoUrl=""
            pickImage={pickImage}
            innerScale={l3InnerCreep}
          />
          {frame >= 186 && frame <= 207 && (
            <Sheen progress={squircleSheen} color="#ffffff" width={42} angle={24} strength={0.32} />
          )}
        </div>
      )}

      {/* End-card thesis reveal below squircle (f184 .. f239) */}
      {frame >= 182 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 454,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '0 140px',
            gap: 28,
            zIndex: 30,
          }}
        >
          {/* Kicker / Brand Caption */}
          {kickerText && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                opacity: kickerT,
                transform: `translateY(${mix(10, 0, kickerT)}px)`,
                filter: kickerT < 0.99 ? `blur(${mix(6, 0, kickerT)}px)` : undefined,
              }}
            >
              {showBrandMark && (
                <ShotcraftMark size={20} tone={L.dark ? 'light' : 'dark'} />
              )}
              <span
                style={{
                  ...type(28, 500),
                  fontFamily: FONT.sans,
                  fontStyle: 'italic',
                  color: L.ink2,
                  letterSpacing: '0.02em',
                }}
              >
                {kickerText}
              </span>
            </div>
          )}

          {/* Two-tone Adaptive Headline */}
          <div
            style={{
              ...type(titleFontSize, 700),
              fontFamily: FONT.sans,
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
              textAlign: 'center',
              maxWidth: 1520,
              whiteSpace: 'normal',
              wordBreak: 'keep-all',
              overflowWrap: 'break-word',
              marginTop: 6,
            }}
          >
            <span
              style={{
                display: 'inline',
                color: L.ink,
                opacity: headLeadT,
                filter: headLeadT < 0.99 ? `blur(${mix(12, 0, headLeadT)}px)` : undefined,
              }}
            >
              {titleLead}
            </span>
            {titleAccent && (
              <span
                style={{
                  display: 'inline',
                  color: L.accent,
                  fontStyle: 'italic',
                  opacity: headAccentT,
                  filter: headAccentT < 0.99 ? `blur(${mix(14, 0, headAccentT)}px)` : undefined,
                }}
              >
                {titleAccent}
              </span>
            )}
          </div>

          {/* Accent CTA / Metric Pill */}
          {pillText && (
            <div
              style={{
                marginTop: 18,
                opacity: pillT,
                transform: `translateY(${mix(12, 0, pillT)}px) scale(${mix(0.94, 1, pillT)})`,
                padding: '18px 42px',
                borderRadius: 999,
                background: L.accent,
                color: L.onAccent,
                ...type(pillFontSize, 600),
                fontFamily: FONT.sans,
                letterSpacing: '0.01em',
                boxShadow: `0 12px 30px ${alpha(L.accent, 0.34)}`,
                maxWidth: 960,
                textAlign: 'center',
                whiteSpace: 'normal',
                lineHeight: 1.25,
              }}
            >
              {pillText}
            </div>
          )}
        </div>
      )}

      {/* Floating Glass HUD Pill (f14 .. f166) */}
      <HudPill
        L={L}
        label={currentHudLabel}
        zoomMultiplier={zoomMultiplier}
        opacity={hudOpacity}
        offsetY={hudOffsetY}
      />
    </Stage>
  );
};