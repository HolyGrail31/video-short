// @shotcraft-adapted
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, useCurrentFrame } from 'remotion';
import { useShotAdapter } from '../../components/ShotPropsContext';
import { EASE, mix, ramp, softShadow, FONT, SpeedBlur, velocity } from '../../_fixtures/Polish';
import { LOOKS, Look, TYPE, type, alpha, glow, Stage } from '../../_fixtures/Look';
import { ShotcraftMark, dz, decorList } from '../../_fixtures/Brand';

export const GALLERY_JOURNEY_DURATION = 240;

const STAGE_W = 1920;
const STAGE_H = 1080;

const COLS = 6;
const ROWS = 3;
const CARD_W = 276;
const CARD_H = 276;
const GAP = 22;
const CARD_RADIUS = 20;

const GRID_W = COLS * CARD_W + (COLS - 1) * GAP;
const GRID_H = ROWS * CARD_H + (ROWS - 1) * GAP;
const GRID_LEFT = (STAGE_W - GRID_W) / 2;
const GRID_TOP = (STAGE_H - GRID_H) / 2;

const ZOOM_SCALE = 2.48;
const FOCUS_SCREEN_Y = 472;
const ARC_AMP = 180;

const FALLBACK_IMAGES = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
  'textures/live/projects-full.png',
] as const;

// 3×6 邻接无撞车槽位表：中排 Col 1..4 严格为 0, 1, 2, 3（4 个核心巡航站）
const TILE_BASE_SLOTS: ReadonlyArray<ReadonlyArray<number>> = [
  [3, 2, 3, 0, 1, 2],
  [2, 0, 1, 2, 3, 0],
  [1, 3, 0, 1, 2, 3],
];

const tileCenterX = (col: number): number => GRID_LEFT + col * (CARD_W + GAP) + CARD_W / 2;
const tileCenterY = (row: number): number => GRID_TOP + row * (CARD_H + GAP) + CARD_H / 2;

const STOP_POINTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: tileCenterX(1), y: tileCenterY(1) },
  { x: tileCenterX(2), y: tileCenterY(1) },
  { x: tileCenterX(3), y: tileCenterY(1) },
  { x: tileCenterX(4), y: tileCenterY(1) },
];

const LEG_CONTROLS: ReadonlyArray<{ x: number; y: number }> = [
  { x: (STOP_POINTS[0].x + STOP_POINTS[1].x) / 2, y: STOP_POINTS[0].y - ARC_AMP },
  { x: (STOP_POINTS[1].x + STOP_POINTS[2].x) / 2, y: STOP_POINTS[1].y + ARC_AMP },
  { x: (STOP_POINTS[2].x + STOP_POINTS[3].x) / 2, y: STOP_POINTS[2].y - ARC_AMP },
];

const quadPoint = (
  p0: { x: number; y: number },
  ctrl: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number } => {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * ctrl.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * ctrl.y + t * t * p1.y,
  };
};

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return v - Math.floor(v);
};

const visualLength = (text: string): number => {
  let len = 0;
  for (const ch of Array.from(text)) {
    len += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.56;
  }
  return len;
};

const splitTwoTone = (text: string): [string, string] => {
  const trimmed = text.trim();
  if (!trimmed) return ['', ''];
  const punctIdx = trimmed.search(/[，,。；;：:·—\-]/);
  if (punctIdx > 0 && punctIdx < trimmed.length - 1) {
    return [trimmed.slice(0, punctIdx + 1), trimmed.slice(punctIdx + 1)];
  }
  const spaceParts = trimmed.split(/\s+/);
  if (spaceParts.length >= 2) {
    const cut = Math.ceil(spaceParts.length / 2);
    return [`${spaceParts.slice(0, cut).join(' ')} `, spaceParts.slice(cut).join(' ')];
  }
  const chars = Array.from(trimmed);
  if (chars.length <= 2) return [trimmed, ''];
  const mid = Math.ceil(chars.length * 0.5);
  return [chars.slice(0, mid).join(''), chars.slice(mid).join('')];
};

const isDarkHex = (hex: string): boolean => {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
};

const computeCameraX = (f: number): number => {
  const pZoomIn = ramp(f, 62, 20, EASE.smooth);
  const pZoomOut = ramp(f, 178, 16, EASE.smooth);
  const leg1 = ramp(f, 96, 20, EASE.smooth);
  const leg2 = ramp(f, 124, 20, EASE.smooth);
  const leg3 = ramp(f, 152, 18, EASE.smooth);
  const journeyX = STOP_POINTS[0].x + (leg1 + leg2 + leg3) * (CARD_W + GAP);
  return mix(STAGE_W / 2, journeyX, pZoomIn * (1 - pZoomOut));
};

// 无外部图片时的 18 组确定性风景/建筑矢量卡片（纯 data:image/svg+xml，不传给 pickImage）
const makeScenicSvgUri = (tileIdx: number, L: Look): string => {
  const variant = tileIdx % 6;
  const h1 = hash(tileIdx * 3 + 1);
  const h2 = hash(tileIdx * 7 + 2);

  const palettes: ReadonlyArray<[string, string, string, string]> = [
    ['#1b3556', '#3c6896', '#d8e6f5', '#f2b866'],
    ['#102338', '#2a4d6e', '#9fc1dc', '#eaf4ff'],
    ['#1d2e3d', '#4c697f', '#c7d9e6', '#ffffff'],
    ['#0d1e33', '#234c75', '#68a2d6', '#ffd27d'],
    ['#213244', '#567591', '#b4cadc', '#f5e6cf'],
    ['#14283b', '#395c78', '#a3bed3', L.accent],
  ];
  const [deep, mid, mist, highlight] = palettes[tileIdx % palettes.length];
  const sunX = Math.round(52 + h1 * 170);
  const sunY = Math.round(48 + h2 * 70);

  let artwork = '';
  if (variant === 0) {
    // 雪山峻岭
    artwork = `
      <rect width="276" height="276" fill="url(#sky)"/>
      <circle cx="${sunX}" cy="${sunY}" r="18" fill="${highlight}" opacity="0.82"/>
      <polygon points="-10,276 92,102 188,276" fill="${deep}"/>
      <polygon points="92,102 134,174 104,178 122,226 188,276" fill="${highlight}" opacity="0.55"/>
      <polygon points="108,276 202,126 290,276" fill="${mid}" opacity="0.88"/>
      <rect y="220" width="276" height="56" fill="${deep}" opacity="0.52"/>
    `;
  } else if (variant === 1) {
    // 静海帆影
    artwork = `
      <rect width="276" height="276" fill="url(#sky)"/>
      <rect y="148" width="276" height="128" fill="${deep}"/>
      <ellipse cx="140" cy="148" rx="120" ry="18" fill="${mist}" opacity="0.22"/>
      <polygon points="168,78 168,154 134,154" fill="#ffffff" opacity="0.92"/>
      <polygon points="173,94 173,154 202,154" fill="${mist}" opacity="0.82"/>
      <path d="M126 158 L208 158 L194 170 L138 170 Z" fill="#101824"/>
      <path d="M24 202 Q138 192 252 204" stroke="${mist}" stroke-width="2" fill="none" opacity="0.35"/>
      <path d="M52 228 Q154 220 236 230" stroke="${mist}" stroke-width="1.5" fill="none" opacity="0.25"/>
    `;
  } else if (variant === 2) {
    // 晨雾峡湾
    artwork = `
      <rect width="276" height="276" fill="url(#sky)"/>
      <path d="M0 154 Q52 94 128 144 Q198 84 276 138 L276 160 L0 160 Z" fill="${mid}"/>
      <path d="M0 160 Q52 218 128 170 Q198 226 276 176 L276 276 L0 276 Z" fill="${deep}" opacity="0.72"/>
      <ellipse cx="138" cy="158" rx="140" ry="20" fill="${mist}" opacity="0.48"/>
      <rect y="156" width="276" height="4" fill="#ffffff" opacity="0.35"/>
    `;
  } else if (variant === 3) {
    // 港湾天际线倒影
    const bars = [
      [26, 98, 22], [54, 74, 24], [84, 110, 20], [110, 56, 28],
      [144, 86, 22], [172, 66, 26], [204, 102, 22], [232, 84, 20],
    ];
    const rects = bars
      .map(
        ([x, y, w], i) =>
          `<rect x="${x}" y="${y}" width="${w}" height="${166 - y}" fill="${i === 3 ? highlight : deep}" opacity="${i === 3 ? 0.78 : 0.92}"/>` +
          `<rect x="${x}" y="170" width="${w}" height="${(166 - y) * 0.65}" fill="${i === 3 ? highlight : mid}" opacity="0.36"/>`
      )
      .join('');
    artwork = `
      <rect width="276" height="276" fill="url(#sky)"/>
      <rect y="166" width="276" height="110" fill="${deep}" opacity="0.88"/>
      ${rects}
      <line x1="0" y1="166" x2="276" y2="166" stroke="${highlight}" stroke-width="2" opacity="0.6"/>
    `;
  } else if (variant === 4) {
    // 建筑天井仰望
    artwork = `
      <rect width="276" height="276" fill="${deep}"/>
      <rect x="28" y="28" width="220" height="220" fill="none" stroke="${mid}" stroke-width="18"/>
      <rect x="64" y="64" width="148" height="148" fill="none" stroke="${mist}" stroke-width="12" opacity="0.72"/>
      <rect x="96" y="96" width="84" height="84" fill="url(#sky)"/>
      <line x1="0" y1="0" x2="96" y2="96" stroke="${mist}" stroke-width="2" opacity="0.5"/>
      <line x1="276" y1="0" x2="180" y2="96" stroke="${mist}" stroke-width="2" opacity="0.5"/>
      <line x1="0" y1="276" x2="96" y2="180" stroke="${mist}" stroke-width="2" opacity="0.5"/>
      <line x1="276" y1="276" x2="180" y2="180" stroke="${mist}" stroke-width="2" opacity="0.5"/>
    `;
  } else {
    // 海岸斜拉桥
    artwork = `
      <rect width="276" height="276" fill="url(#sky)"/>
      <rect y="182" width="276" height="94" fill="${deep}" opacity="0.85"/>
      <line x1="184" y1="54" x2="184" y2="236" stroke="${deep}" stroke-width="10"/>
      <line x1="184" y1="70" x2="54" y2="184" stroke="${mist}" stroke-width="1.8" opacity="0.75"/>
      <line x1="184" y1="90" x2="96" y2="184" stroke="${mist}" stroke-width="1.8" opacity="0.75"/>
      <line x1="184" y1="110" x2="136" y2="184" stroke="${mist}" stroke-width="1.8" opacity="0.75"/>
      <line x1="184" y1="76" x2="262" y2="184" stroke="${mist}" stroke-width="1.8" opacity="0.75"/>
      <line x1="0" y1="184" x2="276" y2="184" stroke="${deep}" stroke-width="6"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 276 276"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${mist}"/><stop offset="100%" stop-color="${mid}"/></linearGradient></defs>${artwork}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

interface TwoToneTitleProps {
  text: string;
  L: Look;
  fontSize: number;
  italic?: boolean;
  maxWidth?: number;
}

const TwoToneTitle: React.FC<TwoToneTitleProps> = ({
  text,
  L,
  fontSize,
  italic = true,
  maxWidth = 1480,
}) => {
  const [partA, partB] = splitTwoTone(text);
  return (
    <div
      style={{
        ...type(fontSize, 650),
        fontFamily: FONT.sans,
        fontStyle: italic ? 'italic' : 'normal',
        letterSpacing: '-0.025em',
        lineHeight: 1.18,
        textAlign: 'center',
        maxWidth,
        whiteSpace: 'normal',
        overflowWrap: 'anywhere',
        color: L.ink,
      }}
    >
      <span>{partA}</span>
      {partB ? <span style={{ color: L.accent }}>{partB}</span> : null}
    </div>
  );
};

interface CaptionDockProps {
  frame: number;
  L: Look;
  captions: ReadonlyArray<string>;
  leg1: number;
  leg2: number;
  leg3: number;
}

const CaptionDock: React.FC<CaptionDockProps> = ({
  frame,
  L,
  captions,
  leg1,
  leg2,
  leg3,
}) => {
  const dockIn = ramp(frame, 74, 12, EASE.out);
  const dockOut = ramp(frame, 178, 8, EASE.exit);
  const dockVis = dockIn * (1 - dockOut);
  if (dockVis <= 0.005) return null;

  // 4 个站点注脚的精确交错切换窗口
  const stopWeights = [
    1 - ramp(frame, 102, 7, EASE.exit),
    ramp(frame, 107, 7, EASE.out) * (1 - ramp(frame, 130, 7, EASE.exit)),
    ramp(frame, 135, 7, EASE.out) * (1 - ramp(frame, 158, 7, EASE.exit)),
    ramp(frame, 163, 7, EASE.out),
  ];

  // 进度胶囊平滑插值位置 0..3
  const progressPos = leg1 + leg2 + leg3;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 248,
        pointerEvents: 'none',
        opacity: dockVis,
      }}
    >
      {/* 底部画廊柔雾衬底，确保浅色/深色 8 套主题下注脚均高对比清晰 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(180deg, ${alpha(L.bg[0], 0)} 0%, ${alpha(L.bg[0], 0.92)} 28%, ${alpha(L.bg[0], 0.97)} 100%)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 54,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
          transform: `translateY(${mix(16, 0, dockIn) + mix(0, 12, dockOut)}px)`,
        }}
      >
        {/* 居中的站点标题层 */}
        <div
          style={{
            position: 'relative',
            width: 1120,
            height: 62,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {captions.map((cap, idx) => {
            const w = stopWeights[idx];
            if (w <= 0.01) return null;
            const vLen = visualLength(cap);
            const capSize = vLen > 18 ? TYPE.small : vLen > 12 ? 38 : TYPE.body + 4;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  ...type(capSize, 600),
                  fontFamily: FONT.sans,
                  fontStyle: 'italic',
                  color: L.ink,
                  letterSpacing: '-0.015em',
                  textAlign: 'center',
                  maxWidth: 1080,
                  whiteSpace: 'normal',
                  opacity: w,
                  filter: `blur(${(1 - w) * 8}px)`,
                  transform: `translateY(${(1 - w) * 6}px)`,
                }}
              >
                {cap}
              </div>
            );
          })}
        </div>

        {/* 4 站胶囊进度指示器 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {[0, 1, 2, 3].map((dotIdx) => {
            const active = Math.max(0, 1 - Math.abs(progressPos - dotIdx));
            const width = mix(8, 28, active);
            return (
              <div
                key={dotIdx}
                style={{
                  width,
                  height: 8,
                  borderRadius: 999,
                  background: active > 0.35 ? L.accent : alpha(L.ink, 0.22),
                  boxShadow: active > 0.5 ? glow(L.accent, 0.35) : 'none',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const GalleryJourney: React.FC = () => {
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
    clipIndex,
    pickImage,
    pickBullet,
  } = useShotAdapter(LOOKS.porcelain);

  // 文案自适应解析（严禁硬截字、防复读、零频道硬编码）
  const introText = kicker.trim()
    ? kicker.trim()
    : dz('脉络回溯，一镜贯通', clipIndex);

  const outroTitleText = anchorTitle.trim()
    ? anchorTitle.trim()
    : dz('步步递进，全景呈现', clipIndex + 1);

  const rawSubtitle = subtitle.trim();
  const outroSubText =
    rawSubtitle && rawSubtitle !== outroTitleText
      ? rawSubtitle
      : hasCustomProps
        ? ''
        : dz('将关键证据节点串联为完整叙事轨迹', clipIndex + 2);

  const defaultStopLabels = decorList(['核心起点', '关键演进', '趋势拐点', '终局落点']);
  const stopCaptions = [0, 1, 2, 3].map((i) => {
    const picked = pickBullet(i, defaultStopLabels[i]).trim();
    return picked || defaultStopLabels[i];
  });

  const pillText = metricValue.trim()
    ? `${metricValue.trim()}${metricLabel.trim() ? ` · ${metricLabel.trim()}` : ''}`
    : hasCustomProps
      ? kicker.trim() && kicker.trim() !== outroTitleText
        ? kicker.trim()
        : ''
      : dz('开启全景洞察', clipIndex + 3);

  // 动态中英混排字号计算
  const introVLen = visualLength(introText);
  const introFontSize = introVLen > 14 ? 64 : introVLen > 9 ? 76 : 88;

  const outroVLen = visualLength(outroTitleText);
  const outroFontSize =
    outroVLen > 14 ? 72 : outroVLen > 10 ? 86 : outroVLen > 7 ? 102 : TYPE.h1 - 4;

  // === 1. 开场引题时序（0..38f）===
  const introIn = ramp(frame, 0, 16, EASE.out);
  const introOut = ramp(frame, 28, 10, EASE.exit);
  const introOpacity = introIn * (1 - introOut);
  const introBlur = (1 - introIn) * 10 + introOut * 10;

  // === 2. 摄像机运动骨骼（62..194f）===
  const pZoomIn = ramp(frame, 62, 20, EASE.smooth);
  const pZoomOut = ramp(frame, 178, 16, EASE.smooth);
  const leg1 = ramp(frame, 96, 20, EASE.smooth);
  const leg2 = ramp(frame, 124, 20, EASE.smooth);
  const leg3 = ramp(frame, 152, 18, EASE.smooth);

  const zoomActive = pZoomIn * (1 - pZoomOut);
  const camScale = mix(1, ZOOM_SCALE, zoomActive);
  const camX = computeCameraX(frame);
  const camY = STAGE_H / 2;
  const screenY = mix(STAGE_H / 2, FOCUS_SCREEN_Y, zoomActive);

  const tx = STAGE_W / 2 - camX * camScale;
  const ty = screenY - camY * camScale;

  // 水平巡航速度模糊（静止区间严格为 0）
  const panVx = frame >= 94 && frame <= 174 ? -velocity(computeCameraX, frame) * camScale : 0;

  // === 3. 路径曲线与信标坐标采样（零误差贴合）===
  const legProgress = [leg1, leg2, leg3];
  const samplesPerLeg = 28;
  const pathPoints: Array<{ x: number; y: number }> = [STOP_POINTS[0]];
  let beaconPos = STOP_POINTS[0];

  for (let legIdx = 0; legIdx < 3; legIdx++) {
    const lp = legProgress[legIdx];
    if (lp <= 0) break;
    const steps = Math.max(1, Math.ceil(lp * samplesPerLeg));
    for (let s = 1; s <= steps; s++) {
      const t = Math.min(lp, (s / steps) * lp);
      const pt = quadPoint(STOP_POINTS[legIdx], LEG_CONTROLS[legIdx], STOP_POINTS[legIdx + 1], t);
      pathPoints.push(pt);
      beaconPos = pt;
    }
  }

  const routePathD =
    pathPoints.length > 1
      ? `M ${pathPoints[0].x.toFixed(1)} ${pathPoints[0].y.toFixed(1)} ` +
        pathPoints
          .slice(1)
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ')
      : '';

  const beaconPop = ramp(frame, 78, 10, EASE.overshoot);
  const beaconFadeOut = ramp(frame, 186, 10, EASE.exit);
  const beaconOpacity = Math.min(1, beaconPop) * (1 - beaconFadeOut);
  const routeOpacity = ramp(frame, 88, 8, EASE.out) * (1 - ramp(frame, 188, 12, EASE.out) * 0.55);

  // === 4. 尾场遮罩与收束锁版（184..204f，204..239f 绝对静止）===
  const outroVeil = ramp(frame, 184, 14, EASE.out);
  const outroTitleIn = ramp(frame, 190, 12, EASE.out);
  const outroSubIn = ramp(frame, 194, 10, EASE.out);
  const outroPillIn = ramp(frame, 196, 8, EASE.snappy);

  const tileBacking = L.dark ? '#0b0d12' : L.surface2;
  const onAccentDark = isDarkHex(L.onAccent);

  return (
    <AbsoluteFill>
      <Stage look={L} intensity={0.72} vignette={0.16} grain={0.015} breathe={0}>
        {/* 可选实拍底视频环境层 */}
        {videoUrl ? (
          <AbsoluteFill style={{ opacity: 0.14, pointerEvents: 'none' }}>
            <OffthreadVideo
              src={videoUrl}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </AbsoluteFill>
        ) : null}

        {/* === 摄像机世界层：6×3 画廊矩阵 + 正弦虚线路径 + 信标 === */}
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <SpeedBlur vx={panVx} vy={0} amount={0.032} max={4}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: STAGE_W,
                height: STAGE_H,
                transformOrigin: '0 0',
                transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${camScale.toFixed(4)})`,
                willChange: 'transform',
              }}
            >
              {/* 18 张圆角卡片：中心辐射扩散入场 */}
              {Array.from({ length: ROWS }).map((_, row) =>
                Array.from({ length: COLS }).map((__, col) => {
                  const tileIdx = row * COLS + col;
                  const dist = Math.hypot(col - 2.5, row - 1);
                  const tileStart = 32 + dist * 3.8;
                  const tileIn = ramp(frame, tileStart, 14, EASE.snappy);

                  if (tileIn <= 0.005) return null;

                  const isHeroStop = row === 1 && col >= 1 && col <= 4;
                  const baseSlot = TILE_BASE_SLOTS[row][col];
                  const slotIndex = isHeroStop
                    ? col - 1
                    : mediaCount >= 5
                      ? 4 + ((tileIdx + 1) % (mediaCount - 4))
                      : baseSlot;
                  const fallbackIdx = isHeroStop
                    ? col - 1
                    : (baseSlot + row) % FALLBACK_IMAGES.length;

                  const left = GRID_LEFT + col * (CARD_W + GAP);
                  const top = GRID_TOP + row * (CARD_H + GAP);

                  // 巡航特写期间微微突出中排核心卡边框质感
                  const activeStopDist = isHeroStop
                    ? Math.abs(leg1 + leg2 + leg3 - (col - 1))
                    : 2;
                  const focusBoost = isHeroStop ? Math.max(0, 1 - activeStopDist) * zoomActive : 0;

                  return (
                    <div
                      key={tileIdx}
                      style={{
                        position: 'absolute',
                        left,
                        top,
                        width: CARD_W,
                        height: CARD_H,
                        borderRadius: CARD_RADIUS,
                        overflow: 'hidden',
                        background: tileBacking,
                        border: `1.5px solid ${focusBoost > 0.4 ? alpha(L.accent, 0.55) : alpha(L.line, 0.9)}`,
                        boxShadow:
                          focusBoost > 0.35
                            ? softShadow(0.75, { color: L.shadow, strength: 0.9 })
                            : softShadow(0.32, { color: L.shadow, strength: 0.65 }),
                        opacity: tileIn,
                        transform: `scale(${mix(0.82, 1, tileIn)})`,
                      }}
                    >
                      {hasMedia ? (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            padding: 6,
                            boxSizing: 'border-box',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: tileBacking,
                          }}
                        >
                          <Img
                            src={pickImage(slotIndex, FALLBACK_IMAGES[fallbackIdx])}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                              borderRadius: CARD_RADIUS - 6,
                            }}
                          />
                        </div>
                      ) : (
                        <img
                          src={makeScenicSvgUri(tileIdx, L)}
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
                })
              )}

              {/* 正弦虚线巡航轨迹 SVG */}
              {routePathD && routeOpacity > 0.01 ? (
                <svg
                  width={STAGE_W}
                  height={STAGE_H}
                  viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    pointerEvents: 'none',
                    opacity: routeOpacity,
                    overflow: 'visible',
                  }}
                >
                  {/* 暗色柔和描边底衬，保证明暗图片上均清晰锐利 */}
                  <path
                    d={routePathD}
                    fill="none"
                    stroke="rgba(10, 14, 24, 0.42)"
                    strokeWidth={4.2}
                    strokeLinecap="round"
                    strokeDasharray="6 8"
                  />
                  <path
                    d={routePathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeDasharray="6 8"
                  />
                </svg>
              ) : null}

              {/* 实时跟随路径端点的巡航信标圆点 */}
              {beaconOpacity > 0.01 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: beaconPos.x,
                    top: beaconPos.y,
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: L.accent,
                    border: '3.5px solid #ffffff',
                    boxShadow: `0 0 0 5px ${alpha(L.accent, 0.28)}, 0 4px 14px rgba(0,0,0,0.38)`,
                    opacity: beaconOpacity,
                    transform: `translate(-50%, -50%) scale(${beaconPop.toFixed(3)})`,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
            </div>
          </SpeedBlur>
        </AbsoluteFill>

        {/* === 巡航特写底部注脚栏 & 4 站进度胶囊（74..186f）=== */}
        <CaptionDock
          frame={frame}
          L={L}
          captions={stopCaptions}
          leg1={leg1}
          leg2={leg2}
          leg3={leg3}
        />

        {/* === 开场引题层（0..38f）=== */}
        {introOpacity > 0.005 ? (
          <AbsoluteFill
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
              opacity: introOpacity,
              filter: `blur(${introBlur.toFixed(1)}px)`,
              transform: `translateY(${mix(16, 0, introIn)}px) scale(${mix(1, 0.96, introOut)})`,
            }}
          >
            <TwoToneTitle text={introText} L={L} fontSize={introFontSize} italic />
          </AbsoluteFill>
        ) : null}

        {/* === 尾场轻雾遮罩 & 核心收束锁版（184..239f）=== */}
        {outroVeil > 0.005 ? (
          <AbsoluteFill
            style={{
              background: alpha(L.bg[0], outroVeil * 0.8),
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 24,
                padding: '0 120px',
              }}
            >
              {/* 核心双色大标题 */}
              <div
                style={{
                  opacity: outroTitleIn,
                  filter: `blur(${((1 - outroTitleIn) * 10).toFixed(1)}px)`,
                  transform: `translateY(${mix(18, 0, outroTitleIn)}px)`,
                }}
              >
                <TwoToneTitle text={outroTitleText} L={L} fontSize={outroFontSize} italic />
              </div>

              {/* 副标题 */}
              {outroSubText ? (
                <div
                  style={{
                    ...type(TYPE.small + 4, 480),
                    fontFamily: FONT.sans,
                    color: L.ink2,
                    textAlign: 'center',
                    maxWidth: 1120,
                    lineHeight: 1.45,
                    whiteSpace: 'normal',
                    opacity: outroSubIn,
                    transform: `translateY(${mix(12, 0, outroSubIn)}px)`,
                  }}
                >
                  {outroSubText}
                </div>
              ) : null}

              {/* 底部强调数据/行动胶囊 */}
              {pillText ? (
                <div
                  style={{
                    marginTop: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 32px',
                    borderRadius: 999,
                    background: L.accent,
                    color: L.onAccent,
                    boxShadow: `${softShadow(0.45, { color: L.shadow, strength: 0.65 })}, ${glow(L.accent, 0.25)}`,
                    opacity: outroPillIn,
                    transform: `scale(${mix(0.92, 1, outroPillIn)}) translateY(${mix(8, 0, outroPillIn)}px)`,
                  }}
                >
                  <ShotcraftMark size={20} tone={onAccentDark ? 'dark' : 'light'} />
                  <span
                    style={{
                      ...type(TYPE.label + 4, 650),
                      fontFamily: FONT.sans,
                      color: L.onAccent,
                      letterSpacing: '0.01em',
                    }}
                  >
                    {pillText}
                  </span>
                </div>
              ) : null}
            </div>
          </AbsoluteFill>
        ) : null}
      </Stage>
    </AbsoluteFill>
  );
};