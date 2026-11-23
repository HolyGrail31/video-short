import React from 'react';
import { AbsoluteFill, Freeze, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export interface ShotHoldShellProps {
  /** 原版动效的神圣基准帧数（绝不压缩拉伸） */
  nativeFrames: number;
  /** 是否在超过 nativeFrames 后冻结在最后一帧（默认 true，确保不越界闪烁） */
  freezeAtEnd?: boolean;
  /** 落定 Hold 期间的 2D 线性呼吸推镜幅度（默认 0.022 = 2.2%，零果冻抖动） */
  holdPushAmount?: number;
  children: React.ReactNode;
}

/**
 * 三层时间模型外壳（Three-Layer Timing Model Shell）：
 * 1. 入场触发点：锚定在语音段落起始帧（frame 0）
 * 2. 动效本体（0 .. nativeFrames-1）：100% 原速执行原版缓动与错峰，1 帧不改
 * 3. 落定呼吸段（nativeFrames .. durationInFrames-1）：Freeze 定格在落定帧 + 纯 2D 线性微推呼吸
 */
export const ShotHoldShell: React.FC<ShotHoldShellProps> = ({
  nativeFrames,
  freezeAtEnd = true,
  holdPushAmount = 0.022,
  children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const safeNative = Math.max(30, nativeFrames || 150);
  const holdFrames = Math.max(1, durationInFrames - safeNative);
  const inHold = frame >= safeNative;

  const holdScale = inHold
    ? interpolate(frame, [safeNative, durationInFrames], [1.0, 1.0 + holdPushAmount], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1.0;

  return (
    <AbsoluteFill
      style={{
        transform: inHold ? `scale(${holdScale.toFixed(4)})` : undefined,
        transformOrigin: '50% 50%',
        willChange: 'transform',
        backfaceVisibility: 'hidden',
      }}
    >
      {freezeAtEnd && inHold ? (
        <Freeze frame={safeNative - 1}>{children}</Freeze>
      ) : (
        children
      )}
    </AbsoluteFill>
  );
};
