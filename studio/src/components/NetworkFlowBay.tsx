// V8.2 · 关键语义「关系网 / 资金流向」Network Flow Bay  (studio/src/components/NetworkFlowBay.tsx)
// ─────────────────────────────────────────────────────────────────────────────────────
// 设计来源：参照 work/抖音动效博主/FredTalk0.mp4 第 03 号手法「组件」——讲人物用关系网，
// 讲钱用资金流向：实体节点（头像/Logo 圆框）之间用带箭头、带文字标注的线连接。
// 数据契约（与前两个新组件不同，这次是真正新增字段，诚实声明见 prompts/narrative_spec.md）：
// 只消费叙事稿明确声明的 flows（{nodes, edges}，由 semantic_pass.py 第 7 步校验生成），
// 绝不凭空猜测实体之间的关系——没有声明就不会触发这个呈现方式（见 semantic_pass.py 的
// bayVariant 选择逻辑：network 只在 props.flows 存在且非空时才进入候选池）。
// 全片接力：与其它三个 Bay 同一套 pickup/ghostCfg 接口。确定性渲染：无 Math.random / Date。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look } from '../_fixtures/Look';
import {
  BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, livingStill, pickupPose,
} from './ShotHoldShell';
import { CJK_STACK, resolveMediaSrc } from './ReadingBay';
import { MiniHero } from './RollCallBay';

type Rect = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number };

const STAGE_BOUNDS: Rect = { x: 160, y: 190, w: 1600, h: 620 };
// V8.2.1：150px 在真实渲染里偏小、不易一眼认出图片内容，放大到 180px
const NODE_SIZE = 180;
const MAX_NODES = 6;

/** 圆形布局：节点数量唯一决定位置，纯函数、无随机（与其它 Bay 的几何布局惯例一致） */
// V8.2.1 修复（2026-11-30，真实渲染复核发现）：节点少时（2~3个）半径仍按满舞台算，节点被拉得很开、
// 中间一大片空黑——用户真实截图证实"小圆片+奇怪连线"。节点数越少，半径收得越紧，让它们靠近聚拢成
// 一个紧凑的关系图，而不是松散地挂在空荡的大舞台上。
const circleLayout = (n: number, bounds: Rect): Pt[] => {
  const cx = bounds.x + bounds.w / 2;
  const cy = bounds.y + bounds.h / 2;
  const maxR = Math.min(bounds.w, bounds.h) / 2 - NODE_SIZE / 2 - 10;
  const r = maxR * Math.max(0.42, Math.min(1, n / 5));
  if (n <= 1) return [{ x: cx, y: cy }];
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2; // 从正上方开始顺时针摆
    out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return out;
};

export interface NetworkFlowNode { name: string; images: string[]; f: number }
export interface NetworkFlowEdge { from: number; to: number; label?: string }
export interface NetworkFlowData { nodes: NetworkFlowNode[]; edges: NetworkFlowEdge[] }

export interface NetworkFlowBayProps {
  look: Look;
  start: number;
  title?: string;
  label?: string;
  flows: NetworkFlowData;
  living?: LivingStillCfg;
  dir?: 1 | -1;
  bridge?: BridgeCfg;
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

export const NetworkFlowBay: React.FC<NetworkFlowBayProps> = ({
  look, start, title, label, flows, living, dir = 1, bridge, pickup, ghostCfg, children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const nodes = (flows?.nodes || []).slice(0, MAX_NODES);
  const edges = (flows?.edges || []).filter((e) => e.from >= 0 && e.from < nodes.length && e.to >= 0 && e.to < nodes.length);
  const firstF = nodes.length ? Math.min(...nodes.map((n) => Math.round(n.f))) : Math.round(start);
  const s = Math.max(0, Math.min(Math.max(Math.round(start), firstF - 14), durationInFrames - 1));
  const active = frame >= s;
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  const ex = cardExit(frame, durationInFrames, bcfg);
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;

  const positions = circleLayout(nodes.length, STAGE_BOUNDS);

  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupActive = Boolean(pickup) && gcfg.enabled;
  const enter = ramp(frame, s + 2, 20, EASE.snappy);
  const pp = pickupActive
    ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, STAGE_BOUNDS, { ax: 0.5, ay: 0.5 })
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

  // 每条边在其 to 节点被口播点到时点亮（复用真实 SRT 时间轴证据，不是凭空脉动）；
  // 未点亮前线保持 20% 极淡存在，暗示"关系已画出但还没讲到这一条"
  const edgeActive = edges.map((e) => {
    const onF = Math.round(nodes[e.to].f) + s;
    return ramp(frame, onF, 16, EASE.out);
  });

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
                position: 'absolute', left: STAGE_BOUNDS.x, top: STAGE_BOUNDS.y - 78, height: 56,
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
                "小圆片+奇怪连线、不知道在表达什么"。加一块半透明圆角卡片把整张关系图框住，呼应
                阅读台/公式板的玻璃卡质感，视觉上先读出"这是一张图"，再去读图里的内容。 */}
            <div
              style={{
                position: 'absolute',
                left: STAGE_BOUNDS.x - 40,
                top: STAGE_BOUNDS.y - 40,
                width: STAGE_BOUNDS.w + 80,
                height: STAGE_BOUNDS.h + 80,
                borderRadius: 32,
                background: alpha(look.surface, look.dark ? 0.32 : 0.46),
                border: `1px solid ${alpha(look.line, 0.4)}`,
                boxShadow: softShadow(48, { color: look.shadow, strength: 1.1 }),
              }}
            />

            {/* 关系连线：先画淡底再叠点亮层，箭头朝向 to 节点，中点标文字 */}
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
              <defs>
                <marker id="nfb-arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
                  <path d="M0,0 L10,5 L0,10 Z" fill={look.accent} />
                </marker>
              </defs>
              {edges.map((e, i) => {
                const a = positions[e.from];
                const b = positions[e.to];
                const midX = (a.x + b.x) / 2;
                const midY = (a.y + b.y) / 2;
                const op = edgeActive[i];
                return (
                  <g key={i}>
                    <line
                      x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke={alpha(look.line, 0.35)} strokeWidth={2}
                    />
                    <line
                      x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke={look.accent} strokeWidth={3} opacity={op}
                      markerEnd="url(#nfb-arrow)"
                    />
                    {e.label && op > 0.3 ? (
                      <text
                        x={midX} y={midY - 14}
                        textAnchor="middle"
                        fill={look.ink}
                        fontSize={22}
                        fontWeight={750}
                        opacity={op}
                        style={{ paintOrder: 'stroke', stroke: look.surface, strokeWidth: 6 }}
                      >
                        {e.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>

            {nodes.map((n, i) => {
              const pt = positions[i];
              const onF = Math.round(n.f) + s;
              const own = ramp(frame, onF, 16, EASE.snappy);
              const appear = ramp(frame, s + i * 3, 16, EASE.out);
              const breathe = own > 0.5 ? mix(1, pose.scale, own) : 1;
              return (
                <div
                  key={`${i}-${n.name}`}
                  style={{
                    position: 'absolute',
                    left: pt.x - NODE_SIZE / 2,
                    top: pt.y - NODE_SIZE / 2,
                    width: NODE_SIZE,
                    height: NODE_SIZE,
                    opacity: appear,
                    zIndex: Math.round(own * 100),
                  }}
                >
                  <div
                    style={{
                      position: 'relative', width: '100%', height: '100%',
                      transform: `scale(${(mix(0.92, 1.12, own) * breathe).toFixed(4)})`,
                      transformOrigin: '50% 50%',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden',
                        boxShadow: `${softShadow(mix(10, 36, own), { color: look.shadow })}, 0 0 0 ${mix(2, 5, own).toFixed(1)}px ${alpha(look.accent, mix(0.25, 0.85, own))}`,
                      }}
                    >
                      <MiniHero src={resolveMediaSrc(n.images[0])} radius={0} />
                    </div>
                    <div
                      style={{
                        position: 'absolute', left: '50%', bottom: -34, transform: 'translateX(-50%)',
                        color: look.ink, fontSize: Math.round(mix(18, 24, own)), fontWeight: 760,
                        whiteSpace: 'nowrap', textShadow: look.dark ? '0 2px 8px rgba(0,0,0,0.5)' : 'none',
                      }}
                    >
                      {n.name}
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
