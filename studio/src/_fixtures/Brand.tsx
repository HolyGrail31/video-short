// 品牌件（V5.1 多频道运行时版）——demo 里出现 logo / 品牌名 / 宣传语时统一用这里。
// ─────────────────────────────────────────────────────────────────────────────
// · 未注入品牌（菜单预览 / 上游 demo）：行为与上游 video-shotcraft 原版完全一致。
// · 成片流水线：ParameterizedStage 在渲染前调用 setBrandRuntime(props.brand)，品牌名、标志、宣传语、
//   装饰语料全部改读当期题材 profile（数据来自 profiles/brand_profiles.json，经 pipeline/semantic_pass.py 注入）。
//   本文件不写死任何频道名 / 题材专有词。
// · 标志：props.brand.logoUrl 存在 → 加载频道 logo 图；否则 → 干净极简几何徽标（方环 + 实心方块）兜底。
// · 装饰语料：dz() / decorList() 把上游英文假导航、假任务、假参数换成题材词典（仅在品牌运行时生效）。
// 纯 props / 模块状态函数，确定性渲染（同一次渲染内品牌恒定，无随机）。
import React from 'react';
import { Img, staticFile } from 'remotion';

// ───────────────────────── 运行时（按题材 profile 注入） ─────────────────────────

export type BrandPitch = {
  motto: string;
  taglines: string[];
  features: string[];
  praise: string[];
  works: string;
};

export type BrandRuntime = {
  profile?: string;
  name: string;
  short?: string;
  logoUrl?: string;
  decor?: string[];
  decorLong?: string[];
  pitch?: Partial<BrandPitch>;
};

let RT: BrandRuntime | null = null;

/** 由 ParameterizedStage 在每次渲染开头调用；传 null 回到上游原版行为 */
export const setBrandRuntime = (b?: BrandRuntime | null) => {
  RT = b && typeof b === 'object' && typeof b.name === 'string' ? b : null;
};
export const brandRuntimeActive = () => RT !== null;

const UPSTREAM = {
  name: 'video-shotcraft',
  short: 'Shotcraft',
  repo: 'github.com/Vincentwei1021/video-shotcraft',
  amber: '#D3923C',
  ink: '#171714',
  paper: '#F5F3EE',
  slate: '#B5B0A5',
  font: '"Avenir Next", Avenir, Inter, "Helvetica Neue", "PingFang SC", Arial, sans-serif',
};

const CJK_FONT = '"Avenir Next", Avenir, Inter, "Helvetica Neue", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif';

export const BRAND = {
  get name(): string {
    return RT ? RT.name : UPSTREAM.name;
  },
  get short(): string {
    return RT ? RT.short || RT.name : UPSTREAM.short;
  },
  get repo(): string {
    return RT ? '' : UPSTREAM.repo;
  },
  amber: UPSTREAM.amber, // 标志里的斜切色 = 强调色（配色属于画面质感，不随频道变）
  ink: UPSTREAM.ink,
  paper: UPSTREAM.paper,
  slate: UPSTREAM.slate,
  get font(): string {
    return RT ? CJK_FONT : UPSTREAM.font;
  },
};

// ───────────────────────── 装饰语料（替换上游英文假内容） ─────────────────────────

const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const LATIN = /[A-Za-z]{2,}/;
const NOT_TEXT = /^(#|rgba?\(|hsla?\(|oklch\(|url\(|textures\/|_episode_media\/|[a-z]+:\/\/|M[\d.\s-])|\.(png|jpe?g|svg|webp|mp4)$/i;

/** 单条装饰文案：品牌运行时返回题材词典中的词，否则原样返回上游文案。k 不传时按原文哈希稳定取词 */
export const dz = (fallback: string, k?: number): string => {
  if (!RT) return fallback;
  const shortPool = (RT.decor || []).filter(Boolean);
  const longPool = (RT.decorLong || []).filter(Boolean);
  const pool = fallback.length > 14 && longPool.length ? longPool : shortPool.length ? shortPool : longPool;
  if (!pool.length) return '';
  const idx = k === undefined ? hashStr(fallback) : Math.abs(Math.floor(k));
  return pool[idx % pool.length];
};

/**
 * 装饰列表：包住上游模块级英文数组，渲染时按序号替换为题材词典（同一列表内不重复，帧间稳定）。
 * - 字符串数组：所有含英文的字符串都替换；
 * - 元组 / 对象数组：只替换 keys 指定的位置或字段（颜色、状态码、文件名等逻辑字段一律不动）。
 * 未注入品牌时完全透明（返回原值）。
 */
export function decorList<T>(list: T, keys?: ReadonlyArray<string | number>): T {
  if (!Array.isArray(list)) return list;
  const base = hashStr(JSON.stringify(list).slice(0, 96)) % 997;
  const swap = (v: unknown, k: number) =>
    typeof v === 'string' && LATIN.test(v) && !NOT_TEXT.test(v) ? dz(v, k) : v;
  return new Proxy(list as unknown as object, {
    get(target, prop, recv) {
      const v = Reflect.get(target, prop, recv);
      if (!RT || typeof prop !== 'string' || !/^\d+$/.test(prop)) return v;
      const i = Number(prop);
      if (typeof v === 'string') return keys ? v : swap(v, base + i);
      if (v && typeof v === 'object' && keys && keys.length) {
        return new Proxy(v as object, {
          get(t2, p2, r2) {
            const v2 = Reflect.get(t2, p2, r2);
            if (typeof p2 !== 'string') return v2;
            const pos = keys.findIndex((kk) => String(kk) === p2);
            return pos < 0 ? v2 : swap(v2, base + i * 7 + pos * 3);
          },
        });
      }
      return v;
    },
  }) as unknown as T;
}

// ───────────────────────── 标志 ─────────────────────────

const UPSTREAM_MARK_PATHS = {
  frame: 'M16 16h96v26H42v44h70v26H16V16Z',
  cut: 'M92 48h28L84 84H56l36-36Z',
};
// 频道兜底徽标：方环（外框顺时针 + 内框逆时针 → 非零环绕挖空）+ 居中实心方块
const FALLBACK_MARK_PATHS = {
  frame: 'M16 16h96v96H16Z M36 36v56h56V36Z',
  cut: 'M50 50h28v28H50Z',
};

// 标志的两段路径（viewBox 0 0 128 128）：frame = 外框，cut = 强调块。分开导出，方便分段做动画。
export const MARK_PATHS = {
  get frame(): string {
    return RT ? FALLBACK_MARK_PATHS.frame : UPSTREAM_MARK_PATHS.frame;
  },
  get cut(): string {
    return RT ? FALLBACK_MARK_PATHS.cut : UPSTREAM_MARK_PATHS.cut;
  },
};

const resolveLogo = (u: string) => (/^(https?:|data:)/.test(u) ? u : staticFile(u.replace(/^\/+/, '')));

// 标志。tone='dark' 用于暗底（外框反白），'light' 用于亮底；frameColor / cutColor 可覆盖。
// cutProgress 0→1：强调块从无到有（默认 1 = 完整）；frameProgress 同理按外框描出比例裁切。
export const ShotcraftMark: React.FC<{
  size?: number; tone?: 'dark' | 'light'; frameColor?: string; cutColor?: string;
  frameProgress?: number; cutProgress?: number; style?: React.CSSProperties;
}> = ({ size = 96, tone = 'dark', frameColor, cutColor, frameProgress = 1, cutProgress = 1, style }) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const fp = Math.max(0, Math.min(1, frameProgress));
  const cp = Math.max(0, Math.min(1, cutProgress));
  const frameFill = frameColor ?? (tone === 'dark' ? BRAND.paper : BRAND.ink);

  if (RT && RT.logoUrl) {
    return (
      <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.max(fp, cp), ...style }}>
        <Img src={resolveLogo(RT.logoUrl)} style={{ width: size * 0.8, height: size * 0.8, objectFit: 'contain' }} />
      </div>
    );
  }

  if (RT) {
    const s = 0.6 + 0.4 * cp;
    return (
      <svg width={size} height={size} viewBox="0 0 128 128" style={{ display: 'block', overflow: 'visible', ...style }}>
        <defs>
          <clipPath id={`f${id}`}><rect x={16} y={0} width={96 * fp} height={128} /></clipPath>
        </defs>
        {fp > 0 && <path d={FALLBACK_MARK_PATHS.frame} fill={frameFill} clipPath={fp < 1 ? `url(#f${id})` : undefined} />}
        {cp > 0 && (
          <path
            d={FALLBACK_MARK_PATHS.cut}
            fill={cutColor ?? BRAND.amber}
            opacity={cp}
            transform={`translate(64 64) scale(${s.toFixed(4)}) translate(-64 -64)`}
          />
        )}
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 128 128" style={{ display: 'block', overflow: 'visible', ...style }}>
      <defs>
        {/* 取景框：自左向右揭开 */}
        <clipPath id={`f${id}`}><rect x={16} y={0} width={96 * fp} height={128} /></clipPath>
        {/* 斜切：沿 45° 方向从左下划向右上 */}
        <clipPath id={`c${id}`}><polygon points={`56,84 ${56 + 36 * cp},${84 - 36 * cp} ${84 + 36 * cp},${84 - 36 * cp} 84,84`} /></clipPath>
      </defs>
      {fp > 0 && <path d={UPSTREAM_MARK_PATHS.frame} fill={frameFill} clipPath={fp < 1 ? `url(#f${id})` : undefined} />}
      {cp > 0 && <path d={UPSTREAM_MARK_PATHS.cut} fill={cutColor ?? BRAND.amber} clipPath={cp < 1 ? `url(#c${id})` : undefined} />}
    </svg>
  );
};

// 字标：标志 + 品牌名横排（标志高 ≈ 字号 2.1 倍，700 字重，+0.03em 字距）。品牌名为空时只显示标志。
// size = 字号（px）；只要字不要标志时 mark={false}。
export const ShotcraftWordmark: React.FC<{
  size?: number; tone?: 'dark' | 'light'; color?: string; mark?: boolean;
  markScale?: number; gap?: number; weight?: number; fontFamily?: string; style?: React.CSSProperties;
}> = ({ size = 48, tone = 'dark', color, mark = true, markScale = 2.1, gap, weight, fontFamily, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: gap ?? size * 0.5, ...style }}>
    {mark && <ShotcraftMark size={size * markScale} tone={tone} />}
    {BRAND.name ? (
      <span style={{
        fontFamily: fontFamily ?? BRAND.font,
        fontSize: size, fontWeight: weight ?? 700, lineHeight: 1, letterSpacing: '0.03em', whiteSpace: 'nowrap',
        color: color ?? (tone === 'dark' ? BRAND.paper : BRAND.ink),
      }}>{BRAND.name}</span>
    ) : null}
  </div>
);

// ───────────────────────── 宣传文案库 ─────────────────────────
// 上游原版（未注入品牌时使用）。注意：品牌运行时下不使用任何"评价/背书"类文案，praise 一律回落为频道标语，
// 避免在财经 / 外贸频道画面上出现虚构的用户评价。

const UPSTREAM_PITCH = {
  en: {
    motto: 'Frame motion. Craft the shot.',
    taglines: [
      'One prompt to a finished promo.',
      'Cinematic product videos, crafted by your agent.',
      'Every shot, tuned in one place.',
      'Shot recipes for cinematic product films.',
      'Storyboard. Animate. Sound-design. Deliver.',
      'Your product, in motion.',
      'From screenshot to showreel.',
      'Direct the film. Let the agent shoot it.',
    ],
    features: [
      'Shot recipe cards', 'Real page captures', '2.5D camera moves', 'Beat-synced cuts',
      'Film-grade SFX', 'Motion workbench', 'Remotion render', 'JianYing export',
    ],
    praise: [
      'Feels like a launch film from a real studio.',
      'The first agent skill that actually understands pacing.',
      'Our promo shipped the same afternoon.',
      'Camera moves I would have keyframed for a week.',
      'Motion design without the motion designer bill.',
    ],
    works: 'An agent skill for Claude Code & Codex · Built on Remotion',
  },
  zh: {
    motto: '把运动，刻成镜头。',
    taglines: [
      '一句话，出一支片。',
      '镜头配方卡，宣传片一键直出。',
      '让你的 agent 拍出电影感产品片。',
      '每一个镜头，都调到了位。',
      '分镜、动效、音效、交付，一条龙。',
      '把截图拍成大片。',
    ],
    features: ['镜头配方卡', '真实页面实拍', '2.5D 运镜', '踩点剪辑', '电影级音效', '动效工作台', 'Remotion 渲染', '剪映工程导出'],
    praise: [
      '像专业工作室做的发布片。',
      '第一个真正懂节奏的 agent 技能。',
      '下午提需求，晚上片子就上线了。',
      '这些运镜，我自己 K 帧要一周。',
    ],
    works: '适用于 Claude Code 与 Codex 的 agent 技能 · 基于 Remotion',
  },
};

type PitchShape = { motto: string; taglines: string[]; features: string[]; praise: string[]; works: string };

const cycle = (src: string[], n: number): string[] =>
  src.length ? Array.from({ length: Math.max(n, src.length) }, (_, i) => src[i % src.length]) : [];

const runtimePitch = (): PitchShape => {
  const b = RT as BrandRuntime;
  const p = b.pitch || {};
  const fallback = [b.name || ''].filter(Boolean);
  const taglines = cycle((p.taglines && p.taglines.length ? p.taglines : fallback) as string[], 8);
  const features = cycle(
    (p.features && p.features.length ? p.features : b.decor && b.decor.length ? b.decor : fallback) as string[],
    8,
  );
  return {
    motto: p.motto || b.name || '',
    taglines,
    features,
    praise: cycle(taglines, 5),
    works: p.works || b.name || '',
  };
};

export const PITCH = {
  get en(): PitchShape {
    return RT ? runtimePitch() : UPSTREAM_PITCH.en;
  },
  get zh(): PitchShape {
    return RT ? runtimePitch() : UPSTREAM_PITCH.zh;
  },
};
