// V5.2 · S 级「逐个点名」阅读舱 RollCall Bay  (studio/src/components/RollCallBay.tsx)
// ─────────────────────────────────────────────────────────────────────────────
// 用于一段口播里依次点名多个实体（船公司 / 个股 / 术语）：
//   ① 登场：原版动效照常播放到 bayStartFrame（帧数 / 缓动一帧不改）；
//   ② 焦点转移：动效继续运动但景深虚化退后（与 ReadingBay 同一套），不切走、不定格；
//   ③ 点名：每个实体在【被说出的那一帧】（semantic_pass 按逐字时间轴计算）以画报式整版大图落座到舞台中央；
//   ④ 累计清单：下一个实体登场时，上一张卡缩小归位到左侧清单栏，形成"已讲过"的列表，观众不丢上下文。
// 配色全部来自动态 look（8 套主题深浅通用），无写死黑底 / 白字；缓动全部来自 _fixtures/Polish。
// 安全区：底部 y>880 留给剪映字幕轨；右上留给台标。确定性渲染，无随机。
// V6 WorldStage（试点，默认关闭）：worldStage.enabled=true 时，除第一张卡外的实体从本段一开始就以小/虚/斜的「中层 PRE」形态常驻画面
// （不再在 frame<c.f 时 return null），临近被点名时刻提前从 PRE 矩形向 STAGE' 矩形插值靠近（复用 lerpRect），到点名帧
// 无缝接上大卡逐字节行为；worldStage 缺省/未传时，PRE 分支不触发，仅影响新引入的「画报式整版图」视觉（见下）。
// V6.1 画报式整版图（这次按用户反馈追加，不受 worldStage 开关控制——这是对 S 级点名卡视觉质感本身的修正）：
//   原版「白底面板 + 居中 contain 小图 + 大片空白」被反馈"看起来很 low"，且素材比例不统一（16:9/4:3混杂）时更明显。
//   改为 HeroFrame：①同一张图先用 cover 铺满 + 模糊+加深做背景（任何比例都整版铺满，不露边、不露白），
//   ②主图在上层：实拍照片用 cover 整版铺满（画报感），纯 Logo（文件名含"logo"）改为 contain 居中但不再铺大片白底——
//   因为背景已经是该图自身颜色的朦胧铺色（品牌色自然带出，零额外计算）；③若实体同时有 Logo + 实拍，Logo 降级为
//   右上角一枚小标牌（不再占半幅画面的空白面板）；④底部统一渐变暗角承托文字（取代原来另起一条纯色名条），
//   文案颜色改用与底色无关的恒定浅色 CAPTION_INK，任何图片背景下都保证可读。DOCK 清单缩略图同步改为 cover 铺满。
// V6.1 顺带修复一个由 WorldStage PRE 分支引入的真实 bug：原来「下一张从 PRE 提前靠近舞台」与「上一张开始归位清单」
// 两个时间点不同步（前者提前、后者仍按旧的 next.f 才开始），导致过渡期两张卡同时半透明叠在舞台矩形上、文字互相串色。
// 现在 worldStage.enabled=true 时，上一张的归位起点与下一张的提前靠近起点改为同一个 arriveStart()，严格同步；
// worldStage.enabled=false（生产默认）时 arriveStart()/dock 的计算结果与改动前逐帧一致，不受此次修复影响。
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look, Sheen } from '../_fixtures/Look';
import { BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, handoffCard, livingStill, pickupPose } from './ShotHoldShell';
import { CJK_STACK, resolveMediaSrc } from './ReadingBay';

export interface RollCallCard {
  /** 相对本段起点的登场帧（已对齐口播点名时刻） */
  f: number;
  name: string;
  label?: string;
  /** 1~2 张：单图实体 / 标志 + 实拍成对（建议 Logo 在前、实拍在后，与 entity_bind.py 现有顺序一致） */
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

// V6 WorldStage（试点）：中层「预摆」槏位（右侧，与左侧 DOCK 对称），STAGE' 比现有 STAGE 窄 240px 让出空间
const PRE_X = 1628;
const PRE_Y = 150;
const PRE_W = 220;
const PRE_H = 130;
const PRE_GAP = 14;

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  w: mix(a.w, b.w, t),
  h: mix(a.h, b.h, t),
});

const STAGE_WORLD: Rect = { x: 420, y: 150, w: 1188, h: 690 };

/** V6 WorldStage（试点）配置：缺省 enabled=false，与 V5.2~V5.5 行为逐字节一致 */
export interface WorldStageCfg {
  enabled: boolean;
  /** 临近点名时刻，最多提前多少帧开始从 PRE 向 STAGE' 插值（实际取值不超过与上一位点名间隔的一半，避免抢档位） */
  leadFrames: number;
  /** PRE 槏位上限（超过的实体退化为 V5.2 原行为：到点才出现） */
  preMax: number;
  blur: number;
  opacity: number;
  /** 槏位倾角（deg，按槏位序号交替正负，非随机） */
  tilt: number;
  saturate: number;
}

const WORLD_STAGE_DEFAULT: WorldStageCfg = {
  enabled: false,
  leadFrames: 22,
  preMax: 4,
  blur: 7,
  opacity: 0.52,
  tilt: 4,
  saturate: 0.82,
};

// V6.1 画报式整版图 ---------------------------------------------------------
/** 恒定浅色文案色：盖在任意图片背景上都保证可读，不随主题深浅切换（主题色只用在标签胶囊 / 发丝线等非文字处） */
const CAPTION_INK = '#F6F4EE';
const CAPTION_INK2 = 'rgba(246,244,238,0.78)';

// V8.1：导出给 SpotlightGalleryBay / WalkThroughBay 复用（同一套实体图文渲染语言，零逻辑变化）
export const isLogoUrl = (u: string): boolean => /logo/i.test(u);

/** 1 张＝该图即正片；2 张＝取非 Logo 的一张做正片、Logo 降级为角标；两张都是 Logo（罕见）则取第一张做正片、不出角标 */
export const pickHero = (images: string[]): { main: string; badge?: string } => {
  const photo = images.find((u) => !isLogoUrl(u));
  const logo = images.find((u) => isLogoUrl(u));
  if (photo) return { main: photo, badge: logo };
  return { main: images[0] };
};

/**
 * 画报式整版图：cover 铺满模糊加深底（吸收该图自身颜色、消解任意宽高比差异，不露白边）
 * + 正片（实拍 cover 整版 / 纯 Logo contain 居中）+ 底部暗角渐变（承托文字）+ 右上角可选 Logo 标牌。
 */
export const HeroFrame: React.FC<{ look: Look; images: string[]; radius: number; captionH: number }> = ({ look, images, radius, captionH }) => {
  const { main, badge } = pickHero(images);
  const mainSrc = resolveMediaSrc(main);
  const mainIsLogo = isLogoUrl(main);
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: radius, overflow: 'hidden', background: look.surface2 }}>
      {/* 背景：同一张图 cover 铺满 + 模糊加深，任意比例都不露白边，天然带出该图自身主色 */}
      <Img
        src={mainSrc}
        style={{
          position: 'absolute',
          left: -28,
          top: -28,
          width: 'calc(100% + 56px)',
          height: 'calc(100% + 56px)',
          objectFit: 'cover',
          filter: 'blur(36px) saturate(1.3) brightness(0.72)',
          opacity: 0.92,
        }}
      />
      {/* 正片 */}
      {mainIsLogo ? (
        <Img src={mainSrc} style={{ position: 'absolute', inset: '15%', width: '70%', height: '70%', objectFit: 'contain' }} />
      ) : (
        // V8.5 红线修复：舞台 2.07:1 vs 典型 16:9 K 线图实测会裁掉约 14%（上下各 ~7%），刚好吃掉右上角
        // 代码/角标；背景已有同图模糊铺底（上方 <Img> 的 blur(36px)），contain 留白不会露白边，零裁切
        <Img src={mainSrc} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
      )}
      {/* 底部暗角渐变：承托文字，任意底图都保证可读 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: captionH,
          background: 'linear-gradient(to top, rgba(8,10,14,0.86) 0%, rgba(8,10,14,0.42) 55%, rgba(8,10,14,0) 100%)',
        }}
      />
      {badge ? (
        <div
          style={{
            position: 'absolute',
            right: 16,
            top: 16,
            width: 64,
            height: 64,
            borderRadius: 12,
            background: '#ffffff',
            boxShadow: softShadow(14, { color: look.shadow }),
            overflow: 'hidden',
          }}
        >
          <Img src={resolveMediaSrc(badge)} style={{ position: 'absolute', inset: '14%', width: '72%', height: '72%', objectFit: 'contain' }} />
        </div>
      ) : null}
    </div>
  );
};

/** 清单栏 / 候场槏位用的缩略版：同一套「cover 铺满消解比例差异」逻辑，略去模糊底（尺寸太小看不出，省一次 filter 合成） */
export const MiniHero: React.FC<{ src: string; radius: number }> = ({ src, radius }) => {
  const logo = isLogoUrl(src);
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: radius, overflow: 'hidden', background: '#ffffff' }}>
      <Img
        src={src}
        style={
          logo
            ? { position: 'absolute', inset: '10%', width: '80%', height: '80%', objectFit: 'contain' }
            : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }
        }
      />
    </div>
  );
};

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
  /** V6 WorldStage（试点，缺省关闭） */
  worldStage?: WorldStageCfg;
  /** V8：本段是否正是上一段"幽灵预告"的对象——与 ReadingBay 完全同一套接口，与 worldStage 互不干扰 */
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

// V5.3：第一张卡登场前最多只留这么多帧给"焦点转移"，其余时间让底层动效继续表演（避免空舞台）
const LEAD_IN = 14;

// V8.5 平滑可读窗口（防"抢跑/闪烁"）：给每张点名卡设一个保底的"完全成形后静止可读"帧数；落座动画本身
// 在间距紧时收敛到舒适值，绝不压成 4 帧以下的闪切。三者配合：间距=32 帧时 ENTER_COMFORT(10) +
// MIN_HOLD(14) + 下一张 arriveLead(8=ENTER_FLOOR) 正好吃满，不倒扣、不重叠。
const MIN_HOLD = 14;
const ENTER_FLOOR = 8;
const ENTER_COMFORT = 10;

export const RollCallBay: React.FC<RollCallBayProps> = ({ look, start, title, label, cards, living, dir = 1, bridge, worldStage, pickup, ghostCfg, children }) => {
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
  // V6 WorldStage（试点）：ws.enabled=false 时 stageRect 与现有 STAGE 完全相同
  const ws: WorldStageCfg = { ...WORLD_STAGE_DEFAULT, ...(worldStage || {}) };
  const stageRect: Rect = ws.enabled ? STAGE_WORLD : STAGE;
  // V8：本 Bay 第一张卡若正是上一段"幽灵预告"的对象，用固定角落矩形作为入场起点——与 ReadingBay 同一套
  // pickupPose() 机制，只是落点换成了 RollCallBay 自己的 stageRect；跟 worldStage 互不干扰，可同时开关
  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupEligible = Boolean(pickup) && gcfg.enabled;

  /** V8.5：本张卡（没有拿到 PRE 候场时）自己的落座时长——由"到下一张卡的间距 - 保底可读时长"这笔预算
   * 决定的舒适值，绝不低于 ENTER_FLOOR（避免闪切）、不高于 ENTER_COMFORT（避免白白占用可读窗口）。
   * 拿到 PRE 候场的卡在 frame<c.f 时已经提前成形，落座成本为 0，不占用任何后续窗口。
   * 最后一张卡没有"下一张"挤压它，沿用原版 20 帧（反正不会被挤压计算用到）。 */
  const enterDuration = (i: number): number => {
    if (preEligibleAt(i)) return 0;
    const next = list[i + 1];
    if (!next) return 20;
    const gap = next.f - list[i].f;
    const budget = Math.max(0, gap - MIN_HOLD);
    return Math.max(ENTER_FLOOR, Math.min(ENTER_COMFORT, budget));
  };

  // V6.1：下一张「提前靠近」与上一张「开始归位」必须用同一个起点/时长，否则舞台矩形上会同时叠两张卡（发现于本轮静帧复查）
  // V8.5 修正：不能无条件倒扣"间距的一半"——那会吃掉上一张卡自己的落座成本和它的保底可读时长（真实渲染
  // 复核发现，超声电子在 clip_27 只剩 1 帧可读）。改为"间距 - 上一张卡的落座成本 - 保底可读时长"，
  // 没有余量就是 0（等 next.f 到了才同步归位，不再提前半路抢跑）。
  const arriveLead = (i: number): number => {
    if (i <= 0 || i >= list.length) return 16;
    const prevF = list[i - 1].f;
    const curF = list[i].f;
    const gap = curF - prevF;
    const prevCost = enterDuration(i - 1);
    return Math.max(0, Math.min(ws.leadFrames, gap - prevCost - MIN_HOLD));
  };
  const arriveStart = (i: number): number => (i >= 0 && i < list.length ? list[i].f - arriveLead(i) : durationInFrames);
  /** V8.5：除槏位条件外，额外要求 arriveLead(i) >= 4——间距被挤到极限、lead 趋近 0 时，PRE→STAGE
   * 过渡会近似"1 帧瞬移"（看起来像没有候场动画，候场矩形在原地凭空变成大图）；这种情况下让这张卡
   * 退回"没有 PRE"的路径，改用 enterDuration(i) 自己完整跑一遍落座动画，反而更平滑。 */
  const preEligibleAt = (i: number): boolean =>
    ws.enabled && i > 0 && i - 1 < ws.preMax && arriveLead(i) >= 4;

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
            const preEligible = preEligibleAt(i);
            if (frame < c.f) {
              // V6 WorldStage（试点）：第一张卡沿用正推接力（不在此分支）；关闭时 / 超出 PRE 槏位上限时，
              // 与 V5.2 原行为完全一致——到点才出现，不提前渲染任何东西。preEligible 还包含 V8.5 的
              // arriveLead>=4 门禁，lead 太小时宁可不进 PRE，交给下面的落座动画完整跑一遍。
              if (!preEligible) return null;
              const slot = (i - 1) % ws.preMax;
              const preRect: Rect = { x: PRE_X, y: PRE_Y + slot * (PRE_H + PRE_GAP), w: PRE_W, h: PRE_H };
              const lead = arriveLead(i);
              const transStart = arriveStart(i);
              const t = frame < transStart ? 0 : ramp(frame, transStart, lead, EASE.snappy);
              const prect = lerpRect(preRect, stageRect, t);
              const tiltSign = slot % 2 === 0 ? 1 : -1;
              const tilt = tiltSign * ws.tilt * (1 - t);
              const blur = mix(ws.blur, 0, t);
              const op = mix(ws.opacity, 1, t);
              const sat = mix(ws.saturate, 1, t);
              const nameFs = Math.round(mix(17, 44, t));
              const capH = mix(34, 128, t);
              const main = c.images[0] ? resolveMediaSrc(c.images[0]) : undefined;
              return (
                <div
                  key={`pre-${i}-${c.name}`}
                  style={{
                    position: 'absolute',
                    left: prect.x,
                    top: prect.y,
                    width: prect.w,
                    height: prect.h,
                    opacity: op,
                    filter: `blur(${blur.toFixed(2)}px) saturate(${sat.toFixed(3)})`,
                    transform: `rotate(${tilt.toFixed(2)}deg)`,
                    transformOrigin: '50% 50%',
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      borderRadius: mix(14, 26, t),
                      overflow: 'hidden',
                      boxShadow: softShadow(mix(8, 40, t), { color: look.shadow }),
                    }}
                  >
                    {main ? <HeroFrame look={look} images={c.images} radius={0} captionH={capH} /> : null}
                    <div
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 14,
                        bottom: 10,
                        color: CAPTION_INK,
                        fontSize: nameFs,
                        fontWeight: 750,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'clip',
                        textShadow: '0 1px 6px rgba(0,0,0,0.5)',
                      }}
                    >
                      {c.name}
                    </div>
                  </div>
                </div>
              );
            }
            const next = list[i + 1];
            // V6.2 修复：WorldStage 开启时，i>0 且槏位在 ws.preMax 内的卡在 frame<c.f 分支已经把
            // t 推到 ≈1（上方 PRE 分支：lerpRect→stageRect、opacity→1、tilt→0），主分支接管瞬间
            // 绝不能让 enter/fadeIn 归零重新从 0 起跑——否则会出现"淡出到 0、再重新放大上浮 56px
            // 飞入一次"的二次登场假动作（即"第2只股票提前飞出→突然消失→又飞出来一次"）。
            // 这类卡直接继承 PRE 已跑满的终态（enter=fadeIn=1）；i===0 或未进 PRE 槏位的卡照旧从 0 起跑，
            // V8.5：没拿到 PRE 的卡改用 enterDuration(i) 收敛后的舒适时长，不再硬编码 20 帧。
            const hadPre = preEligible;
            const enter = hadPre ? 1 : ramp(frame, c.f, enterDuration(i), EASE.snappy);
            const fadeIn = hadPre ? 1 : ramp(frame, c.f, 8, EASE.out);
            // V6.1：enabled 时，出场（本张归位清单）与下一张提前靠近用同一个起点/时长，严格同步；disabled 时逐帧沿用原值
            const dockStartFrame = next ? (ws.enabled ? arriveStart(i + 1) : next.f) : 0;
            const dockDur = next ? (ws.enabled ? arriveLead(i + 1) : 16) : 1;
            const dock = next ? ramp(frame, dockStartFrame, dockDur, EASE.smooth) : 0;
            const slot = i - scrollRows;
            const dockRect: Rect = { x: DOCK_X, y: DOCK_Y + Math.max(0, slot) * (DOCK_H + DOCK_GAP), w: DOCK_W, h: DOCK_H };
            const dockOut = slot < 0 && dock > 0.5 ? 1 : 0;
            const r = lerpRect(stageRect, dockRect, dock);
            // V8：第一张卡若是被上一段预告过的对象，入场起点改为固定角落矩形（忽略方向性）；
            // 否则沿用 V5.5 正推接力姿态；再否则原逐张落座（上浮 56px）
            const pp = i === 0 && pickupEligible
              ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, stageRect, { ax: 0.5, ay: 0.6 })
              : null;
            const hc = i === 0 && hstyle ? handoffCard(hstyle, enter, dir) : null;
            const ty = (pp ? pp.ty : hc ? hc.ty : mix(56, 0, enter)) * (1 - dock);
            // V5.3 活静帧：在台期 [落定, 下一张登场) 线性微推 + 低频 3D 漂移；归位清单时平滑回到正姿态
            // 最后一张卡的漂移方向 = 段尾出场方向（顺势），之前的卡交替
            const cdir = ((list.length - 1 - i) % 2 === 0 ? dir : -dir) as 1 | -1;
            const pose = livingStill(frame, c.f + 20, next ? next.f : durationInFrames, lcfg, cdir);
            const tilt = mix(pp ? 0 : hc ? hc.rx0 : 8, pose.rx, enter) * (1 - dock);
            const live = !next; // 在台大卡（最后一张）才吃段尾出场
            const yaw = (pose.ry * enter + (pp ? 0 : hc ? hc.ry : 0)) * (1 - dock) + (live ? ex.ry : 0);
            const sc = (pp ? pp.s : hc ? hc.s : mix(0.92, 1, enter)) * (live ? ex.s : 1);
            const breathe = mix(pose.scale, 1, dock);
            const drift = 1 - dock;
            const exTx = (pose.tx * enter + (pp ? pp.tx : hc ? hc.tx : 0)) * drift + (live ? ex.tx : 0);
            const exTy = (pose.ty * enter) * drift + (live ? ex.ty : 0);
            const big = 1 - dock;
            const radius = mix(26, 16, dock);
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
                  {/* V6.1 大卡布局：画报式整版图（同一帧内自带底部暗角 + 可选 Logo 角标），文案叠在暗角之上 */}
                  <div style={{ position: 'absolute', inset: 0, opacity: big, display: big > 0.02 ? 'block' : 'none' }}>
                    <div style={{ position: 'absolute', left: 14, right: 14, top: 14, bottom: 14 }}>
                      <HeroFrame look={look} images={c.images} radius={18} captionH={NAME_H + 44} />
                    </div>
                    {/* 序号徽标：浮在整版图左上角，不再占据单独一条底栏 */}
                    <div
                      style={{
                        position: 'absolute',
                        left: 30,
                        top: 30,
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        background: look.accent,
                        color: look.onAccent,
                        fontSize: 24,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontVariantNumeric: 'tabular-nums',
                        boxShadow: softShadow(14, { color: look.shadow }),
                      }}
                    >
                      {i + 1}
                    </div>
                    {/* 文案：叠在整版图底部暗角之上，恒定浅色，任意底图都可读 */}
                    <div
                      style={{
                        position: 'absolute',
                        left: 32,
                        right: 32,
                        bottom: 32,
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: 18,
                      }}
                    >
                      <div style={{ color: CAPTION_INK, fontSize: 52, fontWeight: 800, whiteSpace: 'nowrap', letterSpacing: '-0.01em', textShadow: '0 2px 10px rgba(0,0,0,0.45)' }}>
                        {c.name}
                      </div>
                      {c.label ? (
                        <div style={{ color: CAPTION_INK2, fontSize: 28, fontWeight: 650, whiteSpace: 'nowrap', textShadow: '0 1px 8px rgba(0,0,0,0.45)' }}>
                          {c.label}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {/* V5.3 极淡斜向扫光（仅在台大卡） */}
                  {pose.sheen >= 0 && dock < 0.02 ? <Sheen progress={pose.sheen} strength={lcfg.sheenStrength} width={0.18} angle={22} /> : null}
                  {/* 清单栏布局：缩略图（画报同款 cover 铺满）+ 序号名称 */}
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
                    <div style={{ width: 112, height: DOCK_H - 20, position: 'relative', flexShrink: 0 }}>
                      <MiniHero src={resolveMediaSrc(pickHero(c.images).main)} radius={10} />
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
