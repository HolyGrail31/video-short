# endless-zoom（无限嵌套穿透缩放）

- **一句话效果**：画面从居中圆角主图出发，沿画中画传送窗连续执行 3 段指数级光学穿透缩放（同步底部毛玻璃倍率仪表盘 `×1 → ×7 → ×40 → ×271`），最终将最深层画面无缝收敛为居中圆角应用图标并揭晓双色标题与行动胶囊。
- **适用场景（use）**：适用于从宏观背景层层穿透到微观核心细节的开场引入、多维度证据递进或品牌主张收束段落。
- **总帧数与时长**：`240f`（`8.0s` @ 30fps，结尾 `f208..f239` 留 `32f` 完全静止呼吸）
- **能量等级**：`高`
- **图片可读性（image_readability）**：`multi-decor`

## 逐帧运动骨骼表

| 帧号区间 | 元素 | transform / opacity / 视觉属性 | 缓动函数 |
|---|---|---|---|
| `f0 .. f14` | Level 0 主图舞台卡 | `scale: 0.707 → 0.76`（基尺 `0.76` 乘 `0.93 → 1`）、`blur(16px → 0px)`、`opacity: 0.25 → 1` | `EASE.out` |
| `f12 .. f24` | Portal 1（及内部嵌套预览） | `opacity: 0 → 1`、`scale: 0.92 → 1`（弹簧微弹） | `springAt(f, 12, { damping: 20, stiffness: 220, mass: 0.85 })` |
| `f14 .. f26` | 底部毛玻璃 HUD 胶囊 | `translateY: 20px → 0px`、`opacity: 0 → 1`；倍率显示 `×1` | `EASE.out` |
| `f16 .. f44` | Portal 1 焦点高亮描边 | `accent` 描边环与光晕 `0 → 1` 亮起，于 `f42 .. f48` 退出 | `EASE.out` / `EASE.swift` |
| `f26 .. f44` | Level 0 读图停顿 | 保持 `scale: 0.76` 静止，清晰展示主图与左下传送窗 | 静态保持 |
| `f44 .. f66` | **Zoom Dive 1（L0 → L1）** | 指数光学同心缩放 `wStart=0.1824 → 1.0`，L1 从左下 `(0.33, 0.65)` 平滑放大至满屏 `1920×1080`，圆角 `14px → 0px`；倍率 `×1 → ×7`，`f55` 切换 L1 文案 | `bezier(0.65, 0, 0.35, 1)` |
| `f66 .. f84` | Level 1 停顿微推 | L1 满屏微推（`p1: 0 → 0.045`），左上 `(0.23, 0.26)` 显示 Portal 2；倍率 `×7 → ×8` | `EASE.linear` |
| `f84 .. f106` | **Zoom Dive 2（L1 → L2）** | 指数光学缩放 `p1: 0.045 → 1.0`，L2 从左上放大至满屏 `1920×1080`，圆角 `13px → 0px`；倍率 `×8 → ×40`，`f95` 切换 L2 文案 | `bezier(0.65, 0, 0.35, 1)` |
| `f106 .. f124` | Level 2 停顿微推 | L2 满屏微推（`p2: 0 → 0.04`），中右 `(0.75, 0.57)` 显示 Portal 3；倍率 `×40 → ×42` | `EASE.linear` |
| `f124 .. f148` | **Zoom Dive 3（L2 → L3）** | 指数光学缩放 `p2: 0.04 → 1.0`，L3 从中右放大至满屏 `1920×1080`，圆角 `12px → 0px`；倍率 `×42 → ×257`，`f136` 切换 L3 文案 | `bezier(0.65, 0, 0.35, 1)` |
| `f148 .. f164` | Level 3 满屏微推 | 内容微推进 `scale: 1.0 → 1.045`；倍率 `×257 → ×271` | `EASE.linear` |
| `f156 .. f166` | 底部毛玻璃 HUD 退场 | `opacity: 1 → 0`、`translateY: 0px → 16px` | `EASE.exit` |
| `f164 .. f186` | **末层图标收敛形变（Squircle Morph）** | L3 容器尺寸 `1920×1080 → 212×212`、中心点 `(960, 540) → (960, 326)`、`borderRadius: 0 → 48px`，投影渐显，背景舞台完整露出 | `bezier(0.22, 1, 0.36, 1)` |
| `f184 .. f195` | 图标下方眉题（Kicker / Brand） | `opacity: 0 → 1`、`translateY: 10px → 0px`、`blur(6px → 0px)` | `EASE.out` |
| `f186 .. f206` | 图标表面扫光（Sheen） | 扫光进度 `0 → 1` 掠过圆角图标 | `EASE.out` |
| `f187 .. f205` | 双色主标题（anchorTitle） | 前半段（`f187..f199`）与强调尾段（`f192..f205`）分两波清晰化：`blur(12px → 0px)`、`translateY: 14px → 0px`、`opacity: 0 → 1` | `EASE.out` |
| `f196 .. f208` | 底部强调胶囊（指标/副标题） | `opacity: 0 → 1`、`translateY: 12px → 0px`、`scale: 0.94 → 1` | `EASE.out` |
| `f208 .. f239` | 终态静止呼吸（`32f`） | 全部元素严格冻结在终态，无位移、无透明度变化 | 静态保持 |

## 素材槽位表

| 槽位 | 对应层级 | 语义说明 | 兜底静态资源 |
|---|---|---|---|
| `slot 0` | Level 0（开场舞台主卡） | 宏观第一视角主图（有 `videoUrl` 时可承载实拍视频） | `textures/live/card1.png` |
| `slot 1` | Level 1（第一级穿透层） | 中观结构切片图，嵌套于 L0 左下角 | `textures/live/card2.png` |
| `slot 2` | Level 2（第二级穿透层） | 微观细节图，嵌套于 L1 左上角 | `textures/live/card3.png` |
| `slot 3` | Level 3（最深层 & 终态图标） | 终极核心视觉图，满屏后收敛为居中圆角图标 | `textures/live/card4.png` |

## 可替换项

- **4 张递进图片**：通过 `mediaUrls[0..3]` 替换（均严格 `objectFit: 'contain'` 防裁切）；无外部图片时自动渲染 4 层主题色矢量场景插画。
- **4 段 HUD 层级标签**：通过 `bullets[0..3]` 替换，缺省走 `dz()` 多频道运行时装饰词。
- **结尾收束文案**：`kicker`（图标下方眉题，缺省回退 `BRAND.name`）、`anchorTitle`（自适应字号双色主标题，绝不截断）、`metricValue` + `metricLabel` 或 `subtitle`（底部强调胶囊，自定义模式下为空则自动隐藏无意义占位按钮）。
- **主题外观**：自动适配 `LOOKS` 8 套深浅主题（默认回退 `LOOKS.porcelain`）。

## 命门参数（严禁改动）

- **扁平屏幕空间同心缩放公式**：必须以当前主层级屏幕矩形反推父/子层级像素坐标，禁止单容器 100 倍嵌套 `transform: scale(...)`（会导致 Remotion 无头 Chrome 栅格化严重糊图）。
- **三段传送窗锚点分布**：`PORTALS` 必须保持左下 `(0.33, 0.65)` → 左上 `(0.23, 0.26)` → 中右 `(0.75, 0.57)` 的对角视动引导，避免三段同点直冲造成视觉单调。
- **末段静止锁死帧**：`f208` 后一切动画进度必须严格归 `1`，保证 `≥30f` 呼吸尾帧与外层 `<ShotHoldShell>` 衔接零跳变。

## 自检勾选表

- [x] 第 1 行包含 `// @shotcraft-adapted`
- [x] import 路径严格对齐 `../../components/ShotPropsContext` 与 `../../_fixtures/*`
- [x] 无 `FONT.display`、`EASE.inOut`、`TextReveal variant="fade"`，无 `useVideoConfig().durationInFrames`
- [x] 无模块顶层 `const L = LOOKS.x` 引用，8 套深浅主题高对比可读
- [x] 所有 `<Img>` 严格 `objectFit: 'contain'` + 干净衬底，`pickImage` 兜底路径全部来自真实白名单且不传 `data:` URI
- [x] 无 `.slice()` 硬截断 `anchorTitle` / `subtitle`，无硬编码外部品牌名或单一频道词
- [x] `ENDLESS_ZOOM_DURATION = 240` 为纯数字字面量，结尾保留 `32f` 完全静止
- [x] `meta.json` 包含全部 12 个 V8.3 必需字段