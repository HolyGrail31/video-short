// V5.5.1 · 公式推演板 FormulaBoard  (studio/src/components/FormulaBoard.tsx)
// ─────────────────────────────────────────────────────────────────────────────
// 用于口播里讲公式 / 算账的段落（货代体积重、量化因子公式……）：
//   ① 登场：原版动效照常播放到 bayStartFrame，随后沿自己的运动方向继续并虚化退后（正推接力，与阅读舱一致）；
//   ② 深色推演板悬浮落座（任何主题下都是深底 + 粉笔白，高对比）；有主图时主图作为板内暗化背景；
//   ③ 每一行公式在【口播说到这一步的那一帧】开始逐字书写（墨迹显现 + 笔尖跟随），字形端正不倾斜；
//      运算符用强调色并留足间距；最后一行结果用强调色 + 一条完整的直线下划线；
//   ④ 推演过程留在板上（一行一行累积），整块居中、按板宽自动放大字号，手机端看得清。
// 字体（全部本地，无网络）：数字 / 字母 / 运算符 = studio/public/fonts/inter.woff2（端正、等宽数字）；
//   中文 = props.fontUrl（semantic_pass 检测到 studio/public/fonts/formula.* 时注入，如霞鹜文楷 / 思源黑体），
//   未放置时回落 Windows 系统「微软雅黑」。delayRender 保证字体加载完成才出帧。
// 确定性渲染：无 Math.random / Date；全部是 frame 的纯函数。
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Grain, mix, ramp, softShadow } from '../_fixtures/Polish';
import { alpha, Look, Sheen } from '../_fixtures/Look';
import { CJK_STACK } from './ReadingBay';
import { BridgeCfg, GhostCfg, GHOST_DEFAULT, LivingStillCfg, MOTION_DEFAULTS, cardExit, handoffBg, handoffCard, livingStill, pickupPose } from './ShotHoldShell';

export interface FormulaLine {
  /** 相对本段起点的开始书写帧（semantic_pass 按口播时间计算） */
  f: number;
  text: string;
  /** 结果行：强调色 + 直线下划线 */
  result?: boolean;
}

const NUM_FAMILY = 'ShotcraftFormulaNum';
const CJK_FAMILY = 'ShotcraftFormulaCJK';
const fontPromises = new Map<string, Promise<void>>();

const loadFace = (family: string, url: string): Promise<void> => {
  const key = `${family}|${url}`;
  let p = fontPromises.get(key);
  if (!p) {
    const fmt = /\.woff2$/i.test(url) ? 'woff2' : /\.woff$/i.test(url) ? 'woff' : /\.otf$/i.test(url) ? 'opentype' : 'truetype';
    const ff = new FontFace(family, `url(${url}) format('${fmt}')`);
    p = ff
      .load()
      .then((loaded) => {
        document.fonts.add(loaded);
      })
      .catch(() => undefined); // 加载失败回落系统字体，不阻断渲染
    fontPromises.set(key, p);
  }
  return p;
};

const resolveFontUrl = (u: string) => (/^(https?:|data:)/.test(u) ? u : staticFile(u.replace(/^\/+/, '')));

const useFormulaFonts = (cjkUrl?: string) => {
  const [handle] = useState(() => delayRender('FormulaBoard: load fonts'));
  useEffect(() => {
    if (typeof FontFace === 'undefined' || typeof document === 'undefined') {
      continueRender(handle);
      return;
    }
    const jobs = [loadFace(NUM_FAMILY, staticFile('fonts/inter.woff2'))];
    if (cjkUrl) jobs.push(loadFace(CJK_FAMILY, resolveFontUrl(cjkUrl)));
    Promise.all(jobs).then(() => continueRender(handle));
  }, [handle, cjkUrl]);
};

// 运算符：两侧空格交给固定间距处理；连字符 - 不算运算符（PVG-LAX）；x / * 统一为 ×
const OPS = new Set(['=', '×', '÷', '+', '−', '>', '<', '≥', '≤', '≈', '→']);
const normalize = (t: string) =>
  t
    .replace(/(\d)\s*[xX*]\s*(\d)/g, '$1×$2')
    .replace(/\s*([=×÷+−><≥≤≈→])\s*/g, '$1')
    .trim();
const isCjk = (ch: string) => /[\u3000-\u9fff\uff00-\uffef]/.test(ch);

const BOARD_W = 1360;
const BOARD_H = 660;
const BOARD_TOP = 150;
const BOARD_LEFT = (1920 - BOARD_W) / 2;
const PAD_X = 96;
const MAX_LINES = 5;
const FRAMES_PER_CHAR = 2;
const OP_GAP = 0.32; // 运算符两侧间距（em）
const TRACK = 0.04; // 字距（em）

/** 估算一行的排版宽度（em）：中文 1、数字 / 字母 0.62、运算符 0.7 + 两侧间距 */
const lineEm = (t: string) =>
  Array.from(t).reduce((w, ch) => w + (OPS.has(ch) ? 0.7 + 2 * OP_GAP : isCjk(ch) ? 1 : ch === ' ' ? 0.3 : 0.62) + TRACK, 0);

// 书写笔尖（粉笔 / 铅笔头），尖端在 (0,0)；固定 -35° 握笔角，不随帧抖动
const Nib: React.FC<{ color: string; tip: string; size: number }> = ({ color, tip, size }) => (
  <svg width={size} height={size} viewBox="0 0 46 46" style={{ position: 'absolute', left: -2, top: -size + 4, overflow: 'visible' }}>
    <g transform="rotate(-35 4 40)">
      <rect x={4} y={18} width={34} height={11} rx={2.5} fill={color} />
      <polygon points="4,18 4,29 -6,23.5" fill={tip} />
      <rect x={34} y={18} width={6} height={11} rx={2} fill={alpha('#000000', 0.25)} />
    </g>
  </svg>
);

export interface FormulaBoardProps {
  look: Look;
  start: number;
  title?: string;
  label?: string;
  lines: FormulaLine[];
  /** 可选：相关主图，作为板内暗化背景 */
  src?: string;
  /** 可选：中文公式字体文件（studio/public 相对路径） */
  fontUrl?: string;
  living?: LivingStillCfg;
  dir?: 1 | -1;
  bridge?: BridgeCfg;
  /** V8：本段是否正是上一段"幽灵预告"的对象——与 ReadingBay 完全同一套接口 */
  pickup?: boolean;
  ghostCfg?: GhostCfg;
  children: React.ReactNode;
}

export const FormulaBoard: React.FC<FormulaBoardProps> = ({ look, start, title, label, lines, src, fontUrl, living, dir = 1, bridge, pickup, ghostCfg, children }) => {
  useFormulaFonts(fontUrl);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = Math.max(0, Math.min(Math.round(start), durationInFrames - 1));
  const active = frame >= s;
  const list = lines
    .filter((l) => l && l.text)
    .slice(0, MAX_LINES)
    .map((l) => ({ ...l, text: normalize(l.text) }));

  const pull = ramp(frame, s, 16, EASE.smooth);
  const enter = ramp(frame, s + 2, 22, EASE.snappy);
  const fade = ramp(frame, s + 2, 10, EASE.out);
  const headIn = ramp(frame, s + 8, 18, EASE.snappy);
  const lcfg = living || MOTION_DEFAULTS.livingStill;
  const bcfg = bridge || MOTION_DEFAULTS.bridge;
  // 推演板文字多：活静帧偏转幅度减半，保证手机端清晰
  const pose = livingStill(frame, s + 24, durationInFrames, { ...lcfg, rotY: [lcfg.rotY[0] * 0.5, lcfg.rotY[1] * 0.5], rotX: [lcfg.rotX[0] * 0.5, lcfg.rotX[1] * 0.5] }, dir);
  const ex = cardExit(frame, durationInFrames, bcfg);
  const hstyle = bcfg.handoff === false ? undefined : bcfg.entryStyle;
  const hc = handoffCard(hstyle, enter, dir);
  // V8：本段若正是上一段"幽灵预告"的对象，入场起点改为固定角落矩形——与 ReadingBay 完全同一套
  // pickupPose() 机制，落点换成本组件自己的推演板矩形
  const gcfg: GhostCfg = { ...GHOST_DEFAULT, ...(ghostCfg || {}) };
  const pickupActive = Boolean(pickup) && gcfg.enabled;
  const pp = pickupActive
    ? pickupPose(enter, { x: gcfg.x, y: gcfg.y, w: gcfg.w, h: gcfg.h }, { x: BOARD_LEFT, y: BOARD_TOP, w: BOARD_W, h: BOARD_H }, { ax: 0.5, ay: 0.6 })
    : null;

  const dim = look.dark ? 0.46 : 0.66;
  const bgStyle: React.CSSProperties = active
    ? {
        filter: `blur(${(pull * 16).toFixed(2)}px) saturate(${mix(1, 0.75, pull).toFixed(3)}) brightness(${mix(1, dim, pull).toFixed(3)})`,
        transform: hstyle ? handoffBg(hstyle, pull, dir) : `scale(${mix(1, 1.06, pull).toFixed(4)})`,
        transformOrigin: '50% 50%',
      }
    : {};

  // 推演板配色：任何主题下都是深底 + 粉笔白（高对比）；强调色取主题 accent，并保证在深底上足够亮
  const boardBg = look.dark ? look.surface : '#161a1f';
  const boardBg2 = look.dark ? look.surface2 : '#1d2228';
  const chalk = '#F6F3EA';
  const acc = look.accent;

  const sc = (pp ? pp.s : hc.s) * pose.scale * ex.s;
  const tx = (pp ? pp.tx : hc.tx) + pose.tx * enter + ex.tx;
  const ty = (pp ? pp.ty : hc.ty) + pose.ty * enter + ex.ty;
  const rx = mix(pp ? 0 : hc.rx0, pose.rx, enter);
  const ry = (pp ? 0 : hc.ry) + pose.ry * enter + ex.ry;
  const bright = hc.bright * ex.bright;

  // 字号：最宽的一行占满可用板宽（上限 96px、下限 44px）；行高随行数自适应
  const availW = BOARD_W - PAD_X * 2;
  const widest = Math.max(1, ...list.map((l) => lineEm(l.text)));
  const n = Math.max(1, list.length);
  const fsW = availW / widest;
  const fsH = (BOARD_H - 120) / (n * 1.62);
  const fs = Math.round(Math.max(44, Math.min(96, fsW, fsH)));
  const lineH = Math.round(fs * 1.62);
  const family = `${NUM_FAMILY}, ${fontUrl ? `${CJK_FAMILY}, ` : ''}"Microsoft YaHei UI", "Microsoft YaHei", ${CJK_STACK}`;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={bgStyle}>{children}</AbsoluteFill>
      {active ? (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: CJK_STACK }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 72% 64% at 50% 48%, ${alpha(look.bg[1], 0.2 * pull)} 0%, ${alpha(look.bg[2], 0.66 * pull)} 100%)`,
            }}
          />

          {/* 标题行 */}
          {title || label ? (
            <div
              style={{
                position: 'absolute',
                left: BOARD_LEFT,
                top: BOARD_TOP - 88,
                height: 64,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                opacity: headIn * ex.opacity,
                transform: `translateX(${(mix(-26, 0, headIn) + ex.tx * 0.5).toFixed(2)}px) translateY(${(ex.ty * 0.5).toFixed(2)}px)`,
              }}
            >
              {label ? (
                <div
                  style={{
                    background: acc,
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
                <div
                  style={{
                    color: look.ink,
                    fontSize: 54,
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    textShadow: look.dark ? `0 2px 18px ${alpha(look.shadow, 0.6)}` : 'none',
                  }}
                >
                  {title}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 推演板 */}
          <div style={{ position: 'absolute', left: BOARD_LEFT, top: BOARD_TOP, width: BOARD_W, height: BOARD_H, perspective: lcfg.enabled ? lcfg.perspective : 1800 }}>
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: 26,
                overflow: 'hidden',
                background: `linear-gradient(160deg, ${boardBg2} 0%, ${boardBg} 70%)`,
                border: `1px solid ${alpha('#ffffff', 0.1)}`,
                boxShadow: softShadow(60, { color: look.shadow, strength: 1.3 }),
                opacity: fade * ex.opacity,
                filter:
                  [hc.blur > 0.05 ? `blur(${hc.blur.toFixed(2)}px)` : '', bright > 1.001 ? `brightness(${bright.toFixed(3)})` : '']
                    .filter(Boolean)
                    .join(' ') || undefined,
                transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${sc.toFixed(4)})`,
                transformOrigin: '50% 60%',
              }}
            >
              {src ? (
                <Img
                  src={src}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: 0.12,
                    filter: 'blur(8px) grayscale(0.5)',
                  }}
                />
              ) : null}
              {/* 板面细网格（推演纸感，极淡，不干扰文字） */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `linear-gradient(${alpha('#ffffff', 0.028)} 1px, transparent 1px), linear-gradient(90deg, ${alpha('#ffffff', 0.028)} 1px, transparent 1px)`,
                  backgroundSize: '48px 48px',
                }}
              />
              {/* 公式区：整块居中（行内左对齐，推演步骤上下对齐） */}
              <div
                style={{
                  position: 'absolute',
                  left: PAD_X,
                  right: PAD_X,
                  top: 0,
                  bottom: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: family,
                    fontSize: fs,
                    lineHeight: `${lineH}px`,
                    letterSpacing: `${TRACK}em`,
                    color: chalk,
                    fontVariantNumeric: 'tabular-nums lining-nums',
                    textShadow: `0 2px 10px ${alpha('#000000', 0.35)}`,
                  }}
                >
                  {list.map((ln, li) => {
                    const lf = Math.max(s + 14, Math.round(ln.f));
                    const chars = Array.from(ln.text);
                    const writeF = Math.max(10, Math.min(40, chars.length * FRAMES_PER_CHAR));
                    const progress = frame < lf ? 0 : ramp(frame, lf, writeF, EASE.linear) * chars.length;
                    const shown = Math.min(chars.length, Math.ceil(progress));
                    const nibOn = shown > 0 && progress < chars.length;
                    const isResult = Boolean(ln.result);
                    const doneF = lf + writeF;
                    const ul = isResult ? ramp(frame, doneF + 2, 14, EASE.out) : 0;
                    return (
                      <div key={li} style={{ height: lineH, whiteSpace: 'nowrap', position: 'relative' }}>
                        <span style={{ position: 'relative', display: 'inline-block' }}>
                          {chars.map((ch, ci) => {
                            const op = OPS.has(ch);
                            const glyph = ch === ' ' ? '\u00a0' : ch;
                            const base: React.CSSProperties = {
                              display: 'inline-block',
                              margin: op ? `0 ${OP_GAP}em` : undefined,
                              fontWeight: op ? 600 : isResult ? 800 : 700,
                              color: op || isResult ? acc : chalk,
                            };
                            if (ci >= shown) {
                              // 未写出的字占位（与写出后同宽同间距，书写过程中行不抖动）
                              return (
                                <span key={ci} style={{ ...base, opacity: 0 }}>
                                  {glyph}
                                </span>
                              );
                            }
                            const cf = lf + ci * (writeF / chars.length);
                            const a = ramp(frame, cf, 4, EASE.out);
                            return (
                              <React.Fragment key={ci}>
                                <span
                                  style={{
                                    ...base,
                                    opacity: a,
                                    transform: a < 1 ? `translateY(${((1 - a) * 6).toFixed(2)}px)` : undefined,
                                    filter: a < 1 ? `blur(${((1 - a) * 2).toFixed(2)}px)` : undefined,
                                  }}
                                >
                                  {glyph}
                                </span>
                                {/* 笔尖：零宽内联锚点，紧跟刚写出的字 */}
                                {nibOn && ci === shown - 1 ? (
                                  <span style={{ position: 'relative', display: 'inline-block', width: 0, height: 0, verticalAlign: 'baseline' }}>
                                    <span style={{ position: 'absolute', left: 0, top: -fs * 0.06 }}>
                                      <Nib color={alpha(chalk, 0.92)} tip={acc} size={Math.round(fs * 0.62)} />
                                    </span>
                                  </span>
                                ) : null}
                              </React.Fragment>
                            );
                          })}
                          {/* 结果行：一条完整的直线下划线，自左向右画出 */}
                          {isResult && ul > 0 ? (
                            <span
                              style={{
                                position: 'absolute',
                                left: 0,
                                bottom: -Math.round(fs * 0.12),
                                height: Math.max(4, Math.round(fs * 0.07)),
                                width: `${(ul * 100).toFixed(2)}%`,
                                borderRadius: 999,
                                background: acc,
                                boxShadow: `0 0 14px ${alpha(acc, 0.45)}`,
                              }}
                            />
                          ) : null}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              {pose.sheen >= 0 ? <Sheen progress={pose.sheen} strength={lcfg.sheenStrength * 0.5} width={0.18} angle={22} /> : null}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 26, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)' }} />
              <Grain opacity={0.04} />
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
