// V5 语义分级 · S 级「阅读舱」 Reading Bay  (studio/src/components/ReadingBay.tsx)
// ─────────────────────────────────────────────────────────────────────────────
// 设计原则：动效负责"高级登场"，阅读舱负责"看清楚"。
//   ① 登场：原版动效照常播放（帧数/缓动一帧不改），直到 bayStartFrame（通常 1~2s）；
//   ② 焦点转移：原版动效【继续在后面运动】，但做电影式景深虚化 + 压暗（不是切走、不是定格）；
//      主图以玻璃卡片形式 3D 抬升落座到画面中央（object-fit: contain，信息图一个字都不裁）；
//   ③ 阅读：极慢推镜（≤2.8%）+ 关键数字/关键词按口播 SRT 时间逐个"点亮"（跟读，不是幻灯片罗列）；
//   ④ 退场：硬切给下一镜的登场动效（下一镜的入场就是能量）。
// 安全区：顶部右侧留给台标，底部 y>880 留给剪映字幕轨，本组件不侵入。
// 确定性渲染：无 Math.random / Date；全部是 frame 的纯函数。
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look, Sheen } from '../_fixtures/Look';
import { BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, handoffCard, livingStill, pickupPose } from './ShotHoldShell';

export interface SemanticBeat {
  /** 相对本段起点的帧号（semantic_pass 按 SRT 计算，已提前 3 帧） */
  f: number;
  text: string;
  kind?: 'metric' | 'keyword';
}

// V7 全片接力（默认关闭）：下一段的主视觉预告 + 本段若是被预告对象时的接棒入场。见 docs/V7_全片接力_设计方案.md
export interface NextGhostContent {
  kind: 'image' | 'text';
  src?: string;
  text?: string;
}

/** 本段结尾的「幽灵预告」：固定角落小卡，图用无框 cover 铺满（画报式对焦放大的取景逻辑），文字用小胶囊 */
export const NextUpGhost: React.FC<{ look: Look; content?: NextGhostContent; cfg?: GhostCfg }> = ({ look, content, cfg }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const c: GhostCfg = { ...GHOST_DEFAULT, ...(cfg || {}) };
  const hasContent = Boolean(content) && (content!.kind === 'image' ? Boolean(content!.src) : Boolean(content!.text));
  if (!c.enabled || !hasContent) return null;
  const startF = Math.max(0, durationInFrames - c.leadFrames);
  if (frame < startF) return null;
  const p = ramp(frame, startF, Math.min(16, c.leadFrames), EASE.out);
  return (
    <div
      style={{
        position: 'absolute',
        left: c.x,
        top: c.y,
        width: c.w,
        height: c.h,
        opacity: p * c.opacity,
        transform: `rotate(${c.tilt.toFixed(2)}deg)`,
        transformOrigin: '50% 50%',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: softShadow(24, { color: look.shadow }),
        }}
      >
        {content!.kind === 'image' && content!.src ? (
          <Img
            src={resolveMediaSrc(content!.src)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: `blur(${c.blur}px)`,
            }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '0 10px',
              background: alpha(look.surface, 0.85),
              backdropFilter: 'blur(10px)',
              fontFamily: CJK_STACK,
              fontSize: 26,
              fontWeight: 800,
              color: look.ink,
              filter: `blur(${(c.blur * 0.4).toFixed(2)}px)`,
            }}
          >
            {content!.text}
          </div>
        )}
      </div>
    </div>
  );
};

export const CJK_STACK =
  'Inter, "SF Pro Display", "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';

export const resolveMediaSrc = (u: string): string => {
  if (/^(https?:|data:)/.test(u)) return u;
  return staticFile(u.replace(/^\/+/, ''));
};

const CARD_W = 1240;
const CARD_H = 698;
const CARD_TOP = 134;
const CARD_LEFT = (1920 - CARD_W) / 2;

export interface ReadingBayProps {
  look: Look;
  /** 阅读舱接管帧（动效登场时长） */
  start: number;
  src: string;
  title?: string;
  label?: string;
  beats?: SemanticBeat[];
  /** V5.3 活静帧配置（缺省 MOTION_DEFAULTS.livingStill） */
  living?: LivingStillCfg;
  /** 漂移方向（按段落序号交替） */
  dir?: 1 | -1;
  /** V5.4 段尾顺势出场（outStyle / cardExit） */
  bridge?: BridgeCfg;
  /** V7 全片接力：本段是否正是上一段"幽灵预告"的对象，true 时入场起点锚定到 ghostCfg 的屏幕角落而非方向性飞入 */
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

export const ReadingBay: React.FC<ReadingBayProps> = ({ look, start, src, title, label, beats = [], living, dir = 1, bridge, pickup, ghostCfg, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = Math.max(0, Math.min(Math.round(start), durationInFrames - 1));
  const active = frame >= s;

  // 时间原语（全部钳位）
  const pull = ramp(frame, s, 16, EASE.smooth); // 景深焦点转移
  const enter = ramp(frame, s + 2, 22, EASE.snappy); // 卡片落座
  const fade = ramp(frame, s + 2, 10, EASE.out);
  const headIn = ramp(frame, s + 8, 18, EASE.snappy);
  // V5.3 活静帧：卡片 s+24 落定后，线性微推 + 低频 3D 漂移 + 极淡斜向扫光；入场动画直接落座到漂移起点姿态
  const settle = s + 24;
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const pose = livingStill(frame, settle, durationInFrames, lcfg, dir);
  // V5.4 段尾顺势出场：卡片按下一镜入场方向离场（叠加在活静帧之上）
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  const ex = cardExit(frame, durationInFrames, bcfg);
  // V5.5 正推接力：卡片带着底层动效自己的运动方向飞入；handoff=false 时与 V5.4 一致
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;
  const hc = handoffCard(hstyle, enter, dir);
  // V7 全片接力：pickup=true 时忽略方向性 handoffCard 起点，改用固定角落矩形作为入场起点（见 ShotHoldShell.pickupPose）
  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupActive = Boolean(pickup) && gcfg.enabled;
  const pp = pickupActive
    ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, { x: CARD_LEFT, y: CARD_TOP, w: CARD_W, h: CARD_H }, { ax: 0.5, ay: 0.6 })
    : null;

  const dim = look.dark ? 0.5 : 0.74;
  const bgStyle: React.CSSProperties = active
    ? {
        filter: `blur(${(pull * 16).toFixed(2)}px) saturate(${mix(1, 0.8, pull).toFixed(3)}) brightness(${mix(1, dim, pull).toFixed(3)})`,
        transform: hstyle ? handoffBg(hstyle, pull, dir) : `scale(${mix(1, 1.06, pull).toFixed(4)})`,
        transformOrigin: '50% 50%',
      }
    : {};

  const cardScale = (pp ? pp.s : hc.s) * pose.scale * ex.s;
  const cardX = (pp ? pp.tx : hc.tx) + pose.tx * enter + ex.tx;
  const cardY = (pp ? pp.ty : hc.ty) + pose.ty * enter + ex.ty;
  const cardTilt = mix(pp ? 0 : hc.rx0, pose.rx, enter);
  const cardYaw = (pp ? 0 : hc.ry) + pose.ry * enter + ex.ry;
  const cardBright = hc.bright * ex.bright;
  const chips = beats.filter((b) => b && b.text).slice(0, 3);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={bgStyle}>{children}</AbsoluteFill>
      {active ? (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
          {/* 主题色压暗层：保证任何底片上标题都可读 */}
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 70% 62% at 50% 46%, ${alpha(look.bg[1], 0.18 * pull)} 0%, ${alpha(look.bg[2], 0.62 * pull)} 100%)`,
            }}
          />

          {/* 标题行：标签胶囊 + 2~6 字主锚点 + 强调线 */}
          {title || label ? (
            <div
              style={{
                position: 'absolute',
                left: CARD_LEFT,
                top: CARD_TOP - 88,
                height: 64,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                opacity: headIn * ex.opacity,
                transform: `translateX(${(mix(-26, 0, headIn) + ex.tx * 0.5).toFixed(2)}px) translateY(${(ex.ty * 0.5).toFixed(2)}px)`,
              }}
            >
              {label ? (
                <div
                  style={{
                    background: look.accent,
                    color: look.onAccent,
                    fontSize: 24,
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    padding: '8px 18px',
                    borderRadius: 10,
                    whiteSpace: 'nowrap',
                    boxShadow: softShadow(10, { color: look.shadow }),
                  }}
                >
                  {label}
                </div>
              ) : null}
              {title ? (
                <div
                  style={{
                    color: look.ink,
                    fontSize: 54,
                    fontWeight: 800,
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                    textShadow: look.dark ? `0 2px 18px ${alpha(look.shadow, 0.6)}` : 'none',
                  }}
                >
                  {title}
                </div>
              ) : null}
              <div
                style={{
                  width: mix(0, 120, headIn),
                  height: 3,
                  borderRadius: 2,
                  background: look.accent,
                  opacity: 0.7,
                }}
              />
            </div>
          ) : null}

          {/* 主图玻璃卡：contain 完整显示 + 同图虚化铺底（任意比例图都不留黑边） */}
          <div
            style={{
              position: 'absolute',
              left: CARD_LEFT,
              top: CARD_TOP,
              width: CARD_W,
              height: CARD_H,
              perspective: lcfg.enabled ? lcfg.perspective : 1800,
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: 26,
                overflow: 'hidden',
                background: look.surface,
                border: `1px solid ${look.line}`,
                boxShadow: softShadow(60, { color: look.shadow, strength: 1.25 }),
                opacity: fade * ex.opacity,
                filter:
                  [hc.blur > 0.05 ? `blur(${hc.blur.toFixed(2)}px)` : '', cardBright > 1.001 ? `brightness(${cardBright.toFixed(3)})` : '']
                    .filter(Boolean)
                    .join(' ') || undefined,
                transform: `translate(${cardX.toFixed(2)}px, ${cardY.toFixed(2)}px) rotateX(${cardTilt.toFixed(3)}deg) rotateY(${cardYaw.toFixed(3)}deg) scale(${cardScale.toFixed(4)})`,
                transformOrigin: '50% 60%',
              }}
            >
              <Img
                src={src}
                style={{
                  position: 'absolute',
                  left: -40,
                  top: -40,
                  width: CARD_W + 80,
                  height: CARD_H + 80,
                  objectFit: 'cover',
                  filter: 'blur(28px) saturate(1.1)',
                  opacity: 0.5,
                }}
              />
              <Img
                src={src}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
              />
              {/* V5.3 极淡斜向扫光（复用 Look.Sheen，soft-light，阅读停留期内 1~2 次） */}
              {pose.sheen >= 0 ? <Sheen progress={pose.sheen} strength={lcfg.sheenStrength} width={0.18} angle={22} /> : null}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 26,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
                }}
              />
            </div>
          </div>

          {/* 跟读要点：按口播时间逐个点亮，挂在卡片下沿 */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: CARD_TOP + CARD_H - 32,
              display: 'flex',
              justifyContent: 'center',
              gap: 18,
              opacity: ex.opacity,
              transform: `translate(${((cardX - hc.tx) * 0.7).toFixed(2)}px, ${((cardY - hc.ty) * 0.7).toFixed(2)}px)`,
            }}
          >
            {chips.map((b, i) => {
              const a = Math.max(s + 16, Math.round(b.f));
              if (frame < a) return null;
              const p = ramp(frame, a, 10, EASE.out);
              const pop = ramp(frame, a, 16, EASE.overshoot);
              const hot = Math.max(0, 1 - (frame - a) / 24);
              const metric = b.kind === 'metric';
              return (
                <div
                  key={`${i}-${b.text}`}
                  style={{
                    padding: metric ? '12px 28px' : '12px 24px',
                    borderRadius: 999,
                    fontSize: metric ? 36 : 30,
                    fontWeight: 800,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                    background: metric ? look.accent : look.surface,
                    color: metric ? look.onAccent : look.ink,
                    border: `1px solid ${metric ? alpha(look.accent, 0.9) : look.line}`,
                    boxShadow: `${softShadow(22, { color: look.shadow })}, 0 0 0 ${(2 + 5 * hot).toFixed(2)}px ${alpha(look.accent, 0.32 * hot)}`,
                    opacity: p,
                    transform: `translateY(${mix(18, 0, p).toFixed(2)}px) scale(${mix(0.72, 1, pop).toFixed(4)})`,
                  }}
                >
                  {b.text}
                </div>
              );
            })}
          </div>

          <Grain opacity={0.035} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
