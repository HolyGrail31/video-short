// @shotcraft-adapted
// title-demote-to-label —— 大标题降格为节标签（两式串播）
// 时间表（30fps，共 246f）：A 0–16 显影 → 36–62 降格 + 48 内容生长 → 112–124 A退场 → B 118–134 显影 → 136–164 选区扫入撤出 → 166–192 降格 + 178 内容生长 → 226–246 hold
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { EASE, SpeedBlur, bezier, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Look, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';
import { useShotAdapter } from '../../components/ShotPropsContext';

export const TITLE_DEMOTE_TO_LABEL_DURATION = 246;

const DEFAULT_LOOK = LOOKS.paper;
const B0 = 112; // B 式（转场）起点
const MARGIN = 120; // 网格左边距
const HERO = 220; // 标题基准字号
const LABEL_SCALE = 0.22; // 降格终点缩放（≈48px）
const SLOT = { x: MARGIN + 96, y: 196 }; // 标签槽（左中锚点）；前面留给「01 /」
const DEMOTE_EASE = bezier(0.6, 0, 0.18, 1); // 起步果断、落点很软的不对称 in-out

const visualLen = (s: string) => {
  let u = 0;
  for (const ch of s) u += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.75 : 1;
  return u;
};

const fitHeroSize = (word: string) => {
  const len = visualLen(word);
  if (len <= 6.5) return HERO;
  if (len <= 10) return 168;
  if (len <= 14) return 132;
  return 104;
};

const cardStyle = (L: Look): React.CSSProperties => ({
  position: 'relative', width: 536, height: 430, borderRadius: 22, background: L.surface,
  border: `1px solid ${L.line}`,
  boxShadow: `inset 0 1px 0 ${L.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)'}, ${softShadow(10, { color: L.shadow, strength: 0.9 })}`,
  padding: '34px 36px', boxSizing: 'border-box', overflow: 'hidden',
});

// ───────────── 生长块：裁切从左揭开 + 上移 + 淡入（内容不变形） ─────────────
const Grow: React.FC<{ frame: number; at: number; dur?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  frame, at, dur = 20, children, style,
}) => {
  const p = ramp(frame, at, dur, EASE.out);
  return (
    <div style={{
      opacity: Math.min(1, p * 1.6),
      transform: `translateY(${((1 - p) * 30).toFixed(2)}px)`,
      clipPath: p < 1 ? `inset(-60px ${((1 - (0.3 + 0.7 * p)) * 100).toFixed(2)}% -60px -20px)` : undefined,
      ...style,
    }}>
      {children}
    </div>
  );
};

const Tag: React.FC<{ label: string; L: Look; color?: string; inverted?: boolean }> = ({ label, L, color, inverted }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 10, ...type(22, 700, { caps: true, mono: true }),
    letterSpacing: '0.14em', color: inverted ? alpha(L.surface, 0.72) : L.ink2,
  }}>
    <span style={{ width: 10, height: 10, borderRadius: 5, background: color ?? L.accent }} />
    {label}
  </span>
);

// ───────────── A：取景（导语 + 配方卡 / 评价 / 节拍三张卡） ─────────────
const ContentA: React.FC<{
  frame: number;
  at: number;
  L: Look;
  hasCustomProps: boolean;
  hasMedia: boolean;
  anchorTitle: string;
  subtitle: string;
  kicker: string;
  metricValue: string;
  metricLabel: string;
  pickBullet: (idx: number, fallback: string) => string;
  pickImage: (idx: number, fallback: string) => string;
}> = ({ frame, at, L, hasCustomProps, hasMedia, anchorTitle, subtitle, kicker, metricValue, metricLabel, pickBullet, pickImage }) => {
  const t = (k: number) => at + k;
  const baseCard = cardStyle(L);
  const leadText = subtitle || anchorTitle || '核心拆解与多维视角';
  const leadFs = visualLen(leadText) > 26 ? 46 : 60;

  const c1Title = pickBullet(0, anchorTitle || '核心信号锁定');
  const c1Desc = pickBullet(1, subtitle || '直接穿透表象，锁定核心驱动逻辑。');
  const c2Quote = subtitle || pickBullet(1, anchorTitle || '结构性信号已在关键节点完成确认。');
  const c3Title = metricValue ? `${metricValue}${metricLabel ? ` · ${metricLabel}` : ''}` : pickBullet(2, '节奏与趋势共振');

  return (
    <div style={{ position: 'absolute', left: MARGIN, top: 262, width: 1680 }}>
      <Grow frame={frame} at={t(8)} dur={18}>
        <div style={{ height: 1.5, background: alpha(L.ink, 0.85) }} />
      </Grow>
      <Grow frame={frame} at={t(6)} style={{ marginTop: 40 }}>
        {hasCustomProps ? (
          <div style={{ ...type(leadFs, 650), color: L.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {leadText}
          </div>
        ) : (
          <div style={{ ...type(60, 650), color: L.ink, whiteSpace: 'nowrap' }}>
            Pick a shot. <span style={{ color: L.ink3 }}>Each one comes with a recipe.</span>
          </div>
        )}
      </Grow>
      <div style={{ display: 'flex', gap: 36, marginTop: 56 }}>
        <Grow frame={frame} at={t(10)} dur={22}>
          <div style={baseCard}>
            <Tag label={hasCustomProps ? (kicker || '要点 01') : 'Recipe card'} L={L} />
            {hasMedia ? (
              <>
                <div style={{ marginTop: 20, width: '100%', height: 196, borderRadius: 12, overflow: 'hidden', border: `1px solid ${L.line}` }}>
                  <Img src={pickImage(0, 'textures/live/card1.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <div style={{ ...type(30, 700), color: L.ink, marginTop: 18, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c1Title}
                </div>
              </>
            ) : (
              <>
                <div style={{ ...type(42, 700), color: L.ink, marginTop: 26, lineHeight: 1.16 }}>
                  {hasCustomProps ? c1Title : 'Crash zoom punch'}
                </div>
                <div style={{ ...type(30, 400), color: L.ink2, marginTop: 18, lineHeight: 1.38 }}>
                  {hasCustomProps ? c1Desc : 'Slam into the one number that matters.'}
                </div>
              </>
            )}
            <div style={{ position: 'absolute', left: 36, right: 36, bottom: 30, display: 'flex', justifyContent: 'space-between', ...type(22, 500, { mono: true }), color: L.ink3 }}>
              <span>{hasCustomProps ? (kicker || 'focus / key-01') : 'camera / punch-in'}</span>
              <span>{hasCustomProps ? '01 / 03' : '18f'}</span>
            </div>
          </div>
        </Grow>
        <Grow frame={frame} at={t(16)} dur={22}>
          <div style={{ ...baseCard, background: L.dark ? L.surface2 : L.ink, border: L.dark ? `1px solid ${L.line}` : 'none' }}>
            <Tag label={hasCustomProps ? '核心判断' : 'Review'} L={L} color={L.accent} inverted={!L.dark} />
            {hasCustomProps ? (
              <div style={{ ...type(visualLen(c2Quote) > 24 ? 36 : 44, 650), lineHeight: 1.28, color: L.dark ? L.ink : L.surface, marginTop: 28 }}>
                “{c2Quote}”
              </div>
            ) : (
              <div style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontSize: 52, lineHeight: 1.12, fontStyle: 'italic', color: L.dark ? L.ink : L.surface, marginTop: 26, letterSpacing: '-0.015em' }}>
                “Camera moves I’d have keyframed for a <span style={{ color: L.accent }}>week</span>.”
              </div>
            )}
            <div style={{ position: 'absolute', left: 36, right: 36, bottom: 30, ...type(22, 500, { mono: true }), color: L.dark ? L.ink3 : alpha(L.surface, 0.5) }}>
              {hasCustomProps ? (metricLabel || 'Verified insight · 02') : 'Saved from launch day · 03:12'}
            </div>
          </div>
        </Grow>
        <Grow frame={frame} at={t(24)} dur={22}>
          <div style={baseCard}>
            <Tag label={hasCustomProps ? '趋势节拍' : 'Beat grid'} L={L} color={L.accent2} />
            <div style={{ ...type(visualLen(c3Title) > 18 ? 34 : 42, 700), color: L.ink, marginTop: 26, lineHeight: 1.16 }}>
              {hasCustomProps ? c3Title : 'Launch BGM, 128 BPM'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 120, marginTop: 30 }}>
              {Array.from({ length: 34 }, (_, i) => {
                const hgt = 18 + 90 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43));
                return <span key={i} style={{ width: 7, height: hgt, borderRadius: 4, background: i < 13 ? L.accent2 : alpha(L.ink, 0.18) }} />;
              })}
            </div>
            <div style={{ position: 'absolute', left: 36, right: 36, bottom: 30, display: 'flex', justifyContent: 'space-between', ...type(22, 500, { mono: true }), color: L.ink3 }}>
              <span>{hasCustomProps ? (metricLabel || '信号同步') : 'Cuts on the beat'}</span>
              <span>{hasCustomProps ? (metricValue || '03 / 03') : '00:32'}</span>
            </div>
          </div>
        </Grow>
      </div>
    </div>
  );
};

// ───────────── B：分镜脚本 + 句内选区 → 连线 → 匹配镜头卡 ─────────────
const ContentB: React.FC<{
  frame: number;
  at: number;
  L: Look;
  hasCustomProps: boolean;
  hasMedia: boolean;
  anchorTitle: string;
  subtitle: string;
  kicker: string;
  metricValue: string;
  metricLabel: string;
  pickBullet: (idx: number, fallback: string) => string;
  pickImage: (idx: number, fallback: string) => string;
}> = ({ frame, at, L, hasCustomProps, hasMedia, anchorTitle, subtitle, kicker, metricValue, metricLabel, pickBullet, pickImage }) => {
  const sel = ramp(frame, at + 20, 12, EASE.swift);
  const wire = ramp(frame, at + 30, 12, EASE.swift);
  const SEL = alpha(L.accent, 0.2);
  const baseCard = cardStyle(L);

  const l1 = pickBullet(0, anchorTitle || '第一阶段关键信号浮现，');
  const l2 = pickBullet(1, '多维度数据持续验证，核心在于');
  const l3 = subtitle || pickBullet(2, metricValue || '决定性的结构拐点已经确认。');
  const l4 = pickBullet(3, '后续跟踪资金承接与节奏延续。');

  const maxLineLen = Math.max(visualLen(l1), visualLen(l2), visualLen(l3), visualLen(l4));
  const bodyFs = hasCustomProps ? (maxLineLen > 24 ? 40 : 48) : 58;
  const body: React.CSSProperties = { ...type(bodyFs, 450), lineHeight: 1.5, color: L.ink2, whiteSpace: 'nowrap' };
  const wireY = hasCustomProps ? Math.round(bodyFs * 1.5 * 2.5) : 217;

  return (
    <div style={{ position: 'absolute', left: MARGIN, top: 262, width: 1680 }}>
      <Grow frame={frame} at={at + 6} dur={18}>
        <div style={{ height: 1.5, background: alpha(L.ink, 0.85) }} />
      </Grow>
      <Grow frame={frame} at={at + 8} style={{ marginTop: 40 }}>
        <div style={{ ...type(22, 700, { caps: true, mono: true }), letterSpacing: '0.14em', color: L.ink3 }}>
          {hasCustomProps ? (
            <>{kicker || '深度推演'} <span style={{ color: L.accent }}>·</span> {metricLabel || '核心脉络'}</>
          ) : (
            <>Launch film <span style={{ color: L.accent }}>·</span> Storyboard v4</>
          )}
        </div>
      </Grow>
      <div style={{ position: 'relative', marginTop: 22 }}>
        <Grow frame={frame} at={at + 10}><div style={body}>{hasCustomProps ? l1 : 'The launch film opens on the dashboard,'}</div></Grow>
        <Grow frame={frame} at={at + 12}><div style={body}>{hasCustomProps ? l2 : 'glides past the chart and, best of all,'}</div></Grow>
        <Grow frame={frame} at={at + 14}>
          <div style={body}>
            <span style={{ position: 'relative', color: L.ink }}>
              <span style={{ position: 'absolute', left: -6, top: 8, bottom: 4, width: `calc(${(sel * 100).toFixed(2)}% + 12px)`, background: SEL, borderRadius: 5 }} />
              <span style={{ position: 'relative' }}>{hasCustomProps ? l3 : 'every cut lands right on the beat.'}</span>
            </span>
          </div>
        </Grow>
        <Grow frame={frame} at={at + 16}><div style={{ ...body, color: L.ink3 }}>{hasCustomProps ? l4 : 'Sound design and the logo sting come last.'}</div></Grow>
        {/* 连线：从选区右缘拐到旁注卡 */}
        <svg width={1680} height={400} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
          <path d={`M 800 ${wireY} L 1112 ${wireY}`} stroke={L.accent} strokeWidth={2.5} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - wire} />
          {wire > 0.02 && <circle cx={800} cy={wireY} r={6} fill={L.accent} />}
        </svg>
        {/* 旁注：匹配到的镜头配方卡 */}
        <div style={{ position: 'absolute', left: 1120, top: -40, width: 560 }}>
          <Grow frame={frame} at={at + 38} dur={22}>
            <div style={{ ...baseCard, width: 560, height: 'auto', padding: '32px 36px 30px' }}>
              <Tag label={hasCustomProps ? (kicker || '匹配结论 · 2 项') : 'Shot match · 2 cards'} L={L} />
              <div style={{ ...type(hasCustomProps ? 34 : 40, 650), color: L.ink, marginTop: 22, lineHeight: 1.22 }}>
                {hasCustomProps ? (anchorTitle || '关键策略与证据对照') : 'Every line of the script becomes a tuned shot.'}
              </div>
              {hasMedia && (
                <div style={{ marginTop: 18, width: '100%', height: 150, borderRadius: 12, overflow: 'hidden', border: `1px solid ${L.line}` }}>
                  <Img src={pickImage(1, 'textures/live/card2.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
                {(hasCustomProps
                  ? [
                      [metricLabel || '核心指标', metricValue || '已确认'],
                      [pickBullet(0, '核心逻辑').slice(0, 14), '02 / 02'],
                    ]
                  : [['beat-cut-moves', '4 cuts'], ['crash-zoom-punch', '18f']]
                ).map(([a, b]) => (
                  <div key={a} style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 18px', borderRadius: 12, background: L.surface2, ...type(26, 500, { mono: true }), color: L.ink2 }}>
                    <span>{a}</span><span style={{ color: L.accent }}>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </Grow>
        </div>
      </div>
    </div>
  );
};

// 页脚：发丝线 + 纹理级 mono 小字（两节共用，给海报一个底边）
const Footer: React.FC<{ frame: number; L: Look; leftLabel: string; rightLabel: string }> = ({ frame, L, leftLabel, rightLabel }) => {
  const p = ramp(frame, 54, 26, EASE.out);
  return (
    <div style={{ position: 'absolute', left: MARGIN, right: MARGIN, top: 948, opacity: p }}>
      <div style={{ height: 1, background: L.line, transformOrigin: 'left', transform: `scaleX(${p.toFixed(4)})` }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, ...type(22, 500, { mono: true }), letterSpacing: '0.06em', color: L.ink3 }}>
        <span>{leftLabel}</span><span>{rightLabel}</span>
      </div>
    </div>
  );
};

// ───────────── 标题：显影 → (选区) → 降格 ─────────────
const Title: React.FC<{
  frame: number;
  L: Look;
  word: string;
  num: string;
  reveal: number;
  demote: number;
  select?: { on: number; off: number };
  retire?: number;
}> = ({ frame, L, word, num, reveal, demote, select, retire }) => {
  const demAt = (f: number) => ramp(f, demote, 26, DEMOTE_EASE);
  const dem = demAt(frame);
  const v = demAt(frame + 0.5) - demAt(frame - 0.5);
  const hold = ramp(frame, reveal + 14, demote - reveal - 14, EASE.linear);
  const heroSize = fitHeroSize(word);
  const targetScale = (HERO * LABEL_SCALE) / heroSize;
  const scale = mix(1 + 0.015 * hold, targetScale, dem);
  const x = mix(960, SLOT.x, dem);
  const y = mix(540, SLOT.y, dem);
  const ret = retire !== undefined ? ramp(frame, retire, 16, EASE.swift) : 0;
  const ry = -68 * ret;
  const rs = 1 - 0.3 * ret;
  if (frame < reveal) return null;

  const eyebrowIn = ramp(frame, reveal, 16, EASE.out);
  const eyebrowOut = ramp(frame, demote, 6, EASE.exit);
  const SEL = alpha(L.accent, 0.2);

  let selL = 0;
  let selW = 0;
  let caret = 0;
  if (select) {
    const on = ramp(frame, select.on, 10, EASE.swift);
    const off = ramp(frame, select.off, 8, EASE.exit);
    selL = off * 100;
    selW = Math.max(0, on * 100 - selL);
    caret = frame >= select.on && frame < select.off + 6 ? 1 - off : 0;
  }
  const numIn = ramp(frame, demote + 20, 12, EASE.out);
  const ink = ret > 0.5 ? L.ink3 : L.ink;

  return (
    <>
      {/* 落位后的「01 /」 */}
      <div style={{
        position: 'absolute', left: MARGIN, top: SLOT.y + ry, transform: `translateY(-50%) scale(${rs})`, transformOrigin: 'left center',
        ...type(30, 700, { mono: true }), color: ret > 0.5 ? L.ink3 : L.accent, whiteSpace: 'nowrap',
        clipPath: `inset(-10px ${((1 - numIn) * 100).toFixed(1)}% -10px 0)`, opacity: numIn,
      }}>
        {num} <span style={{ color: L.ink3 }}>/</span>
      </div>
      <SpeedBlur vx={v * (SLOT.x - 960)} vy={v * (SLOT.y - 540)} amount={0.2} max={12}>
        <div style={{
          position: 'absolute', left: x - (SLOT.x - MARGIN) * (1 - rs), top: y + ry,
          transform: `translate(${(-(1 - dem) * 50).toFixed(3)}%, -50%) scale(${(scale * rs).toFixed(4)})`,
          transformOrigin: 'left center', whiteSpace: 'nowrap',
        }}>
          {/* 眉题 */}
          <div style={{
            position: 'absolute', left: 14, top: -46, ...type(30, 700, { caps: true, mono: true }),
            letterSpacing: `${(0.3 - 0.12 * eyebrowIn).toFixed(3)}em`, color: L.accent,
            opacity: eyebrowIn * (1 - eyebrowOut), whiteSpace: 'nowrap',
          }}>
            Chapter {num}
          </div>
          <div style={{ position: 'relative', ...type(heroSize, 850), letterSpacing: '-0.055em', color: ink, padding: '0 14px' }}>
            {selW > 0 && (
              <div style={{ position: 'absolute', left: `${selL}%`, width: `${selW}%`, top: '8%', bottom: '2%', background: SEL, borderRadius: 6 }} />
            )}
            {caret > 0 && (
              <div style={{ position: 'absolute', left: `calc(${(selL + selW).toFixed(2)}% - 2px)`, top: '4%', bottom: '-2%', width: 5, borderRadius: 3, background: L.accent, opacity: caret }} />
            )}
            <span style={{ position: 'relative' }}>
              <TextReveal text={word} start={reveal} by="char" variant="rise" each={16} gap={1.6} />
              <span style={{ color: ret > 0.5 ? L.ink3 : L.accent, display: 'inline-block', transform: `scale(${ramp(frame, reveal + 10, 14, EASE.overshoot).toFixed(3)})`, transformOrigin: '50% 85%' }}>.</span>
            </span>
          </div>
        </div>
      </SpeedBlur>
    </>
  );
};

export const TitleDemoteToLabel: React.FC = () => {
  const frame = useCurrentFrame();
  const { look: L, hasCustomProps, hasMedia, anchorTitle, subtitle, kicker, metricValue, metricLabel, pickBullet, pickImage } = useShotAdapter(DEFAULT_LOOK);
  const outA = ramp(frame, B0, 12, EASE.exit);

  const word1 = hasCustomProps ? (anchorTitle || '核心主线') : 'Frame';
  const word2 = hasCustomProps ? (metricValue || pickBullet(0, '关键结论')) : 'Craft';
  const brandLabel = hasCustomProps ? (kicker || BRAND.name) : BRAND.name;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.05 }} fill={{ x: 0.9, y: 0.95 }} />
      {/* 网格页眉：右上角品牌 / 页码 */}
      <div style={{ position: 'absolute', right: MARGIN, top: 182, display: 'flex', alignItems: 'center', gap: 40, ...type(22, 600, { caps: true, mono: true }), letterSpacing: '0.16em', color: L.ink3, opacity: ramp(frame, 40, 20, EASE.out) }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, textTransform: 'none', letterSpacing: '0.04em' }}>
          <ShotcraftMark size={28} tone={L.dark ? 'dark' : 'light'} />{brandLabel}
        </span>
        <span style={{ color: L.ink }}>{frame < 190 ? '01' : '02'} / 04</span>
      </div>
      {frame < B0 + 14 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - outA, transform: `translateY(${(-50 * outA).toFixed(2)}px)` }}>
          <ContentA
            frame={frame}
            at={48}
            L={L}
            hasCustomProps={hasCustomProps}
            hasMedia={hasMedia}
            anchorTitle={anchorTitle}
            subtitle={subtitle}
            kicker={kicker}
            metricValue={metricValue}
            metricLabel={metricLabel}
            pickBullet={pickBullet}
            pickImage={pickImage}
          />
        </div>
      )}
      {frame >= B0 + 40 && (
        <ContentB
          frame={frame}
          at={178}
          L={L}
          hasCustomProps={hasCustomProps}
          hasMedia={hasMedia}
          anchorTitle={anchorTitle}
          subtitle={subtitle}
          kicker={kicker}
          metricValue={metricValue}
          metricLabel={metricLabel}
          pickBullet={pickBullet}
          pickImage={pickImage}
        />
      )}
      <Footer
        frame={frame}
        L={L}
        leftLabel={hasCustomProps ? `${kicker || 'Briefing'} / ${anchorTitle || 'Summary'}` : `${BRAND.name} / storyboard`}
        rightLabel={hasCustomProps ? (metricLabel || 'Live synced') : 'Autosaved · just now'}
      />
      <Title frame={frame} L={L} word={word1} num="01" reveal={0} demote={36} retire={B0 + 54} />
      <Title frame={frame} L={L} word={word2} num="02" reveal={B0 + 6} demote={166} select={{ on: 136, off: 156 }} />
    </AbsoluteFill>
  );
};
