// V8.1 · 关键语义「走进画面」路径穿行 Walk-Through Bay  (studio/src/components/WalkThroughBay.tsx)
// ─────────────────────────────────────────────────────────────────────────────────────
// 设计来源：参照抖音运镜博主教程（work/抖音动效博主/xuan子1.mp4）第 06 号手法「走进画面」——
// 多步骤/分类型内容铺成一条贯穿画面的路径（近处大而清楚，远处小而虚化），镜头沿路径推进，
// 讲到哪一步哪一步亮起来；用于"二十种箱子分成三类""三个优势逐条讲"这类分类/清单型语义，
// 跟 SpotlightGalleryBay 的"原位放大"是同一批素材的另一种呈现方式，互为补充不互相替代。
// 数据契约：与 RollCallBay 完全相同的 RollCallCard[]（f/name/label/images），零新增 pipeline 字段。
// 视觉效果用"路径位置 + 景深虚化 + 到场即点亮"三者叠加实现，不使用真 3D/WebGL——与项目里
// 已经在用的 perspective/rotateX/Y 2D 伪三维一致的工程取向，跨浏览器稳、Chrome headless 渲染稳。
// 全片接力：与其它三个 Bay 同一套 pickup/ghostCfg 接口。确定性渲染：无 Math.random / Date。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look } from '../_fixtures/Look';
import {
  BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, livingStill, pickupPose,
} from './ShotHoldShell';
import { CJK_STACK, resolveMediaSrc } from './ReadingBay';
import { MiniHero, RollCallCard } from './RollCallBay';

type Rect = { x: number; y: number; w: number; h: number };
type PathPoint = { x: number; y: number; scale: number; blur: number };

// 路径安全区：从左下近处（大）走到右上远处（小），避开顶部标题行与底部字幕轨
const PATH_BOUNDS: Rect = { x: 160, y: 220, w: 1660, h: 560 };
const MAX_STEPS = 7;
const NODE_W = 220;
const NODE_H = 150;

/** 路径上第 t∈[0,1] 位置的几何状态：纯函数，由素材总数与索引唯一确定，无随机 */
// V8.2.1 修复（2026-11-30，真实渲染复核发现）：远处节点缩得太小（曾到 50%）、虚化太重（曾到 9px），
// 导致 2~5 个节点时都会出现"看不清是什么的小圆片"——用户真实截图证实。收紧到 78%/4px，
// 远处节点仍然看得清是一张图，近远层次感保留但不再牺牲可读性。
const pathPoint = (t: number): PathPoint => ({
  x: mix(PATH_BOUNDS.x, PATH_BOUNDS.x + PATH_BOUNDS.w, t),
  y: mix(PATH_BOUNDS.y + PATH_BOUNDS.h - NODE_H, PATH_BOUNDS.y, t),
  scale: mix(1.0, 0.78, t),
  blur: mix(0, 4, t),
});

/** 连续活跃度 0..1：与 SpotlightGalleryBay 同一套升降窗口，保持两者视觉语言统一 */
const activeness = (onF: number, offF: number, frame: number): number => {
  if (frame < onF) return 0;
  const rise = ramp(frame, onF, 14, EASE.snappy);
  if (!Number.isFinite(offF)) return rise;
  const fallStart = offF - 10;
  if (frame < fallStart) return rise;
  const fall = 1 - ramp(frame, fallStart, 10, EASE.snappy);
  return Math.max(0, Math.min(rise, fall));
};

export interface WalkThroughBayProps {
  look: Look;
  start: number;
  title?: string;
  label?: string;
  cards: RollCallCard[];
  living?: LivingStillCfg;
  dir?: 1 | -1;
  bridge?: BridgeCfg;
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

export const WalkThroughBay: React.FC<WalkThroughBayProps> = ({
  look, start, title, label, cards, living, dir = 1, bridge, pickup, ghostCfg, children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const valid = cards.filter((c) => c && c.images && c.images.length).slice(0, MAX_STEPS);
  const firstF = valid.length ? Math.min(...valid.map((c) => Math.round(c.f))) : Math.round(start);
  const s = Math.max(0, Math.min(Math.max(Math.round(start), firstF - 14), durationInFrames - 1));
  const active = frame >= s;
  const list = valid.map((c) => ({ ...c, f: Math.max(s, Math.round(c.f)) }));
  const n = Math.max(1, list.length);
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  const ex = cardExit(frame, durationInFrames, bcfg);
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;

  const points = list.map((_, i) => pathPoint(n > 1 ? i / (n - 1) : 0));
  const activeArr = list.map((c, i) => {
    const offF = i + 1 < list.length ? list[i + 1].f : Infinity;
    return activeness(c.f, offF, frame);
  });
  let curIdx = -1;
  for (let i = 0; i < list.length; i++) if (frame >= list[i].f) curIdx = i;

  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupActive = Boolean(pickup) && gcfg.enabled;
  const enter = ramp(frame, s + 2, 20, EASE.snappy);
  const pp = pickupActive
    ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, PATH_BOUNDS, { ax: 0.5, ay: 0.5 })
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

  // 贯穿路径连线：一条自左下到右上的直线，随"镜头推进"逐段点亮到当前步骤（SVG 直线，不用贝塞尔曲线
  // + pathLength 这类在 V5.5.1 已踩过坑的组合——那次问题是波浪路径与 non-scaling-stroke 冲突，
  // 直线没有这个风险）
  const lineProgress = curIdx >= 0 ? (curIdx + Math.min(1, activeArr[curIdx])) / n : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={bgStyle}>{children}</AbsoluteFill>
      {active ? (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 72% 64% at 42% 56%, ${alpha(look.bg[1], 0.2 * pull)} 0%, ${alpha(look.bg[2], 0.66 * pull)} 100%)`,
            }}
          />

          {title || label ? (
            <div
              style={{
                position: 'absolute', left: PATH_BOUNDS.x, top: PATH_BOUNDS.y - 78, height: 56,
                display: 'flex', alignItems: 'center', gap: 18,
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
                <div style={{ color: look.ink, fontSize: 48, fontWeight: 800, whiteSpace: 'nowrap' }}>{title}</div>
              ) : null}
              {curIdx >= 0 ? (
                <div style={{ color: look.ink2, fontSize: 24, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {curIdx + 1} / {n}
                </div>
              ) : null}
            </div>
          ) : null}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translate(${containerTx.toFixed(2)}px, ${containerTy.toFixed(2)}px) scale(${containerScale.toFixed(4)})`,
              transformOrigin: '50% 50%',
              opacity: ex.opacity,
            }}
          >
            {/* V8.2.1 修复：画报式衬底——没有这块底板时节点/连线直接悬在纯黑虚空里，用户真实渲染反馈
                "看不清楚、没有画报感"。加一块半透明圆角卡片把整条路径框住，呼应阅读台/公式板的
                玻璃卡质感，不再是孤零零的点和线。 */}
            <div
              style={{
                position: 'absolute',
                left: PATH_BOUNDS.x - 40,
                top: PATH_BOUNDS.y - 40,
                width: PATH_BOUNDS.w + 80,
                height: PATH_BOUNDS.h + 80,
                borderRadius: 32,
                background: alpha(look.surface, look.dark ? 0.32 : 0.46),
                border: `1px solid ${alpha(look.line, 0.4)}`,
                boxShadow: softShadow(48, { color: look.shadow, strength: 1.1 }),
              }}
            />

            {/* 贯穿路径连线：随镜头推进逐段点亮 */}
            {n > 1 ? (
              <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
                <line
                  x1={points[0].x + NODE_W / 2} y1={points[0].y + NODE_H / 2}
                  x2={points[n - 1].x + NODE_W / 2} y2={points[n - 1].y + NODE_H / 2}
                  stroke={alpha(look.line, 0.3)} strokeWidth={2} strokeDasharray="2 10"
                />
                <line
                  x1={points[0].x + NODE_W / 2} y1={points[0].y + NODE_H / 2}
                  x2={mix(points[0].x + NODE_W / 2, points[n - 1].x + NODE_W / 2, lineProgress)}
                  y2={mix(points[0].y + NODE_H / 2, points[n - 1].y + NODE_H / 2, lineProgress)}
                  stroke={look.accent} strokeWidth={3}
                />
              </svg>
            ) : null}

            {list.map((c, i) => {
              const pt = points[i];
              const own = activeArr[i];
              const passed = i < curIdx;
              const restOpacity = passed ? 0.55 : i === curIdx ? 1 : 0.32;
              const restBlur = i === curIdx ? 0 : pt.blur;
              const scale = pt.scale * mix(1, 1.18, own);
              const opacity = mix(restOpacity, 1, own);
              const blur = mix(restBlur, 0, own);
              const appear = ramp(frame, s + i * 3, 16, EASE.out);
              const breathe = own > 0.5 ? mix(1, pose.scale, own) : 1;
              return (
                <div
                  key={`${i}-${c.name}`}
                  style={{
                    position: 'absolute',
                    left: pt.x, top: pt.y, width: NODE_W, height: NODE_H,
                    opacity: appear,
                    zIndex: Math.round((1 - pt.scale) * -100 + own * 500), // 远处先铺、近处在前；点亮的永远最上层
                  }}
                >
                  <div
                    style={{
                      position: 'relative', width: '100%', height: '100%',
                      transform: `scale(${(scale * breathe).toFixed(4)})`,
                      transformOrigin: '50% 100%', // 贴路径基线缩放，不漂移
                      opacity,
                      filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
                    }}
                  >
                    <div
                      style={{
                        position: 'relative', width: '100%', height: '100%',
                        borderRadius: 16, overflow: 'hidden',
                        boxShadow: `${softShadow(mix(8, 36, own), { color: look.shadow })}, 0 0 0 ${(own * 3).toFixed(2)}px ${alpha(look.accent, own * 0.4)}`,
                      }}
                    >
                      <MiniHero src={resolveMediaSrc(c.images[0])} radius={0} />
                      <div
                        style={{
                          position: 'absolute', left: 0, right: 0, bottom: 0,
                          padding: '6px 10px',
                          background: 'linear-gradient(to top, rgba(8,10,14,0.82) 0%, rgba(8,10,14,0) 100%)',
                        }}
                      >
                        <div
                          style={{
                            color: '#F6F4EE', fontSize: Math.round(mix(13, 26, own)), fontWeight: 760,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'clip',
                            textShadow: '0 1px 5px rgba(0,0,0,0.5)',
                          }}
                        >
                          {c.name}
                        </div>
                      </div>
                      <div
                        style={{
                          position: 'absolute', left: 10, top: 10,
                          width: 28, height: 28, borderRadius: '50%',
                          background: own > 0.3 ? look.accent : alpha('#000000', 0.35),
                          color: own > 0.3 ? look.onAccent : 'rgba(255,255,255,0.85)',
                          fontSize: 15, fontWeight: 800,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {i + 1}
                      </div>
                    </div>
                  </div>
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
