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
