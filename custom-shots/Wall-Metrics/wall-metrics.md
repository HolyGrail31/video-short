# wall-metrics（斜向多卡墙转纵轴滚轮指标栈）

- **一句话效果**：斜向 `-11°` 多卡仪表盘矩阵从中心放射展开并伴随双色斜体标题破幕，随后推进虚化切入 3 层高对比指标卡，镜头依次推近、纵移、拉远，逐张触发机械纵轴数字滚轮与趋势徽章弹出。
- **适用场景（use）**：适合多产品/多维度成果总览后紧接 3 组核心数据跳动揭晓的总结、战报或硬核数据佐证口播段落。
- **总帧数与时长**：`228f`（`7.60s @ 30fps`，末段保留 `32f` 完全静止呼吸）
- **能量等级**：`高`
- **图片可读性（image_readability）**：`multi-decor`

## 逐帧骨骼表

| 帧号区间 | 元素 | transform / opacity / filter | 缓动函数 |
| --- | --- | --- | --- |
| `0..28` | 斜向 4×5 卡片墙各卡片（按距中心距离错峰） | `scale(0.82 -> 1.00)`, `translateY(26px -> 0px)`, `opacity(0 -> 1)` | `springAt(damping: 16, stiffness: 150)` + `stagger` |
| `0..94` | 奇偶卡片行横向对冲漂移 | 偶数行 `translateX(-26px -> +26px)`；奇数行 `translateX(+26px -> -26px)`；整墙 `scale(1.00 -> 1.05)` | `EASE.smooth` |
| `22..38` | 居中磨砂光带与双色斜体主副标题 | `translateY(24px -> 0px)`, `blur(12px -> 0px)`, `opacity(0 -> 1)` | `EASE.out` |
| `44..68` | 居中主标题扫光 `<Sheen>` | `progress(0 -> 1)` | `EASE.smooth` |
| `76..86` | 居中双色标题退场 | `scale(1.00 -> 1.04)`, `blur(0px -> 10px)`, `opacity(1 -> 0)` | `EASE.exit` |
| `80..94` | 斜向卡片墙推镜融解转场 | `rotate(-11deg -> -3deg)`, `scale(1.05 -> 1.24)`, `blur(0px -> 16px)`, `opacity(1 -> 0)` | `bezier(0.32, 0, 0.2, 1)` |
| `86..102` | 3 层指标卡容器入场（初始聚焦第 1 张） | `translateY(+90px -> 0px)`, `blur(10px -> 0px)`, `opacity(0 -> 1)`；镜头固定 `scale(1.18)`, `camY(+140px)` | `EASE.out` |
| `98..126` | 第 1 张指标卡（深色）数字滚轮 + 趋势徽章 | 逐位纵轴滚轮 `translateY(0 -> -N*H)`；徽章 `f110..124` `scale(0.75 -> 1)`, `opacity(0 -> 1)` | `bezier(0.16, 1, 0.3, 1)` / `springAt` |
| `116..136` | 第 1 张指标卡表面扫光 `<Sheen>` | `progress(0 -> 1)` | `EASE.smooth` |
| `126..146` | 镜头下移聚焦第 2 张卡（配 `SpeedBlur`） | `camY(+140px -> -4px)`, `camScale(1.18 -> 1.13)` | `bezier(0.22, 1, 0.36, 1)` |
| `134..162` | 第 2 张指标卡（浅色）数字滚轮 + 趋势徽章 | 逐位纵轴滚轮 `translateY(0 -> -N*H)`；徽章 `f146..160` `scale(0.75 -> 1)`, `opacity(0 -> 1)` | `bezier(0.16, 1, 0.3, 1)` / `springAt` |
| `162..184` | 镜头拉远展现全部 3 张指标卡（配 `SpeedBlur`） | `camScale(1.13 -> 1.00)`, `camY(-4px -> 0px)` | `bezier(0.22, 1, 0.36, 1)` |
| `166..192` | 第 3 张指标卡（深色）数字滚轮 + 趋势徽章 | 逐位纵轴滚轮 `translateY(0 -> -N*H)`；徽章 `f176..190` `scale(0.75 -> 1)`, `opacity(0 -> 1)` | `bezier(0.16, 1, 0.3, 1)` / `springAt` |
| `180..196` | 第 3 张指标卡表面扫光 `<Sheen>` | `progress(0 -> 1)` | `EASE.smooth` |
| `196..227` | 全局落定静止呼吸（32f ≥ 30f） | 全部位移、滚轮、扫光归零锁定 | 静态 Hold |

## 槽位表

| 槽位 | 对应字段 | 位置与用途 | 兜底策略 |
| --- | --- | --- | --- |
| 图槽 `0` | `mediaUrls[0]` | 斜向墙正中主卡 `(row=1, col=2)`，`contain` 完整展示 | `hasMedia ? pickImage(0, 'textures/live/card1.png') : inline SVG 仪表盘` |
| 图槽 `1` | `mediaUrls[1]` | 斜向墙右上辅卡 `(row=0, col=3)`，与主卡不相邻 | `mediaCount > 1` 才上用户图，否则渲染矢量图表卡 |
| 图槽 `2` | `mediaUrls[2]` | 斜向墙左下辅卡 `(row=2, col=1)`，与主卡不相邻 | `mediaCount > 2` 才上用户图，否则渲染矢量图表卡 |
| 图槽 `3` | `mediaUrls[3]` | 斜向墙右下辅卡 `(row=2, col=3)`，与主卡不相邻 | `mediaCount > 3` 才上用户图，否则渲染矢量图表卡 |
| 标题槽 | `anchorTitle` / `subtitle` | 第 1 幕卡片墙正中双色斜体主副标题（自动字号防溢出） | 默认通用中性文案，绝不硬截字 |
| 指标槽 1 | `metricLabel` / `metricValue` / `kicker` | 第 2 幕顶部深色主卡（标签 + 滚轮数值 + 趋势徽章） | `dz('核心净值', 0)` / `'$175,265.78'` / `'+113% YoY'` |
| 指标槽 2 | `pickBullet(0, ...)` | 第 2 幕中部浅色卡（含数字自动进滚轮，纯文字自动切换观点卡模式） | `'$24,850.00'` / `'+99% MoM'` |
| 指标槽 3 | `pickBullet(1, ...)` | 第 2 幕底部深色卡（含数字自动进滚轮，纯文字自动切换观点卡模式） | `'128,310'` / `'+33% QoQ'` |
| 底视频 | `videoUrl`（可选） | 舞台底层低透明柔焦动态氛围背景 | 为空时不渲染 |

## 可替换项

- 1~4 张证据/界面截图（自动填入不撞车的 4 个非相邻卡片槽位，严格 `objectFit: 'contain'`）
- 1 组卡片墙中心双色标题（`anchorTitle` + `subtitle`）
- 3 组指标卡片数据（`metricLabel` + `metricValue` + `kicker` + `bullets[0..1]`，支持纯数字、带货币/百分号/中文单位数字、或纯中文短句）
- 深浅 8 套主题 `Look`（自动切换舞台底色、强调色、磨砂带和暗/亮卡描边）

## 命门参数（严禁改动）

- `WALL_METRICS_DURATION = 228`：严格纯数字字面量，末段 `f196..227` 为 `32f` 静止区。
- 卡片墙倾角 `-11deg` 与 3 层指标卡深/浅/深强对比配色结构（深卡锁 `#0b111c` + `#f4f7fc` 亮白字，浅卡锁 `#ffffff` + `#0b111c` 深墨字，绝不混用 `L.ink`）。
- 4 个核心揭晓吸附帧 `reveal_frames: [38, 126, 162, 192]`。
- 镜头纵移分段锚点：`f126..146`（卡 1 → 卡 2）与 `f162..184`（卡 2 → 全景 3 卡）。

## 自检勾选表

- [x] 第 1 行强制门禁标记 `// @shotcraft-adapted`
- [x] import 路径严格指向 `../../components/ShotPropsContext` 与 `../../_fixtures/...`
- [x] 未使用 `FONT.display`、`EASE.inOut`、`TextReveal variant="fade"`
- [x] 模块顶层无 `const L = LOOKS.x` 或任何 `L.` 引用
- [x] 深浅 8 套主题（含 `porcelain / paper / sand / lime`）均保证文字高对比
- [x] 所有用户证据 `<Img>` 均使用 `objectFit: 'contain'` + 干净衬底，`pickImage` 兜底路径全部来自真实白名单且不传 `data:`
- [x] 未对 `anchorTitle` / `subtitle` 做破坏性 `.slice()`；未硬编码 `"video-shotcraft"` 或单频道专有词
- [x] 未调用 `useVideoConfig().durationInFrames`；`_DURATION` 为纯数字字面量；结尾 `32f >= 30f` 完全静止
- [x] `meta.json` 包含全部 12 个 V8.3 必需字段