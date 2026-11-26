import React, { createContext, useContext } from 'react';
import { staticFile } from 'remotion';
import { LOOKS, Look, LookName } from '../_fixtures/Look';

export interface ShotcraftClipProps {
  shotKey?: string;
  durationInFrames?: number;
  nativeFrames?: number;
  theme?: string;
  renderMode?: 'raw_demo' | 'parameterized' | 'hybrid_overlay';
  anchorTitle?: string;
  subtitle?: string;
  kicker?: string;
  bullets?: string[];
  metricValue?: string;
  metricLabel?: string;
  mediaUrls?: string[];
  videoUrl?: string;
  clipIndex?: number;
  // ── V5 语义分级（pipeline/semantic_pass.py 写入；缺省时行为与 V4 完全一致）──
  /** S 必须看清 / A 重要论点 / B 叙述过渡 / C 氛围 */
  tier?: 'S' | 'A' | 'B' | 'C';
  /** S 级主图在 mediaUrls 中的序号（默认 0） */
  heroIndex?: number;
  /** S 级阅读舱标题（2~6 字） */
  heroTitle?: string;
  /** S 级阅读舱标签胶囊（≤8 字） */
  heroLabel?: string;
  /** S 级阅读舱接管帧（= 动效登场时长） */
  bayStartFrame?: number;
  /** 跟读要点：相对本段起点的帧号 + 文本 */
  beats?: { f: number; text: string; kind?: 'metric' | 'keyword' }[];
  // ── V5.1 ──
  /** S 级阅读舱主图（独立于 mediaUrls：装饰/图标槽不再承载高密度信息图） */
  heroUrl?: string;
  /** 题材 profile：stock / quant / customs */
  profile?: string;
  /** 频道品牌（profiles/brand_profiles.json → semantic_pass 注入） */
  brand?: import('../_fixtures/Brand').BrandRuntime;
  // ── V5.2 ──
  /** S 级逐个点名卡：按口播点名时刻登场（semantic_pass 计算） */
  rollcall?: { f: number; name: string; label?: string; images: string[] }[];
  // ── V5.3 ──
  /** 活静帧 + 首尾顺势衔接（缺省值见 ShotHoldShell.MOTION_DEFAULTS；bridge.in / out 由 semantic_pass 按段落位置写入） */
  motion?: import('./ShotHoldShell').MotionInput;
  // ── V5.5 ──
  /** S 级公式推演板：每行在口播说到时开始手写（semantic_pass 计算 f） */
  formula?: { title?: string; label?: string; fontUrl?: string; lines: { f: number; text: string; result?: boolean }[] };
}

export const THEME_TO_LOOK: Record<string, LookName> = {
  warm_paper: 'paper',
  paper: 'paper',
  editorial_gray: 'porcelain',
  porcelain: 'porcelain',
  modern_light: 'porcelain',
  sand: 'sand',
  tech_dark: 'midnight',
  midnight: 'midnight',
  graphite: 'graphite',
  lime: 'lime',
  ember: 'ember',
  aurora: 'aurora',
};

export function resolveLook(theme?: string, fallbackLook: Look = LOOKS.paper): Look {
  if (!theme) return fallbackLook;
  const key = THEME_TO_LOOK[theme.toLowerCase()];
  return key ? LOOKS[key] : fallbackLook;
}

const ShotPropsContext = createContext<ShotcraftClipProps>({});

export const ShotPropsProvider: React.FC<{ value: ShotcraftClipProps; children: React.ReactNode }> = ({
  value,
  children,
}) => <ShotPropsContext.Provider value={value}>{children}</ShotPropsContext.Provider>;

export function useShotAdapter(defaultLook: Look) {
  const ctx = useContext(ShotPropsContext);
  const look = ctx.theme ? resolveLook(ctx.theme, defaultLook) : defaultLook;
  const imgs = (ctx.mediaUrls || []).filter(Boolean);
  const hasMedia = imgs.length > 0;
  const bullets = (ctx.bullets || []).filter(Boolean);

  const pickImage = (index: number, fallbackStaticPath: string): string => {
    if (hasMedia) {
      const target = imgs[Math.abs(index) % imgs.length];
      if (target.startsWith('http://') || target.startsWith('https://') || target.startsWith('data:')) {
        return target;
      }
      return staticFile(target.replace(/^\/+/, ''));
    }
    return staticFile(fallbackStaticPath);
  };

  const pickBullet = (index: number, fallbackText: string): string => {
    if (bullets.length > 0) {
      return bullets[Math.abs(index) % bullets.length];
    }
    return fallbackText;
  };

  return {
    look,
    hasCustomProps: Boolean(ctx.anchorTitle || ctx.subtitle || hasMedia || bullets.length || ctx.metricValue),
    hasMedia,
    mediaCount: imgs.length,
    anchorTitle: ctx.anchorTitle || '',
    subtitle: ctx.subtitle || '',
    kicker: ctx.kicker || '',
    bullets,
    metricValue: ctx.metricValue || '',
    metricLabel: ctx.metricLabel || '',
    videoUrl: ctx.videoUrl || '',
    clipIndex: ctx.clipIndex ?? 0,
    pickImage,
    pickBullet,
  };
}
