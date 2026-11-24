// @shotcraft-adapted
// scanline-assemble-flyin — 扫描装配组件飞入：蓝图画板 → 扫描线匀速掠过 → 7 大模块过冲飞入咬合 → 完整海报定格
// 时间表（30fps，共 156f）：0–8 蓝图画板 → 8–92 扫描线匀速装配 7 块 → 92–104 扫描淡出+卡亮起 → 104–156 hold
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { EASE, FONT, SpeedBlur, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, glow } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const SCANLINE_ASSEMBLE_FLYIN_DURATION = 156;

const DEFAULT_LOOK = LOOKS.midnight;
const MONO = FONT.mono;
const AX = 140;
const AY = 150;
const AW = 1640;
const AH = 860;

const SCAN0 = 8;
const SCAN1 = 92;
const Y0 = -20;
const Y1 = 880;
const scanY = (f: number) => Y0 + (Y1 - Y0) * Math.min(1, Math.max(0, (f - SCAN0) / (SCAN1 - SCAN0)));
const frameAtY = (y: number) => SCAN0 + ((y - Y0) / (Y1 - Y0)) * (SCAN1 - SCAN0);
const FLIGHT = 14;

type Plan = { key: string; name: string; box: [number, number, number, number]; from: [number, number]; rot: number; land: number };
const PLAN: Plan[] = (() => {
  const ps: Plan[] = [
    { key: 'nav', name: 'NAV', box: [0, 0, AW, 96], from: [0, -260], rot: 0, land: 0 },
    { key: 'badge', name: 'BADGE', box: [72, 150, 372, 56], from: [-620, -60], rot: -7, land: 0 },
    { key: 'h1', name: 'H1', box: [72, 228, 820, 250], from: [-980, 90], rot: -4, land: 0 },
    { key: 'body', name: 'BODY', box: [72, 508, 760, 96], from: [-860, 220], rot: -2, land: 0 },
    { key: 'media', name: 'MEDIA', box: [940, 140, 628, 560], from: [900, 80], rot: 6, land: 0 },
    { key: 'cta', name: 'CTA', box: [72, 640, 560, 76], from: [-120, 460], rot: 3, land: 0 },
    { key: 'stats', name: 'STATS', box: [72, 752, 1496, 80], from: [140, 420], rot: -2, land: 0 },
  ];
  let prev = -99;
  for (const p of [...ps].sort((a, b) => a.box[1] + a.box[3] - (b.box[1] + b.box[3]))) {
    p.land = Math.max(frameAtY(p.box[1] + p.box[3]), prev + 4);
    prev = p.land;
  }
  return ps;
})();
const P = Object.fromEntries(PLAN.map((p) => [p.key, p])) as Record<string, Plan>;
const LAST_LAND = Math.max(...PLAN.map((p) => p.land));

const poseAt = (p: Plan, f: number) => {
  const a = ramp(f, p.land - FLIGHT, FLIGHT, EASE.overshoot);
  return { a, x: mix(p.from[0], 0, a), y: mix(p.from[1], 0, a), r: mix(p.rot, 0, a) };
};

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const STARS = Array.from({ length: 150 }, (_, i) => ({
  x: rnd(i * 3.1) * 628, y: rnd(i * 7.7 + 2) * 430, s: 0.8 + rnd(i * 5.3 + 9) ** 3 * 3.2, a: 0.35 + rnd(i * 2.9 + 4) * 0.65,
}));
const BAND = Array.from({ length: 320 }, (_, i) => {
  const u = rnd(i * 4.3 + 17) * 900 - 140;
  const off = (rnd(i * 1.7 + 3) + rnd(i * 2.3 + 5) + rnd(i * 3.7 + 7) - 1.5) * 70;
  const ang = (-32 * Math.PI) / 180;
  return { x: 336 + (u - 380) * Math.cos(ang) - off * Math.sin(ang), y: 222 + (u - 380) * Math.sin(ang) + off * Math.cos(ang), s: 0.5 + rnd(i * 6.1) * 1.1, a: 0.25 + rnd(i * 8.3) * 0.55 };
});

const Nav: React.FC = () => {
  const { look: L, hasCustomProps, kicker, metricLabel, pickBullet } = useShotAdapter(DEFAULT_LOOK);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: '0 72px', borderBottom: `1px solid ${L.line}`, fontFamily: FONT.sans }}>
      {!hasCustomProps && <ShotcraftMark size={56} tone="dark" style={{ marginLeft: -7 }} />}
      <div style={{ marginLeft: hasCustomProps ? 0 : 10, font: `700 30px ${hasCustomProps ? MONO : BRAND.font}`, letterSpacing: hasCustomProps ? '0.08em' : '0.01em', color: L.ink, whiteSpace: 'nowrap' }}>
        {hasCustomProps ? (kicker || 'SIGNAL SYSTEM') : BRAND.name}
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 44, font: `550 24px ${FONT.sans}`, color: L.ink2 }}>
        <span>{hasCustomProps ? pickBullet(0, '核心逻辑') : 'Recipes'}</span>
        <span>{hasCustomProps ? pickBullet(1, '资金数据') : 'Gallery'}</span>
        <span>{hasCustomProps ? pickBullet(2, '策略风控') : 'Docs'}</span>
      </div>
      <div style={{ marginLeft: 48, height: 52, padding: '0 26px', borderRadius: 26, background: alpha(L.ink, 0.08), border: `1px solid ${alpha(L.ink, 0.16)}`, display: 'flex', alignItems: 'center', font: `650 22px ${FONT.sans}`, color: L.ink, whiteSpace: 'nowrap' }}>
        {hasCustomProps ? (metricLabel || 'VERIFIED') : 'Get the skill'}
      </div>
    </div>
  );
};

const Badge: React.FC = () => {
  const { look: L, hasCustomProps, metricLabel, kicker } = useShotAdapter(DEFAULT_LOOK);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, height: 56, padding: '0 24px 0 18px', borderRadius: 28, display: 'flex', alignItems: 'center', gap: 14, background: alpha(L.accent2, 0.1), border: `1px solid ${alpha(L.accent2, 0.35)}`, font: `600 24px ${FONT.sans}`, color: L.ink, whiteSpace: 'nowrap' }}>
      <span style={{ padding: '4px 10px', borderRadius: 8, background: L.accent2, color: L.onAccent, font: `750 20px ${MONO}`, letterSpacing: '0.06em' }}>LIVE</span>
      {hasCustomProps ? (metricLabel || kicker || '结构化拆解') : 'Motion workbench'}
    </div>
  );
};

const H1: React.FC = () => {
  const { look: L, hasCustomProps, anchorTitle, metricValue } = useShotAdapter(DEFAULT_LOOK);
  if (hasCustomProps) {
    const title = anchorTitle || '核心结构拆解';
    const fs = title.length > 8 ? 78 : title.length > 5 ? 96 : 114;
    return (
      <div style={{ position: 'absolute', left: -4, top: 0, width: 820, font: `820 ${fs}px ${FONT.sans}`, letterSpacing: '-0.04em', lineHeight: 1.08, color: L.ink }}>
        <div>{title}</div>
        {metricValue && (
          <span style={{ backgroundImage: `linear-gradient(90deg, ${L.accent} 0%, #9db8ff 55%, ${L.accent2} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
            {metricValue}
          </span>
        )}
      </div>
    );
  }
  return (
    <div style={{ position: 'absolute', left: -4, top: 0, font: `820 120px ${FONT.sans}`, letterSpacing: '-0.048em', lineHeight: 1.02, color: L.ink, whiteSpace: 'nowrap' }}>
      Shoot the
      <br />
      <span style={{ backgroundImage: `linear-gradient(90deg, ${L.accent} 0%, #9db8ff 55%, ${L.accent2} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>launch film.</span>
    </div>
  );
};

const Body: React.FC = () => {
  const { look: L, hasCustomProps, subtitle, pickBullet } = useShotAdapter(DEFAULT_LOOK);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 760, font: `450 34px ${FONT.sans}`, lineHeight: 1.38, color: L.ink2, letterSpacing: '-0.012em' }}>
      {hasCustomProps ? (subtitle || pickBullet(0, '逐模块拆解底层逻辑与关键信号。')) : 'One prompt to a finished promo. Your agent lines up every cut for you.'}
    </div>
  );
};

const Cta: React.FC = () => {
  const { look: L, hasCustomProps, metricValue, metricLabel, anchorTitle } = useShotAdapter(DEFAULT_LOOK);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'center', gap: 34, fontFamily: FONT.sans }}>
      <div style={{ height: 76, padding: '0 38px', borderRadius: 38, background: `linear-gradient(180deg, ${L.accent2} 0%, ${L.accent} 100%)`, color: L.onAccent, display: 'flex', alignItems: 'center', font: `700 28px ${FONT.sans}`, letterSpacing: '-0.01em', boxShadow: `0 14px 34px -12px ${alpha(L.accent, 0.8)}, inset 0 1px 0 rgba(255,255,255,0.45)`, whiteSpace: 'nowrap' }}>
        {hasCustomProps ? (metricValue || anchorTitle || '锁定主线') : 'Start shooting'}
      </div>
      <div style={{ font: `600 28px ${FONT.sans}`, color: L.ink, display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }}>
        <svg width={30} height={30} viewBox="0 0 30 30"><circle cx={15} cy={15} r={13.5} fill="none" stroke={L.ink2} strokeWidth={2} /><path d="M12 9.5 L20.5 15 L12 20.5 Z" fill={L.ink} /></svg>
        {hasCustomProps ? (metricLabel || '深度解析') : 'Watch the film'}
      </div>
    </div>
  );
};

const Media: React.FC<{ lit: number }> = ({ lit }) => {
  const { look: L, hasMedia, hasCustomProps, anchorTitle, metricLabel, pickImage } = useShotAdapter(DEFAULT_LOOK);
  if (hasMedia) {
    return (
      <div style={{ position: 'absolute', inset: 0, borderRadius: 26, overflow: 'hidden', background: L.surface, boxShadow: `inset 0 0 0 1px ${alpha('#b4c6ff', 0.18)}` }}>
        <Img src={pickImage(0, 'textures/live/card1.png')} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
        <div style={{ position: 'absolute', left: 24, bottom: 22, padding: '8px 16px', borderRadius: 10, background: alpha('#0b1226', 0.78), border: `1px solid ${L.line}`, font: `600 22px ${MONO}`, color: '#ffffff' }}>
          {metricLabel || anchorTitle || 'SIGNAL CAPTURE'}
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: 26, overflow: 'hidden', background: 'linear-gradient(180deg, #070b1d 0%, #111a44 48%, #2a1d4a 74%, #0b0a18 100%)', boxShadow: `inset 0 0 0 1px ${alpha('#b4c6ff', 0.14)}, inset 0 1px 0 ${alpha('#ffffff', 0.12)}` }}>
      <div style={{ position: 'absolute', left: -120, top: 30, width: 880, height: 300, transform: 'rotate(-32deg)', borderRadius: '50%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(196,210,255,${(0.32 + 0.22 * lit).toFixed(3)}) 0%, rgba(150,170,255,0.12) 45%, rgba(150,170,255,0) 72%)` }} />
      <div style={{ position: 'absolute', left: 140, top: 150, width: 380, height: 150, transform: 'rotate(-32deg)', borderRadius: '50%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,206,170,${(0.28 + 0.25 * lit).toFixed(3)}) 0%, rgba(255,170,140,0) 70%)` }} />
      <div style={{ position: 'absolute', left: 40, top: 150, width: 640, height: 46, transform: 'rotate(-32deg)', borderRadius: '50%', background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(8,8,24,0.5) 0%, rgba(8,8,24,0) 70%)' }} />
      <svg width={628} height={560} style={{ position: 'absolute', left: 0, top: 0 }}>
        {BAND.map((s, i) => (
          <circle key={`b${i}`} cx={s.x} cy={s.y} r={s.s} fill={i % 5 ? '#e6ecff' : '#ffd9c2'} opacity={s.a * (0.7 + 0.3 * lit)} />
        ))}
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#ffffff" opacity={s.a * (0.75 + 0.25 * lit)} />
        ))}
        <path d="M0 470 L70 430 L120 446 L190 392 L250 428 L320 380 L380 420 L440 398 L520 440 L580 418 L628 436 L628 560 L0 560 Z" fill="#05060f" />
        <path d="M0 470 L70 430 L120 446 L190 392 L250 428 L320 380 L380 420 L440 398 L520 440 L580 418 L628 436" fill="none" stroke={alpha('#9db8ff', 0.35)} strokeWidth={1.5} />
      </svg>
      <div style={{ position: 'absolute', left: 26, bottom: 24, padding: '8px 14px', borderRadius: 10, background: alpha('#0b1226', 0.7), border: `1px solid ${L.line}`, font: `600 22px ${MONO}`, color: L.ink2 }}>
        {hasCustomProps ? (anchorTitle || 'SIGNAL MATRIX') : 'SHOT 04 · 2.5D push-in · 120f'}
      </div>
    </div>
  );
};

const Stats: React.FC = () => {
  const { look: L, hasCustomProps, metricValue, pickBullet } = useShotAdapter(DEFAULT_LOOK);
  const rows: [string, string][] = hasCustomProps
    ? [
        [metricValue || '01', pickBullet(0, '主线确认')],
        ['02', pickBullet(1, '资金聚焦')],
        ['03', pickBullet(2, '严格风控')],
      ]
    : [
        ['1', 'prompt to a promo'],
        ['30 fps', 'Remotion render'],
        ['0', 'keyframes by hand'],
      ];
  return (
    <div style={{ position: 'absolute', inset: 0, borderTop: `1px solid ${L.line}`, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 18, paddingRight: 24 }}>
      {rows.map(([n, l], i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <span style={{ font: `780 48px ${FONT.sans}`, letterSpacing: '-0.04em', color: i === 0 ? L.accent : L.ink, fontVariantNumeric: 'tabular-nums' }}>{n}</span>
          <span style={{ font: `500 26px ${FONT.sans}`, color: L.ink2 }}>{l}</span>
        </div>
      ))}
    </div>
  );
};

const SnapTicks: React.FC<{ w: number; h: number; o: number; g: number; accentHex: string }> = ({ w, h, o, g, accentHex }) => {
  if (o <= 0.01) return null;
  const a = 22;
  const d = [
    `M${-g} ${-g + a}V${-g}H${-g + a}`,
    `M${w + g - a} ${-g}H${w + g}V${-g + a}`,
    `M${w + g} ${h + g - a}V${h + g}H${w + g - a}`,
    `M${-g + a} ${h + g}H${-g}V${h + g - a}`,
  ].join('');
  return (
    <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: o, filter: `drop-shadow(0 0 6px ${alpha(accentHex, 0.9)})` }}>
      <path d={d} fill="none" stroke="#a9c1ff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const ScanlineAssembleFlyin: React.FC = () => {
  const frame = useCurrentFrame();
  const { look: L, hasCustomProps, kicker } = useShotAdapter(DEFAULT_LOOK);

  // 运动骨骼 100% 冻结
  const ly = scanY(frame);
  const lineOn = ramp(frame, SCAN0 - 5, 6, EASE.out) * (1 - ramp(frame, SCAN1, 10, EASE.exit));
  const done = ramp(frame, LAST_LAND + 4, 12, EASE.out);
  const placed = PLAN.filter((p) => frame >= p.land).length;
  const push = 1 + 0.03 * ramp(frame, 0, SCANLINE_ASSEMBLE_FLYIN_DURATION, EASE.swift);
  const clock = Math.min(frame, LAST_LAND + 4) / 30;
  const lit = ramp(frame, LAST_LAND + 2, 20, EASE.out);
  const blueprint = mix(1, 0.3, done);

  const Fly: React.FC<{ p: Plan; children: React.ReactNode }> = ({ p, children }) => {
    const pose = poseAt(p, frame);
    const start = p.land - FLIGHT;
    if (frame < start) return null;
    const v0 = poseAt(p, frame - 0.5);
    const v1 = poseAt(p, frame + 0.5);
    const moving = frame < p.land + 4;
    const [bx, by, bw, bh] = p.box;
    const tick = ramp(frame, p.land + 1, 3, EASE.out) * (1 - ramp(frame, p.land + 5, 9, EASE.out));
    const tickGap = 10 + 10 * (1 - ramp(frame, p.land + 1, 6, EASE.snappy));
    return (
      <SpeedBlur vx={moving ? v1.x - v0.x : 0} vy={moving ? v1.y - v0.y : 0} amount={0.32} max={18}>
        <div style={{
          position: 'absolute', left: bx, top: by, width: bw, height: bh,
          opacity: ramp(frame, start, 4, EASE.out),
          transform: `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotate(${pose.r.toFixed(3)}deg)`,
        }}>
          {children}
          {p.key !== 'nav' && <SnapTicks w={bw} h={bh} o={tick} g={tickGap} accentHex={L.accent} />}
        </div>
      </SpeedBlur>
    );
  };

  const grid = (c: string, cm: string) =>
    `repeating-linear-gradient(0deg, ${cm} 0 1.5px, transparent 1.5px 120px), repeating-linear-gradient(90deg, ${cm} 0 1.5px, transparent 1.5px 120px), ` +
    `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, ${c} 0 1px, transparent 1px 24px)`;
  const lyF = AY + ly;

  return (
    <AbsoluteFill>
      <Stage look={L} keyLight={{ x: 0.62, y: 0.0 }} fill={{ x: 0.1, y: 0.95 }} intensity={0.85} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: '50% 52%' }}>
        <div style={{ position: 'absolute', inset: -40, opacity: blueprint, background: grid(alpha(L.accent, 0.06), alpha(L.accent, 0.12)), backgroundPosition: '20px 30px' }} />
        {lineOn > 0.01 && (
          <div style={{
            position: 'absolute', inset: -40, opacity: lineOn, background: grid(alpha(L.accent, 0.22), alpha(L.accent, 0.42)), backgroundPosition: '20px 30px',
            WebkitMaskImage: `linear-gradient(180deg, transparent ${lyF - 180 + 40}px, #000 ${lyF + 40}px, transparent ${lyF + 42}px)`,
            maskImage: `linear-gradient(180deg, transparent ${lyF - 180 + 40}px, #000 ${lyF + 40}px, transparent ${lyF + 42}px)`,
          }} />
        )}

        <div style={{ position: 'absolute', left: AX, top: 66, width: AW, height: 48, display: 'flex', alignItems: 'center', font: `600 30px ${MONO}`, color: L.ink, opacity: ramp(frame, 0, 10, EASE.out) }}>
          <span style={{ color: done > 0.5 ? L.accent2 : L.accent, letterSpacing: '0.06em', textShadow: done > 0.5 ? glow(L.accent2, 0.5) : 'none' }}>
            {done > 0.5 ? '✓ BUILT' : '▸ BUILDING'}
          </span>
          <span style={{ marginLeft: 18, color: L.ink3, fontWeight: 500 }}>{hasCustomProps && kicker ? kicker : 'video-shotcraft / index'}</span>
          <span style={{ marginLeft: 'auto', fontVariantNumeric: 'tabular-nums', letterSpacing: '0.04em' }}>
            <span style={{ color: L.ink3, fontWeight: 500 }}>BLOCKS </span>
            <span style={{ color: placed === PLAN.length ? L.accent2 : L.ink }}>{String(placed).padStart(2, '0')}</span>
            <span style={{ color: L.ink3 }}> / {String(PLAN.length).padStart(2, '0')}</span>
            <span style={{ color: L.ink3, fontWeight: 500, marginLeft: 34 }}>{clock.toFixed(1)} s</span>
          </span>
        </div>

        <div style={{ position: 'absolute', left: AX, top: AY, width: AW, height: AH }}>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 28,
            background: `linear-gradient(180deg, ${alpha(L.surface2, 0.96)} 0%, ${alpha(L.surface, 0.96)} 100%)`,
            boxShadow: `0 40px 120px -40px ${alpha(L.shadow, 0.9)}, inset 0 0 0 1px ${L.line}, inset 0 1px 0 ${alpha('#ffffff', 0.08)}`,
            WebkitMaskImage: `linear-gradient(180deg, #000 ${ly - 30}px, transparent ${ly + 2}px)`,
            maskImage: `linear-gradient(180deg, #000 ${ly - 30}px, transparent ${ly + 2}px)`,
          }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 28, border: `1.5px dashed ${alpha(L.accent, 0.35)}`, opacity: blueprint }} />
          <div style={{ position: 'absolute', left: 0, top: -30, width: AW, display: 'flex', alignItems: 'center', gap: 14, opacity: blueprint * 0.9, font: `500 20px ${MONO}`, color: alpha(L.accent, 0.6) }}>
            <div style={{ flex: 1, height: 1, background: alpha(L.accent, 0.3) }} />1640<div style={{ flex: 1, height: 1, background: alpha(L.accent, 0.3) }} />
          </div>
          {PLAN.map((p) => {
            const [bx, by, bw, bh] = p.box;
            const o = (1 - ramp(frame, p.land - 2, 4, EASE.out)) * blueprint;
            if (o <= 0.01) return null;
            return (
              <div key={p.key} style={{ position: 'absolute', left: bx, top: by, width: bw, height: bh, opacity: o, borderRadius: 12, border: `1.5px dashed ${alpha(L.accent, 0.5)}`, background: alpha(L.accent, 0.06) }}>
                <div style={{ position: 'absolute', left: 14, top: 10, font: `600 18px ${MONO}`, color: alpha(L.accent, 0.8), letterSpacing: '0.08em' }}>
                  {p.name} <span style={{ opacity: 0.6 }}>{bw}×{bh}</span>
                </div>
              </div>
            );
          })}

          <Fly p={P.nav}><Nav /></Fly>
          <Fly p={P.badge}><Badge /></Fly>
          <Fly p={P.h1}><H1 /></Fly>
          <Fly p={P.body}><Body /></Fly>
          <Fly p={P.media}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 26, boxShadow: `0 30px 80px -30px ${alpha(L.shadow, 0.95)}, 0 0 ${(60 * lit).toFixed(1)}px ${alpha(L.accent, 0.22 * lit)}` }} />
            <Media lit={lit} />
          </Fly>
          <Fly p={P.cta}><Cta /></Fly>
          <Fly p={P.stats}><Stats /></Fly>

          {lineOn > 0.01 && (
            <div style={{
              position: 'absolute', left: -60, width: AW + 120, top: ly - 2, height: 4, opacity: lineOn,
              background: 'linear-gradient(90deg, transparent 0%, #dfe8ff 8%, #ffffff 50%, #dfe8ff 92%, transparent 100%)',
              boxShadow: `0 0 12px ${alpha(L.accent, 0.95)}, 0 0 36px ${alpha(L.accent, 0.6)}, 0 0 90px ${alpha(L.accent, 0.35)}`,
            }} />
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
