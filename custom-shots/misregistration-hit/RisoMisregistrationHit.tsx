// @shotcraft-adapted
// 套印错位冲击帧（misregistration-hit / riso-print-hits）——标题撞停瞬间裂成两份单色印版
// 时间表（30fps，共 120f）：0–18 太阳墨辊擦入 + 底部信息栏 → 20–28 标题撞入 → 28–71 衰减震荡 → 72 硬切套准 + 圆章 → 76–120 hold
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE, FONT, Grain, SpeedBlur, Vignette, bezier, mix, ramp, velocity } from '../../_fixtures/Polish';
import { LOOKS } from '../../_fixtures/Look';
import { MARK_PATHS } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const RISO_MISREGISTRATION_HIT_DURATION = 120;

const DEFAULT_LOOK = LOOKS.paper;
const HIT = 28;
const SNAP = 72;
const AX = 20;
const AY = 8;
const OMEGA = (2 * Math.PI) / 18;
const TAU = 60;

const PAPER = '#f3eee2';
const FLUO = '#ff4fa3';
const BLUE = '#1f5fc4';
const inCubic = bezier(0.55, 0.055, 0.675, 0.19);
const SANS = FONT.sans;

const Plate: React.FC<{
  color: string;
  dx: number;
  dy: number;
  scale?: number;
  line1: string;
  line2: string;
  fontSize: number;
  isDemo: boolean;
}> = ({ color, dx, dy, scale = 1, line1, line2, fontSize, isDemo }) => (
  <div style={{
    position: 'absolute', left: 120, top: 250,
    transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${scale})`, transformOrigin: '30% 60%',
    mixBlendMode: 'multiply', color, fontFamily: SANS, fontWeight: 900, fontSize, lineHeight: isDemo ? 0.84 : 1.02,
    letterSpacing: '-0.04em', whiteSpace: 'nowrap',
  }}>
    {isDemo ? (
      <>
        <div>CRA<span style={{ marginRight: '-0.01em' }}>F</span>T IT</div>
        <div>LOUD.</div>
      </>
    ) : (
      <>
        <div>{line1}</div>
        {line2 && <div>{line2}</div>}
      </>
    )}
  </div>
);

const SUN_R = 372;
const SUN_STEP = 22;
const SUN_DOTS = (() => {
  const out: { x: number; y: number; r: number }[] = [];
  const n = Math.ceil(SUN_R / SUN_STEP);
  for (let iy = -n; iy <= n; iy++) {
    for (let ix = -n; ix <= n; ix++) {
      const x = ix * SUN_STEP + (iy % 2 ? SUN_STEP / 2 : 0);
      const y = iy * SUN_STEP * 0.866;
      const d = Math.hypot(x, y) / SUN_R;
      if (d > 1) continue;
      const tone = 1 - Math.pow(d, 2.4);
      const r = (SUN_STEP / 2) * 1.1 * Math.sqrt(tone);
      if (r > 0.9) out.push({ x, y, r });
    }
  }
  return out;
})();

const Sun: React.FC<{ reveal: number; color: string }> = ({ reveal, color }) => (
  <svg width={SUN_R * 2 + 40} height={SUN_R * 2 + 40} viewBox={`${-SUN_R - 20} ${-SUN_R - 20} ${SUN_R * 2 + 40} ${SUN_R * 2 + 40}`}
    style={{
      position: 'absolute', left: 1090, top: 108, mixBlendMode: 'multiply',
      clipPath: `inset(0 0 ${((1 - reveal) * 100).toFixed(2)}% 0)`,
    }}>
    <g fill={color}>
      {SUN_DOTS.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
    </g>
  </svg>
);

const RegMark: React.FC<{ x: number; y: number; color: string }> = ({ x, y, color }) => (
  <svg width={40} height={40} viewBox="0 0 40 40" style={{ position: 'absolute', left: x - 20, top: y - 20, mixBlendMode: 'multiply' }}>
    <g fill="none" stroke={color} strokeWidth={1.6} opacity={0.75}>
      <circle cx={20} cy={20} r={9} />
      <path d="M20 1 V39 M1 20 H39" />
    </g>
  </svg>
);

const Stamp: React.FC<{ s: number; o: number; color: string; ringText: string }> = ({ s, o, color, ringText }) => (
  <svg width={300} height={300} viewBox="-130 -130 260 260"
    style={{ position: 'absolute', left: 1480, top: 500, mixBlendMode: 'multiply', opacity: o, transform: `rotate(-14deg) scale(${s.toFixed(4)})` }}>
    <defs>
      <path id="rmh-ring" d="M -88 0 A 88 88 0 1 1 88 0 A 88 88 0 1 1 -88 0" />
    </defs>
    <g fill="none" stroke={color} strokeWidth={5}>
      <circle r={122} />
      <circle r={66} strokeWidth={3} />
    </g>
    <text fill={color} style={{ fontFamily: FONT.mono, fontSize: 28, fontWeight: 700 }}>
      <textPath href="#rmh-ring" textLength={540} lengthAdjust="spacing">{ringText}</textPath>
    </text>
    <g transform="rotate(14) scale(0.64) translate(-68 -64)" fill={color}>
      <path d={MARK_PATHS.frame} />
      <path d={MARK_PATHS.cut} />
    </g>
  </svg>
);

const slideAt = (f: number) => mix(1700, 0, ramp(f, 20, HIT - 20, inCubic));

export const RisoMisregistrationHit: React.FC = () => {
  const frame = useCurrentFrame();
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

  // 运动骨骼 100% 冻结
  const split = frame >= HIT && frame < SNAP;
  const slideX = frame < HIT ? slideAt(frame) : 0;
  const vx = frame >= 20 && frame < HIT ? velocity(slideAt, frame) : 0;

  const t = frame - HIT;
  const m = split ? Math.cos(OMEGA * t) * Math.exp(-t / TAU) : 0;
  const dx = AX * m;
  const dy = AY * m;

  const pulse = frame >= SNAP && frame < SNAP + 4 ? 1 + 0.03 * (1 - (frame - SNAP) / 4) : 1;
  const th = frame - HIT;
  const kick = th >= 0 && th < 10 ? 1 + 0.012 * Math.exp(-th / 2.5) : 1;
  const cam = 1 + 0.012 * ramp(frame, 0, 110, EASE.smooth);

  const sp = ramp(frame, SNAP, 4, EASE.out);
  const stampS = frame < SNAP ? 1.5 : mix(1.5, 1, sp);
  const stampO = frame < SNAP ? 0 : Math.min(1, sp * 2.5);

  const sunReveal = ramp(frame, 0, 16, EASE.swift);
  const info = (i: number) => {
    const p = ramp(frame, 4 + i * 4, 14, EASE.snappy);
    return { opacity: p, transform: `translateY(${((1 - p) * 26).toFixed(2)}px)` };
  };

  // 双色 Riso 油墨（纸底保持 multiply 印刷质感）
  const paperBg = !L.dark ? L.bg[1] : PAPER;
  const fluoColor = hasCustomProps && !L.dark ? L.accent : FLUO;
  const inkColor = hasCustomProps && !L.dark ? L.ink : BLUE;

  const line1 = hasCustomProps ? (anchorTitle || '重磅信号') : 'CRAFT IT';
  const line2 = hasCustomProps ? (metricValue || subtitle || '') : 'LOUD.';
  const maxLen = Math.max(line1.length, line2.length);
  const titleFs = !hasCustomProps ? 300 : maxLen > 8 ? 132 : maxLen > 5 ? 186 : 246;

  const topLeft = hasCustomProps ? (kicker || 'SIGNAL PRINT — EDITION') : 'VIDEO-SHOTCRAFT — Nº 07';
  const topRight = hasCustomProps ? (metricLabel || 'VERIFIED · HIT') : 'TWO-COLOUR RISO · 1 OF 300';
  const ringText = hasCustomProps ? 'CONFIRMED ✶ SIGNAL HIT ✶' : 'ON REGISTER ✶ SHOTCRAFT ✶';

  const footerCols: [string, string][] = hasCustomProps
    ? [
        [pickBullet(0, '核心结论'), subtitle || '关键拐点确认'],
        [pickBullet(1, '资金共识'), metricLabel || '重点观察'],
        [pickBullet(2, '执行纪律'), metricValue || '严格落地'],
      ]
    : [
        ['SHOT RECIPE CARDS', 'Cinematic product films'],
        ['ONE PROMPT', 'To a finished promo'],
        ['BUILT ON REMOTION', 'For Claude Code & Codex'],
      ];

  return (
    <div style={{ width: 1920, height: 1080, background: paperBg, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${(cam * kick).toFixed(5)})`, transformOrigin: '40% 50%' }}>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 72% 70% at 42% 44%, #f8f4ea 0%, ${paperBg} 58%, #e8e1d1 100%)` }} />
        <Grain opacity={0.11} step={100000} scale={2.4} freq={0.55} blend="multiply" />

        <Sun reveal={sunReveal} color={fluoColor} />

        <RegMark x={64} y={64} color={inkColor} />
        <RegMark x={1856} y={64} color={inkColor} />
        <RegMark x={64} y={1016} color={inkColor} />
        <RegMark x={1856} y={1016} color={inkColor} />
        <div style={{
          position: 'absolute', left: 120, right: 120, top: 104, display: 'flex', justifyContent: 'space-between',
          fontFamily: FONT.mono, fontSize: 26, fontWeight: 600, letterSpacing: '0.12em', color: inkColor, mixBlendMode: 'multiply',
          opacity: ramp(frame, 0, 10, EASE.out),
        }}>
          <span>{topLeft}</span>
          <span>{topRight}</span>
        </div>
        <div style={{ position: 'absolute', left: 120, right: 120, top: 150, height: 4, background: inkColor, mixBlendMode: 'multiply', transformOrigin: '0 50%', transform: `scaleX(${ramp(frame, 0, 18, EASE.snappy).toFixed(4)})` }} />

        <div style={{ position: 'absolute', left: 120, right: 120, top: 878, height: 4, background: inkColor, mixBlendMode: 'multiply', transformOrigin: '0 50%', transform: `scaleX(${ramp(frame, 2, 18, EASE.snappy).toFixed(4)})` }} />
        <div style={{ position: 'absolute', left: 120, right: 120, top: 906, display: 'grid', gridTemplateColumns: '1.25fr 1fr 1fr', gap: 48, color: inkColor, mixBlendMode: 'multiply' }}>
          {footerCols.map(([a, b], i) => (
            <div key={i} style={info(i)}>
              <div style={{ fontFamily: SANS, fontSize: 36, fontWeight: 850, letterSpacing: '-0.01em', lineHeight: 1.12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a}</div>
              <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 450, letterSpacing: '-0.01em', lineHeight: 1.35, marginTop: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b}</div>
            </div>
          ))}
        </div>

        {frame >= 20 && frame < HIT && (
          <SpeedBlur vx={vx} amount={0.09} max={34}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${slideX.toFixed(1)}px)` }}>
              <Plate color={fluoColor} dx={0} dy={0} line1={line1} line2={line2} fontSize={titleFs} isDemo={!hasCustomProps} />
              <Plate color={inkColor} dx={0} dy={0} line1={line1} line2={line2} fontSize={titleFs} isDemo={!hasCustomProps} />
            </div>
          </SpeedBlur>
        )}

        {frame >= HIT && (
          <>
            <Plate color={fluoColor} dx={-dx} dy={dy} scale={pulse} line1={line1} line2={line2} fontSize={titleFs} isDemo={!hasCustomProps} />
            <Plate color={inkColor} dx={dx} dy={-dy} scale={pulse} line1={line1} line2={line2} fontSize={titleFs} isDemo={!hasCustomProps} />
          </>
        )}

        <Stamp s={stampS} o={stampO} color={inkColor} ringText={ringText} />
      </div>

      <Grain opacity={0.2} step={100000} freq={1.25} blend="screen" />
      <Vignette strength={0.13} inner={0.55} color="#5a4a32" />
    </div>
  );
};
