// @shotcraft-adapted
// draw-svg-trace —— 描边生长圈注（纸墨编辑风）
// 时间表（30fps，共 132f）：0–12 裁切标记 → 10–50 轮廓描边 → 50–58 闭合闪 → 50–74 上墨 → 74–92 下划线 → 92–132 极缓推近 hold
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame, interpolate, Easing } from 'remotion';
import { EASE, FONT, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const DRAW_SVG_TRACE_DURATION = 132;

const DEFAULT_LOOK = LOOKS.paper;
const CW = 1120;
const CH = 660;
const CX = (1920 - CW) / 2; // 400
const CY = (1080 - CH) / 2; // 210
const RX = 28;
const PEN = 0.04;
const TRACE0 = 10, TRACE1 = 50;

const rrPoint = (u: number, x: number, y: number, w: number, h: number, r: number): [number, number] => {
  const sx = w - 2 * r, sy = h - 2 * r, arc = (Math.PI * r) / 2;
  const Ltot = 2 * sx + 2 * sy + 4 * arc;
  let s = (((u % 1) + 1) % 1) * Ltot;
  const segs: Array<[number, (k: number) => [number, number]]> = [
    [sx, (k) => [x + r + k * sx, y]],
    [arc, (k) => [x + w - r + r * Math.sin((k * Math.PI) / 2), y + r - r * Math.cos((k * Math.PI) / 2)]],
    [sy, (k) => [x + w, y + r + k * sy]],
    [arc, (k) => [x + w - r + r * Math.cos((k * Math.PI) / 2), y + h - r + r * Math.sin((k * Math.PI) / 2)]],
    [sx, (k) => [x + w - r - k * sx, y + h]],
    [arc, (k) => [x + r - r * Math.sin((k * Math.PI) / 2), y + h - r + r * Math.cos((k * Math.PI) / 2)]],
    [sy, (k) => [x, y + h - r - k * sy]],
    [arc, (k) => [x + r - r * Math.cos((k * Math.PI) / 2), y + r - r * Math.sin((k * Math.PI) / 2)]],
  ];
  for (const [len, f] of segs) {
    if (s <= len) return f(len > 0 ? s / len : 0);
    s -= len;
  }
  return [x + r, y];
};

const BARS = [34, 40, 37, 48, 45, 54, 58, 56, 66, 74, 81, 96];
const MONTHS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
const UL_PATH = 'M4,14 C70,6 150,18 230,9 S290,10 300,8';

export const DrawSvgTrace: React.FC = () => {
  const frame = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    hasMedia,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    pickImage,
    pickBullet,
  } = useShotAdapter(DEFAULT_LOOK);

  // 运动骨骼 100% 冻结
  const p = interpolate(frame, [TRACE0, TRACE1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

  const flash = frame < 52 ? ramp(frame, 50, 2, EASE.linear) : 1 - ramp(frame, 52, 6, EASE.out);
  const strokeW = 6 + flash * 5;
  const strokeColor = flash > 0.5 ? (L.dark ? '#ffffff' : '#000000') : L.ink;

  const traceOp = 1 - ramp(frame, 56, 10, EASE.linear);
  const borderOp = 1 - traceOp;
  const lift = ramp(frame, 50, 22, EASE.out);
  const inkIn = (k: number) => ramp(frame, 52 + k * 3, 12, EASE.out);
  const rise = (k: number): React.CSSProperties => {
    const t = inkIn(k);
    return { opacity: t, transform: `translateY(${((1 - t) * 14).toFixed(2)}px)`, filter: t < 1 ? `blur(${((1 - t) * 6).toFixed(2)}px)` : undefined };
  };

  const penOp = interpolate(p, [0, 0.02, 0.97, 0.995], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const [nx, ny] = rrPoint(p, 0, 0, CW, CH, RX);

  const marksIn = (k: number) => ramp(frame, k * 2, 12, EASE.snappy);
  const marksPop = ramp(frame, 50, 10, EASE.out);
  const marksOp = 1 - ramp(frame, 52, 12, EASE.out);

  const up = interpolate(frame, [74, 92], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const upenOp = interpolate(up, [0, 0.04, 0.92, 0.99], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const push = 1 + 0.009 * ramp(frame, 60, 72, EASE.smooth);

  const topKicker = hasCustomProps ? (kicker || 'KEY SIGNAL') : 'LAUNCH FILM · RENDER';
  const topRight = hasCustomProps ? (metricLabel || 'VERIFIED') : 'v3 · 1080p30';
  const leadLine = hasCustomProps ? (anchorTitle || '核心结论') : 'Cuts on the beat';
  const heroMetric = hasCustomProps ? (metricValue || pickBullet(0, '100%')) : '100%';
  const heroMetricFs = heroMetric.length > 7 ? 84 : heroMetric.length > 4 ? 124 : 184;
  const descText = hasCustomProps
    ? (subtitle || pickBullet(1, '围绕核心逻辑拆解关键节奏与验证信号。'))
    : 'Every cut snaps to the downbeat. Rendered by video-shotcraft.';

  return (
    <AbsoluteFill style={{ fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.42, y: 0.12 }} fill={{ x: 0.9, y: 0.9 }}>
        <div
          style={{
            position: 'absolute', inset: 0,
            backgroundImage: `radial-gradient(circle, ${alpha(L.ink, 0.24)} 2px, transparent 2.4px)`,
            backgroundSize: '48px 48px', backgroundPosition: '24px 18px',
            WebkitMaskImage: 'radial-gradient(ellipse 62% 66% at 50% 50%, #000 30%, transparent 100%)',
            maskImage: 'radial-gradient(ellipse 62% 66% at 50% 50%, #000 30%, transparent 100%)',
          }}
        />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${push.toFixed(5)})`, transformOrigin: '960px 540px' }}>
        <div
          style={{
            position: 'absolute', left: CX, top: CY, width: CW, height: CH, borderRadius: RX,
            background: L.dark
              ? `linear-gradient(180deg, ${L.surface2} 0%, ${L.surface} 100%)`
              : `linear-gradient(180deg, #fffefb 0%, ${L.surface} 100%)`,
            boxShadow: `inset 0 1px 0 ${L.dark ? 'rgba(255,255,255,0.08)' : '#ffffff'}, ${softShadow(4 + lift * 26, { color: L.shadow, strength: L.dark ? 1.8 : 0.9 })}`,
            opacity: ramp(frame, 50, 10, EASE.out),
          }}
        />

        <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, padding: '52px 64px 46px', boxSizing: 'border-box' }}>
          {/* 眉题行 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...rise(0) }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: L.accent }} />
            <div style={{ ...type(26, 600, { mono: true }), letterSpacing: '0.14em', color: L.ink2 }}>{topKicker}</div>
            <div style={{ flex: 1 }} />
            <div style={{ ...type(26, 500, { mono: true }), color: L.ink3 }}>{topRight}</div>
          </div>

          {/* 左栏：两段式大标题 + 下划线重点词 + 说明 */}
          <div style={{ position: 'absolute', left: 64, top: 128, width: 560 }}>
            <div style={{ ...type(leadLine.length > 8 ? 52 : 68, 650), color: L.ink2, ...rise(1) }}>{leadLine}</div>
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 8, ...rise(2) }}>
              <div style={{ ...type(heroMetricFs, 820), letterSpacing: '-0.045em', color: L.ink, lineHeight: 0.96, whiteSpace: 'nowrap' }}>
                {heroMetric}
              </div>
              {up > 0.001 && (
                <svg width={300} height={24} viewBox="0 0 300 24" style={{ position: 'absolute', left: 6, bottom: -26, width: 'calc(100% - 12px)', overflow: 'visible' }} preserveAspectRatio="none">
                  <path d={UL_PATH} fill="none" stroke={L.accent} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - up} opacity={0.92} />
                  {upenOp > 0 && (
                    <path d={UL_PATH} fill="none" stroke={L.accent} strokeWidth={16} strokeLinecap="round" pathLength={1}
                      strokeDasharray={`${0.06} ${0.94}`} strokeDashoffset={0.06 - up} opacity={upenOp} />
                  )}
                </svg>
              )}
            </div>
            <div style={{ marginTop: 44, ...type(30, 450), lineHeight: 1.38, color: L.ink2, ...rise(3) }}>
              {descText}
            </div>
          </div>

          {/* 右栏：有本地图片时展示高清配图卡，无图回退 12 根能量柱 */}
          {hasMedia ? (
            <div
              style={{
                position: 'absolute',
                left: 668,
                top: 132,
                width: 388,
                height: 360,
                borderRadius: 20,
                overflow: 'hidden',
                border: `1.5px solid ${L.line}`,
                boxShadow: softShadow(12, { color: L.shadow, strength: L.dark ? 1.6 : 0.8 }),
                ...rise(3),
              }}
            >
              <Img
                src={pickImage(0, 'textures/live/card1.png')}
                style={{ width: '100%', height: '100%', objectFit: 'contain', background: L.dark ? '#0b0d12' : L.surface2, display: 'block' }}
              />
            </div>
          ) : (
            <>
              <div style={{ position: 'absolute', left: 680, top: 150, width: 376, height: 300, display: 'flex', alignItems: 'flex-end', gap: 10, opacity: inkIn(3) > 0 ? 1 : 0 }}>
                {BARS.map((v, i) => {
                  const g = ramp(frame, 56 + i * 1.5, 14, EASE.snappy);
                  const hot = i >= 9;
                  return (
                    <div key={i} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
                      <div
                        style={{
                          width: '100%', height: `${(v * g).toFixed(2)}%`, borderRadius: 8,
                          background: hot ? `linear-gradient(180deg, ${L.accent2} 0%, ${L.accent} 100%)` : alpha(L.ink, 0.1),
                          opacity: hot ? 0.6 + (i - 9) * 0.2 : 1,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div style={{ position: 'absolute', left: 680, top: 462, width: 376, display: 'flex', gap: 10, ...rise(4) }}>
                {MONTHS.map((m, i) => (
                  <div key={i} style={{ flex: 1, textAlign: 'center', ...type(20, 600, { mono: true }), color: i >= 9 ? L.accent : L.ink3 }}>{m}</div>
                ))}
              </div>
              <div style={{ position: 'absolute', left: 680, top: 128, ...type(22, 600, { mono: true }), letterSpacing: '0.1em', color: L.ink3, ...rise(4) }}>ENERGY · PER SHOT</div>
            </>
          )}

          {/* 署名行 */}
          <div style={{ position: 'absolute', left: 64, right: 64, bottom: 44, display: 'flex', alignItems: 'center', gap: 16, ...rise(5) }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: -26, height: 1, background: L.line }} />
            {hasCustomProps ? (
              <>
                <div style={{ width: 10, height: 10, borderRadius: 5, background: L.accent }} />
                <div style={{ ...type(26, 650), color: L.ink }}>{pickBullet(2, anchorTitle || topKicker)}</div>
              </>
            ) : (
              <>
                <ShotcraftMark size={52} tone={L.dark ? 'dark' : 'light'} />
                <div style={{ ...type(28, 700), fontFamily: BRAND.font, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</div>
                <div style={{ ...type(28, 450), color: L.ink3 }}>agent · rendered 2m ago</div>
              </>
            )}
          </div>
        </div>

        <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, borderRadius: RX, border: `1.5px solid ${alpha(L.ink, 0.14)}`, boxSizing: 'border-box', opacity: borderOp }} />

        {marksOp > 0.001 && (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: marksOp }}>
            {[[CX, CY, -1, -1], [CX + CW, CY, 1, -1], [CX + CW, CY + CH, 1, 1], [CX, CY + CH, -1, 1]].map(([x, y, sx, sy], k) => {
              const t = marksIn(k);
              const off = 26 + 22 * marksPop;
              const len = 54 * t;
              const ox = x + sx * off, oy = y + sy * off;
              return (
                <g key={k} stroke={L.ink2} strokeWidth={2.5} strokeLinecap="round">
                  <line x1={ox} y1={oy} x2={ox - sx * len} y2={oy} opacity={t} />
                  <line x1={ox} y1={oy} x2={ox} y2={oy - sy * len} opacity={t} />
                  <circle cx={ox} cy={oy} r={3.5} fill={L.accent} stroke="none" opacity={t} />
                </g>
              );
            })}
          </svg>
        )}

        {traceOp > 0.001 && (
          <svg width={CW} height={CH} style={{ position: 'absolute', left: CX, top: CY, overflow: 'visible', opacity: traceOp }}>
            <rect x={0} y={0} width={CW} height={CH} rx={RX} fill="none" stroke={strokeColor} strokeWidth={strokeW}
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} strokeLinecap="round" />
            {penOp > 0 &&
              [
                { len: PEN, w: 6.4 },
                { len: PEN * 0.6, w: 8 },
                { len: PEN * 0.28, w: 9.6 },
              ].map(({ len, w }, k) => (
                <rect key={k} x={0} y={0} width={CW} height={CH} rx={RX} fill="none" stroke={L.ink} strokeWidth={w} opacity={penOp}
                  pathLength={1} strokeDasharray={`${len} ${1 - len}`} strokeDashoffset={len - p} strokeLinecap="round" />
              ))}
            {penOp > 0 && (
              <g opacity={penOp}>
                <circle cx={nx + 1.5} cy={ny + 4} r={10} fill={alpha(L.shadow, 0.16)} />
                <circle cx={nx} cy={ny} r={7.5} fill={L.ink} />
                <circle cx={nx - 2.2} cy={ny - 2.4} r={2} fill="rgba(255,255,255,0.4)" />
              </g>
            )}
          </svg>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
