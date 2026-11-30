// V5 语义分级 · A 级「跟读标注」Semantic Overlay  (studio/src/components/SemanticOverlay.tsx)
// 原版动效照常完整表演；关键数字/关键词在【被说出的那一刻】以下三分之一胶囊弹出（广播级 lower-third）。
// 位置：左下（x=72, 底边 y≈210 起算的两条车道），避开右上台标与底部剪映字幕轨。
// V8.3（2026-11-30）：新增可选 entityChips——解决"A 级点名多实体却没有专属呈现"的真实渲染 bug
// （S 级才有逐个点名/原位放大，A 级哪怕明确点了 2~3 个品牌名字也完全没有对应画面）。刻意不借用
// S 级的隆重手法：这里只在文字胶囊旁多挂一枚小圆头像，力度明显比 S 级低一档——高频出现的 A 级要点
// 若也用大动作会显得疲劳，也会让真正的 S 级重点失去稀缺感。
// V9（2026-11-30 用户真实渲染反馈修复）：旧版 `items.slice(0, 3)` 是对整段只采样一次、按时间最早的
// 3 条硬截断——clip_13 的"天泰"（f=200）因此被永久丢弃，且一旦某条目出现就不会单独退场，只能在整段
// 结尾统一淡出，语义密度高的段落（如 f=89 与 f=91 几乎同帧的两条）会瞬间全部堆出来，显得"卡点太急、
// 不丝滑"。改为两车道时间窗传送带：
//   1) 不再丢条目——全部 beats + entityChips 按时间排序后逐条处理，只是"何时可见"改为按窗口判断；
//   2) 自动最小间隔错开（STAGGER_MIN）——原始口播帧号即使挨得很近，也会被顺序推开到可读的最小间距，
//      不改变条目本身的语义时间，只避免多条目同帧硬怼在一起；
//   3) 入场/离场改用 clip-path 遮罩滑动（与 SpotlightGalleryBay 的"花瓣展阖"同一手法）：图片/文字本身
//      比例从不改变，只是被一块可动的遮罩逐渐露出/盖住，交替方向形成"来回滑动"的卷轴感，而不是突然
//      弹出/硬切；同车道的下一条目用同一块遮罩把上一条盖走，紧凑但不生硬。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look } from '../_fixtures/Look';
import { CJK_STACK, SemanticBeat, resolveMediaSrc } from './ReadingBay';
import { MiniHero, RollCallCard } from './RollCallBay';

type OverlayItem = { f: number; text: string; kind: 'metric' | 'keyword' | 'entity'; avatarUrl?: string };

const LANES = 2; // 车道数：同一车道的下一条目出现时，会把上一条目遮罩滑走腾出位置
const OPEN_FRAMES = 14;
const CLOSE_FRAMES = 12;
const STAGGER_MIN = 18; // 任意两条目最小错开帧数（30fps≈0.6s），避免原始帧号过近导致同帧硬堆
const ROW_H = 72;
const ROW_GAP = 14;
const SLIVER = 6; // 遮罩收起时保留的最小露出百分比（避免生硬的 0% 瞬间消失）

export const SemanticOverlay: React.FC<{ look: Look; beats: SemanticBeat[]; entityChips?: RollCallCard[] }> = ({
  look, beats, entityChips,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  // 文字要点与实体小图标合并进同一条下标条时间线，按说出的先后顺序排列——
  // 两者都是"克制"的 A 级力度，混排不冲突；不再对条目数量设硬上限，改由下方的车道时间窗控制同屏密度
  const beatItems: OverlayItem[] = beats.filter((b) => b && b.text).map((b) => ({ f: b.f, text: b.text, kind: b.kind }));
  const chipItems: OverlayItem[] = (entityChips || [])
    .filter((c) => c && c.name && c.images && c.images.length)
    .map((c) => ({ f: c.f, text: c.name, kind: 'entity' as const, avatarUrl: resolveMediaSrc(c.images[0]) }));
  const sorted = [...beatItems, ...chipItems].sort((a, b) => a.f - b.f);

  // 最小间隔错开：只向后推，不改变条目相对顺序与原始语义意图，只避免"几乎同帧"的硬堆挤
  const effF: number[] = [];
  sorted.forEach((it, i) => {
    const raw = Math.max(6, Math.round(it.f));
    effF.push(i === 0 ? raw : Math.max(raw, effF[i - 1] + STAGGER_MIN));
  });

  const out = 1 - ramp(frame, durationInFrames - 10, 10, EASE.exit);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
      {sorted.map((b, i) => {
        const lane = i % LANES;
        const startF = effF[i];
        const nextSameLaneF = i + LANES < effF.length ? effF[i + LANES] : Infinity;
        const renderFrom = startF;
        const renderUntil = Number.isFinite(nextSameLaneF) ? nextSameLaneF + CLOSE_FRAMES : Infinity;
        if (frame < renderFrom || frame >= renderUntil) return null;

        // 入场：遮罩从一侧逐渐展开露出完整胶囊；离场：下一条同车道条目逼近时，遮罩同方向收回盖住——
        // 方向按全局顺序交替（左→右→左→右…），形成"来回滑动"的卷轴感，图片/文字本身比例从不改变
        const openFromLeft = i % 2 === 0;
        const openT = ramp(frame, startF, OPEN_FRAMES, EASE.snappy);
        const closeT = Number.isFinite(nextSameLaneF) ? ramp(frame, nextSameLaneF, CLOSE_FRAMES, EASE.snappy) : 0;
        const revealPct = mix(mix(SLIVER, 100, openT), SLIVER, closeT);
        const bar = ramp(frame, startF + 4, 14, EASE.out);
        const metric = b.kind === 'metric';
        const entity = b.kind === 'entity';
        const bottom = 210 + lane * (ROW_H + ROW_GAP);
        const opacity = out * mix(0, 1, ramp(frame, startF, 6, EASE.out)) * (Number.isFinite(nextSameLaneF) ? mix(1, 0, Math.max(0, closeT - 0.8) / 0.2) : 1);

        return (
          <div
            key={`${i}-${b.text}`}
            style={{
              position: 'absolute',
              left: 72,
              bottom,
              zIndex: 100 - lane,
              opacity,
              clipPath: openFromLeft
                ? `inset(0 ${(100 - revealPct).toFixed(2)}% 0 0%)`
                : `inset(0 0% 0 ${(100 - revealPct).toFixed(2)}%)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 26px 14px 18px',
                borderRadius: 16,
                background: alpha(look.surface, 0.86),
                backdropFilter: 'blur(12px)',
                border: `1px solid ${look.line}`,
                boxShadow: softShadow(24, { color: look.shadow }),
              }}
            >
              <div style={{ width: 6, height: 40 * bar, borderRadius: 3, background: look.accent }} />
              {entity && b.avatarUrl ? (
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    flexShrink: 0,
                    border: `2px solid ${alpha(look.accent, 0.7)}`,
                  }}
                >
                  <MiniHero src={b.avatarUrl} radius={0} />
                </div>
              ) : null}
              <div
                style={{
                  fontSize: metric ? 44 : 32,
                  fontWeight: 800,
                  color: metric ? look.accent : look.ink,
                  fontVariantNumeric: 'tabular-nums',
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                }}
              >
                {b.text}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
