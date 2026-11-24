// @shotcraft-adapted
// magician-card-flourish —— 魔术师甩牌：蓝色星芒闪现，卡片从光里弹射自旋 13 整圈硬定格 + sheen 扫光 + 右侧文案逐行揭示
// 时间表（30fps，共 156f）：0–9 星芒 → 9–57 飞行 → 57 硬定格+光脉冲 → 65–91 sheen → 62–100 文案 → 104–156 hold
import React, { useId } from 'react';
import { AbsoluteFill, Img, useCurrentFrame, interpolate, Easing } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

const DEFAULT_LOOK = LOOKS.midnight;

const CARD_W = 380;
const CARD_H = 540;
const AX = CARD_W / Math.hypot(CARD_W, CARD_H);
const AY = CARD_H / Math.hypot(CARD_W, CARD_H);

export const MAGICIAN_CARD_FLOURISH_DURATION = 156;
const TAKEOFF = 9;
const FLASH_END = 12;
const FLIGHT = 48;
const LAND = TAKEOFF + FLIGHT;
const SHEEN_START = LAND + 8;
const SHEEN_DUR = 26;
const TURNS = 13;
const FINAL_SCALE = 1.72;
const CX = 700;
const CY = 540;
const TEXT_X = 1130;
const TYPE_LABEL = 24;

const CardFace: React.FC<{ theta: number }> = ({ theta }) => {
  const { look: L, hasCustomProps, hasMedia, anchorTitle, kicker, metricValue, metricLabel, pickImage } = useShotAdapter(DEFAULT_LOOK);
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const holo = (theta * 0.9) % 360;

  if (hasMedia) {
    return (
      <div style={{
        width: CARD_W, height: CARD_H, borderRadius: 24, boxSizing: 'border-box',
        position: 'relative', overflow: 'hidden', fontFamily: FONT.sans, color: '#ffffff',
        background: L.bg[1],
        boxShadow: 'inset 0 0 0 1px rgba(170,200,255,0.22), inset 0 1px 0 rgba(255,255,255,0.28)',
      }}>
        <Img src={pickImage(0, 'textures/live/card1.png')} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
        <div style={{
          position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.22,
          background: `conic-gradient(from ${holo}deg at 50% 40%, rgba(91,140,255,0), rgba(62,230,208,0.45), rgba(91,140,255,0), rgba(167,139,250,0.4), rgba(91,140,255,0))`,
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', inset: 0,
          background: `linear-gradient(180deg, ${alpha(L.shadow, 0.35)} 0%, transparent 32%, ${alpha(L.shadow, 0.85)} 100%)`,
          pointerEvents: 'none',
        }} />
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 22 }}>
          {(metricLabel || kicker) && (
            <div style={{ fontFamily: FONT.mono, fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: L.accent, marginBottom: 6 }}>
              {metricLabel || kicker}
            </div>
          )}
          <div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.02em', color: '#ffffff' }}>
            {metricValue || anchorTitle || ''}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      width: CARD_W, height: CARD_H, borderRadius: 24, boxSizing: 'border-box', padding: '22px 24px 24px',
      position: 'relative', overflow: 'hidden', fontFamily: FONT.sans, color: L.ink,
      background: `linear-gradient(165deg, ${L.surface2} 0%, ${L.surface} 46%, ${L.bg[2]} 100%)`,
      boxShadow: 'inset 0 0 0 1px rgba(170,200,255,0.16), inset 0 1px 0 rgba(255,255,255,0.22)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.28,
        background: `conic-gradient(from ${holo}deg at 50% 40%, rgba(91,140,255,0.0), rgba(62,230,208,0.5), rgba(91,140,255,0.0), rgba(167,139,250,0.45), rgba(91,140,255,0.0))`,
        WebkitMaskImage: 'radial-gradient(ellipse 70% 46% at 50% 40%, #000 0%, transparent 75%)',
      }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
        {!hasCustomProps && <ShotcraftMark size={22} tone="dark" />}
        <div style={{ fontFamily: hasCustomProps ? FONT.mono : BRAND.font, fontSize: 14, fontWeight: 700, letterSpacing: '0.03em' }}>
          {hasCustomProps ? (kicker || 'SIGNAL CARD') : BRAND.name}
        </div>
        <div style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 11, color: L.ink2, letterSpacing: '0.04em' }}>SC 01 · TAKE 01</div>
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <svg viewBox="-190 -150 380 300" width={332} height={262} style={{ position: 'absolute', left: 0, top: 6 }}>
          <defs>
            <radialGradient id={`halo${gid}`}>
              <stop offset="0" stopColor={L.accent} stopOpacity="0.55" />
              <stop offset="1" stopColor={L.accent} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`ray${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#bcd4ff" stopOpacity="0.9" />
              <stop offset="1" stopColor={L.accent} stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle r={130} fill={`url(#halo${gid})`} />
          {[68, 94, 120].map((r, i) => (
            <circle key={r} r={r} fill="none" stroke={`rgba(170,200,255,${0.18 - i * 0.04})`} strokeWidth={0.8} />
          ))}
          {[-38, 52, 142, 232].map((d, i) => (
            <path key={d} transform={`rotate(${d})`} d={`M 62 -0.9 L ${i % 2 ? 110 : 180} 0 L 62 0.9 Z`} fill={`url(#ray${gid})`} />
          ))}
        </svg>
        <ShotcraftMark size={112} tone="dark" style={{ position: 'absolute', left: 166 - 56, top: 6 + 131 - 56 }} />
      </div>
      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: L.accent, marginBottom: 8 }}>
          {hasCustomProps ? (metricLabel || 'HERO SIGNAL') : 'PREMIERE · REEL 01'}
        </div>
        <div style={{ fontSize: hasCustomProps ? 42 : 58, fontWeight: 760, letterSpacing: '-0.04em', lineHeight: 1.02 }}>
          {hasCustomProps ? (metricValue || anchorTitle || 'Launch') : 'Launch'}
        </div>
        {!hasCustomProps && (
          <div style={{ fontSize: 58, fontWeight: 300, letterSpacing: '-0.04em', lineHeight: 0.98, color: '#c9d6f5' }}>Film</div>
        )}
      </div>
      <div style={{
        position: 'relative', display: 'flex', alignItems: 'center', marginTop: 18, paddingTop: 12,
        borderTop: '1px dashed rgba(170,200,255,0.22)', fontFamily: FONT.mono, fontSize: 11, color: L.ink2, letterSpacing: '0.06em',
      }}>
        <span>ADMIT ONE</span>
        <span style={{ marginLeft: 'auto' }}>1920×1080 · 30 FPS</span>
      </div>
    </div>
  );
};

const CardBack: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, borderRadius: 24, overflow: 'hidden',
    background: 'linear-gradient(160deg, #1b2a55 0%, #101a3a 55%, #0a1028 100%)',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.18)',
  }}>
    <div style={{
      position: 'absolute', inset: 0,
      background:
        'repeating-linear-gradient(45deg, rgba(150,180,255,0.07) 0 1px, transparent 1px 12px), ' +
        'repeating-linear-gradient(-45deg, rgba(150,180,255,0.07) 0 1px, transparent 1px 12px)',
    }} />
    <div style={{
      position: 'absolute', inset: 22, borderRadius: 14, boxShadow: 'inset 0 0 0 1px rgba(200,215,255,0.24)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <ShotcraftMark size={120} tone="dark" />
    </div>
  </div>
);

const SpawnFlash: React.FC<{ f: number }> = ({ f }) => {
  const SPIKE_ID = `mcf-needle-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (f > FLASH_END) return null;
  const grow = interpolate(f, [0, 2.5], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const shrink = interpolate(f, [6, TAKEOFF, FLASH_END], [1, 0.3, 0.05], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
  const s = grow * shrink;
  const flicker = 0.94 + 0.06 * (0.5 + 0.5 * Math.sin(f * 1.9) * Math.sin(f * 0.83 + 1.7));
  const opacity = interpolate(f, [0, 1.5, 6, FLASH_END], [0.35, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * flicker;
  const rot = interpolate(f, [0, FLASH_END], [0, 90], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const needle = (deg: number, len: number, w0: number) => (
    <g key={`${deg}-${len}-${w0}`} transform={`rotate(${deg})`}>
      <path d={`M 0 ${-w0 / 2} L ${len} 0 L 0 ${w0 / 2} Z`} fill={`url(#${SPIKE_ID})`} />
      <path d={`M 0 ${-w0 / 2} L ${len} 0 L 0 ${w0 / 2} Z`} fill={`url(#${SPIKE_ID})`} transform="scale(-1,1)" />
    </g>
  );
  return (
    <div style={{ position: 'absolute', left: CX, top: CY, width: 0, height: 0, transform: `scale(${s})`, opacity, pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: 13,
        background: 'radial-gradient(circle, #ffffff 0%, rgba(225,245,255,0.95) 45%, rgba(140,215,255,0) 80%)', filter: 'blur(0.6px)',
      }} />
      <div style={{
        position: 'absolute', left: -70, top: -70, width: 140, height: 140, borderRadius: 70,
        background: 'radial-gradient(circle, rgba(90,175,255,0.75) 0%, rgba(50,130,245,0.35) 45%, rgba(40,110,235,0) 75%)', filter: 'blur(4px)',
      }} />
      <svg width={260} height={260} viewBox="-130 -130 260 260" style={{ position: 'absolute', left: -130, top: -130, transform: `rotate(${-rot * 0.6}deg)` }}>
        {[15, 52, 88, 123, 160, 197, 231, 268, 305, 341].map((deg, i) => {
          const ln = 46 + ((i * 37) % 3) * 16;
          return (
            <g key={deg} transform={`rotate(${deg})`} opacity={0.75}>
              <path d={`M 8 -1.1 L ${ln} 0 L 8 1.1 Z`} fill="rgba(150,210,255,0.85)" filter="blur(0.8px)" />
            </g>
          );
        })}
      </svg>
      <svg width={3200} height={3200} viewBox="-1600 -1600 3200 3200" style={{ position: 'absolute', left: -1600, top: -1600, transform: `rotate(${rot}deg)` }}>
        <defs>
          <linearGradient id={SPIKE_ID} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#eaf6ff" stopOpacity="1" />
            <stop offset="0.05" stopColor="#8cc8ff" stopOpacity="0.95" />
            <stop offset="0.3" stopColor="#3f9bff" stopOpacity="0.88" />
            <stop offset="0.62" stopColor="#2277f2" stopOpacity="0.6" />
            <stop offset="0.88" stopColor="#1b64e0" stopOpacity="0.25" />
            <stop offset="1" stopColor="#1a5fd8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g filter="blur(7px)" opacity={0.75}>{needle(-38, 826, 26)}</g>
        <g filter="blur(1.8px)">{needle(-38, 840, 8)}</g>
        {needle(-38, 819, 3)}
        <g filter="blur(5px)" opacity={0.75}>{needle(52, 413, 20)}</g>
        <g filter="blur(1.5px)">{needle(52, 420, 6.5)}</g>
        {needle(52, 410, 2.6)}
      </svg>
    </div>
  );
};

const flight = (f: number) => {
  const tEff = Math.min(1, Math.max(0, (f - TAKEOFF) / FLIGHT));
  const spinP = tEff < 0.4 ? tEff * 1.55 : 0.62 + 0.38 * (1 - Math.pow(1 - (tEff - 0.4) / 0.6, 2.4));
  const theta = TURNS * 360 * Math.min(1, spinP);
  const tp = tEff < 0.14 ? 0.06 * (tEff / 0.14) ** 2 : 0.06 + 0.94 * (1 - Math.pow(1 - (tEff - 0.14) / 0.86, 3));
  const arc = Math.sin(tp * Math.PI);
  const cx = CX + arc * 470;
  const cy = CY - arc * 230;
  const FOCAL = 900;
  const z = 14000 * (1 - tp);
  const scale = FINAL_SCALE * (FOCAL / (FOCAL + z));
  return { tEff, theta, cx, cy, scale };
};

const Card: React.FC = () => {
  const f = useCurrentFrame();
  const { look: L } = useShotAdapter(DEFAULT_LOOK);
  const { theta, cx, cy, scale } = flight(f);
  const facingBack = Math.cos((theta * Math.PI) / 180) < 0;
  const sheenP = ramp(f, SHEEN_START, SHEEN_DUR, EASE.smooth);
  const sheenOn = f >= SHEEN_START && f <= SHEEN_START + SHEEN_DUR;
  const W = CARD_W * FINAL_SCALE;
  const H = CARD_H * FINAL_SCALE;
  const R = 24 * FINAL_SCALE;
  const landed = f >= LAND;
  const sin = Math.sin((theta * Math.PI) / 180);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H,
        transform: `scale(${scale / FINAL_SCALE})`, transformOrigin: '50% 50%', opacity: f >= TAKEOFF ? 1 : 0,
      }}>
        <div style={{
          width: '100%', height: '100%', position: 'relative', borderRadius: R,
          transform: `perspective(${1300 * FINAL_SCALE}px) rotate3d(${AX}, ${AY}, 0, ${theta}deg)`, transformOrigin: '50% 50%',
          boxShadow: landed
            ? `0 40px 90px -20px rgba(0,2,10,0.9), 0 12px 30px rgba(0,2,10,0.6), 0 0 0 1px rgba(140,175,255,0.18), 0 0 80px ${alpha(L.accent, 0.22)}`
            : `0 0 70px ${alpha(L.accent, 0.55)}, 0 0 0 1px rgba(160,195,255,0.35)`,
        }}>
          <div style={{ position: 'absolute', inset: 0, zoom: FINAL_SCALE }}>
            <CardFace theta={theta} />
            <div style={{ opacity: facingBack ? 1 : 0, position: 'absolute', inset: 0 }}><CardBack /></div>
          </div>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: R, pointerEvents: 'none', mixBlendMode: 'screen',
            background: `linear-gradient(${115 + sin * 30}deg, rgba(255,255,255,0) 30%, rgba(200,220,255,${0.08 + 0.16 * Math.abs(sin)}) 50%, rgba(255,255,255,0) 70%)`,
          }} />
          {sheenOn && (
            <div style={{ position: 'absolute', inset: 0, borderRadius: R, overflow: 'hidden', pointerEvents: 'none' }}>
              <div style={{
                position: 'absolute', top: '-45%', bottom: '-45%', left: `${-70 + sheenP * 215}%`, width: '34%', transform: 'rotate(16deg)',
                background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(210,225,255,0.10) 35%, rgba(235,242,255,0.34) 50%, rgba(210,225,255,0.10) 65%, rgba(255,255,255,0) 100%)',
                mixBlendMode: 'screen',
              }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const LandPulse: React.FC = () => {
  const f = useCurrentFrame();
  const { look: L } = useShotAdapter(DEFAULT_LOOK);
  if (f < LAND || f > LAND + 24) return null;
  const p = ramp(f, LAND, 22, EASE.out);
  const W = CARD_W * FINAL_SCALE;
  const H = CARD_H * FINAL_SCALE;
  const grow = 1 + p * 0.14;
  return (
    <div style={{
      position: 'absolute', left: CX - W / 2, top: CY - H / 2, width: W, height: H, borderRadius: 24 * FINAL_SCALE,
      transform: `scale(${grow})`, opacity: (1 - p) * 0.9, pointerEvents: 'none',
      boxShadow: `0 0 0 ${(2.5 - p * 1.5).toFixed(2)}px ${alpha('#9cc0ff', 0.9)}, 0 0 40px ${alpha(L.accent, 0.7)}, inset 0 0 40px ${alpha(L.accent, 0.35)}`,
    }} />
  );
};

const Copy: React.FC = () => {
  const f = useCurrentFrame();
  const { look: L, hasCustomProps, anchorTitle, subtitle, kicker, pickBullet } = useShotAdapter(DEFAULT_LOOK);
  const rule = ramp(f, 62, 22, EASE.snappy);
  const topKicker = hasCustomProps ? (kicker || 'HERO REVEAL') : 'NOW SHOWING';
  const headline = hasCustomProps ? (anchorTitle || '王牌主角') : 'Craft\nthe shot.';
  const headlineFs = !hasCustomProps ? 132 : headline.length > 8 ? 72 : headline.length > 5 ? 94 : 118;
  const subText = hasCustomProps
    ? (subtitle || pickBullet(0, '精准聚焦核心主线与关键拐点。'))
    : 'Cinematic product videos,\ncrafted by your agent.';
  return (
    <div style={{ position: 'absolute', left: TEXT_X, top: 300, width: 700, color: L.ink }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 34 }}>
        <div style={{ width: 56 * rule, height: 2, background: L.accent, boxShadow: `0 0 12px ${alpha(L.accent, 0.8)}` }} />
        <TextReveal text={topKicker} variant="track" start={63} each={20} gap={0.8}
          style={{ ...type(TYPE_LABEL, 700, { caps: true }), letterSpacing: '0.26em', color: L.accent }} />
      </div>
      <div style={{ ...type(headlineFs, 780), color: L.ink, lineHeight: 1.06 }}>
        <TextReveal text={headline} by="line" variant="rise" start={67} each={22} gap={7} />
      </div>
      <div style={{ ...type(36, 420), color: L.ink2, marginTop: 40, maxWidth: 620, lineHeight: 1.38, letterSpacing: '-0.01em' }}>
        <TextReveal text={subText} by="word" variant="blur" start={86} each={16} gap={1.6} />
      </div>
    </div>
  );
};

export const MagicianCardFlourish: React.FC = () => {
  const f = useCurrentFrame();
  const { look: L } = useShotAdapter(DEFAULT_LOOK);
  const moving = f >= TAKEOFF && f <= LAND;
  const lit = ramp(f, LAND - 6, 30, EASE.out);
  const back = lit * (1 + 0.06 * Math.sin((f - LAND) / 16));
  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <Stage look={L} keyLight={{ x: CX / 1920, y: 0.1 }} fill={null} intensity={0.25 + 0.75 * lit} vignette={0.6}>
        <div style={{
          position: 'absolute', left: CX - 620, top: CY - 560, width: 1240, height: 1120, opacity: back,
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.light, 0.38)} 0%, ${alpha(L.light, 0.1)} 42%, ${alpha(L.light, 0)} 70%)`,
        }} />
        <Dust look={L} count={26} seed={7} drift={0.22} opacity={0.35 + 0.35 * lit} />
      </Stage>
      {moving ? (
        <CameraMotionBlur shutterAngle={150} samples={7}>
          <Card />
        </CameraMotionBlur>
      ) : (
        <Card />
      )}
      <LandPulse />
      <Copy />
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <SpawnFlash f={f} />
      </div>
    </AbsoluteFill>
  );
};
