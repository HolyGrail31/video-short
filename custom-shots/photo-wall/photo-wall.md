# photo-wall

- **一句话效果**：极简斜体开场标语模糊显影后，`-13.5°` 错缝倾斜的巨幅照片墙自底部急推覆屏，叠加毛玻璃浮窗完成首项标签蓝底筛选与非命中卡片退灰，随后以指数缩放曲线推镜回正至中心主图全屏，最终收束为左图右文 4K 详情卡并保持 40 帧静止呼吸。
- **适用场景（use）**：素材库/图库平台功能演示、案例作品集总览、从「海量素材筛选」聚焦到「单条核心案例/单品参数展示」的开场或转场口播段落。
- **总帧数与时长**：`250f`（`8.33s @ 30fps`，含结尾 `f210–f249` 共 `40f / 1.33s` 完全静止呼吸段）
- **能量等级**：中高

## 骨骼表（30fps，0..249）

| 帧号 | 元素 | transform / opacity / filter | 缓动函数 |
| :--- | :--- | :--- | :--- |
| `f2–f20` | 开场主标题（逐词错峰 `each=3f, dur=9f`） | `opacity: 0→1`, `translateY: 8→0px`, `blur: 12→0px` | `EASE.out` |
| `f40–f48` | 开场主标题容器（被照片墙覆盖后淡出，`dur=8f`） | `opacity: 1→0` | `EASE.smooth` |
| `f29–f53` | 7×7 倾斜照片墙整体（`-13.5°`，`dur=24f`） | `translateY: 1280→0px` | `EASE.snappy` |
| `f52–f135` | 照片墙水平慢漂与奇偶行视差（`dur=83f`） | `translateX: +32→-32px`, 行视差 `±14px`（中心行锁 `0`） | `EASE.linear` |
| `f67–f76` | 毛玻璃筛选浮窗入场（`dur=9f`） | `opacity: 0→1`, `translateY: 16→0px`, `scale: 0.96→1` | `EASE.out` |
| `f72–f86` | 浮窗指标标题逐词显影（`span=8f, dur=8f`） | `opacity: 0→1`, `translateY: 8→0px`, `blur: 10→0px` | `EASE.out` |
| `f79–f94` | 分类筛选胶囊错峰弹入（`span=10f, dur=7f`） | `opacity: 0→1`, `translateY: 10→0px`, `scale: 0.92→1` | `EASE.snappy` |
| `f96–f108` | 首项胶囊激活 + 非命中卡片退灰（`dur=12f`） | 命中卡 `3.2px` 强调描边；非命中卡 `opacity: 1→0.18, grayscale: 0→100%`；胶囊微弹 | `EASE.smooth` + `springAt(f,96)` |
| `f125–f134` | 毛玻璃浮窗退场（`dur=9f`） | `opacity: 1→0`, `scale: 1→0.96`, `blur: 0→6px` | `EASE.smooth` |
| `f135–f141` | 中心主图描边淡出（`dur=6f`） | 强调描边强度 `1→0` | `EASE.out` |
| `f136–f157` | 镜头指数推镜与水平回正（`dur=21f`） | `scale: 5.0^p (1→5)`, `rotate: -13.5°→0°`, `driftX→0`, 主图 `radius: 16→0px` | `EASE.swift` |
| `f157–f176` | 全屏主视觉停顿呼吸（`19f`） | `left:0, top:0, 1920×1080, radius:0` 静置 | 静态 |
| `f176–f192` | 主图收束至详情卡左侧图框（`dur=16f`） | `rect: (0,0,1920,1080,r0) → (172,162,1040,756,r22)` | `EASE.swift` |
| `f179–f192` | 详情卡外框浮现（`dur=13f`） | `opacity: 0→1`, `scale: 0.985→1` | `EASE.out` |
| `f191–f199` | 详情卡分类标签（`dur=8f`） | `opacity: 0→1`, `translateY: 10→0px` | `EASE.out` |
| `f193–f202` | 详情卡主标题（`dur=9f`） | `opacity: 0→1`, `translateY: 12→0px`, `blur: 6→0px` | `EASE.out` |
| `f197–f205` | 参数行 1（`dur=8f`） | `opacity: 0→1`, `translateY: 10→0px` | `EASE.out` |
| `f200–f207` | 参数行 2（`dur=7f`） | `opacity: 0→1`, `translateY: 10→0px` | `EASE.out` |
| `f201–f210` | CTA 按钮入场并由浅灰转为深色激活态（`dur=9f`） | `opacity: 0→1`, `translateY: 12→0px`, `scale: 0.97→1`, 底色 `surface2→ink` | `EASE.snappy` + `EASE.out` |
| `f210–f249` | 结尾落定呼吸段（`40f`） | 全部元素 `progress=1`，完全静止 | 静态 |

## 槽位表（`hero+context`，共 5 张）

| 槽位 | 角色 | 视觉归属 | 无图兜底 |
| :--- | :--- | :--- | :--- |
| `0` | 主视觉（Hero） | 照片墙正中心 `(row=3,col=3)`，推镜至全屏并变形为详情卡左侧主图 | 蓝调海岸人物内联 SVG |
| `1` | 辅图 A（上下文） | 照片墙高亮/背景网格循环分布（海浪/暗涌） | 确定性内联 SVG |
| `2` | 辅图 B（上下文） | 照片墙高亮/背景网格循环分布（海岸棕榈/建筑） | 确定性内联 SVG |
| `3` | 辅图 C（上下文） | 照片墙高亮/背景网格循环分布（雪山/城市夜景） | 确定性内联 SVG |
| `4` | 辅图 D（上下文） | 照片墙高亮/背景网格循环分布（帆影/暗夜轿跑） | 确定性内联 SVG |

## 可替换项

- **主题与色板**：通过 `useShotAdapter(LOOKS.porcelain)` 随 `--theme` 自动切换背景、卡片底色、文字色、发丝线与强调色。
- **文案注入**：`anchorTitle`（开场主标 + 详情卡标题，2–14 字自动缩放且最多两行）、`metricValue` + `metricLabel`（浮窗数字标题 + 参数行 1）、`subtitle`（参数行 2 说明）、`bullets[0..3]`（筛选胶囊标签与详情标签，严格上限 4 条）。
- **图片注入**：`mediaUrls[0]` 驱动核心主视觉，`mediaUrls[1..4]` 驱动背景照片墙上下文素材；`FALLBACK_MEDIA_PATHS` 指向 `studio/public/` 下静态兜底图路径。

## 命门参数（严禁改动）

- `CARD_W = 384`, `CARD_H = 216`, `TARGET_ZOOM = 5.0`：严格锁定 16:9 比例与中心 `(3,3)` 的 `ROW_STAGGER[3] = 0`，确保 `f157` 交接全屏层像素级无缝衔接。
- `Math.pow(TARGET_ZOOM, zoomP)`：指数推镜曲线不可改为线性插值。
- `WALL_TILT_DEG = -13.5` 与 `7×7` 网格：防止倾斜旋转及水平漂移时四角露白。
- `PHOTO_WALL_DURATION = 250` 与 `f210–f249`（`40f`）：严禁压缩结尾静止段至 `30f` 以下，严禁用 `durationInFrames` 驱动进度。

## 接口自检表

- [x] 文件第 1 行为 `// @shotcraft-adapted`
- [x] `import` 指向 `../../components/ShotPropsContext` 与 `../../_fixtures/Polish` / `../../_fixtures/Look`
- [x] 全文无 `const L = LOOKS.xxx`，仅使用 `useShotAdapter` 返回的 `look: L`
- [x] 所有图片节点均有 `hasMedia` 分支（`<Img src={pickImage(...)}>` / `<img src={dataUri}>`）
- [x] 所有文案节点均有 `hasCustomProps` 分支，`anchorTitle` 字号自适应且最多 2 行不溢出
- [x] 未使用 `durationInFrames`，`PHOTO_WALL_DURATION = 250` 为字面量，具名导出无 props 无 default export
- [x] `f210–f249` 留有 `40f`（≥30f）完全静止落定段，最后一帧零运动
- [x] 全程无 `Math.random` / `Date.now` / 外链图片 / 外链字体
- [x] `meta.json` 含 `slot_contract: "hero+context"`、`min_images: 5` 与代码 `SLOT_COUNT = 5` 一致，`hint` 含「5 张」