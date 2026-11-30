# photo-letters

- **一句话效果**：8 张图卡先以由内而外的失焦渐显拼出 4×2 视觉阵列，再逐格变形为照片镂空大字母矩阵，随后取景框锁定核心格并替换为证据主图、顺势推近至全屏居中点题，最终平稳拉远落定为高辨识画框主图与底部说明栏。
- **适用场景（use）**：适用于开篇定调、章节引入或主题案例总览口播，先以多图阵列建立信息密度，再经文字化变形聚焦至核心证据大图并落版点题。
- **总帧数与时长**：`240f`（8.0s @ 30fps，结尾 `32f` 静止呼吸）
- **能量等级**：`中高`
- **主图可读性（image_readability）**：`hero-clear`（主图经全屏推近展示后落定于 `1260×708` 居中完整 `contain` 大画框）

## 逐帧运动骨骼表

| 帧号区间 | 元素 | transform / opacity / filter | 缓动函数 |
| :--- | :--- | :--- | :--- |
| `0f ~ 27f` | 4×2 卡片阵列（内圈 `02/03/06/07` 起始 `3/5/7/9f`，外圈 `01/04/05/08` 起始 `11/13/15/17f`，每卡 `10f`） | `opacity: 0 -> 1`，`scale: 0.86 -> 1`，`blur: 16px -> 0px` | `EASE.out` |
| `27f ~ 54f` | 8 卡完整停顿 + 扫光（`30f ~ 52f`） | 静止停顿，`Sheen progress: 0 -> 1` | `EASE.smooth` |
| `55f ~ 86f` | 8 张图卡逐格变形为照片镂空字母（顺序 `0 -> 7`，起始 `55 + i*3`，单格 `10f`） | 卡片层 `opacity: 1 -> 0` / `scale: 1 -> 0.94` / `blur: 0 -> 8px`；字母遮罩层 `opacity: 0 -> 1` / `scale: 0.90 -> 1` / `blur: 6px -> 0px` | `EASE.smooth` |
| `86f ~ 94f` | 8 字母矩阵停顿 | 静止阅读停顿 | — |
| `95f ~ 104f` | 第 6 格（索引 `5`，第 2 行第 2 列）四角取景框 | `opacity: 0 -> 1`，`scale: 1.18 -> 1.0` | `EASE.snappy` |
| `106f ~ 114f` | 第 6 格内主图替换弹出 | 主图 `opacity: 0 -> 1`，`scale: 0.90 -> 1.0`，`radius: 16px` | `EASE.out` |
| `118f ~ 134f` | 镜头推近至全屏主图 + 周围 7 字母炸开退场 | 主图几何 `(552, 552, 396, 344, r=16) -> (0, 0, 1920, 1080, r=0)`；周围网格以 `(750, 724)` 为锚点 `scale: 1 -> 2.4`、`opacity: 1 -> 0`（前 `12f`）；取景框 `118f ~ 125f` 淡出 | `bezier(0.22, 1, 0.36, 1)` |
| `134f ~ 178f` | 全屏主图微落定 | 内图 `scale: 1.03 -> 1.0` | `EASE.out` |
| `136f ~ 179f` | 全屏居中主标题（`TextReveal`） | `136f` 起逐词/逐字 `blur` 浮现；`171f ~ 179f` `opacity: 1 -> 0` / `blur: 0 -> 8px` / `scale: 1 -> 0.97` | `EASE.out` / `EASE.smooth` |
| `180f ~ 196f` | 全屏主图拉远为居中大画框 | 几何 `(0, 0, 1920, 1080, r=0) -> (330, 146, 1260, 708, r=24)`，阴影渐显 | `EASE.smooth` |
| `192f ~ 208f` | 画框扫光 | `Sheen progress: 0 -> 1` | `EASE.smooth` |
| `194f ~ 204f` | 画框左下角主标题 | `opacity: 0 -> 1`，`translateY: 18px -> 0`，`blur: 6px -> 0` | `EASE.out` |
| `198f ~ 208f` | 画框下方信息栏（指标/副标题） | `opacity: 0 -> 1`，`translateY: 14px -> 0` | `EASE.out` |
| `208f ~ 239f` | 结尾落定静止呼吸（`32f`） | 全部元素静止锁定，无残余位移 | — |

## 槽位契约表

| 槽位 | 来源字段 | 语义角色 | 兜底策略 |
| :--- | :--- | :--- | :--- |
| 主图槽（Hero） | `mediaUrls[0]`（或 `videoUrl`） | 第 6 格锁定替换图 → 全屏主图 → 落版大画框主图 | `textures/live/projects-full.png`（无素材时渲染程序化雪峰 SVG） |
| 网格辅图槽 ×8 | `mediaUrls[1..8]`（智能错位防撞图） | 4×2 初始图墙与 8 格照片镂空字母纹理 | `textures/live/card1~4.png`（无素材时渲染 8 张程序化蓝调建筑/风景 SVG） |
| 主标题 | `anchorTitle` | 镂空字形源文本 + 全屏居中大字 + 落版左下角标题 | 默认 `"Blue Hour"`，按视觉宽度自适应字号，绝不硬截断 |
| 底部信息栏 | `kicker` / `metricLabel` / `metricValue` / `subtitle` / `bullets[0]` | 落版画框下方一行精简说明，高亮数值/日期吃 `L.accent` | 无自定义 props 时通过 `dz()` 自动生成品牌隔离装饰短词 |

## 可替换项

- 1~9 张素材图片（第 1 张为主证据图，第 2~9 张为多图拼墙与字母纹理）或 `videoUrl` 实拍视频。
- `anchorTitle`（支持 2~12 字中文或英文短语）、`subtitle`、`kicker`、`metricValue`、`metricLabel`、`bullets[0]`。
- 8 套深浅主题（`midnight / aurora / ember / graphite / lime / paper / porcelain / sand`），舞台、网格线、文字、取景框高亮自动适配高对比。

## 命门参数（严禁改动）

- `PHOTO_LETTERS_DURATION = 240`（纯数字字面量，与外壳 `ShotHoldShell` 解耦）。
- 4×2 网格几何锚点（`CARD_W = 396`, `CARD_H = 344`, `TARGET_INDEX = 5`）与推近锚点 `(750, 724)` 必须严格对齐，否则推近阶段会出现视觉跳帧。
- 内圈先入（`1, 2, 5, 6`）外圈后入（`0, 3, 4, 7`）的节奏顺序，以及 `118f ~ 134f` 推近 `bezier(0.22, 1, 0.36, 1)` 曲线。
- 所有前景证据 `<Img>` 强制 `objectFit: 'contain'`，保障研报/K 线完整不裁切。

## 自检勾选表

- [x] 第 1 行包含 `// @shotcraft-adapted`
- [x] import 路径与 V8.3 权威签名 100% 一致（无 `FONT.display` / `EASE.inOut` / `variant="fade"`）
- [x] 无模块顶层 `const L = LOOKS.x` 或 `L.` 引用，深浅 8 套主题全高对比
- [x] 全部前景 `<Img>` 为 `objectFit: 'contain'`，`pickImage` 仅使用白名单路径且不传 `data:` URI
- [x] 无破坏性 `anchorTitle.slice()`，支持中文动态字号与防复读，无硬编码频道专有词
- [x] 未使用 `useVideoConfig().durationInFrames`，`_DURATION` 为纯数字字面量，结尾 `32f` 完全静止
- [x] `meta.json` 包含全部 12 个必需字段