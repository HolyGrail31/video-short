// 页面截图品牌遮罩（studio/src/components/PageChromeMask.tsx）
// 上游真实页面纹理 textures/live/projects-empty.png 的顶栏里烤死了上游品牌与英文导航，
// 分区小标是英文（Agents & Dev Tools / Efficient Models …）。品牌运行时下，按 live-layout.json 的
// 精确坐标在"页面坐标系"里盖一层同底色补丁，再写入当期频道品牌与题材分区词。
// 放在承载页面纹理的同一个容器里（与纹理同一套 left/top 偏移），随相机一起运动；不改任何帧数与缓动。
import React from 'react';
import layout from '../_textures/live-layout.json';
import { BRAND, ShotcraftMark, brandRuntimeActive, dz } from '../_fixtures/Brand';

const HEADER_BG = '#fdfbf8'; // 纹理顶栏底色（实测像素）
const BODY_BG = '#f9f6f1'; // 纹理正文底色（实测像素）
const INK = '#2a2620';
const INK3 = 'rgba(60,45,30,0.55)';

export const PageChromeMask: React.FC<{ offsetX?: number; offsetY?: number }> = ({ offsetX = 0, offsetY = 0 }) => {
  if (!brandRuntimeActive()) return null;
  const sections = (layout.projects.sections || []).filter((s) => /[A-Za-z]{2,}/.test(s.text));
  return (
    <div style={{ position: 'absolute', left: offsetX, top: offsetY, width: 1920, height: layout.projects.pageH, pointerEvents: 'none' }}>
      {/* 顶栏：上游标志 + 字标 + 英文导航（实测文字包围盒 x 411–685, y 19–38） */}
      <div style={{ position: 'absolute', left: 396, top: 8, width: 560, height: 44, background: HEADER_BG }} />
      <div style={{ position: 'absolute', left: 410, top: 14, height: 32, display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShotcraftMark size={26} tone="light" />
        {BRAND.name ? (
          <span style={{ fontFamily: BRAND.font, fontSize: 17, fontWeight: 700, color: INK, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
            {BRAND.name}
          </span>
        ) : null}
      </div>
      {/* 英文分区小标 → 题材分区词 */}
      {sections.map((s, i) => (
        <React.Fragment key={s.text}>
          <div style={{ position: 'absolute', left: s.x - 4, top: s.y - 5, width: 1512 - s.x + 8, height: s.h + 10, background: BODY_BG }} />
          <div style={{ position: 'absolute', left: s.x, top: s.y - 2, height: s.h + 4, display: 'flex', alignItems: 'center', fontFamily: BRAND.font, fontSize: 14, fontWeight: 650, color: INK3, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
            {dz(s.text, i)}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};
