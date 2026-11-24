// @shotcraft-adapted
// flying-words — 词语纵深隧道：关键词在远处纵深生成，沿 z 轴向相机飞来擦身而过，透明度按
// [0,1,0.5,0.2,0] 生命周期曲线变化；相机不动、元素动，spawn 完全确定性、跑满 2 整圈首尾无缝。
// 时间轴：t = frame / DURATION（末帧的下一帧 = 第 0 帧，真正无缝 loop）；CYCLES = 2 整圈。
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FONT } from '../../_fixtures/Polish';
import { LOOKS, SERIF, Stage, alpha } from '../../_fixtures/Look';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const FLYING_WORDS_DURATION = 180; // 6000ms @30fps

const DEFAULT_LOOK = LOOKS.midnight;
const CYCLES = 2; // 整数圈 → 首尾一致

// 默认关键词表
const DEFAULT_WORDS = ['Timeline', 'Keyframes', 'Easing', 'Camera', 'Depth', 'Parallax', 'Motion blur', 'Springs',
  'Layers', 'Shot cards', 'Typography', 'Lighting', 'Grain', 'Remotion', 'Beat grid', 'Stagger',
  'Transitions', 'Color', 'Workbench', 'Audio sync', 'Storyboard', 'Orbit'];
const N = DEFAULT_WORDS.length;
const ACCENT_IDX = new Set([3, 7, 12, 19]); // 强调词位置
const SERIF_IDX = new Set([1, 5, 10, 14, 17, 21]);

const P = 4400; // 透视距离
const Z0 = -7000;
const Z1 = 3200;
const CX = 960;
const CY = 540;

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// 固定空间轨道（位置/大小/相位完全确定性冻结）
const TRACKS = DEFAULT_WORDS.map((w, i) => {
  const a = i * 2.39996 + rand(i * 7 + 1) * 0.8;
  const r = 330 + rand(i * 13 + 2) * 660;
  return {
    defaultText: w,
    accent: ACCENT_IDX.has(i),
    serif: SERIF_IDX.has(i),
    size: 64 + rand(i + 3) * 56,
    inkTier: Math.floor(rand(i + 5) * 3),
    x: Math.cos(a) * r,
    y: Math.sin(a) * r * 0.6,
    rz: (rand(i + 21) - 0.5) * 12,
    ph: i / N,
  };
});

const DUST = Array.from({ length: 56 }, (_, i) => {
  const a = i * 2.39996 + rand(i * 5 + 77) * 1.2;
  const r = 180 + rand(i * 3 + 91) * 1500;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.62, ph: rand(i * 9 + 13), w: 1 + rand(i + 50) * 1.6 };
});

const RINGS = Array.from({ length: 10 }, (_, k) => ({ ph: k / 10 }));

// 生命周期透明曲线 [0,1,0.5,0.2,0] @ [0,0.25,0.6,0.85,1]，分段线性
const OP = [0, 1, 0.5, 0.2, 0];
const OT = [0, 0.25, 0.6, 0.85, 1];
const curve = (u: number) => {
  for (let k = 0; k < 4; k++) {
    if (u <= OT[k + 1]) return OP[k] + ((OP[k + 1] - OP[k]) * (u - OT[k])) / (OT[k + 1] - OT[k]);
  }
  return 0;
};

// z 线性推进；drift = 0.5 + u·1.35（远处收拢、越近越向外散开）；roll = 整条隧道的滚转角
const project = (x: number, y: number, u: number, roll: number, drift = true) => {
  const z = Z0 + (Z1 - Z0) * u;
  const d = drift ? 0.5 + u * 1.35 : 1;
  const s = P / (P - z);
  const c = Math.cos(roll), sn = Math.sin(roll);
  const rx = x * c - y * sn, ry = x * sn + y * c;
  return { sx: CX + rx * d * s, sy: CY + ry * d * s, s };
};

export const FlyingWords: React.FC = () => {
  const frame = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    anchorTitle,
    subtitle,
    kicker,
    bullets,
    metricValue,
    metricLabel,
  } = useShotAdapter(DEFAULT_LOOK);

  const t = frame / FLYING_WORDS_DURATION;
  const roll = (2.5 * Math.PI / 180) * Math.sin(t * Math.PI * 2);
  const du = CYCLES / FLYING_WORDS_DURATION; // 每帧 u 的增量
  const glowB = 0.82 + 0.14 * Math.sin(t * Math.PI * 4);

  const inks = [L.ink, L.ink2, L.ink3];
  const customPool = [metricValue, anchorTitle, subtitle, metricLabel, ...bullets].filter(Boolean);

  const heroTitle = hasCustomProps
    ? (anchorTitle || metricValue || PITCH.en.motto)
    : PITCH.en.motto;
  const heroFontSize = heroTitle.length > 12 ? 68 : heroTitle.length > 7 ? 88 : 112;
  const topLabel = hasCustomProps ? (kicker || metricLabel || '') : BRAND.name;
  const scrimBase = L.dark ? L.bg[2] : L.bg[0];

  return (
    <AbsoluteFill>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.5 }} fill={null} intensity={0.5} vignette={L.dark ? 0.7 : 0.22} grain={0.08}>
        {/* 隧道尽头光晕：呼吸 2 次/片，与 CYCLES 对齐 */}
        <div style={{
          position: 'absolute', left: CX - 520, top: CY - 360, width: 1040, height: 720, borderRadius: '50%', opacity: glowB,
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.light, 0.42)} 0%, ${alpha(L.light, 0.12)} 38%, ${alpha(L.light, 0)} 70%)`,
        }} />
      </Stage>

      {/* ① 隧道壁 + ② 光速流线（一张 SVG） */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {RINGS.map((rg, k) => {
          const u = (t * CYCLES + rg.ph) % 1;
          const p = project(0, 0, u, roll, false);
          const rx = 1150 * p.s;
          const op = Math.min(1, u / 0.3) * (1 - Math.min(1, Math.max(0, (u - 0.55) / 0.3)));
          if (op <= 0.01) return null;
          return (
            <ellipse key={`r${k}`} cx={CX} cy={CY} rx={rx} ry={rx * 0.6} fill="none"
              stroke={L.accent} strokeOpacity={op * 0.16} strokeWidth={1 + p.s * 0.8}
              transform={`rotate(${(roll * 180) / Math.PI} ${CX} ${CY})`} />
          );
        })}
        {DUST.map((d, i) => {
          const u = (t * CYCLES + d.ph) % 1;
          const u0 = Math.max(0, u - du * 2.6);
          const a = project(d.x, d.y, u0, roll);
          const b = project(d.x, d.y, u, roll);
          const op = curve(u) * 0.75;
          if (op <= 0.01) return null;
          return (
            <line key={`d${i}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={L.ink2} strokeOpacity={op}
              strokeWidth={d.w * Math.min(2.4, b.s)} strokeLinecap="round" />
          );
        })}
      </svg>

      {/* ③ 关键词：远端雾、中段清晰、近端方向拖尾 + 失焦 */}
      {TRACKS.map((it, i) => {
        const u = (t * CYCLES + it.ph) % 1;
        const p = project(it.x, it.y, u, roll);
        const q = project(it.x, it.y, Math.max(0, u - du), roll);
        const vx = p.sx - q.sx, vy = p.sy - q.sy; // 屏幕速度 px/帧
        const k = ((p.sx - CX) / 760) ** 2 + ((p.sy - CY) / 190) ** 2;
        const occl = k < 1 ? 0.2 + 0.8 * k * k : 1;
        const op = curve(u) * occl;
        if (op <= 0.005) return null;
        const fog = u < 0.22 ? (1 - u / 0.22) * 2.2 : 0;
        const near = u > 0.86 ? (u - 0.86) * 60 : 0;
        const blur = fog + near;
        const sp = Math.hypot(vx, vy);
        const wordText = hasCustomProps && customPool.length > 0 ? customPool[i % customPool.length] : it.defaultText;
        const wordColor = it.accent ? L.accent : inks[it.inkTier];
        const trail = sp > 6
          ? [1, 2, 3, 4, 5, 6].map((j) => {
            const kk = (j / 6) * 0.9 / p.s;
            return `${(-vx * kk).toFixed(1)}px ${(-vy * kk).toFixed(1)}px ${(j * 0.8).toFixed(1)}px ${alpha(wordColor, 0.2 - j * 0.026)}`;
          }).join(', ')
          : '';
        const glowS = it.accent ? `0 0 18px ${alpha(L.accent, 0.55)}, 0 0 48px ${alpha(L.accent, 0.3)}` : '';
        return (
          <div key={i} style={{
            position: 'absolute', left: p.sx, top: p.sy, whiteSpace: 'nowrap', lineHeight: 1,
            transform: `translate(-50%,-50%) scale(${p.s.toFixed(4)}) rotate(${it.rz + (roll * 180) / Math.PI}deg)`,
            fontFamily: it.serif ? SERIF : FONT.sans, fontStyle: it.serif ? 'italic' : undefined,
            fontWeight: it.serif ? 500 : 700, fontSize: wordText.length > 8 ? it.size * 0.78 : it.size,
            letterSpacing: it.serif ? '-0.01em' : '-0.03em',
            color: wordColor, opacity: op,
            textShadow: [glowS, trail].filter(Boolean).join(', ') || undefined,
            filter: blur > 0.05 ? `blur(${(blur / Math.max(0.6, p.s)).toFixed(2)}px)` : undefined,
          }}>
            {wordText}
          </div>
        );
      })}

      {/* 前景字标：静态（循环无缝），一层极淡径向暗幕把它和隧道分开 */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{
          position: 'absolute', left: CX - 760, top: CY - 260, width: 1520, height: 520, borderRadius: '50%',
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(scrimBase, 0.78)} 0%, ${alpha(scrimBase, 0.42)} 45%, ${alpha(scrimBase, 0)} 72%)`,
        }} />
        <div style={{ position: 'relative', textAlign: 'center', maxWidth: 1480, padding: '0 64px' }}>
          {topLabel && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18,
              fontFamily: FONT.mono, fontSize: 30, letterSpacing: '0.26em', color: L.accent, marginBottom: 28,
            }}>
              {!hasCustomProps && <ShotcraftMark size={42} tone={L.dark ? 'dark' : 'light'} />}
              <span>{topLabel}</span>
            </div>
          )}
          <div style={{
            fontFamily: FONT.sans, fontSize: heroFontSize, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.08, color: L.ink,
            textShadow: L.dark ? `0 4px 40px ${alpha('#000', 0.6)}` : 'none',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {heroTitle}
          </div>
          {hasCustomProps && subtitle && (
            <div style={{
              marginTop: 26, fontFamily: FONT.sans, fontSize: 38, fontWeight: 500, color: L.ink2, letterSpacing: '-0.01em',
            }}>
              {subtitle}
            </div>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
