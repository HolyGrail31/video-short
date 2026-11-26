// V5.2 · S 级「逐个点名」阅读舱 RollCall Bay  (studio/src/components/RollCallBay.tsx)
// ─────────────────────────────────────────────────────────────────────────────
// 用于一段口播里依次点名多个实体（船公司 / 个股 / 术语）：
//   ① 登场：原版动效照常播放到 bayStartFrame（帧数 / 缓动一帧不改）；
//   ② 焦点转移：动效继续运动但景深虚化退后（与 ReadingBay 同一套），不切走、不定格；
//   ③ 点名：每个实体在【被说出的那一帧】（semantic_pass 按逐字时间轴计算）以玻璃卡落座到舞台中央，
//      单图实体 = 一张大图；成对实体 = 标志 + 实拍左右并排；所有图片 objectFit: 'contain'，绝不裁切；
//   ④ 累计清单：下一个实体登场时，上一张卡缩小归位到左侧清单栏，形成"已讲过"的列表，观众不丢上下文。
// 配色全部来自动态 look（8 套主题深浅通用），无写死黑底 / 白字；缓动全部来自 _fixtures/Polish。
// 安全区：底部 y>880 留给剪映字幕轨；右上留给台标。确定性渲染，无随机。
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look, Sheen } from '../_fixtures/Look';
import { BridgeCfg, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, handoffCard, livingStill } from './ShotHoldShell';
import { CJK_STACK, resolveMediaSrc } from './ReadingBay';

export interface RollCallCard {
  /** 相对本段起点的登场帧（已对齐口播点名时刻） */
  f: number;
  name: string;
  label?: string;
  /** 1~2 张：单图实体 / 标志 + 实拍成对 */
  images: string[];
}

// 版式常量（1920×1080）
const DOCK_X = 72;
const DOCK_Y = 150;
const DOCK_W = 300;
const DOCK_H = 92;
const DOCK_GAP = 14;
const DOCK_MAX = 6;
const STAGE = { x: 420, y: 150, w: 1428, h: 690 };
const NAME_H = 96;

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  w: mix(a.w, b.w, t),
  h: mix(a.h, b.h, t),
});

const Panel: React.FC<{ look: Look; src: string; radius: number }> = ({ look, src, radius }) => (
  <div
    style={{
      position: 'relative',
      flex: 1,
      height: '100%',
      borderRadius: radius,
      overflow: 'hidden',
      background: look.surface2,
      border: `1px solid ${look.line}`,
    }}
  >
    <Img
      src={src}
      style={{ position: 'absolute', inset: '6%', width: '88%', height: '88%', objectFit: 'contain' }}
    />
  </div>
);

export interface RollCallBayProps {
  look: Look;
  start: number;
  title?: string;
  label?: string;
  cards: RollCallCard[];
  /** V5.3 活静帧配置（缺省 MOTION_DEFAULTS.livingStill） */
  living?: LivingStillCfg;
  /** 漂移方向基准（按段落序号交替；卡片之间再交替） */
  dir?: 1 | -1;
  /** V5.4 段尾顺势出场（outStyle / cardExit） */
  bridge?: BridgeCfg;
  children: React.ReactNode;
}

// V5.3：第一张卡登场前最多只留这么多帧给"焦点转移"，其余时间让底层动效继续表演（避免空舞台）
const LEAD_IN = 14;

export const RollCallBay: React.FC<RollCallBayProps> = ({ look, start, title, label, cards, living, dir = 1, bridge, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const valid = cards.filter((c) => c && c.images && c.images.length);
  const firstF = valid.length ? Math.min(...valid.map((c) => Math.round(c.f))) : Math.round(start);
  const s = Math.max(0, Math.min(Math.max(Math.round(start), firstF - LEAD_IN), durationInFrames - 1));
  const active = frame >= s;
  const list = valid.map((c) => ({ ...c, f: Math.max(s, Math.round(c.f)) }));
  // V5.4 段尾顺势出场：在台大卡按下一镜入场方向离场，清单栏同步淡出
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  const ex = cardExit(frame, durationInFrames, bcfg);
  // V5.5 正推接力：第一张卡带着底层动效自己的运动方向飞入（后续卡沿用逐张落座）
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;

  const pull = ramp(frame, s, 16, EASE.smooth);
  const headIn = ramp(frame, s + 4, 18, EASE.snappy);
  const dim = look.dark ? 0.5 : 0.74;
  const bgStyle: React.CSSProperties = active
    ? {
        filter: `blur(${(pull * 16).toFixed(2)}px) saturate(${mix(1, 0.8, pull).toFixed(3)}) brightness(${mix(1, dim, pull).toFixed(3)})`,
        transform: hstyle ? handoffBg(hstyle, pull, dir) : `scale(${mix(1, 1.06, pull).toFixed(4)})`,
        transformOrigin: '50% 50%',
      }
    : {};

  // 当前登场序号 → 清单栏滚动（超过 DOCK_MAX 张时整体上移）
  const shownCount = list.filter((c) => frame >= c.f).length;
  const docked = Math.max(0, shownCount - 1);
  const scrollRows = Math.max(0, docked - DOCK_MAX); // 超过 6 张时最早的卡淡出清单栏

  return (
    <AbsoluteFill>
      <AbsoluteFill style={bgStyle}>{children}</AbsoluteFill>
      {active ? (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 72% 64% at 58% 46%, ${alpha(look.bg[1], 0.2 * pull)} 0%, ${alpha(look.bg[2], 0.66 * pull)} 100%)`,
            }}
          />

          {/* 标题行：标签胶囊 + 主锚点 + 计数 */}
          {title || label ? (
            <div
              style={{
                position: 'absolute',
                left: DOCK_X,
                top: DOCK_Y - 92,
                height: 64,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                opacity: headIn,
                transform: `translateX(${mix(-26, 0, headIn).toFixed(2)}px)`,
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
                <div style={{ color: look.ink, fontSize: 52, fontWeight: 800, whiteSpace: 'nowrap' }}>{title}</div>
              ) : null}
              {shownCount > 0 ? (
                <div
                  style={{
                    color: look.ink2,
                    fontSize: 26,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {shownCount} / {list.length}
                </div>
              ) : null}
            </div>
          ) : null}

          {list.map((c, i) => {
            if (frame < c.f) return null;
            const next = list[i + 1];
            const enter = ramp(frame, c.f, 20, EASE.snappy);
            const fadeIn = ramp(frame, c.f, 8, EASE.out);
            const dock = next ? ramp(frame, next.f, 16, EASE.smooth) : 0;
            const slot = i - scrollRows;
            const dockRect: Rect = { x: DOCK_X, y: DOCK_Y + Math.max(0, slot) * (DOCK_H + DOCK_GAP), w: DOCK_W, h: DOCK_H };
            const dockOut = slot < 0 && dock > 0.5 ? 1 : 0;
            const r = lerpRect(STAGE, dockRect, dock);
            // 第一张卡：正推接力姿态；其余卡：原逐张落座（上浮 56px）
            const hc = i === 0 && hstyle ? handoffCard(hstyle, enter, dir) : null;
            const ty = (hc ? hc.ty : mix(56, 0, enter)) * (1 - dock);
            // V5.3 活静帧：在台期 [落定, 下一张登场) 线性微推 + 低频 3D 漂移；归位清单时平滑回到正姿态
            // 最后一张卡的漂移方向 = 段尾出场方向（顺势），之前的卡交替
            const cdir = ((list.length - 1 - i) % 2 === 0 ? dir : -dir) as 1 | -1;
            const pose = livingStill(frame, c.f + 20, next ? next.f : durationInFrames, lcfg, cdir);
            const tilt = mix(hc ? hc.rx0 : 8, pose.rx, enter) * (1 - dock);
            const live = !next; // 在台大卡（最后一张）才吃段尾出场
            const yaw = (pose.ry * enter + (hc ? hc.ry : 0)) * (1 - dock) + (live ? ex.ry : 0);
            const sc = (hc ? hc.s : mix(0.92, 1, enter)) * (live ? ex.s : 1);
            const breathe = mix(pose.scale, 1, dock);
            const drift = 1 - dock;
            const exTx = (pose.tx * enter + (hc ? hc.tx : 0)) * drift + (live ? ex.tx : 0);
            const exTy = (pose.ty * enter) * drift + (live ? ex.ty : 0);
            const big = 1 - dock;
            const radius = mix(26, 16, dock);
            const pair = c.images.slice(0, 2);
            const hot = next ? 0 : Math.max(0, 1 - (frame - c.f) / 26);
            return (
              <div
                key={`${i}-${c.name}`}
                style={{
                  position: 'absolute',
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  perspective: lcfg.enabled ? lcfg.perspective : 1800,
                  opacity: fadeIn * (1 - dockOut) * (live ? ex.opacity : 1),
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: radius,
                    background: look.surface,
                    border: `1px solid ${dock > 0.5 ? look.line : alpha(look.accent, 0.35 + 0.4 * hot)}`,
                    boxShadow: `${softShadow(mix(56, 14, dock), { color: look.shadow, strength: 1.2 })}, 0 0 0 ${(4 * hot).toFixed(2)}px ${alpha(look.accent, 0.28 * hot)}`,
                    filter:
                      [
                        hc && hc.blur > 0.05 ? `blur(${hc.blur.toFixed(2)}px)` : '',
                        (live ? ex.bright : 1) * (hc ? hc.bright : 1) > 1.001
                          ? `brightness(${((live ? ex.bright : 1) * (hc ? hc.bright : 1)).toFixed(3)})`
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined,
                    transform: `translate(${exTx.toFixed(2)}px, ${(ty + exTy).toFixed(2)}px) rotateX(${tilt.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) scale(${(sc * breathe).toFixed(4)})`,
                    transformOrigin: '50% 60%',
                    overflow: 'hidden',
                  }}
                >
                  {/* 大卡布局：图片区 + 名称条 */}
                  <div style={{ position: 'absolute', inset: 0, opacity: big, display: big > 0.02 ? 'block' : 'none' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 28,
                        right: 28,
                        top: 28,
                        height: STAGE.h - NAME_H - 44,
                        display: 'flex',
                        gap: 24,
                      }}
                    >
                      {pair.map((u, k) => (
                        <Panel key={k} look={look} src={resolveMediaSrc(u)} radius={18} />
                      ))}
                    </div>
                    <div
                      style={{
                        position: 'absolute',
                        left: 28,
                        right: 28,
                        bottom: 18,
                        height: NAME_H - 20,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 18,
                      }}
                    >
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 14,
                          background: look.accent,
                          color: look.onAccent,
                          fontSize: 28,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontVariantNumeric: 'tabular-nums',
                          flexShrink: 0,
                        }}
                      >
                        {i + 1}
                      </div>
                      <div style={{ color: look.ink, fontSize: 50, fontWeight: 800, whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
                        {c.name}
                      </div>
                      {c.label ? (
                        <div style={{ color: look.ink2, fontSize: 28, fontWeight: 650, whiteSpace: 'nowrap' }}>{c.label}</div>
                      ) : null}
                    </div>
                  </div>
                  {/* V5.3 极淡斜向扫光（仅在台大卡） */}
                  {pose.sheen >= 0 && dock < 0.02 ? <Sheen progress={pose.sheen} strength={lcfg.sheenStrength} width={0.18} angle={22} /> : null}
                  {/* 清单栏布局：缩略图 + 序号名称 */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      opacity: dock,
                      display: dock > 0.02 ? 'flex' : 'none',
                      alignItems: 'center',
                      gap: 14,
                      padding: '10px 14px',
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        height: DOCK_H - 20,
                        borderRadius: 10,
                        background: look.surface2,
                        border: `1px solid ${look.line}`,
                        position: 'relative',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                    >
                      <Img
                        src={resolveMediaSrc(pair[0])}
                        style={{ position: 'absolute', inset: '6%', width: '88%', height: '88%', objectFit: 'contain' }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                      <div style={{ color: look.accent, fontSize: 18, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                        {String(i + 1).padStart(2, '0')}
                      </div>
                      <div
                        style={{
                          color: look.ink,
                          fontSize: 26,
                          fontWeight: 750,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'clip',
                        }}
                      >
                        {c.name}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <Grain opacity={0.035} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
