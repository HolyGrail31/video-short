import React from 'react';
import { AbsoluteFill, Freeze, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, bezier, mix, ramp } from '../_fixtures/Polish';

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

// ═════════════════════════ V5.3 动感与衔接（公共外壳，49 个动效源码 0 改动） ═════════════════════════
// 配置来源：profiles/semantic_tiers.json → motion（semantic_pass 写入 props.motion）；缺省值见 MOTION_DEFAULTS。
// 全部是 frame 的纯函数：单调、低频、无随机、无 sin 抖动。

export type LivingStillCfg = {
  enabled: boolean;
  /** 阅读停留期线性微推终点（1.035 = 3.5%） */
  pushTo: number;
  perspective: number;
  /** rotateY 漂移区间（deg），按段落序号交替方向 */
  rotY: [number, number];
  /** rotateX 漂移区间（deg） */
  rotX: [number, number];
  /** 漂移满幅所需帧数：停留期短于此值时按比例缩小角度，角速度恒 ≤ 区间 / fullDriftFrames */
  fullDriftFrames: number;
  /** 斜向扫光强度（Look.Sheen soft-light） */
  sheenStrength: number;
  sheenFrames: number;
  /** 长停留期每隔多少帧再扫一次（最多 sheenMax 次） */
  sheenEvery: number;
  sheenMax: number;
};

export type BridgeCfg = {
  enabled: boolean;
  /** 首 / 尾桥接帧数 */
  frames: number;
  /** 桥接峰值缩放（剪点处） */
  scale: number;
  /** 顺势位移（px，向上）：上一段收尾上移、下一段从下方接住继续上移 */
  shift: number;
  /** 剪点处最大模糊（px） */
  blur: number;
  /** 本段是否做入场桥接（非首段） */
  in?: boolean;
  /** 本段是否做收尾桥接（非尾段） */
  out?: boolean;
};

export type MotionCfg = { livingStill: LivingStillCfg; bridge: BridgeCfg };
export type MotionInput = { livingStill?: Partial<LivingStillCfg>; bridge?: Partial<BridgeCfg> };

export const MOTION_DEFAULTS: MotionCfg = {
  livingStill: {
    enabled: true,
    pushTo: 1.035,
    perspective: 1400,
    rotY: [-1.8, 1.8],
    rotX: [0.8, -0.5],
    fullDriftFrames: 150,
    sheenStrength: 0.14,
    sheenFrames: 54,
    sheenEvery: 180,
    sheenMax: 2,
  },
  // 位移 + 3×模糊 ≤ 540×(scale−1)：保证剪点帧画面边缘不露底、不出现模糊暗边
  bridge: { enabled: true, frames: 6, scale: 1.03, shift: 6, blur: 2.5, in: false, out: false },
};

export const resolveMotion = (m?: MotionInput | null): MotionCfg => ({
  livingStill: { ...MOTION_DEFAULTS.livingStill, ...((m && m.livingStill) || {}) },
  bridge: { ...MOTION_DEFAULTS.bridge, ...((m && m.bridge) || {}) },
});

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
// 漂移用缓入缓出（≈ easeInOutSine）：峰值角速度仅为平均值 1.57 倍，比 EASE.smooth 更平稳
const DRIFT_EASE = bezier(0.37, 0, 0.63, 1);

export type LivingPose = {
  /** 线性微推缩放（settle 前为 1） */
  scale: number;
  /** settle 前返回漂移起点姿态，供入场动画落座到这里，保证无跳变 */
  rx: number;
  ry: number;
  /** 扫光进度 0..1；不在扫光窗口内为 -1 */
  sheen: number;
};

/**
 * 活静帧（Living Still）：卡片落定后的阅读停留期 [settle, end) 内——
 * 线性微推 1 → pushTo；rotateY / rotateX 沿 DRIFT_EASE 单调漂移（一次性跨过区间，不往返）；
 * 角度幅度按停留期长度缩放（短停留 → 小角度），角速度恒定在极低水平，手机端文字 / Logo 保持锐利。
 */
export const livingStill = (frame: number, settle: number, end: number, cfg: LivingStillCfg, dir: 1 | -1 = 1): LivingPose => {
  if (!cfg.enabled || end <= settle + 1) return { scale: 1, rx: 0, ry: 0, sheen: -1 };
  const win = end - settle;
  const k = Math.min(1, win / Math.max(1, cfg.fullDriftFrames));
  const t = clamp01((frame - settle) / win);
  const d = DRIFT_EASE(t);
  const ry = dir * mix(cfg.rotY[0], cfg.rotY[1], d) * k;
  const rx = mix(cfg.rotX[0], cfg.rotX[1], d) * k;
  const scale = frame < settle ? 1 : mix(1, cfg.pushTo, t);
  let sheen = -1;
  for (let n = 0; n < Math.max(1, cfg.sheenMax); n++) {
    const s0 = settle + 6 + n * cfg.sheenEvery;
    if (s0 + cfg.sheenFrames > end - 6) break;
    if (frame >= s0 && frame < s0 + cfg.sheenFrames) {
      sheen = EASE.smooth(clamp01((frame - s0) / cfg.sheenFrames));
      break;
    }
  }
  return { scale, rx, ry, sheen };
};

// 收尾桥接：中等强度 ease-in，动势在剪点前最后 2 帧达到峰值
const BRIDGE_OUT_EASE = bezier(0.5, 0, 0.75, 0);

/**
 * 外壳级顺势运动衔接（Motion Bridge）：包住整段画面（含阅读舱），只在段首 / 段尾各 frames 帧内生效。
 * - 收尾（非尾段）：0 → 1，微推 scale↑ + 向上顺势位移 + 轻模糊；
 * - 入场（非首段）：1 → 0，从剪点峰值收焦落定，位移从下方继续向上 —— 两段硬拼时运动方向连续。
 * 不改任何时长：每段切片帧数与 SRT 网格完全一致，剪映主轨照旧硬拼，音画 0 漂移。
 * 渲染树结构恒定（始终一层 AbsoluteFill），避免逐帧重挂载。
 */
export const MotionBridge: React.FC<{ cfg: BridgeCfg; children: React.ReactNode }> = ({ cfg, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  let style: React.CSSProperties = {};
  if (cfg.enabled && (cfg.in || cfg.out)) {
    const F = Math.max(2, Math.min(Math.round(cfg.frames), Math.floor(D / 4)));
    const pin = cfg.in && frame < F ? 1 - ramp(frame, 0, F, EASE.out) : 0;
    const pout = cfg.out && frame > D - 1 - F ? ramp(frame, D - 1 - F, F, BRIDGE_OUT_EASE) : 0;
    const p = Math.max(pin, pout);
    if (p > 0.0005) {
      const ty = pout >= pin ? -cfg.shift * pout : cfg.shift * pin;
      const sc = 1 + (cfg.scale - 1) * p;
      const bl = cfg.blur * p;
      style = {
        transform: `translateY(${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`,
        transformOrigin: '50% 50%',
        filter: bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : undefined,
      };
    }
  }
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};
