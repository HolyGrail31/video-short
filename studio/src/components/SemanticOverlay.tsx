// V5 语义分级 · A 级「跟读标注」 Semantic Overlay  (studio/src/components/SemanticOverlay.tsx)
// 原版动效照常完整表演；关键数字/关键词在【被说出的那一刻】以下三分之一胶囊弹出（广播级 lower-third）。
// 位置：左下（x=72, 底边 y≈870），避开右上台标与底部剪映字幕轨。最多 2 条，后出现的叠在上方，先出现的不跳位。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look } from '../_fixtures/Look';
import { CJK_STACK, SemanticBeat } from './ReadingBay';

export const SemanticOverlay: React.FC<{ look: Look; beats: SemanticBeat[] }> = ({ look, beats }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const items = beats.filter((b) => b && b.text).slice(0, 2);
  const out = 1 - ramp(frame, durationInFrames - 10, 10, EASE.exit);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
      <div
        style={{
          position: 'absolute',
          left: 72,
          bottom: 210,
          display: 'flex',
          flexDirection: 'column-reverse',
          alignItems: 'flex-start',
          gap: 14,
        }}
      >
        {items.map((b, i) => {
          const a = Math.max(6, Math.round(b.f));
          if (frame < a) return null;
          const p = ramp(frame, a, 16, EASE.snappy);
          const bar = ramp(frame, a + 4, 14, EASE.out);
          const metric = b.kind === 'metric';
          return (
            <div
              key={`${i}-${b.text}`}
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
                opacity: p * out,
                transform: `translateX(${mix(-28, 0, p).toFixed(2)}px)`,
              }}
            >
              <div style={{ width: 6, height: 40 * bar, borderRadius: 3, background: look.accent }} />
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
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
