import React from 'react';
import { SHOT_REGISTRY } from '../shots/registry';
import { ShotHoldShell } from './ShotHoldShell';
import { ShotPropsProvider, ShotcraftClipProps, resolveLook } from './ShotPropsContext';

export type { ShotcraftClipProps };
export { resolveLook };

/**
 * 真源码直通舞台（True Source Direct Stage）：
 * 彻底废除之前的“4合1左字右图通用假模板”！
 * 每一个 shotKey 100% 直接调用 studio/src/shots/<shotKey>/ 下的真实原版 TSX 动效组件，
 * 外层仅包裹 ShotPropsProvider（注入当期图片、中文口播锚点与全局统一 Look 色板）
 * 与 ShotHoldShell（三层时间模型：原版 nativeFrames 缓动一帧不改 + 尾部 Hold 2.2% 线性呼吸）。
 */
export const ParameterizedStage: React.FC<ShotcraftClipProps> = (props) => {
  const shotKey = props.shotKey || 'card-stack';
  const reg = SHOT_REGISTRY[shotKey] || SHOT_REGISTRY['card-stack'];
  const nativeFrames = props.nativeFrames || reg?.nativeFrames || 150;
  const TrueShotComponent = reg?.component;

  if (!TrueShotComponent) {
    return null;
  }

  return (
    <ShotPropsProvider value={props}>
      <ShotHoldShell nativeFrames={nativeFrames} freezeAtEnd={true}>
        <TrueShotComponent />
      </ShotHoldShell>
    </ShotPropsProvider>
  );
};
