// @shotcraft-adapted
// photo-folders —— 12 张图片散落入场 → 聚拢顶部 → 3 个毛玻璃文件夹升起 → 逐组飞入归档并实时计数 → 总结揭晓
// 1:1 移植自 Hyperframes/GSAP Photo Folders 源码，完整对齐 V8.3 动态主题、多频道隔离与防裁切规范（252f = 8.4s @ 30fps）
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Look, Stage, alpha } from '../../_fixtures/Look';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const PHOTO_FOLDERS_DURATION = 252;

const DEFAULT_LOOK = LOOKS.porcelain;

// 照片尺寸与几何轨迹（与原版 index.html 1:1 同构）
const PW = 260;
const PH = 190;
const PILE0: readonly [number, number, number][] = [
  [700, 420, -9], [930, 360, 6], [1190, 420, -4], [610, 620, 7], [860, 590, -5], [1110, 640, 9],
  [1330, 560, -8], [760, 800, 4], [1010, 820, -7], [1270, 790, 5], [1000, 470, 11], [540, 440, 3],
];
const PILE: readonly [number, number, number][] = PILE0.map(([x, y, r]) => [
  960 + (x - 960) * 1.14,
  610 + (y - 610) * 1.1,
  r,
]);
const TIGHT: readonly [number, number, number][] = PILE0.map(([x, y, r]) => [
  960 + (x - 960) * 0.62,
  345 + (y - 620) * 0.45,
  r * 0.7,
]);
const FOLDER_X = [210, 740, 1270] as const;
const FAN: readonly [number, number][] = [
  [-120, -10],
  [-40, -3],
  [40, 4],
  [120, 11],
];
const FALLBACK_IMGS = [
  'textures/live/card1.png',
  'textures/live/card2.png',
  'textures/live/card3.png',
  'textures/live/card4.png',
] as const;

const groupOf = (i: number) => i % 3;
const slotOf = (i: number) => Math.floor(i / 3);

const visualLen = (s: string) => {
  let u = 0;
  for (const ch of s) u += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.75 : 1;
  return u;
};

const fitHeadlineSize = (text: string, base: number) => {
  const len = visualLen(text);
  if (len <= 14) return base;
  if (len <= 20) return Math.round(base * 0.8);
  if (len <= 28) return Math.round(base * 0.64);
  return Math.round(base * 0.52);
};

// 确定性内联 SVG 占位图（仅在 !hasMedia 时给 <img src> 使用，绝不传给 pickImage）
const makePlaceholderSvg = (i: number, accent: string, surface: string, ink: string) => {
  const hue = (i * 47 + 210) % 360;
  const bar1 = 36 + ((i * 29) % 44);
  const bar2 = 24 + ((i * 43) % 52);
  const bar3 = 48 + ((i * 19) % 38);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="190" viewBox="0 0 260 190">` +
    `<rect width="260" height="190" rx="12" fill="${surface}"/>` +
    `<rect x="18" y="18" width="84" height="12" rx="6" fill="${accent}" opacity="0.85"/>` +
    `<rect x="18" y="42" width="140" height="8" rx="4" fill="${ink}" opacity="0.22"/>` +
    `<rect x="28" y="${158 - bar1}" width="36" height="${bar1}" rx="6" fill="hsl(${hue},68%,56%)" opacity="0.85"/>` +
    `<rect x="82" y="${158 - bar2}" width="36" height="${bar2}" rx="6" fill="${accent}" opacity="0.9"/>` +
    `<rect x="136" y="${158 - bar3}" width="36" height="${bar3}" rx="6" fill="hsl(${(hue + 35) % 360},62%,54%)" opacity="0.85"/>` +
    `<circle cx="216" cy="54" r="22" fill="${accent}" opacity="0.18"/>` +
    `<text x="216" y="61" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="${accent}">0${i + 1}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const chipStyle = (L: Look): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 12,
  height: 56,
  padding: '0 24px 0 16px',
  borderRadius: 999,
  background: L.surface,
  border: `1px solid ${L.line}`,
  boxShadow: `0 1px 2px ${alpha(L.shadow, 0.1)}, 0 10px 26px -12px ${alpha(L.shadow, 0.24)}`,
  fontSize: 24,
  fontWeight: 600,
  color: L.ink,
  letterSpacing: '-0.01em',
  whiteSpace: 'nowrap',
});

export const PhotoFolders: React.FC = () => {
  const frame = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    hasMedia,
    mediaCount,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    pickImage,
    pickBullet,
  } = useShotAdapter(DEFAULT_LOOK);

  // 文案绑定（完整支持中英双语，严禁硬编码外部品牌）
  const eyebrowText = hasCustomProps ? (kicker || '智能归类') : 'Auto-sort';
  const headlineText = hasCustomProps ? (anchorTitle || '核心素材自动归类') : 'Your photos, sorted for you.';
  const doneTitleText = hasCustomProps ? (subtitle || anchorTitle || '归类完成 · 一目了然') : 'Sorted before you asked.';
  const doneSubText = hasCustomProps
    ? (metricValue ? `${metricValue}${metricLabel ? ` · ${metricLabel}` : ''}` : '核心要素已归入 3 大维度')
    : '12 photos filed into 3 folders';
  const statusNewText = hasCustomProps ? `${hasMedia ? Math.max(mediaCount, 3) : 12} 项关键素材` : '12 new photos';
  const statusSortingText = hasCustomProps ? '正在按逻辑归档…' : 'Sorting by place…';
  const folderNames = hasCustomProps
    ? [pickBullet(0, '核心主线'), pickBullet(1, '关键信号'), pickBullet(2, '策略结论')]
    : ['Ocean', 'City lights', 'Peaks & lakes'];
  const unitLabel = hasCustomProps ? '项' : 'photos';

  // ── S1 · 0–52f：开场眉题与大标题 ──
  const eyeIn = ramp(frame, 3, 18, EASE.snappy);
  const eyeOut = ramp(frame, 37, 14, EASE.exit);
  const eyeOp = eyeIn * (1 - eyeOut);
  const eyeY = mix(16, 0, eyeIn) - 40 * eyeOut;

  const headIn = ramp(frame, 6, 20, EASE.snappy);
  const headOut = ramp(frame, 38, 14, EASE.exit);
  const headOp = headIn * (1 - headOut);
  const headY = mix(26, 0, headIn) - 40 * headOut;
  const headBlur = (1 - headIn) * 12 + headOut * 10;

  // ── 顶部状态胶囊 · 54–207f ──
  const statusIn = ramp(frame, 54, 18, EASE.snappy);
  const statusOut = ramp(frame, 196, 11, EASE.exit);
  const statusOp = statusIn * (1 - statusOut);
  const statusY = mix(-16, 0, statusIn) - 24 * statusOut;
  const statusBlur = statusOut * 8;

  const stAOut = ramp(frame, 92, 7, EASE.exit);
  const stBIn = ramp(frame, 98, 12, EASE.snappy);
  const inboxOut = ramp(frame, 93, 6, EASE.exit);
  const spinIn = ramp(frame, 98, 6, EASE.out);
  const spinOut = ramp(frame, 188, 5, EASE.exit);
  const spinRot = ramp(frame, 98, 96, EASE.linear) * 360 * 4;
  const doneIcoIn = ramp(frame, 188, 12, EASE.overshoot);

  // ── S4 · 188–252f：舞台微推 + 结尾揭晓（222f 后完全静止留足 30f 呼吸） ──
  const stagePush = ramp(frame, 188, 36, EASE.smooth);
  const stageScale = mix(1, 1.04, stagePush);
  const stageY = mix(0, 14, stagePush);

  const doneIn = ramp(frame, 202, 18, EASE.snappy);
  const doneSubIn = ramp(frame, 208, 16, EASE.snappy);

  // 文件夹样式（8 套深浅主题自适应）
  const backBg = L.dark
    ? `linear-gradient(180deg, ${alpha(L.accent, 0.82)} 0%, ${alpha(L.accent, 0.52)} 100%)`
    : `linear-gradient(180deg, ${L.accent} 0%, ${L.accent2} 100%)`;
  const pocketBg = L.dark
    ? `linear-gradient(180deg, ${alpha(L.surface2, 0.72)} 0%, ${alpha(L.surface, 0.88)} 100%)`
    : `linear-gradient(180deg, ${alpha(L.surface, 0.68)} 0%, ${alpha(L.accent, 0.24)} 100%)`;
  const pocketBorder = L.dark ? alpha(L.accent, 0.35) : 'rgba(255,255,255,0.85)';

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden', fontFamily: FONT.sans, color: L.ink }}>
      <Stage look={L} keyLight={{ x: 0.5, y: -0.08 }} fill={{ x: 0.92, y: 1.0 }} intensity={0.85} breathe={0.35}>
        {/* 极淡透视网格 */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `linear-gradient(${alpha(L.ink, 0.045)} 1px, transparent 1px), linear-gradient(90deg, ${alpha(L.ink, 0.045)} 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          WebkitMaskImage: 'radial-gradient(900px 560px at 50% 45%, black, transparent 75%)',
          maskImage: 'radial-gradient(900px 560px at 50% 45%, black, transparent 75%)',
        }} />
      </Stage>

      {/* S1 · 开场眉题与大标题 */}
      {eyeOp > 0.002 && (
        <div style={{
          position: 'absolute', left: 0, top: 380, width: 1920, display: 'flex', justifyContent: 'center',
          opacity: eyeOp, transform: `translateY(${eyeY.toFixed(2)}px)`,
          filter: eyeOut > 0.01 ? `blur(${(eyeOut * 10).toFixed(1)}px)` : undefined,
        }}>
          <div style={chipStyle(L)}>
            <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={L.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
            </svg>
            <span>{eyebrowText}</span>
          </div>
        </div>
      )}

      {headOp > 0.002 && (
        <div style={{
          position: 'absolute', left: 120, right: 120, top: 462, textAlign: 'center',
          fontSize: fitHeadlineSize(headlineText, 108), lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.04em',
          color: L.ink, opacity: headOp, transform: `translateY(${headY.toFixed(2)}px)`,
          filter: headBlur > 0.2 ? `blur(${headBlur.toFixed(2)}px)` : undefined,
        }}>
          {headlineText}
        </div>
      )}

      {/* 顶部状态胶囊 */}
      {statusOp > 0.002 && (
        <div style={{
          position: 'absolute', left: 0, top: 96, width: 1920, display: 'flex', justifyContent: 'center',
          opacity: statusOp, transform: `translateY(${statusY.toFixed(2)}px)`,
          filter: statusBlur > 0.2 ? `blur(${statusBlur.toFixed(2)}px)` : undefined,
        }}>
          <div style={{ ...chipStyle(L), minWidth: 320, justifyContent: 'flex-start' }}>
            <div style={{ position: 'relative', width: 30, height: 30, flexShrink: 0 }}>
              <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke={L.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - inboxOut, transform: `scale(${mix(1, 0.6, inboxOut).toFixed(3)})` }}>
                <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
              </svg>
              <svg width={30} height={30} viewBox="0 0 40 40"
                style={{ position: 'absolute', left: 0, top: 0, opacity: spinIn * (1 - spinOut), transform: `rotate(${spinRot.toFixed(1)}deg)` }}>
                <circle cx={20} cy={20} r={15} fill="none" stroke={L.line} strokeWidth={4} />
                <path d="M20 5 A15 15 0 0 1 35 20" fill="none" stroke={L.accent} strokeWidth={4} strokeLinecap="round" />
              </svg>
              <svg width={30} height={30} viewBox="0 0 24 24"
                style={{ position: 'absolute', left: 0, top: 0, opacity: doneIcoIn, transform: `scale(${mix(0.4, 1, doneIcoIn).toFixed(3)})` }}>
                <circle cx={12} cy={12} r={11} fill={L.accent} />
                <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={L.onAccent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ position: 'relative', height: 32, minWidth: 230, overflow: 'hidden' }}>
              <span style={{ position: 'absolute', left: 0, top: 0, lineHeight: '32px', opacity: 1 - stAOut, transform: `translateY(${(-14 * stAOut).toFixed(2)}px)` }}>
                {statusNewText}
              </span>
              <span style={{ position: 'absolute', left: 0, top: 0, lineHeight: '32px', opacity: stBIn, transform: `translateY(${((1 - stBIn) * 14).toFixed(2)}px)` }}>
                {statusSortingText}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 主舞台：3 个文件夹 + 12 张自动归类照片 */}
      <div style={{
        position: 'absolute', inset: 0, transformOrigin: '960px 700px',
        transform: `translateY(${stageY.toFixed(2)}px) scale(${stageScale.toFixed(4)})`,
      }}>
        {/* 文件夹光晕 + 背板（zIndex 0~1） */}
        {[0, 1, 2].map((g) => {
          const t0 = 104 + g * 27;
          const haloOp = ramp(frame, t0, 12, EASE.out) * (1 - ramp(frame, t0 + 36, 18, EASE.smooth));
          const backIn = ramp(frame, 85 + g * 2.4, 24, EASE.snappy);
          const pressDown = ramp(frame, t0 + 19, 4, EASE.out);
          const pressUp = ramp(frame, t0 + 23, 14, EASE.overshoot);
          const reactY = mix(0, 10, pressDown) - mix(0, 10, pressUp);

          return (
            <React.Fragment key={`back-${g}`}>
              <div style={{
                position: 'absolute', left: FOLDER_X[g] - 60, top: 500, width: 560, height: 380, borderRadius: 60,
                background: `radial-gradient(closest-side, ${alpha(L.accent, 0.3)}, transparent)`,
                opacity: haloOp, zIndex: 0,
              }} />
              <div style={{
                position: 'absolute', left: FOLDER_X[g], top: 540, width: 440, height: 300, borderRadius: 26,
                background: backBg, zIndex: 1, opacity: backIn,
                transform: `translateY(${(mix(90, 0, backIn) + reactY).toFixed(2)}px)`,
                boxShadow: `0 30px 60px -30px ${alpha(L.shadow, 0.45)}, inset 0 1px 0 rgba(255,255,255,0.35)`,
              }}>
                {/* 文件夹左上耳朵 */}
                <div style={{
                  position: 'absolute', left: 0, top: -28, width: 168, height: 46,
                  borderRadius: '18px 18px 0 0', background: L.dark ? alpha(L.accent, 0.82) : L.accent,
                }} />
              </div>
            </React.Fragment>
          );
        })}

        {/* 12 张照片卡（散落 -> 顶部聚拢 -> 飞到目标文件夹上方 -> 落入毛玻璃口袋内部 zIndex 2） */}
        {PILE.map(([px, py, pr], i) => {
          const g = groupOf(i);
          const k = slotOf(i);
          const [tx, ty, tr] = TIGHT[i];
          const destCx = FOLDER_X[g] + 220 + FAN[k][0];
          const destCy = 568 + Math.abs(FAN[k][0]) * 0.1;
          const hoverCy = destCy - 150;

          const pEnter = ramp(frame, 48 + i * 1.3, 24, EASE.snappy);
          const pTight = ramp(frame, 78 + (i % 4) * 0.6, 25, EASE.smooth);
          const tFly = 104 + g * 27 + k * 3;
          const pFly = ramp(frame, tFly, 17, EASE.smooth);
          const pDrop = ramp(frame, tFly + 17, 13, EASE.snappy);

          let cx = px;
          let cy = py + mix(160, 0, pEnter);
          let rot = mix(pr * 2.2, pr, pEnter);
          let sc = mix(1.12, 1, pEnter);

          if (pTight > 0) {
            cx = mix(cx, tx, pTight);
            cy = mix(cy, ty, pTight);
            rot = mix(rot, tr, pTight);
            sc = mix(sc, 0.7, pTight);
          }
          if (pFly > 0) {
            cx = mix(cx, destCx, pFly);
            cy = mix(cy, hoverCy, pFly);
            rot = mix(rot, FAN[k][1], pFly);
            sc = mix(sc, 0.74, pFly);
          }
          if (pDrop > 0) {
            cy = mix(cy, destCy, pDrop);
          }

          const inPocket = frame >= tFly + 17;
          const blurPx = (1 - pEnter) * 10;

          return (
            <div key={`ph-${i}`} style={{
              position: 'absolute',
              left: cx - PW / 2,
              top: cy - PH / 2,
              width: PW,
              height: PH,
              borderRadius: 16,
              overflow: 'hidden',
              zIndex: inPocket ? 2 : 10,
              opacity: pEnter,
              background: L.surface,
              border: `4px solid ${L.dark ? L.surface2 : '#ffffff'}`,
              boxShadow: `0 1px 2px ${alpha(L.shadow, 0.12)}, 0 18px 40px -18px ${alpha(L.shadow, 0.45)}`,
              transform: `rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`,
              filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
            }}>
              {hasMedia ? (
                <Img
                  src={pickImage(i, FALLBACK_IMGS[i % FALLBACK_IMGS.length])}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', background: L.surface, display: 'block' }}
                />
              ) : (
                <img
                  src={makePlaceholderSvg(i, L.accent, L.surface2, L.ink)}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                />
              )}
            </div>
          );
        })}

        {/* 3 个毛玻璃前袋 + 分类标签与实时计数（zIndex 3） */}
        {[0, 1, 2].map((g) => {
          const t0 = 104 + g * 27;
          const pocketIn = ramp(frame, 86 + g * 2.4, 24, EASE.snappy);
          const labelIn = ramp(frame, 91 + g * 2.4, 20, EASE.snappy);
          const pressDown = ramp(frame, t0 + 19, 4, EASE.out);
          const pressUp = ramp(frame, t0 + 23, 14, EASE.overshoot);
          const reactY = mix(0, 10, pressDown) - mix(0, 10, pressUp);
          const countVal = Math.round(ramp(frame, t0 + 18, 18, EASE.out) * 4);

          return (
            <React.Fragment key={`front-${g}`}>
              <div style={{
                position: 'absolute', left: FOLDER_X[g], top: 640, width: 440, height: 220, borderRadius: 24,
                zIndex: 3, opacity: pocketIn,
                background: pocketBg,
                WebkitBackdropFilter: 'blur(16px)',
                backdropFilter: 'blur(16px)',
                border: `1.5px solid ${pocketBorder}`,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.45), 0 18px 40px -22px ${alpha(L.shadow, 0.45)}`,
                transform: `translateY(${(mix(110, 0, pocketIn) + reactY).toFixed(2)}px)`,
              }} />
              <div style={{
                position: 'absolute', left: FOLDER_X[g], top: 892, width: 440, textAlign: 'center',
                zIndex: 3, opacity: labelIn, transform: `translateY(${mix(24, 0, labelIn).toFixed(2)}px)`,
              }}>
                <div style={{
                  fontSize: visualLen(folderNames[g]) > 10 ? 28 : 34, fontWeight: 700, letterSpacing: '-0.02em',
                  color: L.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 12px',
                }}>
                  {folderNames[g]}
                </div>
                <div style={{ marginTop: 6, fontSize: 24, color: L.ink2, fontVariantNumeric: 'tabular-nums' }}>
                  <b style={{ fontWeight: 700, color: L.accent }}>{countVal}</b> {unitLabel}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* S4 · 结尾揭晓主副标题 */}
      {doneIn > 0.002 && (
        <div style={{
          position: 'absolute', left: 120, right: 120, top: 184, textAlign: 'center',
          fontSize: fitHeadlineSize(doneTitleText, 88), lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.04em',
          color: L.ink, opacity: doneIn, transform: `translateY(${mix(24, 0, doneIn).toFixed(2)}px)`,
          filter: doneIn < 0.99 ? `blur(${((1 - doneIn) * 12).toFixed(2)}px)` : undefined,
        }}>
          {doneTitleText}
        </div>
      )}
      {doneSubIn > 0.002 && (
        <div style={{
          position: 'absolute', left: 0, top: 308, width: 1920, display: 'flex', justifyContent: 'center',
          opacity: doneSubIn, transform: `translateY(${mix(16, 0, doneSubIn).toFixed(2)}px)`,
          filter: doneSubIn < 0.99 ? `blur(${((1 - doneSubIn) * 8).toFixed(2)}px)` : undefined,
        }}>
          <div style={chipStyle(L)}>
            <svg width={26} height={26} viewBox="0 0 24 24">
              <circle cx={12} cy={12} r={11} fill={L.accent} />
              <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={L.onAccent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{doneSubText}</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
