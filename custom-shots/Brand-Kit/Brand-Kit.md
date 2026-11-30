# brand-kit（多端品牌体系四幕展演）

- **一句话效果**：以四幕连贯转场完整呈现体系感——大图封面字标逐字扫色消散 → 背景虚化并错峰升起三联场景卡片（中卡点赞微动效）→ 三卡上滑退场切出核心环形刻度仪表盘读数爬升 → 主仪表盘退居前景居中并向左右扇形展开「标识卡 + 主题色板卡」，顶部模糊揭晓双色终态口号并静置收束。
- **use**：适用于产品/品牌体系综述、方案全景展示、从多维场景案例切入核心量化指标再汇总为统一体系结论的开场、承上启下或总结段落。
- **总帧数与时长**：`234f`（`7.80s @ 30fps`，末段 `f192..233` 保留 `42f` 完全静止呼吸）
- **能量**：中高
- **image_readability**：`multi-decor`

## 逐帧骨骼表

| 帧号区间 | 元素 | transform / opacity / filter | 缓动函数 |
| --- | --- | --- | --- |
| `0..8` | 幕一：封面大图容器 | `opacity: 0.45 -> 1`，`scale: 1.02 -> 1` | `EASE.out` |
| `4..14` | 幕一：品牌标 + 主标题 | `opacity: 0 -> 1`，`translateY: 18px -> 0`，`blur: 10px -> 0` | `EASE.out` |
| `9..18` | 幕一：副标题 | `opacity: 0 -> 1`，`translateY: 14px -> 0` | `EASE.out` |
| `18..28` | 幕一：封面主体 | 静止阅读停留 | `linear` |
| `28..43` | 幕一：主标题逐字扫出 | 自左向右每字先闪 `L.accent` 再 `opacity: 1 -> 0`、`blur: 0 -> 6px` | `EASE.swift` |
| `34..44` | 幕一：品牌标与副标题 | `opacity: 1 -> 0`，`translateY: 0 -> -8px` | `EASE.exit` |
| `34..47` | 幕一：封面背景虚化 | `blur: 0px -> 22px`，`scale: 1 -> 0.96` | `EASE.smooth` |
| `45..62` | 幕二：三联场景卡入场 | 右卡 `f45` → 中卡 `f48` → 左卡 `f51`（错峰 `3f`），`translateY: 280px -> 0`，`opacity: 0 -> 1`，`blur: 6px -> 0` | `EASE.out` |
| `62..70` | 幕二：中卡心形微交互 | `scale: 1 -> 1.24 -> 1`，填充切为 `L.accent` | `EASE.overshoot` |
| `70..96` | 幕二：三联场景卡 | 静止阅读停留 | `linear` |
| `96..113` | 幕二：三联场景卡退场 | 左卡 `f96` → 中卡 `f99` → 右卡 `f102`（错峰 `3f`），`translateY: 0 -> -520px`，`opacity: 1 -> 0` | `EASE.exit` |
| `101..112` | 幕二：虚化背景容器 | `opacity: 1 -> 0`，`scale: 0.96 -> 0.94` | `EASE.smooth` |
| `108..118` | 幕三：核心数据仪表盘卡 | `opacity: 0 -> 1`，`scale: 0.93 -> 1` | `EASE.out` |
| `110..142` | 幕三：48 格环形刻度弧 | 按顺时针 270° 弧依次点亮至目标比例（`L.accent`） | `EASE.smooth` |
| `112..136` | 幕三：中心指标读数 | 数值由 `0` 滚动爬升至 `metricValue` 目标值 | `EASE.out` |
| `113..130` | 幕三：右侧标题/状态/辅读数 | 分三段错峰（`f113`/`f117`/`f120`）`translateY: 16px -> 0`，`opacity: 0 -> 1` | `EASE.out` |
| `142..172` | 幕三：仪表盘卡 | 静止阅读停留 | `linear` |
| `172..190` | 幕四：居中仪表盘缩放下沉 | `translateY: 0 -> 92px`，`scale: 1 -> 0.73`（维持 `zIndex: 3`） | `EASE.smooth` |
| `173..191` | 幕四：左扇「标识卡」展开 | `translateX: 0 -> -485px`，`translateY: 0 -> 112px`，`rotate: 0deg -> -5.5deg`，`scale: 0.72 -> 0.88`，`opacity: 0 -> 1` | `EASE.out` |
| `174..192` | 幕四：右扇「色板卡」展开 | `translateX: 0 -> 485px`，`translateY: 0 -> 112px`，`rotate: 0deg -> 5.5deg`，`scale: 0.72 -> 0.88`，`opacity: 0 -> 1` | `EASE.out` |
| `175..191` | 幕四：主卡扫光 | `<Sheen />` 轻扫一次并于 `f191` 收尾 | `EASE.smooth` |
| `176..192` | 幕四：顶部双色终态口号 | 前半段 `f176..188`（`L.ink`）、后半段 `f181..192`（`L.accent`），`blur: 14px -> 0`，`translateY: 14px -> 0`，`opacity: 0 -> 1` | `EASE.out` |
| `192..233` | 全体元素 | 完全落定，保留 `42f` 静态呼吸 | `linear` |

## 槽位表

| 槽位索引 | 落位区域 | `objectFit` | 兜底静态路径 | 撞图隔离策略 |
| --- | --- | --- | --- | --- |
| `mediaUrls[0]` | 幕一封面主图 / 幕二虚化底图 | `contain` | `textures/live/card1.png` | 始终作为主图槽；无图时启用内置矢量山峰插画 |
| `mediaUrls[1]` | 幕二左场景卡 | `contain` | `textures/live/card2.png` | `mediaCount >= 4` 取 `1`；`3` 取 `1`；`2` 取 `1` |
| `mediaUrls[2]` | 幕二中场景卡（高亮心形） | `contain` | `textures/live/card3.png` | `mediaCount >= 4` 取 `2`；`3` 或 `2` 取 `0`（与左右不撞） |
| `mediaUrls[3]` | 幕二右场景卡 | `contain` | `textures/live/card4.png` | `mediaCount >= 4` 取 `3`；`3` 取 `2`；`2` 取 `1` |
| `videoUrl` | 幕一封面可选实拍底视频 | `contain` | — | 非空时自动以 `<OffthreadVideo>` 替代幕一静图 |

## 可替换项

- **图片/视频**：`mediaUrls[0..3]`（1~4 张），可选 `videoUrl`。
- **文案**：`anchorTitle`（幕一封面标题、幕四左标识卡与顶部口号前半段）、`subtitle`（幕一副标题、幕四顶部口号后半段）、`kicker`（幕三辅读数/眉题）、`bullets[0..2]`（幕二三张卡片说明）、`metricValue` / `metricLabel`（幕三/幕四仪表盘核心数值与名称）。
- **主题**：通过 `useShotAdapter(LOOKS.porcelain)` 自动适配 8 套深浅主题，右扇「色板卡」三枚色块实时同步当前主题的 `accent / accent2 / ink`。

## 命门参数（严禁改动）

- `BRAND_KIT_DURATION = 234`（纯数字字面量，末段 `f192..233` 保证 `42f` 完全静止）。
- 幕二入场为「右→中→左」`3f` 错峰，退场为「左→中→右」`3f` 错峰，形成顺滑视觉接力。
- 幕四左右扇卡偏移 `±485px`、倾角 `±5.5deg`，且内边距为被中卡遮挡侧预留 `110px+` 避让区，严禁缩小该避让区导致文字/色块被中卡压盖。
- 环形刻度总数 `48` 格、起始角 `135°`、总扫角 `270°`。

## 自检勾选表

- [x] 第 1 行是 `// @shotcraft-adapted`
- [x] import 路径严格为 `../../components/ShotPropsContext` 与 `../../_fixtures/...`
- [x] 未调用 `FONT.display`、`EASE.inOut`、`TextReveal variant="fade"`
- [x] 未在模块顶层写 `const L = LOOKS.x` 或引用 `L.`
- [x] 深浅 8 套主题均有高对比（封面暗幕用 `#f4f6fa`，舞台卡片严格使用 `L.surface / L.ink / L.ink2 / L.ink3`）
- [x] 所有前景证据图 `<Img>` 均为 `objectFit: 'contain'`；`pickImage` 兜底路径全部来自真实白名单且不传 `data:`
- [x] 未对 `anchorTitle` 做硬 `.slice()`，中文字号按视觉宽度自适应；未硬编码 `"video-shotcraft"` 或外部品牌/单频道词
- [x] 未使用 `useVideoConfig().durationInFrames`；`BRAND_KIT_DURATION` 为纯数字字面量；结尾 `42f ≥ 30f` 完全静止
- [x] `meta.json` 包含全部 12 个必需字段