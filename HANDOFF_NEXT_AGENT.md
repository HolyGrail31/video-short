# 真源码 Props 接口打通交接文档 (`HANDOFF_NEXT_AGENT.md`)

本文件用于跨上下文窗口无缝接力，将 `studio/src/shots/<shotKey>/*.tsx` 中剩余未改装的原版动效副本，逐批接入 `useShotAdapter()` 真源码 Props 注入体系。

---

## 一、 当前架构状态（已完成底座重构 + 28/38 动效真源码打通）

1. **已彻底废除旧版 `ParameterizedMotionBody` 通用 PPT 布局**：
   - [ParameterizedStage.tsx](file:///d:/video-shotcraft/studio/src/components/ParameterizedStage.tsx) 现已 100% 直接渲染 `SHOT_REGISTRY[shotKey].component`（即 `studio/src/shots/<shotKey>/` 下的真实 TSX 动效源码），外包 `<ShotPropsProvider>` 与 `<ShotHoldShell>`（三层时间模型：入场锚定 0f，原版 `nativeFrames` 一帧不动，多余时长由 `<Freeze>` + `2.2%` 线性呼吸慢推吸收）。
2. **真源码 Props 注入上下文已就绪**：
   - [ShotPropsContext.tsx](file:///d:/video-shotcraft/studio/src/components/ShotPropsContext.tsx) 提供 `useShotAdapter(defaultLook)` Hook。
   - [Look.tsx](file:///d:/video-shotcraft/studio/src/_fixtures/Look.tsx) 中的 `<TextReveal by="word">` 已升级支持无空格中文标题按 2 字词组自动切分错峰动画。
3. **同步保护锁已生效**：
   - [tools/build-menu.mjs](file:///d:/video-shotcraft/tools/build-menu.mjs) 在扫描同步时，会自动检测 `studio/src/shots/<key>/*.tsx` 首部是否带有 `// @shotcraft-adapted` 标记。凡带有该标记的文件**永不被上游未改装原件覆盖**，且自动在 `menu/director-index.json` 中标记 `"adapted": true`。
4. **排片引擎已升级**：
   - [pipeline/auto_match.py](file:///d:/video-shotcraft/pipeline/auto_match.py) 在有用户 `selection.json` 点菜单时，100% 锁定在用户自选池内智能轮转；在无点菜单的全自动模式下，优先对 `"adapted": true` 的动效给予 `+110` 分高权重；同时原生支持自动解析 `clips/alignment.txt`（`文件名 | 口播原句片段`）将截图精准绑定到对应口播段落。

---

## 二、 已打通动效清单（28 / 38）

以下 **28 个动效** 已完成 `// @shotcraft-adapted` 真源码 Props 打通并通过 `npx tsc --noEmit` 零报错校验：

### 第一轮打通（14 个：用户 11 个自选动效 + 3 个高频开场/照片墙）
1. ✅ `multiplane` — [MultiplaneReal.tsx](file:///d:/video-shotcraft/studio/src/shots/multiplane/MultiplaneReal.tsx)
2. ✅ `crash-zoom-punch` — [CrashZoomReal.tsx](file:///d:/video-shotcraft/studio/src/shots/crash-zoom-punch/CrashZoomReal.tsx)
3. ✅ `cursor-flyover` — [CursorFlyover.tsx](file:///d:/video-shotcraft/studio/src/shots/cursor-flyover/CursorFlyover.tsx)
4. ✅ `tilt-reveal` — [TiltReveal.tsx](file:///d:/video-shotcraft/studio/src/shots/tilt-reveal/TiltReveal.tsx)
5. ✅ `oscilloscope-stream` — [OscilloscopeStreamV2.tsx](file:///d:/video-shotcraft/studio/src/shots/oscilloscope-stream/OscilloscopeStreamV2.tsx)
6. ✅ `hit-counter` — [HitCounter.tsx](file:///d:/video-shotcraft/studio/src/shots/hit-counter/HitCounter.tsx)
7. ✅ `card-flip-reveal` — [CardFlipReveal.tsx](file:///d:/video-shotcraft/studio/src/shots/card-flip-reveal/CardFlipReveal.tsx)
8. ✅ `letterform-zoom` — [LetterformZoom.tsx](file:///d:/video-shotcraft/studio/src/shots/letterform-zoom/LetterformZoom.tsx)
9. ✅ `line-carry-transition` — [LineCarryTransition.tsx](file:///d:/video-shotcraft/studio/src/shots/line-carry-transition/LineCarryTransition.tsx)
10. ✅ `basic-3d-scene` — [Basic3DScene.tsx](file:///d:/video-shotcraft/studio/src/shots/basic-3d-scene/Basic3DScene.tsx)
11. ✅ `deck-deal-flyin` — [DeckDealFlyin.tsx](file:///d:/video-shotcraft/studio/src/shots/deck-deal-flyin/DeckDealFlyin.tsx)
12. ✅ `orbit-ring-title-open` — [OrbitRingTitleOpen.tsx](file:///d:/video-shotcraft/studio/src/shots/orbit-ring-title-open/OrbitRingTitleOpen.tsx)
13. ✅ `card-stack` — [CardStack.tsx](file:///d:/video-shotcraft/studio/src/shots/card-stack/CardStack.tsx)
14. ✅ `tilted-photo-wall` — [TiltedPhotoWall.tsx](file:///d:/video-shotcraft/custom-shots/tilted-photo-wall/TiltedPhotoWall.tsx)

### 第二轮打通（14 个：3D 运镜、空间分解、子弹时间、定格批注、瀑布墙、数据地景等）
15. ✅ `circle-match-iris` — [CircleMatchIris.tsx](file:///d:/video-shotcraft/studio/src/shots/circle-match-iris/CircleMatchIris.tsx)
16. ✅ `bullet-time-freeze-orbit` — [BulletTimeFreezeOrbit.tsx](file:///d:/video-shotcraft/studio/src/shots/bullet-time-freeze-orbit/BulletTimeFreezeOrbit.tsx)
17. ✅ `exploded-view` — [ExplodedView.tsx](file:///d:/video-shotcraft/studio/src/shots/exploded-view/ExplodedView.tsx)
18. ✅ `graze-face-tour` — [GrazeFaceTour.tsx](file:///d:/video-shotcraft/studio/src/shots/graze-face-tour/GrazeFaceTour.tsx)
19. ✅ `steep-tilt-glide` — [SteepTiltGlide.tsx](file:///d:/video-shotcraft/studio/src/shots/steep-tilt-glide/SteepTiltGlide.tsx)
20. ✅ `freeze-annotate` — [FreezeAnnotateReal.tsx](file:///d:/video-shotcraft/studio/src/shots/freeze-annotate/FreezeAnnotateReal.tsx)
21. ✅ `paparazzi-flash` — [PaparazziFlash.tsx](file:///d:/video-shotcraft/studio/src/shots/paparazzi-flash/PaparazziFlash.tsx)
22. ✅ `card-flock-tumble` — [CardFlockTumble.tsx](file:///d:/video-shotcraft/studio/src/shots/card-flock-tumble/CardFlockTumble.tsx)
23. ✅ `carousel-3d` — [Carousel3D.tsx](file:///d:/video-shotcraft/studio/src/shots/carousel-3d/Carousel3D.tsx)
24. ✅ `cloner-depth-echo` — [ClonerDepthEcho.tsx](file:///d:/video-shotcraft/studio/src/shots/cloner-depth-echo/ClonerDepthEcho.tsx)
25. ✅ `page-waterfall-wall` — [PageWaterfallWall.tsx](file:///d:/video-shotcraft/studio/src/shots/page-waterfall-wall/PageWaterfallWall.tsx)
26. ✅ `dataviz-landscape-open` — [DatavizLandscapeOpen.tsx](file:///d:/video-shotcraft/studio/src/shots/dataviz-landscape-open/DatavizLandscapeOpen.tsx)
27. ✅ `panel-to-canvas` — [PanelToCanvasMaterialize.tsx](file:///d:/video-shotcraft/studio/src/shots/panel-to-canvas/PanelToCanvasMaterialize.tsx)
28. ✅ `type-and-filter` — [TypeAndFilter.tsx](file:///d:/video-shotcraft/studio/src/shots/type-and-filter/TypeAndFilter.tsx)

---

## 三、 待打通动效清单（仅剩最后 10 / 38，一个批次即可全部收官）

### 剩余 9 个官方动效 + 1 个自研长镜
- [ ] `glow-orb-ambient` (`studio/src/shots/glow-orb-ambient/GlowOrbAmbient.tsx`)
- [ ] `beat-step-list-theme-cycle` (`studio/src/shots/beat-step-list-theme-cycle/BeatStepListThemeCycle.tsx`)
- [ ] `flying-words` (`studio/src/shots/flying-words/FlyingWords.tsx`)
- [ ] `bezier-source-converge-merge` (`studio/src/shots/bezier-source-converge-merge/BezierSourceConvergeMerge.tsx`)
- [ ] `doc-park-left-pill-deal` (`studio/src/shots/doc-park-left-pill-deal/DocParkLeftPillDeal.tsx`)
- [ ] `draw-svg-trace` (`studio/src/shots/draw-svg-trace/DrawSvgTrace.tsx`)
- [ ] `integration-hub-map` (`studio/src/shots/integration-hub-map/IntegrationHubMap.tsx`)
- [ ] `neon-frame-forerun` (`studio/src/shots/neon-frame-forerun/NeonFrameForerun.tsx`)
- [ ] `neon-frame-orbit-drop` (`studio/src/shots/neon-frame-orbit-drop/NeonFrameForerunOrbit.tsx`)
- [ ] `video_1` (`custom-shots/video_1/video_1.tsx`)

---

## 四、 单个动效真源码改造的 4 步标准规范（严禁破坏原动效！）

1. **红线约束**：
   - **严禁修改 `video-shotcraft-main/` 下的任何原文件**（只改 `studio/src/shots/<key>/*.tsx` 或 `custom-shots/<key>/*.tsx`）。
   - **严禁修改任何时间帧号、缓动曲线（`EASE`、`bezier`、`ramp`、`springAt`）、相机 3D 矩阵轨迹与运动模糊参数**。
   - **省 Token 铁律**：使用 `edit_file` 时**只做局部精确替换**（头部 import + 组件开头 `useShotAdapter` 解构 + JSX 文案/图片节点），绝不要整篇重写文件。
2. **第 1 行加锁**：在文件第 1 行加上 `// @shotcraft-adapted`。
3. **接入 Hook**：
   ```tsx
   import { useShotAdapter } from '../../components/ShotPropsContext';
   // 在主组件或子组件内部：
   const { look: L, hasCustomProps, hasMedia, anchorTitle, subtitle, kicker, bullets, metricValue, pickImage, pickBullet } = useShotAdapter(LOOKS.xxx);
   ```
4. **替换死文案与死图片**：
   - 主标题替换为 `hasCustomProps && anchorTitle ? anchorTitle : '原版默认标题'`（注意中文字号自适应，避免折行溢出）。
   - 副标题/描述替换为 `hasCustomProps && subtitle ? subtitle : '原版副标题'`。
   - 列表项/卡片项替换为 `hasCustomProps ? pickBullet(i, '原版条目') : '原版条目'`。
   - 图片 `<Img src={staticFile('...')} />` 替换为 `<Img src={pickImage(i, '原版相对路径')} style={{ ..., objectFit: 'cover' }} />`。若原版是纯矢量/UI 卡且 `hasMedia` 为 true，可在卡片合适区域嵌入 `<Img src={pickImage(i, ...)} />` 高清缩略窗。
5. **收尾静态校验**：
   - 改完后运行：`node tools/build-menu.mjs` 与 `cd studio && npx tsc --noEmit`，确认 0 报错且 `menu/director-index.json` 中 `"adapted": true` 达到 100%。

---

## 五、 可直接复制给下一个窗口智能体的 Prompt

```text
请先完整阅读根目录下的 AGENTS.md 和 HANDOFF_NEXT_AGENT.md。

目前全库 38 个动效已成功打通 28 个，请严格按照 HANDOFF_NEXT_AGENT.md 第四节的「4 步标准规范」（采用局部 edit_file，不整篇重写），一次性把第三节剩余的最后 10 个动效（9 个官方动效 + video_1）全部完成真源码 Props 接口打通（// @shotcraft-adapted）：
1. 绝对不要触碰 video-shotcraft-main/ 只读母库，只在 studio/src/shots/<key>/（及 custom-shots/video_1/）副本上修改；
2. 绝对不要改动任何原版帧数、缓动曲线、弹簧参数与 3D 运镜轨迹，只通过 useShotAdapter() 将 anchorTitle、subtitle、kicker、bullets、metricValue 以及 pickImage() 图片素材无缝注入；
3. 改完后运行 node tools/build-menu.mjs 与 cd studio && npx tsc --noEmit 确保 38/38 全部 0 编译报错。不要渲染任何视频。
```
