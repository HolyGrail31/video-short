// V8.2.3 · 关键语义「花苞展阖」单图接棒 Spotlight Gallery Bay  (studio/src/components/SpotlightGalleryBay.tsx)
// 2026-11-30 二次修复：原版用 scaleX 把整张图横向压扁再展开，照片类素材（如货轮实拍）会被挤成
// 扭曲变形的扁条——用户明确反馈"不需要这种拉伸方式，认可用遮罩逐步露出/盖住图片，保持原比例不变形，
// 像卷轴一样逐渐卷开"。改用 clip-path 遮罩：图片本身永远保持 100% 原始比例渲染，只是被一块可动的
// 遮罩逐渐露出/盖住，没有任何缩放/拉伸发生在图片像素本身上。
// ─────────────────────────────────────────────────────────────────────────────────────
// 2026-11-30 结构重写：原版本把所有实体缩略图铺成小网格、讲到哪个放大哪个——用户真实渲染反馈
// "没有高级感、干硬"，根因是设计本身自相矛盾：只要还有其他小格子陪衬在旁边，任何一个能分到的画面
// 天然就小，手机屏幕上更看不清。核实用户提供的"语义动效demo.mp4"真实手法后重写：不再是小网格，
// 改为跟 RollCallBay 同样大小的单张大图舞台——讲到第一个实体，图从一条细线水平展开到全尺寸；
// 讲到第二个，第一张图同时收合成细线、第二张图同步展开，顺势接棒，不再有多个小格子同时抢镜。
// 数据契约不变：与 RollCallBay 完全相同的 RollCallCard[]（f/name/label/images），零新增 pipeline 字段。
// 全片接力：与 ReadingBay/RollCallBay/FormulaBoard 同一套 pickup/ghostCfg 接口。
// 确定性渲染：无 Math.random / Date；全部是 frame 的纯函数。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look } from '../_fixtures/Look';
import {
  BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, livingStill, pickupPose,
} from './ShotHoldShell';
import { CJK_STACK } from './ReadingBay';
import { HeroFrame, RollCallCard } from './RollCallBay';

type Rect = { x: number; y: number; w: number; h: number };

// 与 RollCallBay 的 STAGE 完全同一尺寸——这是刻意的：用户明确要求"单张大图"，
// 两个变体共用同一个大舞台尺寸，保证视觉体量一致，不会一个大一个小显得不统一。
const STAGE: Rect = { x: 420, y: 150, w: 1428, h: 690 };
const MAX_CARDS = 6;
// V8.5 平滑可读窗口（防"抢跑/闪烁"，与 RollCallBay 同一思路，各自独立声明常量）：收合/展开过渡窗口
// 原本固定 20/18 帧，口播点名间隔紧时（如 14 帧）展开动画还没播完、收合就已经叠上去，图片从未真正
// "完全展开过"。改为按"到下一张卡的间距"动态收敛，保底留出 MIN_HOLD 帧完全展开的静止可读窗口。
const MIN_HOLD = 14;
const OPEN_FLOOR = 8;
const OPEN_MAX = 20; // 原 OPEN_FRAMES 默认值，间距宽裕（或最后一张没有下一张挤压）时沿用

export interface SpotlightGalleryBayProps {
  look: Look;
  start: number;
  title?: string;
  label?: string;
  cards: RollCallCard[];
  living?: LivingStillCfg;
  dir?: 1 | -1;
  bridge?: BridgeCfg;
  /** V8 全片接力：本段是否正是上一段「幽灵预告」的对象——与其它三个 Bay 完全同一套接口 */
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

export const SpotlightGalleryBay: React.FC<SpotlightGalleryBayProps> = ({
  look, start, title, label, cards, living, dir = 1, bridge, pickup, ghostCfg, children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const valid = cards.filter((c) => c && c.images && c.images.length).slice(0, MAX_CARDS);
  const firstF = valid.length ? Math.min(...valid.map((c) => Math.round(c.f))) : Math.round(start);
  const s = Math.max(0, Math.min(Math.max(Math.round(start), firstF - 14), durationInFrames - 1));
  const active = frame >= s;
  const list = valid.map((c) => ({ ...c, f: Math.max(s, Math.round(c.f)) }));
  const n = list.length;
  /** V8.5：本张卡的展开时长——由"到下一张卡的间距 - 保底可读时长"决定，绝不低于 OPEN_FLOOR（闪切）、
   * 不高于 OPEN_MAX（原值，白白占用可读窗口）。没有下一张（最后一张）不受挤压，沿用 OPEN_MAX。
   * 上一张的收合（closeT）直接复用"下一张"的这个值，保证合上与展开的节奏严格匹配。 */
  const openDuration = (i: number): number => {
    const next = list[i + 1];
    if (!next) return OPEN_MAX;
    const gap = next.f - list[i].f;
    return Math.max(OPEN_FLOOR, Math.min(OPEN_MAX, gap - MIN_HOLD));
  };
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  const ex = cardExit(frame, durationInFrames, bcfg);
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;

  // 整体容器：与 ReadingBay/RollCallBay 同一套接棒起点——pickup=true 时从幽灵预告角落放大归位到大舞台
  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupActive = Boolean(pickup) && gcfg.enabled;
  const enter = ramp(frame, s + 2, 20, EASE.snappy);
  const pp = pickupActive
    ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, STAGE, { ax: 0.5, ay: 0.5 })
    : null;
  const containerTx = (pp ? pp.tx : 0) + ex.tx;
  const containerTy = (pp ? pp.ty : 0) + ex.ty;
  const containerScale = (pp ? pp.s : mix(0.94, 1, enter)) * ex.s;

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

  const pose = livingStill(frame, s + 24, durationInFrames, lcfg, dir);
  // 当前讲到第几个（用于顶部计数角标，帮助观众跟上进度，与 RollCallBay 的 "N/总数" 一致）
  let curIdx = -1;
  for (let i = 0; i < n; i++) if (frame >= list[i].f) curIdx = i;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={bgStyle}>{children}</AbsoluteFill>
      {active ? (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 72% 64% at 50% 46%, ${alpha(look.bg[1], 0.2 * pull)} 0%, ${alpha(look.bg[2], 0.66 * pull)} 100%)`,
            }}
          />

          {title || label ? (
            <div
              style={{
                position: 'absolute',
                left: STAGE.x,
                top: STAGE.y - 88,
                height: 64,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                opacity: headIn * ex.opacity,
                transform: `translateX(${mix(-26, 0, headIn).toFixed(2)}px)`,
              }}
            >
              {label ? (
                <div
                  style={{
                    background: look.accent, color: look.onAccent, fontSize: 24, fontWeight: 800,
                    letterSpacing: '0.04em', padding: '8px 18px', borderRadius: 10, whiteSpace: 'nowrap',
                    boxShadow: softShadow(10, { color: look.shadow }),
                  }}
                >
                  {label}
                </div>
              ) : null}
              {title ? (
                <div style={{ color: look.ink, fontSize: 54, fontWeight: 800, whiteSpace: 'nowrap' }}>{title}</div>
              ) : null}
              {curIdx >= 0 ? (
                <div style={{ color: look.ink2, fontSize: 26, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {curIdx + 1} / {n}
                </div>
              ) : null}
            </div>
          ) : null}

          <div
            style={{
              position: 'absolute',
              left: STAGE.x,
              top: STAGE.y,
              width: STAGE.w,
              height: STAGE.h,
              transform: `translate(${containerTx.toFixed(2)}px, ${containerTy.toFixed(2)}px) scale(${containerScale.toFixed(4)})`,
              transformOrigin: '50% 50%',
              opacity: ex.opacity,
              perspective: lcfg.enabled ? lcfg.perspective : 1800,
            }}
          >
            {list.map((c, i) => {
              const nextF = i + 1 < n ? list[i + 1].f : Infinity;
              const renderFrom = c.f;
              // V8.5：本张卡的收合时长直接对齐"下一张卡"的展开时长（openDuration(i+1)），
              // 保证合上与展开的节奏严格匹配，不再用固定的 18 帧
              const closeDur = i + 1 < n ? openDuration(i + 1) : OPEN_MAX;
              const renderUntil = Number.isFinite(nextF) ? nextF + closeDur : Infinity;
              if (frame < renderFrom || frame >= renderUntil) return null;

              // 展开：从进场那一刻起遮罩逐渐露出到全尺寸；收合：下一张开场的瞬间同时触发，
              // 与下一张的展开在同一段时间窗口内重叠——这正是"一合一开"接棒的来源。
              // revealPct = 当前露出的宽度百分比（3%=几乎全被遮罩盖住、只留一条细缝，100%=完全露出），
              // 这个数值只控制 clip-path 遮罩，不触碰图片本身的任何缩放，图片始终保持原始比例。
              const openT = ramp(frame, c.f, openDuration(i), EASE.snappy);
              const closeT = Number.isFinite(nextF) ? ramp(frame, nextF, closeDur, EASE.snappy) : 0;
              const revealPct = mix(mix(3, 100, openT), 3, closeT);
              const openFromLeft = i % 2 === 0;
              const isLast = i === n - 1;
              const breathe = isLast ? livingStill(frame, c.f + 24, durationInFrames, lcfg, dir).scale : 1;
              const liveEx = isLast ? ex : { tx: 0, ty: 0, s: 1, ry: 0, opacity: 1, bright: 1 };
              const opacity = mix(0, 1, ramp(frame, c.f, 6, EASE.out)) * (Number.isFinite(nextF) ? mix(1, 0, Math.max(0, closeT - 0.75) / 0.25) : 1);

              return (
                <div
                  key={`${i}-${c.name}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: (n - i) * 10,
                    opacity: opacity * liveEx.opacity,
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      // 均匀缩放（呼吸感）与接棒位移，不含任何方向性拉伸——图片的"露出/盖住"
                      // 完全交给下面的 clipPath 独立处理，两件事互不干扰，图片比例始终不变
                      transform: `scale(${breathe.toFixed(4)}) translate(${liveEx.tx.toFixed(2)}px, ${liveEx.ty.toFixed(2)}px)`,
                      transformOrigin: '50% 50%',
                      clipPath: openFromLeft
                        ? `inset(0 ${(100 - revealPct).toFixed(2)}% 0 0%)`
                        : `inset(0 0% 0 ${(100 - revealPct).toFixed(2)}%)`,
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        borderRadius: 26,
                        overflow: 'hidden',
                        boxShadow: softShadow(60, { color: look.shadow, strength: 1.25 }),
                      }}
                    >
                      <HeroFrame look={look} images={c.images} radius={0} captionH={128} />
                      <div
                        style={{
                          position: 'absolute',
                          left: 32, right: 32, bottom: 30,
                          display: 'flex',
                          alignItems: 'baseline',
                          gap: 18,
                        }}
                      >
                        <div style={{ color: '#F6F4EE', fontSize: 52, fontWeight: 800, whiteSpace: 'nowrap', letterSpacing: '-0.01em', textShadow: '0 2px 10px rgba(0,0,0,0.45)' }}>
                          {c.name}
                        </div>
                        {c.label ? (
                          <div style={{ color: 'rgba(246,244,238,0.78)', fontSize: 28, fontWeight: 650, whiteSpace: 'nowrap', textShadow: '0 1px 8px rgba(0,0,0,0.45)' }}>
                            {c.label}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  {/* 花苞展阖时沿遮罩边缘扫过的细线强调（参照用户提供的"语义动效demo.mp4"核实的真实手法：
                      遮罩状态先露出一条细色线，图片随后从这条线展开）——放在 clipPath 容器之外，
                      不受遮罩影响，用绝对定位百分比独立跟随 revealPct 进度 */}
                  {openT < 0.9 || closeT > 0.1 ? (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        height: '100%',
                        width: 3,
                        [openFromLeft ? 'left' : 'right']: `${revealPct.toFixed(2)}%`,
                        background: look.accent,
                        boxShadow: `0 0 14px ${alpha(look.accent, 0.85)}`,
                      }}
                    />
                  ) : null}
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
