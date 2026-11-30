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

// ═════════════════════════ V5.3 / V5.4 动感与衔接（公共外壳，49 个动效源码 0 改动） ═════════════════════════
// 配置来源：profiles/semantic_tiers.json → motion（semantic_pass 写入 props.motion）；缺省值见 MOTION_DEFAULTS。
// 全部是 frame 的纯函数：单调、低频、无随机、无 sin 抖动。
// V5.4：活静帧 4 种运动形态（yaw 偏转 / truck 横移 / pull 后拉 / tilt 俯仰上升），由 semantic_pass 按【下一段入场方向】选择，
//       让停留期的慢动作"顺势"接上段尾出场；段尾 / 段首桥接按下一镜入场方向（push / pull / slide / spin / flash / rise）变化。

export type BridgeStyle =
  | 'push' | 'pull' | 'slide-left' | 'slide-right' | 'slide-up' | 'slide-down' | 'spin' | 'flash' | 'rise' | 'focus';
export type LivingPattern = 'yaw' | 'truck' | 'pull' | 'tilt';

export type LivingStillCfg = {
  enabled: boolean;
  /** 阅读停留期微推终点（1.035 = 3.5%） */
  pushTo: number;
  perspective: number;
  /** rotateY 漂移区间（deg） */
  rotY: [number, number];
  /** rotateX 漂移区间（deg） */
  rotX: [number, number];
  /** 漂移满幅所需帧数：停留期短于此值时按比例缩小幅度，速度恒定在极低水平 */
  fullDriftFrames: number;
  /** 斜向扫光强度（Look.Sheen soft-light） */
  sheenStrength: number;
  sheenFrames: number;
  sheenEvery: number;
  sheenMax: number;
  /** V5.4 运动形态（缺省 yaw） */
  pattern?: LivingPattern;
  /** V5.4 truck 横移 / tilt 升降幅度（px） */
  travel?: number;
  /** V5.4 运动方向（±1，semantic_pass 按段尾出场方向写入；缺省按段落序号交替） */
  dir?: number;
};

export type BridgeCfg = {
  enabled: boolean;
  /** focus 形态的首 / 尾桥接帧数 */
  frames: number;
  /** focus 形态剪点峰值缩放 */
  scale: number;
  /** focus 形态顺势位移（px） */
  shift: number;
  /** focus 形态剪点最大模糊（px） */
  blur: number;
  /** 本段是否做入场桥接（非首段） */
  in?: boolean;
  /** 本段是否做收尾桥接（非尾段） */
  out?: boolean;
  /** V5.4 入场形态 = 本段镜头的入场方向 */
  inStyle?: BridgeStyle;
  /** V5.4 收尾形态 = 下一段镜头的入场方向 */
  outStyle?: BridgeStyle;
  /** V5.4 旋转 / 横向形态的方向（±1，相邻剪点交替） */
  inDir?: number;
  outDir?: number;
  /** V5.4 S 级阅读舱卡片的"顺势出场"帧数（0 = 关闭；卡片按 outStyle 方向离场，接下一镜入场） */
  cardExit?: number;
  /** V5.4 后拉（pull）形态缩小时露出的底色（ParameterizedStage 按主题注入） */
  backdrop?: string;
  /** V5.5 本段镜头自己的运动方向：S 级卡片 / 公式板"正推"接力入场用 */
  entryStyle?: BridgeStyle;
  /** V5.5 正推接力开关（false = 回到 V5.4 的固定上浮入场） */
  handoff?: boolean;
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
    pattern: 'yaw',
    travel: 14,
  },
  bridge: { enabled: true, frames: 6, scale: 1.03, shift: 6, blur: 2.5, in: false, out: false, cardExit: 0 },
};

export const resolveMotion = (m?: MotionInput | null): MotionCfg => ({
  livingStill: { ...MOTION_DEFAULTS.livingStill, ...((m && m.livingStill) || {}) },
  bridge: { ...MOTION_DEFAULTS.bridge, ...((m && m.bridge) || {}) },
});

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
// 漂移用缓入缓出（≈ easeInOutSine）：峰值速度仅为平均值 1.57 倍，比 EASE.smooth 更平稳
const DRIFT_EASE = bezier(0.37, 0, 0.63, 1);
// 出场：中等强度 ease-in，动势在剪点前最后 2 帧达到峰值
const EXIT_EASE = bezier(0.5, 0, 0.75, 0);

export type LivingPose = {
  scale: number;
  rx: number;
  ry: number;
  tx: number;
  ty: number;
  /** 扫光进度 0..1；不在扫光窗口内为 -1 */
  sheen: number;
};

/**
 * 活静帧（Living Still）：卡片落定后的阅读停留期 [settle, end) 内一次性单调慢动作（不往返）。
 * settle 前返回运动起点姿态，供入场动画直接落座到这里，保证无跳变。幅度按停留期长度等比缩放。
 *  yaw   ：微推 + rotateY / rotateX 偏转（默认）
 *  truck ：微推 + 横向平移（dir=-1 向左，接 slide-left 出场）+ 跟随微偏转
 *  pull  ：从 pushTo 缓慢后拉回 1.0 + 半幅偏转（接 pull 出场）
 *  tilt  ：微推 + 俯仰 + 纵向平移（dir=-1 向上，接 rise / slide-up 出场）
 */
export const livingStill = (frame: number, settle: number, end: number, cfg: LivingStillCfg, dir: 1 | -1 = 1): LivingPose => {
  const still: LivingPose = { scale: 1, rx: 0, ry: 0, tx: 0, ty: 0, sheen: -1 };
  if (!cfg.enabled || end <= settle + 1) return still;
  const win = end - settle;
  const k = Math.min(1, win / Math.max(1, cfg.fullDriftFrames));
  const t = clamp01((frame - settle) / win);
  const d = DRIFT_EASE(t);
  const T = (cfg.travel ?? 14) * k;
  const pat: LivingPattern = cfg.pattern || 'yaw';
  let scale = mix(1, cfg.pushTo, t);
  let rx = mix(cfg.rotX[0], cfg.rotX[1], d) * k;
  let ry = dir * mix(cfg.rotY[0], cfg.rotY[1], d) * k;
  let tx = 0;
  let ty = 0;
  if (pat === 'truck') {
    tx = dir * mix(-T, T, d);
    ry = dir * mix(-0.8, 0.8, d) * k;
    rx *= 0.5;
  } else if (pat === 'pull') {
    scale = mix(cfg.pushTo, 1, t);
    ry *= 0.5;
    rx *= 0.5;
  } else if (pat === 'tilt') {
    rx = mix(cfg.rotX[0] * 1.4, cfg.rotX[1] * 1.4, d) * k;
    ry *= 0.35;
    ty = dir * mix(-T * 0.6, T * 0.6, d);
  }
  if (frame < settle) scale = pat === 'pull' ? cfg.pushTo : 1;
  let sheen = -1;
  for (let n = 0; n < Math.max(1, cfg.sheenMax); n++) {
    const s0 = settle + 6 + n * cfg.sheenEvery;
    if (s0 + cfg.sheenFrames > end - 6) break;
    if (frame >= s0 && frame < s0 + cfg.sheenFrames) {
      sheen = EASE.smooth(clamp01((frame - s0) / cfg.sheenFrames));
      break;
    }
  }
  return { scale, rx, ry, tx, ty, sheen };
};

// ───────────────────────── 衔接语法（整帧桥接） ─────────────────────────

type Pose = { tx?: number; ty?: number; s?: number; rot?: number; blur?: number; bright?: number; shrink?: boolean };
type StyleSpec = { outF: number; inF: number; out: Pose; in: Pose };

/** p=1（剪点帧）时的姿态；位移 / 旋转 / 模糊的露底由 coverScale 自动补偿 */
const STYLES: Record<Exclude<BridgeStyle, 'focus'>, StyleSpec> = {
  push: { outF: 8, inF: 6, out: { s: 0.06, blur: 3, bright: 0.08 }, in: { s: 0.045, blur: 2.5 } },
  pull: { outF: 10, inF: 6, out: { s: -0.08, blur: 1.5, shrink: true }, in: { s: 0.035, blur: 2 } },
  'slide-left': { outF: 8, inF: 6, out: { tx: -48, blur: 3 }, in: { tx: 36, blur: 2.5 } },
  'slide-right': { outF: 8, inF: 6, out: { tx: 48, blur: 3 }, in: { tx: -36, blur: 2.5 } },
  'slide-up': { outF: 8, inF: 6, out: { ty: -28, blur: 1.2 }, in: { ty: 22, blur: 1.2 } },
  'slide-down': { outF: 8, inF: 6, out: { ty: 28, blur: 1.2 }, in: { ty: -22, blur: 1.2 } },
  spin: { outF: 9, inF: 6, out: { rot: 2.0, blur: 2 }, in: { rot: -1.5, blur: 1.5 } },
  flash: { outF: 5, inF: 4, out: { s: 0.03, blur: 1, bright: 0.5 }, in: { s: 0.025, bright: 0.4 } },
  rise: { outF: 7, inF: 6, out: { ty: -18, blur: 1.5 }, in: { ty: 14, blur: 1.2 } },
};

const focusSpec = (cfg: BridgeCfg): StyleSpec => ({
  outF: cfg.frames,
  inF: cfg.frames,
  out: { ty: -cfg.shift, s: cfg.scale - 1, blur: cfg.blur },
  in: { ty: cfg.shift, s: cfg.scale - 1, blur: cfg.blur },
});

const specOf = (style: BridgeStyle | undefined, cfg: BridgeCfg): StyleSpec =>
  !style || style === 'focus' ? focusSpec(cfg) : STYLES[style] || focusSpec(cfg);

/** 让位移 / 旋转 / 模糊后的画面仍盖满 1920×1080（不露底、无模糊暗边） */
export const coverScale = (tx: number, ty: number, rotDeg: number, blur: number): number => {
  const th = (Math.abs(rotDeg) * Math.PI) / 180;
  const rotNeed = Math.cos(th) + (16 / 9) * Math.sin(th);
  return Math.max(1 + (Math.abs(tx) + 3 * blur) / 960, 1 + (Math.abs(ty) + 3 * blur) / 540, rotNeed + (3 * blur) / 540);
};

const poseStyle = (pose: Pose, p: number, dir: number): React.CSSProperties => {
  const tx = (pose.tx || 0) * p;
  const ty = (pose.ty || 0) * p;
  const rot = (pose.rot || 0) * p * (dir || 1);
  const blur = (pose.blur || 0) * p;
  const bright = 1 + (pose.bright || 0) * p;
  let sc = 1 + (pose.s || 0) * p;
  if (!pose.shrink) sc = Math.max(sc, coverScale(tx, ty, rot, blur) + 0.002 * p);
  const filters = [blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '', bright > 1.001 ? `brightness(${bright.toFixed(3)})` : '']
    .filter(Boolean)
    .join(' ');
  return {
    transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`,
    transformOrigin: '50% 50%',
    filter: filters || undefined,
    ...(pose.shrink && p > 0.001
      ? { borderRadius: 28 * p, overflow: 'hidden', boxShadow: `0 ${(30 * p).toFixed(1)}px ${(80 * p).toFixed(1)}px rgba(0,0,0,${(0.45 * p).toFixed(3)})` }
      : {}),
  };
};

/**
 * 外壳级顺势运动衔接（Motion Bridge）：包住整段画面（含阅读舱），只在段首 / 段尾若干帧内生效。
 * - 收尾（非尾段）：按【下一段入场方向】outStyle 出场（推近 / 后拉缩小 / 横移 / 旋转 / 闪白 / 上升）；
 * - 入场（非首段）：按【本段入场方向】inStyle 从同方向接住、收焦落定 —— 剪点两侧运动方向连续，转场随下一镜变化。
 * 不改任何时长：每段切片帧数与 SRT 网格完全一致，剪映主轨照旧硬拼，音画 0 漂移。渲染树结构恒定。
 */
export const MotionBridge: React.FC<{ cfg: BridgeCfg; children: React.ReactNode }> = ({ cfg, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  let style: React.CSSProperties = {};
  let backdrop: string | undefined;
  if (cfg.enabled && (cfg.in || cfg.out)) {
    const so = specOf(cfg.outStyle, cfg);
    const si = specOf(cfg.inStyle, cfg);
    const Fo = Math.max(2, Math.min(Math.round(so.outF), Math.floor(D / 4)));
    const Fi = Math.max(2, Math.min(Math.round(si.inF), Math.floor(D / 4)));
    const pin = cfg.in && frame < Fi ? 1 - ramp(frame, 0, Fi, EASE.out) : 0;
    const pout = cfg.out && frame > D - 1 - Fo ? ramp(frame, D - 1 - Fo, Fo, EXIT_EASE) : 0;
    if (pout > 0.0005 && pout >= pin) {
      style = poseStyle(so.out, pout, cfg.outDir ?? 1);
      if (so.out.shrink) backdrop = cfg.backdrop || '#000';
    } else if (pin > 0.0005) {
      style = poseStyle(si.in, pin, cfg.inDir ?? 1);
    }
  }
  return (
    <AbsoluteFill style={backdrop ? { background: backdrop } : undefined}>
      <AbsoluteFill style={style}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────── S 级卡片顺势出场 ─────────────────────────

export type CardExitPose = { tx: number; ty: number; s: number; ry: number; opacity: number; bright: number };

/**
 * 阅读舱 / 逐个点名卡在段尾 cardExit 帧内，按下一镜入场方向离场：卡片本身成为下一镜入场动作的"前半拍"。
 * 返回相对姿态（叠加在活静帧之上）；cardExit=0 或不在窗口内时为恒等。
 */
export const cardExit = (frame: number, D: number, cfg: BridgeCfg): CardExitPose => {
  const id: CardExitPose = { tx: 0, ty: 0, s: 1, ry: 0, opacity: 1, bright: 1 };
  const F = Math.round(cfg.cardExit || 0);
  if (!cfg.enabled || !cfg.out || F < 4 || frame < D - F) return id;
  const e = EXIT_EASE(clamp01((frame - (D - F)) / F));
  const dir = cfg.outDir ?? 1;
  switch (cfg.outStyle) {
    case 'push':
      return { ...id, s: 1 + 0.14 * e, opacity: 1 - 0.2 * e };
    case 'pull':
      return { ...id, s: 1 - 0.16 * e, ty: 18 * e };
    case 'slide-left':
      return { ...id, tx: -150 * e };
    case 'slide-right':
      return { ...id, tx: 150 * e };
    case 'slide-up':
      return { ...id, ty: -90 * e };
    case 'slide-down':
      return { ...id, ty: 90 * e };
    case 'spin':
      return { ...id, ry: 16 * e * dir, tx: -40 * e * dir };
    case 'flash':
      return { ...id, s: 1 + 0.04 * e, bright: 1 + 0.45 * e };
    case 'rise':
      return { ...id, ty: -60 * e, opacity: 1 - 0.15 * e };
    default:
      return { ...id, s: 1 + 0.05 * e };
  }
};


// ───────────────────────── V5.5 正推接力（S 级卡片 / 公式板入场） ─────────────────────────
// 重点卡不再"凭空弹出"：底层动效沿【自己的运动方向】继续走（推近 / 横移 / 旋转…）并虚化退后，
// 卡片带着同一方向的动量飞入落座 —— 视觉上是上一个动作把重点"推"到观众面前。

export type HandoffCardPose = { tx: number; ty: number; s: number; rx0: number; ry: number; blur: number; bright: number };

/** t = 卡片入场进度 0→1（已缓动）。返回卡片相对姿态；rx0 为入场起始俯仰角（落座后交给活静帧） */
export const handoffCard = (style: BridgeStyle | undefined, t: number, dir: number = 1): HandoffCardPose => {
  const u = 1 - clamp01(t);
  const mb = 6 * u * u; // 运动模糊：只在入场前段
  switch (style) {
    case 'push':
      return { tx: 0, ty: 20 * u, s: mix(0.56, 1, 1 - u), rx0: 4, ry: 0, blur: mb, bright: 1 };
    case 'pull':
      return { tx: 0, ty: -16 * u, s: mix(1.22, 1, 1 - u), rx0: 3, ry: 0, blur: mb, bright: 1 };
    case 'slide-left':
      return { tx: 280 * u, ty: 0, s: mix(0.92, 1, 1 - u), rx0: 2, ry: 9 * u, blur: mb, bright: 1 };
    case 'slide-right':
      return { tx: -280 * u, ty: 0, s: mix(0.92, 1, 1 - u), rx0: 2, ry: -9 * u, blur: mb, bright: 1 };
    case 'slide-up':
      return { tx: 0, ty: 170 * u, s: mix(0.94, 1, 1 - u), rx0: 9, ry: 0, blur: mb * 0.6, bright: 1 };
    case 'slide-down':
      return { tx: 0, ty: -170 * u, s: mix(0.94, 1, 1 - u), rx0: -6, ry: 0, blur: mb * 0.6, bright: 1 };
    case 'spin':
      return { tx: -60 * u * dir, ty: 0, s: mix(0.9, 1, 1 - u), rx0: 3, ry: -40 * u * dir, blur: mb * 0.7, bright: 1 };
    case 'flash':
      return { tx: 0, ty: 0, s: mix(0.95, 1, 1 - u), rx0: 2, ry: 0, blur: 0, bright: 1 + 0.75 * u };
    case 'rise':
      return { tx: 0, ty: 96 * u, s: mix(0.92, 1, 1 - u), rx0: 10, ry: 0, blur: mb * 0.5, bright: 1 };
    default:
      // focus / 未开启：与 V5.4 完全一致（上浮 54px + 俯仰 9° + 0.9→1）
      return { tx: 0, ty: 54 * u, s: mix(0.9, 1, 1 - u), rx0: 9, ry: 0, blur: 0, bright: 1 };
  }
};

/**
 * 底层动效在接力期间沿同一方向继续运动（p = 焦点转移进度 0→1）。返回 CSS transform 片段（不含 blur / brightness）。
 * 自动按 coverScale 补偿，位移 / 旋转后不露底。
 */
export const handoffBg = (style: BridgeStyle | undefined, p: number, dir: number = 1): string => {
  const q = clamp01(p);
  let tx = 0;
  let ty = 0;
  let rot = 0;
  let sc = mix(1, 1.06, q);
  switch (style) {
    case 'push':
      sc = mix(1, 1.18, q);
      break;
    case 'pull':
      sc = mix(1.02, 1.0, q);
      break;
    case 'slide-left':
      tx = -110 * q;
      break;
    case 'slide-right':
      tx = 110 * q;
      break;
    case 'slide-up':
      ty = -70 * q;
      break;
    case 'slide-down':
      ty = 70 * q;
      break;
    case 'spin':
      rot = 2.4 * q * dir;
      break;
    case 'rise':
      ty = -44 * q;
      break;
    default:
      break;
  }
  const blurPx = 16 * q; // 与阅读舱景深虚化一致
  sc = Math.max(sc, coverScale(tx, ty, rot, blurPx * 0.25));
  return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
};

// ═════════════════════════ V7 全片接力（Next-Up Ghost / Pickup，默认关闭） ═════════════════════════
// 设计见 docs/V7_全片接力_设计方案.md。下一段的主视觉（图或短标题）在本段结尾提前以小/虚/斜的「幽灵预告」
// 出现在屏幕固定角落（避开左下字幕安全区 y>880 与右上台标），下一段开场时若自己正是被预告的那个内容，
// 入场起点锚定到这个固定角落矩形，而不是屏幕外/居中——即 pickupPose()。方向性 handoffCard() 不变、不冲突，
// 这是另一种"起点"，两者不会同时作用于同一张卡（由调用方决定用哪个）。
export interface GhostCfg {
  enabled: boolean;
  /** 本段结束前多少帧开始淡入预告 */
  leadFrames: number;
  x: number;
  y: number;
  w: number;
  h: number;
  blur: number;
  opacity: number;
  /** 固定倾角（deg），非随机 */
  tilt: number;
}

export const GHOST_DEFAULT: GhostCfg = {
  enabled: false,
  leadFrames: 36,
  x: 1668,
  y: 690,
  w: 220,
  h: 130,
  blur: 7,
  opacity: 0.55,
  tilt: -4,
};

export interface GhostRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * 接棒姿态：enter∈[0,1] 时，返回让目标矩形（target）在屏幕上从 ghost 矩形平滑放大归位到 target 矩形
 * 所需的 translate + scale（叠加在目标矩形自身 transformOrigin 为 anchor 的变换上）。
 * s0 用 w/h 两个方向里更小的比例，保持长宽比不走形，溢出部分由调用方 overflow:hidden 裁掉。
 */
export const pickupPose = (
  enter: number,
  ghost: GhostRect,
  target: GhostRect,
  anchor: { ax: number; ay: number } = { ax: 0.5, ay: 0.5 }
): { tx: number; ty: number; s: number } => {
  const originX = target.x + target.w * anchor.ax;
  const originY = target.y + target.h * anchor.ay;
  const ghostCx = ghost.x + ghost.w / 2;
  const ghostCy = ghost.y + ghost.h / 2;
  const s0 = Math.min(ghost.w / target.w, ghost.h / target.h);
  const tx0 = ghostCx - originX;
  const ty0 = ghostCy - originY;
  const t = Math.max(0, Math.min(1, enter));
  return { tx: mix(tx0, 0, t), ty: mix(ty0, 0, t), s: mix(s0, 1, t) };
};
