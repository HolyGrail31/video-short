// @shotcraft-adapted
// voice-waveform-live —— 录音胶囊实时声纹 + 逐词转写收进消息气泡
// 时间表（30fps，共 172f）：0–14 胶囊入场 → 15–57 第一句逐词转写 → 57–80 停顿闪烁 → 80–124 第二句逐词转写 → 126 提交塌缩 + 收进消息气泡 → 152–172 hold
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha } from '../../_fixtures/Look';
import { BRAND } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const VOICE_WAVEFORM_LIVE_DURATION = 172;

const DEFAULT_LOOK = LOOKS.sand;

const mulberry32 = (a: number) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// 值噪声：整数采样点取种子随机值，采样点之间平滑插值
const noiseAt = (x: number) => {
  const i = Math.floor(x);
  const fr = x - i;
  const a = mulberry32(i * 7919 + 13)();
  const b = mulberry32((i + 1) * 7919 + 13)();
  const s = fr * fr * (3 - 2 * fr);
  return a + (b - a) * s;
};

// 说话包络（按"声音发生时刻"计）：说→停→说
const envelope = (t: number) => {
  const seg = (a: number, b: number, rise = 5, fall = 7) =>
    interpolate(t, [a, a + rise, b - fall, b], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const talk = Math.max(seg(15, 57), seg(80, 124));
  const syllable = 0.55 + 0.45 * noiseAt(t / 4.5 + 200);
  return talk * syllable;
};

const N_BARS = 64;
const SCROLL = 1.6; // 帧/采样点：滚动速度
const MAX_H = 150;
const SUBMIT = 126;

// 默认逐词转写：词在它那一拍的音节起点出现
const DEFAULT_LINES: { w: string; at: number }[][] = [
  [{ w: 'Make', at: 17 }, { w: 'a', at: 22 }, { w: 'launch', at: 25 }, { w: 'film', at: 32 }, { w: 'for', at: 40 }, { w: 'Friday,', at: 45 }],
  [{ w: 'open', at: 82 }, { w: 'with', at: 88 }, { w: 'a', at: 92 }, { w: 'crash', at: 102 }, { w: 'zoom.', at: 112 }],
];

const CAP = { w: 1240, h: 196, cy: 760 };
const TEXT_CY = 372;

const isCjkText = (s: string) => /[\u4e00-\u9fff]/.test(s);

const visualLen = (s: string) => {
  let u = 0;
  for (const ch of s) u += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.7 : 1;
  return u;
};

// 中英双语切词：中文按 2 字语义块切分并保留标点粘连，英文按空格切分
const splitVoiceTokens = (raw: string): string[] => {
  const text = raw.trim();
  if (!text) return [];
  if (!isCjkText(text)) return text.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  const chars = Array.from(text);
  let buf = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (buf) { tokens.push(buf); buf = ''; }
      continue;
    }
    if (/[，。！？、；：,.!?;:]/.test(ch)) {
      if (buf) { tokens.push(buf + ch); buf = ''; }
      else if (tokens.length > 0) tokens[tokens.length - 1] += ch;
      else tokens.push(ch);
      continue;
    }
    buf += ch;
    const isAsciiWord = /^[A-Za-z0-9.%+-]+$/.test(buf);
    if (!isAsciiWord && buf.length >= 2) {
      tokens.push(buf);
      buf = '';
    }
  }
  if (buf) tokens.push(buf);
  return tokens;
};

const distributeTokens = (tokens: string[], start: number, end: number): { w: string; at: number }[] => {
  if (tokens.length === 0) return [];
  if (tokens.length === 1) return [{ w: tokens[0], at: start }];
  return tokens.map((w, idx) => ({
    w,
    at: Math.round(mix(start, end, idx / (tokens.length - 1))),
  }));
};

export const VoiceWaveformLive: React.FC = () => {
  const f = useCurrentFrame();
  const { look: L, hasCustomProps, anchorTitle, subtitle, kicker, metricValue, metricLabel, pickBullet } = useShotAdapter(DEFAULT_LOOK);

  const line1Text = anchorTitle || '核心观点正在生成，';
  const line2Text = subtitle || pickBullet(0, metricValue ? `${metricLabel || '关键信号'} ${metricValue}` : '重点逻辑已实时捕捉。');
  const lines = hasCustomProps
    ? [
        distributeTokens(splitVoiceTokens(line1Text), 17, 45),
        distributeTokens(splitVoiceTokens(line2Text), 82, 112),
      ].filter((ln) => ln.length > 0)
    : DEFAULT_LINES;

  const isCjk = hasCustomProps && (isCjkText(line1Text) || isCjkText(line2Text));
  const maxVisual = hasCustomProps ? Math.max(visualLen(line1Text), visualLen(line2Text)) : 18;
  const textFs = maxVisual <= 18 ? 92 : maxVisual <= 24 ? 74 : maxVisual <= 32 ? 58 : 48;

  // ── 入场 ──
  const inT = ramp(f, 0, 14, EASE.snappy);
  const labelT = ramp(f, 6, 12, EASE.out);

  // ── 提交 ──
  const submitted = f >= SUBMIT;
  const btnPress = interpolate(f, [SUBMIT, SUBMIT + 3, SUBMIT + 9], [1, 0.82, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const collapse = mix(1, 0.06, ramp(f, SUBMIT, 12, EASE.exit));
  const arrowOut = ramp(f, SUBMIT + 1, 6, EASE.exit);
  const checkIn = ramp(f, SUBMIT + 4, 8, EASE.overshoot);
  const toBubble = ramp(f, SUBMIT + 2, 22, EASE.swift);
  const bubbleFill = ramp(f, SUBMIT + 6, 10, EASE.out);
  const sentT = ramp(f, SUBMIT + 14, 12, EASE.out);
  const idle = ramp(f, SUBMIT + 14, 14, EASE.swift);

  // ── 声纹 ──
  const bars = Array.from({ length: N_BARS }, (_, i) => {
    const sampleT = f - (N_BARS - 1 - i) * SCROLL;
    const env = sampleT < 0 ? 0 : envelope(sampleT);
    const center = Math.pow(Math.sin((i / (N_BARS - 1)) * Math.PI), 0.8);
    const jitter = 0.35 + 0.65 * noiseAt(sampleT * 1.7 + i * 0.13);
    return Math.max(6, env * center * jitter * MAX_H * collapse);
  });
  const nowEnv = submitted ? 0 : envelope(f);
  const level = (bars.slice(-12).reduce((a, b) => a + b, 0) / 12 / MAX_H) * collapse;

  // 计时（说话时长，提交后停住）
  const secs = Math.min(f, SUBMIT) / 30;
  const timer = `0:${String(Math.floor(Math.max(0, secs - 0.4))).padStart(2, '0')}`;

  // 转写尾光标：说话中常亮、停顿闪烁、提交后消失
  const allWords = lines.flat();
  const visibleWords = allWords.filter((w) => f >= w.at);
  const lastWord = visibleWords[visibleWords.length - 1];
  const lastAt = lastWord?.at ?? -99;
  const talking = nowEnv > 0.05;
  const caretOn = !submitted && f > 14 && (talking || Math.floor((f - lastAt) / 8) % 2 === 0);

  // 转写 → 气泡：上移 + 缩到 0.72
  const textScale = mix(1, 0.72, toBubble);
  const textY = mix(TEXT_CY, 330, toBubble);
  const hintO = ramp(f, 4, 10, EASE.out) * (1 - ramp(f, 15, 4, EASE.linear));
  const inkToWhite = bubbleFill;

  const bubbleTextTarget = L.onAccent || '#fff8f0';

  const renderWord = (w: { w: string; at: number }, k: number, isLastGlobal: boolean) => {
    const p = ramp(f, w.at, 8, EASE.snappy);
    const fresh = 1 - ramp(f, w.at + 3, 6, EASE.linear);
    const c = inkToWhite > 0 ? mixColor(L.ink, bubbleTextTarget, inkToWhite) : mixColor(L.ink, L.accent, fresh);
    return (
      <span key={k} style={{
        display: 'inline-block', marginRight: isCjk ? '0.06em' : '0.24em', opacity: p, color: c,
        filter: p < 1 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined,
        transform: `translateY(${((1 - p) * 0.22).toFixed(3)}em)`,
      }}>
        {w.w}
        {caretOn && isLastGlobal && (
          <span style={{ display: 'inline-block', width: 6, height: '0.8em', verticalAlign: '-0.08em', marginLeft: '0.08em', marginRight: '-0.12em', borderRadius: 3, background: L.accent }} />
        )}
      </span>
    );
  };

  const capBg = L.dark
    ? `linear-gradient(180deg, ${L.surface2} 0%, ${L.surface} 100%)`
    : 'linear-gradient(180deg, #fffcf7 0%, #f8f1e7 100%)';
  const capInset = L.dark ? 'rgba(255,255,255,0.08)' : '#ffffff';
  const micIdleTarget = L.dark ? '#3a3c42' : '#d9cfc2';
  const submitBtnBg = L.dark
    ? `linear-gradient(180deg, ${L.ink}, ${L.ink2})`
    : 'linear-gradient(180deg, #2c241b, #191410)';
  const submitIconColor = L.dark ? L.bg[1] : '#fff8f0';

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.0 }} fill={{ x: 0.78, y: 0.9 }} breathe={0.4}>
        {/* 胶囊下的地面暖光：随"现在"的音量亮灭 */}
        <div style={{
          position: 'absolute', left: 960 - 820, top: CAP.cy - 40, width: 1640, height: 420,
          background: `radial-gradient(ellipse 50% 46% at 50% 40%, ${alpha(L.accent, 0.08 + 0.22 * level)} 0%, ${alpha(L.accent, 0)} 70%)`,
          opacity: inT,
        }} />
      </Stage>

      {/* ── 实时转写 / 消息气泡 ── */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: textY, height: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
      }}>
        <div style={{ position: 'relative', transform: `translateY(-50%) scale(${textScale.toFixed(4)})`, transformOrigin: '50% 50%' }}>
          {/* 气泡底 */}
          <div style={{
            position: 'absolute', left: -64, right: -64, top: -44, bottom: -44, borderRadius: 64,
            background: L.accent, opacity: bubbleFill,
            borderBottomRightRadius: mix(64, 18, bubbleFill),
            boxShadow: `0 30px 70px -26px ${alpha(L.shadow, 0.55 * bubbleFill)}, 0 8px 20px -8px ${alpha(L.shadow, 0.3 * bubbleFill)}`,
          }} />
          <div style={{ position: 'relative', fontSize: textFs, fontWeight: 760, letterSpacing: '-0.035em', lineHeight: 1.14, textAlign: 'left', whiteSpace: 'nowrap' }}>
            {lines.map((line, li) => (
              <div key={li} style={{ minHeight: '1.14em' }}>
                {line.map((w, k) => renderWord(w, k, w === lastWord))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 开口前的提示语：首词落下前淡出 */}
      {hintO > 0.01 && (
        <div style={{
          position: 'absolute', left: 0, right: 0, top: TEXT_CY - 52, textAlign: 'center',
          fontSize: hasCustomProps ? 72 : 92, fontWeight: 760, letterSpacing: '-0.035em',
          color: alpha(L.ink3, 0.55), opacity: hintO, filter: `blur(${((1 - hintO) * 6).toFixed(2)}px)`,
        }}>
          {hasCustomProps ? (kicker ? `${kicker}…` : '正在实时捕捉语音…') : 'Describe your next shot…'}
        </div>
      )}

      {/* Sent 行 */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 492, textAlign: 'center', fontSize: 32, fontWeight: 550, color: L.ink2,
        opacity: sentT, transform: `translateY(${((1 - sentT) * 16).toFixed(2)}px)`,
      }}>
        <span style={{ color: L.accent }}>✓</span>&nbsp; {hasCustomProps ? `已收录 · ${metricValue || kicker || '核心纪要'}` : `Sent to ${BRAND.short}`} · {timer}
      </div>

      {/* 标签：listening */}
      <div style={{
        position: 'absolute', left: 960 - CAP.w / 2 + 24, top: CAP.cy - CAP.h / 2 - 62, display: 'flex', alignItems: 'center', gap: 14,
        fontSize: 32, fontWeight: 600, color: L.ink2, letterSpacing: '-0.01em',
        opacity: labelT * (1 - idle), transform: `translateY(${((1 - labelT) * 10).toFixed(2)}px)`,
      }}>
        <span style={{ width: 14, height: 14, borderRadius: 7, background: L.accent, boxShadow: `0 0 0 ${(4 + 6 * nowEnv).toFixed(1)}px ${alpha(L.accent, 0.18)}` }} />
        {hasCustomProps ? `${kicker || '实时语音'} 正在转写` : `${BRAND.short} is listening`}
      </div>

      {/* ── 胶囊 ── */}
      <div style={{
        position: 'absolute', left: 960 - CAP.w / 2, top: CAP.cy - CAP.h / 2 + 24 * idle, width: CAP.w, height: CAP.h, borderRadius: CAP.h / 2,
        opacity: inT, transform: `scale(${(mix(1.04, 1, inT) * mix(1, 0.94, idle)).toFixed(4)})`,
        filter: inT < 1 ? `blur(${((1 - inT) * 6).toFixed(2)}px)` : undefined,
        background: capBg,
        boxShadow: `inset 0 1.5px 0 ${capInset}, inset 0 0 0 1px ${L.line}, 0 2px 4px ${alpha(L.shadow, 0.12)}, 0 40px 80px -30px ${alpha(L.shadow, 0.45)}, 0 14px 30px -12px ${alpha(L.shadow, 0.22)}`,
        display: 'flex', alignItems: 'center', padding: '0 38px', gap: 30, boxSizing: 'border-box',
      }}>
        {/* 麦克风钮：强调色底，说话时外扩呼吸环 */}
        <div style={{ position: 'relative', width: 120, height: 120, flex: 'none' }}>
          {[0, 1].map((k) => (
            <div key={k} style={{
              position: 'absolute', inset: -(8 + (14 + k * 14) * nowEnv), borderRadius: '50%',
              background: alpha(L.accent, (0.14 - k * 0.06) * Math.min(1, nowEnv * 1.6)),
            }} />
          ))}
          <div style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            background: idle > 0 ? mixColor(L.accent, micIdleTarget, idle) : L.accent,
            boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.35), 0 8px 20px -8px ${alpha(L.accent, 0.6 * (1 - idle))}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width={56} height={56} viewBox="0 0 24 24" fill="none">
              <rect x={8.5} y={3} width={7} height={12} rx={3.5} fill={L.onAccent} />
              <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" stroke={L.onAccent} strokeWidth={1.9} strokeLinecap="round" />
              <path d="M12 18v3M9 21h6" stroke={L.onAccent} strokeWidth={1.9} strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* 声纹 */}
        <div style={{
          flex: 1, height: 160, display: 'flex', alignItems: 'center', gap: 5, overflow: 'hidden',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 14%, #000 100%)',
          maskImage: 'linear-gradient(90deg, transparent 0%, #000 14%, #000 100%)',
        }}>
          {bars.map((h, i) => {
            const k = Math.min(1, h / MAX_H);
            const age = i / (N_BARS - 1);
            const quiet = h <= 7 || collapse < 0.25;
            return (
              <div key={i} style={{
                flex: 1, height: h, borderRadius: 99,
                background: quiet
                  ? alpha(L.ink3, 0.55)
                  : `linear-gradient(180deg, ${alpha(L.accent2, 0.6 + 0.4 * age)} 0%, ${alpha(L.accent, 0.65 + 0.35 * age)} 50%, ${alpha(L.accent2, 0.6 + 0.4 * age)} 100%)`,
                boxShadow: !quiet && i === N_BARS - 1 && !submitted ? `0 0 14px ${alpha(L.accent, 0.5 * k)}` : undefined,
              }} />
            );
          })}
        </div>

        {/* 计时 */}
        <div style={{ fontSize: 32, fontWeight: 600, color: L.ink2, fontVariantNumeric: 'tabular-nums', width: 70, textAlign: 'right', flex: 'none' }}>{timer}</div>

        {/* 提交钮：箭头上飞、对勾落入 */}
        <div style={{
          position: 'relative', width: 120, height: 120, borderRadius: 60, flex: 'none', overflow: 'hidden',
          background: submitBtnBg, transform: `scale(${btnPress.toFixed(4)})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.14), 0 10px 24px -8px ${alpha(L.shadow, 0.6)}`,
        }}>
          <svg width={52} height={52} viewBox="0 0 24 24" style={{ position: 'absolute', opacity: 1 - arrowOut, transform: `translateY(${(-30 * arrowOut).toFixed(2)}px)` }}>
            <path d="M12 20V5M12 5l-6.5 6.5M12 5l6.5 6.5" stroke={submitIconColor} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          {checkIn > 0.001 && (
            <svg width={54} height={54} viewBox="0 0 24 24" style={{ position: 'absolute', opacity: Math.min(1, checkIn * 1.4), transform: `translateY(${(16 * (1 - checkIn)).toFixed(2)}px) scale(${(0.7 + 0.3 * checkIn).toFixed(3)})` }}>
              <path d="M5.5 12.5l4.2 4.2L18.5 7.8" stroke={submitIconColor} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 两个 hex 颜色按 t 混合 → rgb()
function mixColor(a: string, b: string, t: number) {
  const parseHex = (h: string) => {
    const clean = h.startsWith('#') && h.length === 7 ? h : '#888888';
    return [1, 3, 5].map((i) => parseInt(clean.slice(i, i + 2), 16));
  };
  const A = parseHex(a);
  const B = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}
