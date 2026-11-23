// @shotcraft-adapted
// bezier-source-converge-merge — Bezier Converge 多源曲线汇流吞并（motion-lab 定稿转原生 Remotion）
// 左侧四个来源节点各由一条细贝塞尔曲线连向右侧同一汇聚点：曲线 draw-on → 节点沿曲线加速吞并 → 反向擦除 → 居中收尾。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { Backdrop, EASE, FONT, softShadow } from '../../_fixtures/Polish';
import { LOOKS, alpha } from '../../_fixtures/Look';
import { ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const BEZIER_SOURCE_CONVERGE_MERGE_DURATION = 168; // 5600ms @30fps

const DEFAULT_LOOK = LOOKS.porcelain;
const SANS = FONT.sans;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const h2r = (h: string) => {
  const clean = h.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};
const mix = (p: number, a: string, b: string) => {
  const A = h2r(a), B = h2r(b), q = clamp01(p);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * q)},${Math.round(A[1] + (B[1] - A[1]) * q)},${Math.round(A[2] + (B[2] - A[2]) * q)})`;
};

const XC = 332, YC = 120; // 汇聚点

const SRCS = [
  { y: 36, icon: 'shot', c: '#2a2c33' },
  { y: 92, icon: 'card', c: '#4b4e57' },
  { y: 148, icon: 'code', c: '#6d7079' },
  { y: 204, icon: 'wave', c: '#8f929c' },
];

const ICON: Record<string, React.ReactNode> = {
  shot: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.4" />
      <path d="M3.5 9h17" />
      <path d="M6.2 7h.01M8.4 7h.01" />
    </>
  ),
  card: (
    <>
      <rect x="6.5" y="7.5" width="12" height="13" rx="2.2" />
      <path d="M9.5 4.5h7.8c1.2 0 2.2 1 2.2 2.2v9.8" />
      <path d="M9.3 12h6.4M9.3 15.5h4" />
    </>
  ),
  code: (
    <>
      <path d="M8.5 7 3.8 12l4.7 5M15.5 7l4.7 5-4.7 5" />
      <path d="M13.2 5.5 10.8 18.5" />
    </>
  ),
  wave: <path d="M4 12h.01M7.4 9.2v5.6M10.6 5.8v12.4M13.8 8.4v7.2M17 10.4v3.2M20 12h.01" />,
};

type Pt = { x: number; y: number };

const cubic = (y0: number, u: number): Pt => {
  const v = 1 - u;
  return {
    x: v * v * v * 74 + 3 * v * v * u * 186 + 3 * v * u * u * 214 + u * u * u * XC,
    y: v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * YC + u * u * u * YC,
  };
};

const SAMPLES = 1600;
const LINE_LEN = 96;
const mkPathGeom = (y0: number) => {
  const cum: number[] = [0];
  let px = 74, py = y0, acc = 0;
  for (let k = 1; k <= SAMPLES; k++) {
    const p = cubic(y0, k / SAMPLES);
    acc += Math.hypot(p.x - px, p.y - py);
    cum.push(acc);
    px = p.x; py = p.y;
  }
  const len = LINE_LEN + acc;
  const pointAt = (s: number): Pt => {
    const sc = Math.max(0, Math.min(len, s));
    if (sc <= LINE_LEN) return { x: -22 + sc, y: y0 };
    const target = sc - LINE_LEN;
    let lo = 0, hi = SAMPLES;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(1, lo);
    const s0 = cum[i - 1], s1 = cum[i];
    const u = (i - 1 + (s1 > s0 ? (target - s0) / (s1 - s0) : 0)) / SAMPLES;
    return cubic(y0, u);
  };
  const f0 = LINE_LEN / len;
  return { len, pointAt, f0 };
};

const GEOMS = SRCS.map((s) => mkPathGeom(s.y));

const BADGE_SIZE = 46;
const MARK_SIZE = 34;
const TAIL = 9;
const TAIL_GAP = 0.0055;
const SHIFT = 352 - 240;

export const BezierSourceConvergeMerge: React.FC = () => {
  const t = useT();
  const {
    look: L,
    hasCustomProps,
    hasMedia,
    anchorTitle,
    subtitle,
    metricValue,
    pickImage,
    pickBullet,
  } = useShotAdapter(DEFAULT_LOOK);

  // 运动骨骼 100% 冻结
  const conv = seg(t, 0.34, 0.74, E.inOutCubic);
  const erase = seg(t, 0.78, 0.9, E.outQuad);
  const pkCycle = (seg(t, 0.1, 0.74, E.linear) * 2) % 1;
  const pan = seg(t, 0.76, 0.93, EASE.smooth);

  const bp = seg(t, 0.16, 0.26, E.outCubic);
  const badgeScale = lerp(bp, 0.7, 1) * (1 + seg(t, 0.7, 0.78, E.outBack) * 0.12 - seg(t, 0.78, 0.86, E.outQuad) * 0.12);
  const ripple = seg(t, 0.72, 0.86, EASE.out);
  const capShow = seg(t, 0.84, 0.9, EASE.out);
  const capInn = seg(t, 0.84, 0.95);

  const accentHex = L.accent;
  const accentHi = L.accent2 || L.accent;
  const inkHex = L.ink;
  const dimHex = L.dark ? '#5a5f70' : '#c4c6cc';
  const nodeBg = L.dark
    ? `linear-gradient(180deg, ${L.surface2} 0%, ${L.surface} 100%)`
    : 'linear-gradient(180deg, #ffffff 0%, #f6f6f4 100%)';

  const capText = hasCustomProps
    ? (anchorTitle || subtitle || pickBullet(0, 'From screenshot to showreel'))
    : 'From screenshot to showreel';
  const isCjk = /[\u4e00-\u9fa5]/.test(capText) && !/\s/.test(capText.trim());
  const capWords = isCjk ? (capText.match(/.{1,2}/g) || [capText]) : capText.split(' ');
  const capSt = 0.78 / Math.max(1, capWords.length);
  const capWin = capSt * 1.5;

  return (
    <AbsoluteFill>
      <Backdrop tone={L.dark ? 'dark' : 'light'} light={{ x: 0.62, y: 0.3 }} accent={accentHex} grain={0.05} vignette={L.dark ? 0.42 : 0.12} />
      <DesignStage bg="transparent">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            fontFamily: SANS,
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 440,
              height: 240,
              margin: '-120px 0 0 -220px',
              transform: `translateX(${(-pan * SHIFT).toFixed(2)}px)`,
            }}
          >
            {/* 四条贝塞尔曲线 */}
            <svg width={440} height={240} viewBox="0 0 440 240" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              <defs>
                <linearGradient id="bscm-stroke" gradientUnits="userSpaceOnUse" x1={-22} y1={0} x2={XC} y2={0}>
                  <stop offset="0" stopColor={L.dark ? '#444857' : '#b8bac2'} />
                  <stop offset="0.45" stopColor={L.ink3} />
                  <stop offset="1" stopColor={L.ink} />
                </linearGradient>
              </defs>
              {SRCS.map((s, i) => {
                const { len } = GEOMS[i];
                const draw = seg(t, 0.04 + i * 0.045, 0.04 + i * 0.045 + 0.17, E.outQuad);
                const off = erase > 0 ? -erase * len : len * (1 - draw);
                return (
                  <path
                    key={i}
                    d={`M -22,${s.y} L 74,${s.y} C 186,${s.y} 214,${YC} ${XC},${YC}`}
                    fill="none"
                    stroke="url(#bscm-stroke)"
                    strokeWidth={0.9}
                    strokeLinecap="round"
                    strokeDasharray={len}
                    strokeDashoffset={off.toFixed(1)}
                    opacity={(draw * (1 - clamp01((erase - 0.85) / 0.15))).toFixed(3)}
                  />
                );
              })}
            </svg>

            {/* 来源节点 + 数据包层 */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 240 }}>
              {SRCS.map((s, i) => {
                const { len, pointAt, f0 } = GEOMS[i];
                const tt = conv;
                const frac = f0 + (1 - f0) * tt;
                const pt = pointAt(len * frac);
                const size = tt < 0.75 ? lerp(tt / 0.75, 44, 15) : lerp((tt - 0.75) / 0.25, 15, 0);
                const appear = seg(t, 0.02 + i * 0.04, 0.02 + i * 0.04 + 0.1, EASE.overshoot);
                const appearOp = seg(t, 0.02 + i * 0.04, 0.02 + i * 0.04 + 0.06, EASE.out);
                const ph = (pkCycle + i * 0.13) % 1;
                const pkOn = seg(t, 0.1, 0.16) * (1 - seg(t, 0.7, 0.76));
                const pkOp = pkOn * (1 - Math.abs(ph - 0.5) * 0.6);
                const k = size / 44;
                return (
                  <React.Fragment key={i}>
                    {pkOp > 0.01 &&
                      Array.from({ length: TAIL }, (_, j) => TAIL - j).map((j) => {
                        const pj = ph - j * TAIL_GAP;
                        if (pj < 0) return null;
                        const q = pointAt(len * (f0 + (1 - f0) * pj));
                        const r = 2.6 * (1 - j / (TAIL + 1));
                        return (
                          <div
                            key={`tail${j}`}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: r * 2,
                              height: r * 2,
                              borderRadius: '50%',
                              background: accentHex,
                              transform: `translate(${(q.x - r).toFixed(2)}px,${(q.y - r).toFixed(2)}px)`,
                              opacity: (pkOp * 0.38 * (1 - j / (TAIL + 1))).toFixed(3),
                            }}
                          />
                        );
                      })}
                    {pkOp > 0.01 && (() => {
                      const q = pointAt(len * (f0 + (1 - f0) * ph));
                      return (
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: `radial-gradient(circle at 35% 35%, ${accentHi}, ${accentHex})`,
                            boxShadow: `0 0 0 1.5px ${alpha(accentHex, 0.18)}, 0 1px 3px ${alpha(accentHex, 0.45)}`,
                            transform: `translate(${(q.x - 3).toFixed(2)}px,${(q.y - 3).toFixed(2)}px)`,
                            opacity: pkOp.toFixed(3),
                          }}
                        />
                      );
                    })()}
                    {/* 来源节点：有本地图时显示圆形裁切素材图，无图回退线性图标 */}
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        borderRadius: '50%',
                        background: nodeBg,
                        border: `0.5px solid ${L.line}`,
                        boxSizing: 'border-box',
                        boxShadow: `inset 0 0.5px 0 ${L.dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,1)'}, ${softShadow(2 + 4 * k, { strength: 0.8, color: L.shadow })}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        color: L.dark ? L.ink2 : s.c,
                        willChange: 'transform',
                        width: Math.max(0.1, size),
                        height: Math.max(0.1, size),
                        transform: `translate(${(pt.x - size / 2).toFixed(2)}px,${(pt.y - size / 2).toFixed(2)}px) scale(${appear.toFixed(3)})`,
                        opacity: (appearOp * (tt > 0.92 ? clamp01((1 - tt) / 0.08) : 1)).toFixed(3),
                      }}
                    >
                      {hasMedia ? (
                        <Img
                          src={pickImage(i + 1, 'textures/live/card1.png')}
                          style={{ width: '88%', height: '88%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <svg
                          width={Math.max(0.1, size * 0.46)}
                          height={Math.max(0.1, size * 0.46)}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {ICON[s.icon]}
                        </svg>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* 接收涟漪 */}
            <div
              style={{
                position: 'absolute',
                left: XC - BADGE_SIZE / 2,
                top: YC - BADGE_SIZE / 2,
                width: BADGE_SIZE,
                height: BADGE_SIZE,
                borderRadius: '50%',
                border: `0.75px solid ${accentHex}`,
                boxSizing: 'border-box',
                transform: `scale(${lerp(ripple, 1, 2.1)})`,
                opacity: ripple > 0 && ripple < 1 ? (1 - ripple) * 0.55 : 0,
              }}
            />

            {/* 汇聚点徽标：有主图时展示圆形主图，有 metricValue 时展示核心数字，否则默认标志 */}
            <div
              style={{
                position: 'absolute',
                width: BADGE_SIZE,
                height: BADGE_SIZE,
                left: XC - BADGE_SIZE / 2,
                top: YC - BADGE_SIZE / 2,
                borderRadius: '50%',
                background: nodeBg,
                border: `0.5px solid ${L.line}`,
                boxSizing: 'border-box',
                boxShadow: `inset 0 0.5px 0 ${L.dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,1)'}, ${softShadow(8, { strength: 1, color: L.shadow })}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                opacity: bp,
                transform: `scale(${badgeScale})`,
              }}
            >
              {hasMedia ? (
                <Img
                  src={pickImage(0, 'textures/live/card1.png')}
                  style={{ width: '86%', height: '86%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                />
              ) : hasCustomProps && metricValue ? (
                <div style={{ fontFamily: FONT.mono, fontSize: metricValue.length > 4 ? 9.5 : 12, fontWeight: 800, color: accentHex }}>
                  {metricValue}
                </div>
              ) : (
                <ShotcraftMark size={MARK_SIZE} tone={L.dark ? 'dark' : 'light'} />
              )}
            </div>

            {/* 结尾字幕：逐词加深（兼容中英文） */}
            <div
              style={{
                position: 'absolute',
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                left: XC - 140,
                width: 280,
                top: YC + 36,
                opacity: capShow,
                transform: `translateY(${((1 - capShow) * 4).toFixed(2)}px)`,
              }}
            >
              {capWords.map((w, i) => {
                const q = clamp01((capInn - i * capSt) / capWin);
                return (
                  <span
                    key={i}
                    style={{
                      font: `600 ${capText.length > 12 ? 11 : 13}px/1.25 ${SANS}`,
                      color: mix(q, dimHex, inkHex),
                      letterSpacing: (-0.012 - 0.02 * (1 - q)).toFixed(4) + 'em',
                      marginRight: isCjk || i === capWords.length - 1 ? 0 : 4,
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </DesignStage>
    </AbsoluteFill>
  );
};
