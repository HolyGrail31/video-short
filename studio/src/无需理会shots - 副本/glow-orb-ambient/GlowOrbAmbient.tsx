// @shotcraft-adapted
// glow-orb-ambient｜暗场光斑呼吸——三团大光斑有机漂移，中央磨砂玻璃卡边缘随最近光斑靠近而泛光
// 时间表（30fps，共 170f）：0–24 光斑亮起 → 8–34 卡片升起 → 18–60 文字与声波 → 115–145 潮汐收敛 → 145–170 真静止 hold
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, FONT, Grain, Vignette, ramp } from '../../_fixtures/Polish';
import { LOOKS, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const GLOW_ORB_AMBIENT_DURATION = 170; // ~5.7s：亮起 → 漂移 → 115–145f 收敛 → 末 25f 真静止

const DEFAULT_LOOK = LOOKS.midnight;

// 默认 look「abyss」色板
const C = {
  bg: ['#071a1e', '#041114', '#02090b'],
  ink: '#eefaf7', ink2: '#a3c2bd', ink3: '#5f807b',
  teal: '#1fd1b2', blue: '#2f6bff', coral: '#ff7059',
};

const W = 1920;
const H = 1080;
const CX = W / 2;
const CY = H / 2 + 10;
const CARD_W = 1100;
const CARD_H = 600;

const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};
const TAU = Math.PI * 2;

type OrbSpec = { size: number; peak: number; bx: number; by: number; p1: number; p2: number; ax: number; ay: number; seed: number };
const ORB_SPECS: OrbSpec[] = [
  { size: 1200, peak: 0.55, bx: 560, by: 360, p1: 118, p2: 150, ax: 300, ay: 200, seed: 1 },
  { size: 1000, peak: 0.5, bx: 1420, by: 660, p1: 132, p2: 96, ax: 280, ay: 190, seed: 2 },
  { size: 760, peak: 0.42, bx: 1240, by: 220, p1: 104, p2: 142, ax: 300, ay: 160, seed: 3 },
];

const orbPos = (o: OrbSpec, t: number) => {
  const f1 = h(o.seed * 7 + 1) * TAU, f2 = h(o.seed * 7 + 2) * TAU, f3 = h(o.seed * 7 + 3) * TAU, f4 = h(o.seed * 7 + 4) * TAU;
  return {
    x: o.bx + o.ax * (0.62 * Math.sin((TAU * t) / o.p1 + f1) + 0.38 * Math.sin((TAU * t) / o.p2 + f2)),
    y: o.by + o.ay * (0.6 * Math.sin((TAU * t) / o.p2 + f3) + 0.4 * Math.sin((TAU * t) / o.p1 + f4)),
  };
};

// 潮汐时间（骨骼 100% 冻结）
const T0 = 115, TS = 30;
const tide = (f: number) => (f <= T0 ? f : T0 + (2 * TS / Math.PI) * Math.sin((Math.PI / 2) * Math.min(1, (f - T0) / TS)));

const BARS = 64;
const barH = (i: number, t: number) => {
  const x = i / (BARS - 1);
  const env = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 0.8;
  const w = 0.5 + 0.28 * Math.sin(i * 0.42 + t / 9) + 0.16 * Math.sin(i * 1.13 - t / 14) + 0.06 * Math.sin(i * 2.7 + t / 5);
  return Math.max(0.08, env * w);
};

export const GlowOrbAmbient: React.FC = () => {
  const f = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    pickBullet,
  } = useShotAdapter(DEFAULT_LOOK);

  const t = tide(f);

  const orbIn = 0.35 + 0.65 * ramp(f, 0, 24, EASE.out);
  const cardIn = ramp(f, 8, 26, EASE.snappy);
  const cam = 1 + 0.03 * ramp(f, 0, 145, EASE.smooth);

  const bgPalette = L.dark ? L.bg : C.bg;
  const orbColors = hasCustomProps
    ? [L.accent, L.light, L.accent2]
    : [C.teal, C.blue, C.coral];
  const orbs = ORB_SPECS.map((spec, i) => ({ ...spec, c: orbColors[i] }));
  const pos = orbs.map((o) => orbPos(o, t));

  let glowK = 0, lead = 0;
  orbs.forEach((o, i) => {
    const d = Math.hypot(pos[i].x - CX, pos[i].y - CY);
    const p = Math.min(1, Math.max(0, (760 - d) / 520));
    const g = p * (o.peak / 0.55);
    if (g > glowK) { glowK = g; lead = i; }
  });
  const leadC = orbs[lead].c;
  const lp = pos[lead];
  const ang = (Math.atan2(lp.x - CX, -(lp.y - CY)) * 180) / Math.PI;
  const gAng = (ang + 180).toFixed(1);

  const secs = 42 - Math.floor(Math.min(f, 145) / 30);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const barsIn = (i: number) => ramp(f, 36 + i * 0.36, 14, EASE.snappy);

  const heroTitle = hasCustomProps ? (anchorTitle || pickBullet(0, '核心观察')) : 'Launch film';
  const heroFs = heroTitle.length > 10 ? 78 : heroTitle.length > 6 ? 108 : 152;
  const subText = hasCustomProps ? (subtitle || pickBullet(1, '保持节奏与仓位耐心')) : 'Beat-synced cuts · film-grade SFX';
  const brandText = hasCustomProps ? (kicker || 'SIGNAL BRIEF') : BRAND.name;
  const statusText = hasCustomProps ? (metricLabel || 'LIVE SIGNAL') : 'Now playing';
  const rightCounter = hasCustomProps && metricValue ? metricValue : `${mm}:${ss}`;
  const rightCounterFs = rightCounter.length > 6 ? 44 : 64;
  const rightLabel = hasCustomProps ? (metricLabel || 'KEY METRIC') : 'Remaining';

  const inkMain = L.dark ? L.ink : C.ink;
  const inkSub = L.dark ? L.ink2 : C.ink2;
  const inkWeak = L.dark ? L.ink3 : C.ink3;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${bgPalette[0]} 0%, ${bgPalette[1]} 55%, ${bgPalette[2]} 100%)`, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: `${CX}px ${CY}px` }}>
        {orbs.map((o, i) => (
          <div key={i} style={{
            position: 'absolute', left: pos[i].x - o.size / 2, top: pos[i].y - o.size / 2, width: o.size, height: o.size, borderRadius: '50%',
            background: `radial-gradient(circle closest-side, ${alpha(o.c, o.peak)} 0%, ${alpha(o.c, o.peak * 0.62)} 22%, ${alpha(o.c, o.peak * 0.3)} 48%, ${alpha(o.c, o.peak * 0.1)} 72%, ${alpha(o.c, 0)} 100%)`,
            opacity: orbIn, mixBlendMode: 'screen',
          }} />
        ))}
        <div style={{
          position: 'absolute', inset: -40, opacity: 0.5,
          backgroundImage: `radial-gradient(circle, ${alpha('#cffff4', 0.12)} 1.2px, transparent 1.6px)`, backgroundSize: '40px 40px',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, #000 20%, transparent 85%)', maskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, #000 20%, transparent 85%)',
        }} />

        {/* 主角：磨砂玻璃卡 */}
        <div style={{
          position: 'absolute', left: CX - CARD_W / 2, top: CY - CARD_H / 2, width: CARD_W, height: CARD_H, borderRadius: 44,
          transform: `translateY(${(1 - cardIn) * 48}px) scale(${0.96 + 0.04 * cardIn})`,
          boxShadow: `0 0 ${(90 * glowK).toFixed(1)}px ${(8 * glowK).toFixed(1)}px ${alpha(leadC, 0.32 * glowK)}, 0 50px 120px -30px rgba(0,0,0,0.85)`,
        }}>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 44, overflow: 'hidden', opacity: Math.min(1, cardIn * 1.3),
            background: 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.035) 45%, rgba(255,255,255,0.05) 100%)',
            backdropFilter: 'blur(44px) saturate(1.5)', WebkitBackdropFilter: 'blur(44px) saturate(1.5)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.10), inset 0 1.5px 0 rgba(255,255,255,0.18)',
          }}>
            <div style={{ position: 'absolute', inset: 0, opacity: 0.7 * glowK, background: `linear-gradient(${gAng}deg, ${alpha(leadC, 0.16)} 0%, ${alpha(leadC, 0)} 55%)` }} />

            {/* 顶栏 */}
            <div style={{ position: 'absolute', left: 64, right: 64, top: 56, display: 'flex', alignItems: 'center', gap: 18, opacity: ramp(f, 14, 14, EASE.out) }}>
              {!hasCustomProps && <ShotcraftMark size={56} tone="dark" />}
              <div style={{ ...type(hasCustomProps ? 28 : 36, 650, { mono: hasCustomProps }), fontFamily: hasCustomProps ? FONT.mono : BRAND.font, letterSpacing: hasCustomProps ? '0.14em' : '0.03em', color: inkMain }}>
                {brandText}
              </div>
              <div style={{
                marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 40,
                background: 'rgba(255,255,255,0.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)', ...type(28, 550), color: inkSub,
              }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: orbColors[0], boxShadow: `0 0 12px ${orbColors[0]}` }} />
                {statusText}
              </div>
            </div>

            {/* 标题 + 说明 */}
            <div style={{ position: 'absolute', left: 60, right: 60, top: 158 }}>
              <TextReveal text={heroTitle} by="char" variant="blur" start={18} each={20} gap={2.2} style={{ ...type(heroFs, 650), letterSpacing: '-0.04em', color: inkMain }} />
            </div>
            <div style={{ position: 'absolute', left: 66, right: 66, top: 342 }}>
              <TextReveal text={subText} by="word" variant="blur" start={32} each={16} gap={2.5} style={{ ...type(36, 450), color: inkSub }} />
            </div>

            {/* 声波条 + 指标/剩余时间 */}
            <div style={{ position: 'absolute', left: 66, bottom: 64, width: 660, height: 96, display: 'flex', alignItems: 'center', gap: 5 }}>
              {Array.from({ length: BARS }, (_, i) => {
                const k = barsIn(i);
                const played = i < 22;
                return (
                  <div key={i} style={{
                    width: 6, height: Math.max(6, 96 * barH(i, t) * k), borderRadius: 3,
                    background: played ? inkMain : alpha(inkMain, 0.28), opacity: k,
                  }} />
                );
              })}
            </div>
            <div style={{ position: 'absolute', right: 64, bottom: 58, textAlign: 'right', opacity: ramp(f, 40, 16, EASE.out) }}>
              <div style={{ fontFamily: FONT.mono, fontSize: rightCounterFs, fontWeight: 500, color: inkMain, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {rightCounter}
              </div>
              <div style={{ ...type(24, 500, { caps: true }), letterSpacing: '0.14em', color: inkWeak, marginTop: 12 }}>{rightLabel}</div>
            </div>
          </div>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 44, padding: 1.5, boxSizing: 'border-box', pointerEvents: 'none', opacity: cardIn,
            background: `linear-gradient(${gAng}deg, ${alpha(leadC, 0.2 + 0.75 * glowK)} 0%, rgba(255,255,255,${(0.14 * glowK).toFixed(3)}) 35%, rgba(255,255,255,0) 62%)`,
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude',
          }} />
        </div>
      </AbsoluteFill>
      <Vignette strength={0.5} inner={0.4} color="#010506" />
      <Grain opacity={0.1} blend="soft-light" />
    </AbsoluteFill>
  );
};
