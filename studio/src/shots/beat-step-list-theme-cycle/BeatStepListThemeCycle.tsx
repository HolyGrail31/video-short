// @shotcraft-adapted
// beat-step-list-theme-cycle（bear 22.3–24.6s）——三通道节拍器：形容词列表逐拍上移一行、
// 视口中央固定胶囊"接住"新词并换色、整场底色同拍跟换；行 / 色 / 场锁同一个拍点。
// 时间表（30fps，共 140f）：0–16 入场 → 16–30 铺垫 → 30/48/66/84 四拍（18f/拍）→ 84–96 末拍余波 → 96–140 hold
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FONT, Grain, SpeedBlur, Vignette, mix, ramp, velocity, EASE } from '../../_fixtures/Polish';
import { LOOKS, SERIF, TextReveal, alpha } from '../../_fixtures/Look';
import { PITCH, ShotcraftWordmark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const BEAT_STEP_LIST_THEME_CYCLE_DURATION = 140; // 铺垫 30f + 4 拍 × 18f + 末拍后 hold 38f

const DEFAULT_LOOK = LOOKS.midnight;
const ROW_H = 176;
const FS = 132; // 形容词字号
const CY = 520; // 视口中心行（略高于画面中线，给底部色票 / 口号留位）
const DEFAULT_WORDS = ['minimal', 'clean', 'modern', 'playful', 'expressive', 'bold', 'yours.', 'timeless', 'quiet'];
const START_IDX = 2; // modern

// 拍点：~0.6s 一拍 = 18 帧（骨骼 100% 冻结）
const BEAT_LEN = 18;
const FIRST_BEAT = 30;
const N_BEATS = 4;
const JUMP = 6; // 跳变窗：拍头 6f，其余 12f 完全静置

const PILL_H = 156;
const PAD_L = 64;
const PAD_R = 76;
const LEAD_W = 470;
const GAP = 34;
const MID_PILL = 560;
const LEFT = (1920 - (LEAD_W + GAP + MID_PILL)) / 2; // 428
const PILL_X = LEFT + LEAD_W + GAP; // 932
const WORD_X = PILL_X + PAD_L;
const MARGIN = 128;

const wordBox: React.CSSProperties = {
  position: 'absolute', top: 0, height: ROW_H, display: 'flex', alignItems: 'center',
  fontSize: FS, lineHeight: 1, letterSpacing: '-0.035em', whiteSpace: 'nowrap', transformOrigin: '0% 50%',
};

const ROUNDED = `"Arial Rounded MT Bold", "SF Pro Rounded", ${FONT.sans}`;
const GEOMETRIC = `Futura, "Avenir Next", ${FONT.sans}`;

type Theme = { name: string; pill: string; bg: string; ink: string; inkW: number; font: React.CSSProperties };
const BASE_THEMES: Theme[] = [
  { name: 'Bone', pill: '#ece6da', bg: '#15120f', ink: '#17130f', inkW: 425, font: { fontFamily: FONT.sans, fontWeight: 700 } },
  { name: 'Tangerine', pill: '#ff8a3d', bg: '#1d0e17', ink: '#260e03', inkW: 384, font: { fontFamily: ROUNDED, fontWeight: 700, letterSpacing: '-0.03em' } },
  { name: 'Iris', pill: '#9d8aff', bg: '#0f0d25', ink: '#120b36', inkW: 540, font: { fontFamily: SERIF, fontWeight: 600, fontStyle: 'italic', letterSpacing: '-0.02em' } },
  { name: 'Mint', pill: '#38d690', bg: '#06181a', ink: '#03150d', inkW: 376, font: { fontFamily: GEOMETRIC, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.01em' } },
  { name: 'Sun', pill: '#ffd43b', bg: '#0f1834', ink: '#1a1404', inkW: 352, font: { fontFamily: FONT.sans, fontWeight: 800 } },
];

const snap = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3.2);

const hex = (a: string) => {
  const clean = a.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
const mixRgb = (a: string, b: string, t: number) => {
  const pa = hex(a);
  const pb = hex(b);
  return pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
};
const css = (c: number[], a = 1) => (a >= 1 ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a.toFixed(3)})`);
const lighten = (c: number[], k: number) => c.map((v) => Math.round(v + (255 - v) * k));
const darken = (c: number[], k: number) => c.map((v) => Math.round(v * (1 - k)));

// 根据中英文字符估算胶囊内字宽，确保中文词条既不裁切也不空荡
const estimateInkW = (word: string, fontSize: number) => {
  let w = 0;
  for (const ch of Array.from(word)) {
    w += /[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(ch) ? fontSize * 0.96 : fontSize * 0.62;
  }
  return Math.max(240, Math.min(760, Math.round(w)));
};

const clock = (frame: number) => {
  const raw = (frame - FIRST_BEAT) / BEAT_LEN;
  const beat = Math.min(N_BEATS, Math.max(0, Math.floor(raw) + 1));
  const beatStart = FIRST_BEAT + (beat - 1) * BEAT_LEN;
  const tInBeat = beat === 0 ? 1 : snap((frame - beatStart) / JUMP);
  const step = beat === 0 ? 0 : beat - 1 + tInBeat;
  return { beat, tInBeat, step, sinceBeat: beat === 0 ? 99 : frame - beatStart };
};

export const BeatStepListThemeCycle: React.FC = () => {
  const frame = useCurrentFrame();
  const {
    look: L,
    hasCustomProps,
    anchorTitle,
    subtitle,
    kicker,
    metricValue,
    metricLabel,
    pickBullet,
  } = useShotAdapter(DEFAULT_LOOK);

  // 构建 9 行滚动词条（5 拍激活词位在 index 2..6）
  const activeCustomWords = hasCustomProps
    ? [
        pickBullet(0, '核心逻辑'),
        pickBullet(1, '资金共识'),
        pickBullet(2, '量价共振'),
        pickBullet(3, '纪律防守'),
        metricValue || anchorTitle || pickBullet(0, '锁定主线'),
      ]
    : null;

  const words = activeCustomWords
    ? [
        activeCustomWords[3],
        activeCustomWords[4],
        ...activeCustomWords,
        activeCustomWords[0],
        activeCustomWords[1],
      ]
    : DEFAULT_WORDS;

  const maxWordLen = Math.max(...words.map((w) => w.length));
  const wordFs = hasCustomProps ? (maxWordLen > 6 ? 88 : maxWordLen > 4 ? 108 : FS) : FS;

  // 终态第 5 拍接入 --theme 的 look 色板，让收尾定格与全片主题融为一体
  const themes: Theme[] = BASE_THEMES.map((th, idx) => {
    const w = words[START_IDX + idx] || '';
    const inkW = hasCustomProps ? estimateInkW(w, wordFs) : th.inkW;
    if (hasCustomProps && idx === BASE_THEMES.length - 1) {
      return {
        ...th,
        name: L.name.toUpperCase(),
        pill: L.accent,
        bg: L.dark ? L.bg[1] : '#141722',
        ink: L.onAccent,
        inkW,
      };
    }
    return { ...th, inkW };
  });

  const { beat, tInBeat, step, sinceBeat } = clock(frame);

  // 三通道 —— 1) 列表上移一行
  const listY = -step * ROW_H;
  const vy = velocity((f) => -clock(f).step * ROW_H, frame);

  // 2) 胶囊 / 3) 场底色：同一个 tInBeat 逐通道 cross-mix
  const prev = themes[Math.max(0, beat - 1)];
  const now = themes[beat];
  const mixT = beat === 0 ? 1 : tInBeat;
  const pill = mixRgb(prev.pill, now.pill, mixT);
  const bg = mixRgb(prev.bg, now.bg, mixT);
  const bgColor = css(bg);
  const pillW = mix(prev.inkW, now.inkW, mixT) + PAD_L + PAD_R;

  // 胶囊落位 squash（骨骼 100% 冻结）
  const sy = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [1.14, 0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sx = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.97, 1.01, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const hit = beat === 0 ? 0 : Math.exp(-sinceBeat / 3.2);

  // 入场（0–16f）& 全程极缓推镜
  const open = ramp(frame, 2, 16, EASE.snappy);
  const listIn = ramp(frame, 4, 18, EASE.out);
  const cam = mix(1, 1.03, ramp(frame, 0, BEAT_STEP_LIST_THEME_CYCLE_DURATION, EASE.smooth));

  const listPos = START_IDX + step;
  const LAST = FIRST_BEAT + (N_BEATS - 1) * BEAT_LEN;

  const leadText = hasCustomProps ? (metricLabel || (anchorTitle ? anchorTitle.slice(0, 4) : '聚焦')) : 'Make it';
  const leadFs = hasCustomProps && leadText.length > 3 ? 96 : FS;
  const footerTagline = hasCustomProps ? (subtitle || anchorTitle || PITCH.en.taglines[5]) : PITCH.en.taglines[5];

  return (
    <AbsoluteFill style={{ background: bgColor, overflow: 'hidden', fontFamily: FONT.sans }}>
      {/* 场：左上冷白主光 + 胶囊同色相大光晕 */}
      <AbsoluteFill style={{
        background:
          `radial-gradient(ellipse 60% 70% at 62% ${(CY / 1080) * 100}%, ${css(pill, 0.2 + 0.06 * hit)} 0%, ${css(pill, 0.06)} 45%, ${css(pill, 0)} 75%),` +
          `radial-gradient(ellipse 55% 55% at 18% 0%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 70%)`,
      }} />

      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: `${PILL_X}px ${CY}px` }}>
        {/* 词列表（胶囊外层） */}
        <SpeedBlur vx={0} vy={vy} amount={0.16} max={9}>
          <div style={{
            position: 'absolute', left: 0, right: 0, top: CY - ROW_H / 2 - START_IDX * ROW_H,
            transform: `translateY(${(listY + (1 - listIn) * 40).toFixed(2)}px)`,
          }}>
            {words.map((w, i) => {
              const d = Math.abs(i - listPos);
              const op = Math.max(0, 0.42 - 0.15 * Math.max(0, d - 1)) * listIn;
              const sc = 1 - Math.min(0.14, 0.05 * Math.max(0, d - 0.5));
              const blur = Math.max(0, d - 1.2) * 3.5 + (1 - listIn) * 10;
              return (
                <div key={`${i}-${w}`} style={{ height: ROW_H, position: 'relative' }}>
                  <span style={{
                    ...wordBox, fontSize: wordFs, left: WORD_X, fontFamily: FONT.sans, fontWeight: 700,
                    color: `rgba(255,255,255,${op.toFixed(3)})`,
                    transform: `scale(${sc.toFixed(4)})`,
                    filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
                  }}>{w}</span>
                </div>
              );
            })}
          </div>
        </SpeedBlur>

        {/* 中央固定胶囊 = 透镜 */}
        <div style={{
          position: 'absolute', left: PILL_X, top: CY - PILL_H / 2, width: pillW, height: PILL_H,
          transformOrigin: '0% 50%', transform: `scale(${(sx * mix(0.55, 1, open)).toFixed(4)}, ${sy.toFixed(4)})`,
          opacity: Math.min(1, open * 2.5), borderRadius: PILL_H / 2, overflow: 'hidden',
          background: `linear-gradient(180deg, ${css(lighten(pill, 0.16 + 0.07 * hit))} 0%, ${css(lighten(pill, 0.03 * hit))} 50%, ${css(darken(pill, 0.1))} 100%)`,
          boxShadow: [
            'inset 0 2px 0 rgba(255,255,255,0.5)',
            'inset 0 -3px 8px rgba(0,0,0,0.12)',
            '0 3px 6px rgba(0,0,0,0.35)',
            `0 30px 90px -20px ${css(pill, 0.5 + 0.25 * hit)}`,
            `0 0 ${(40 + 60 * hit).toFixed(1)}px ${css(pill, 0.18 + 0.2 * hit)}`,
          ].join(', '),
        }}>
          <SpeedBlur vx={0} vy={vy} amount={0.16} max={9}>
            <div style={{
              position: 'absolute', left: 0, right: 0, top: PILL_H / 2 - ROW_H / 2 - START_IDX * ROW_H,
              transform: `translateY(${listY.toFixed(2)}px)`,
            }}>
              {words.map((w, i) => {
                const k = i - START_IDX;
                const th = k >= 0 && k < themes.length ? themes[k] : null;
                return (
                  <div key={`${i}-${w}`} style={{ height: ROW_H, position: 'relative' }}>
                    <span style={{
                      ...wordBox, fontSize: wordFs, left: PAD_L, fontFamily: FONT.sans, fontWeight: 700, ...(th ? th.font : null),
                      color: th ? th.ink : themes[0].ink, opacity: Math.min(1, open * 2),
                    }}>{w}</span>
                  </div>
                );
              })}
            </div>
          </SpeedBlur>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: PILL_H * 0.45, background: 'linear-gradient(rgba(255,255,255,0.18), rgba(255,255,255,0))', pointerEvents: 'none' }} />
        </div>

        {/* 左侧锚定词：细体 + 右对齐贴着胶囊 */}
        <div style={{
          position: 'absolute', left: LEFT, width: LEAD_W, top: CY - leadFs * 0.62, textAlign: 'right',
          fontSize: leadFs, fontWeight: 300, letterSpacing: '-0.035em', lineHeight: 1.2, color: 'rgba(255,255,255,0.94)',
          whiteSpace: 'nowrap',
        }}>
          <TextReveal text={leadText} by="word" variant="blur" start={2} each={16} gap={4} />
        </div>
      </AbsoluteFill>

      {/* 视口上下羽化 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: `linear-gradient(${bgColor} 34%, ${css(bg, 0)})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: `linear-gradient(${css(bg, 0)}, ${bgColor} 62%)` }} />

      {/* 顶栏 */}
      <div style={{ position: 'absolute', left: MARGIN, top: 96, opacity: ramp(frame, 0, 12, EASE.out) }}>
        {hasCustomProps && kicker ? (
          <div style={{ fontFamily: FONT.mono, fontSize: 26, fontWeight: 600, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.72)' }}>
            {kicker}
          </div>
        ) : (
          <ShotcraftWordmark size={30} markScale={1.6} gap={14} tone="dark" />
        )}
      </div>
      <div style={{
        position: 'absolute', right: MARGIN, top: 98, display: 'flex', alignItems: 'baseline', gap: 18,
        opacity: ramp(frame, 0, 12, EASE.out), fontVariantNumeric: 'tabular-nums',
      }}>
        <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: '0.16em', color: 'rgba(255,255,255,0.5)' }}>
          {hasCustomProps ? 'STEP' : 'THEME'}
        </span>
        <span style={{ display: 'inline-block', height: 38, overflow: 'hidden', fontFamily: FONT.mono, fontSize: 32, fontWeight: 500, color: '#fff' }}>
          <span style={{ display: 'block', transform: `translateY(${(-(beat - 1 + (beat === 0 ? 1 : tInBeat)) * 38).toFixed(2)}px)` }}>
            {themes.map((_, k) => <span key={k} style={{ display: 'block', height: 38, lineHeight: '38px' }}>{String(k + 1).padStart(2, '0')}</span>)}
          </span>
        </span>
        <span style={{ fontFamily: FONT.mono, fontSize: 32, color: 'rgba(255,255,255,0.4)' }}>/ 05</span>
      </div>

      {/* 左下：五枚色票 */}
      <div style={{ position: 'absolute', left: MARGIN, top: 900, display: 'flex', alignItems: 'center', gap: 22 }}>
        {themes.map((t, k) => {
          const cur = k === beat;
          const pop = cur ? (beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.7, 1.12, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : 1;
          const appear = ramp(frame, 6 + k * 2, 12, EASE.overshoot);
          return (
            <div key={k} style={{
              width: 46, height: 46, borderRadius: 23, background: t.pill,
              transform: `scale(${((cur ? 1 : 0.62) * pop * appear).toFixed(4)})`, opacity: cur ? 1 : k < beat ? 0.55 : 0.32,
              boxShadow: cur ? `0 0 0 5px ${bgColor}, 0 0 0 7px rgba(255,255,255,0.85), 0 0 30px ${alpha(t.pill, 0.6)}` : 'none',
            }} />
          );
        })}
        <span style={{
          marginLeft: 18, fontSize: 32, fontWeight: 600, color: 'rgba(255,255,255,0.88)', letterSpacing: '-0.01em',
          opacity: ramp(frame, 8, 12, EASE.out),
        }}>{now.name}</span>
      </div>

      {/* 末拍余波：口号逐词升起 */}
      <div style={{
        position: 'absolute', right: MARGIN, top: 896, fontSize: 40, fontWeight: 500,
        color: 'rgba(255,255,255,0.72)', letterSpacing: '-0.015em', whiteSpace: 'nowrap',
      }}>
        <TextReveal text={footerTagline} by="word" variant="rise" start={LAST + 6} each={16} gap={3} />
      </div>

      <Vignette strength={0.5} inner={0.42} color="#020306" />
      <Grain opacity={0.09} blend="soft-light" />
    </AbsoluteFill>
  );
};
