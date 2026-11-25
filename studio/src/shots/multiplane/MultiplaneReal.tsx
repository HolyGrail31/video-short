// @shotcraft-adapted
// multiplane parallax（第二轮重设计 · 已打通真源码动态 Props 接口，保留 100% 原版帧时间表与三层视差滑轨）
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import layout from '../../_textures/live-layout.json';
import { EASE, SpeedBlur, bezier, mix, ramp, softShadow, velocity } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark, decorList, dz } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const MULTIPLANE_DUR = 165;

const CARDS = layout.projects.cards;
const DRIVE_EASE = bezier(0.45, 0, 0.18, 1);
const HERO = 3; // card4
const MID_W = 440;
const GAP = 500; // 中景卡步距
const ROW_X = 260; // 第 0 张卡左缘（中景层坐标）
const ROW_Y = 410;
// drive 总量：中景（0.7x）落定时 card4 中心恰在屏心
const MID_END = 960 - (ROW_X + HERO * GAP + MID_W / 2);
const DRIVE = -MID_END / 0.7;
const driveAt = (f: number) => DRIVE * ramp(f, 6, 130, DRIVE_EASE) + 4 * ramp(f, 136, 29, EASE.smooth);

const PILLS = decorList([
  { t: 'Calibration', x: 1200, y: 880, tone: 'accent' },
  { t: 'Routing', x: 1640, y: 296, tone: 'ink' },
  { t: 'EdgeAI', x: 2600, y: 905, tone: 'paper' },
  { t: 'Benchmark', x: 4300, y: 300, tone: 'ink' },
  { t: 'ASR', x: 3720, y: 860, tone: 'accent' },
] as const, ['t']);

export const MultiplaneReal: React.FC = () => {
  const frame = useCurrentFrame();
  const { look: L, anchorTitle, subtitle, kicker, metricValue, pickImage, pickBullet } = useShotAdapter(LOOKS.sand);

  const drive = driveAt(frame);
  const vFg = -1.4 * velocity(driveAt, frame); // 近景屏幕速度（px/帧）
  const lift = ramp(frame, 122, 22, EASE.out);
  const ring = ramp(frame, 128, 16, EASE.snappy);
  const kick = ramp(frame, 4, 20, EASE.snappy);
  const sub = ramp(frame, 26, 18, EASE.out);

  const displayTitle = anchorTitle || 'Your page, in depth.';
  const displaySub = subtitle || 'Screenshots, split into layers and flown in 2.5D.';
  const displayKicker = kicker || '2.5D camera moves';
  const badgeText = metricValue || dz('In focus');

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.0 }} fill={{ x: 0.85, y: 1 }} grain={0.06}>
        {/* 远景 0.35x：整页缩小一档、退焦、降饱和 */}
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${(-drive * 0.35).toFixed(2)}px)`, filter: 'blur(5px) saturate(0.7)', opacity: 0.75 }}>
          <Img src={pickImage(1, 'textures/live/projects-full.png')} style={{ position: 'absolute', left: -40, top: -170, width: 2100, height: 1400, objectFit: 'cover' }} />
        </div>
        {/* 空气透视 */}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${alpha(L.bg[0], 0.82)} 0%, ${alpha(L.bg[1], 0.62)} 50%, ${alpha(L.bg[2], 0.55)} 100%)` }} />
        {/* 桌面 */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: ROW_Y + 330, height: 340, background: `linear-gradient(180deg, ${alpha(L.shadow, 0)}, ${alpha(L.shadow, 0.06)} 40%, ${alpha(L.shadow, 0.02)})` }} />
      </Stage>

      {/* 中景 0.7x：真实卡组横排（主阅读层，无 blur） */}
      <div style={{ position: 'absolute', left: 0, top: ROW_Y, transform: `translateX(${(-drive * 0.7).toFixed(2)}px)` }}>
        {CARDS.map((c, k) => {
          const hero = k === HERO;
          const h = (MID_W * c.h) / c.w;
          const e = hero ? mix(6, 26, lift) : 6;
          // 确保 hero 主卡使用第 0 张主配图，其余卡轮换使用当期图片池
          const slotIdx = hero ? 0 : (k < HERO ? k + 1 : k);
          const imgSrc = hero
            ? pickImage(0, 'textures/live/card4-hires.png')
            : pickImage(slotIdx, `textures/live/${c.file}`);
          return (
            <div key={c.file} style={{
              position: 'absolute', left: ROW_X + k * GAP, top: (312 - c.h) * (MID_W / c.w) * 0.5, width: MID_W, height: h, borderRadius: 12, overflow: 'hidden',
              background: L.surface,
              transform: hero ? `translateY(${(-14 * lift).toFixed(2)}px) scale(${(1 + 0.035 * lift).toFixed(4)})` : undefined,
              boxShadow: `0 0 0 ${hero ? (2.5 * ring).toFixed(2) : 0}px ${alpha(L.accent, 0.9)}, ${softShadow(e, { color: L.shadow, strength: 1.2 })}`,
            }}>
              <Img src={imgSrc} style={{ width: '100%', height: '100%', objectFit: 'contain', background: L.surface }} />
            </div>
          );
        })}
        {/* 主角角标：浮起后从卡上沿落下 */}
        <div style={{
          position: 'absolute', left: ROW_X + HERO * GAP + 2, top: -64, height: 44, padding: '0 18px', borderRadius: 22, display: 'flex', alignItems: 'center', gap: 10,
          background: L.accent, color: L.onAccent, ...type(22, 700, { caps: true }), letterSpacing: '0.14em', whiteSpace: 'nowrap',
          opacity: ring, transform: `translateY(${((1 - ring) * 14 - 14 * lift).toFixed(2)}px)`,
          boxShadow: softShadow(8, { color: L.shadow }),
        }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: L.onAccent }} />
          {badgeText}
        </div>
      </div>

      {/* 近景 1.4x：放大的标签胶囊掠过镜头 */}
      <SpeedBlur vx={vFg} amount={0.2} max={10}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(-drive * 1.4).toFixed(2)}px)` }}>
          {PILLS.map((p, idx) => {
            const bg = p.tone === 'accent' ? L.accent : p.tone === 'ink' ? L.ink : L.surface;
            const fg = p.tone === 'paper' ? L.ink : L.onAccent;
            const pillLabel = pickBullet(idx, p.t);
            return (
              <div key={`${p.t}-${idx}`} style={{
                position: 'absolute', left: p.x, top: p.y, height: 128, padding: '0 56px', borderRadius: 64, display: 'flex', alignItems: 'center',
                background: bg, color: fg, ...type(60, 650), filter: 'blur(7px)', opacity: 0.92,
                boxShadow: `0 40px 70px -10px ${alpha(L.shadow, 0.35)}`, whiteSpace: 'nowrap',
              }}>{pillLabel}</div>
            );
          })}
        </div>
      </SpeedBlur>

      {/* 0x 层：固定在画框上的标题 */}
      <div style={{ position: 'absolute', left: 120, top: 96 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...type(22, 700, { caps: true }), letterSpacing: `${mix(0.5, 0.18, kick).toFixed(3)}em`, color: L.accent, opacity: kick }}>
          <ShotcraftMark size={34} tone={L.dark ? 'dark' : 'light'} />
          <span style={{ textTransform: 'none', fontFamily: BRAND.font, fontSize: 26, fontWeight: 700, letterSpacing: '0.03em', color: L.ink }}>{kicker || BRAND.name}</span>
          <span style={{ width: 28, height: 2, background: L.accent }} />
          {displayKicker}
        </div>
        <div style={{ marginTop: 18, ...type(108, 760), color: L.ink }}>
          <TextReveal text={displayTitle} by="word" variant="rise" start={8} each={20} gap={4} />
        </div>
      </div>
      <div style={{ position: 'absolute', right: 120, top: 196, width: 560, textAlign: 'right', ...type(34, 450), lineHeight: 1.35, color: L.ink2, opacity: sub, transform: `translateY(${((1 - sub) * 14).toFixed(1)}px)` }}>
        {displaySub}
      </div>
    </AbsoluteFill>
  );
};
