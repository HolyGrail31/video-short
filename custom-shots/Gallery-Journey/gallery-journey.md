# gallery-journey · 画廊巡航轨迹

- **一句话效果**：极简大字开篇后由中心向外扩散出 6×3 圆角画廊矩阵，镜头俯冲放大聚焦中排 4 张核心节点卡，白色虚线弧与高亮信标点沿正弦轨迹串联 4 站并同步切换底部注脚与进度胶囊，最后全景拉远收束为通透遮罩与双色大标题定格。
- **use**：适用于多阶段历程回顾、案例巡展、产品多场景串联、章节开篇引入或将 4 个关键节点收束为一句核心结论的叙事段落。
- **总帧数与时长**：`240f`（`8.0s` @ 30fps，尾段 `204–239f` 含 `36f` 完全静止呼吸）
- **能量**：`中高`
- **image_readability**：`multi-decor`

## 逐帧骨骼表

| 帧号区间 | 元素 | transform / opacity / filter | 缓动函数 |
| :--- | :--- | :--- | :--- |
| `0–16f` | 开场引题（双色斜体排版） | `opacity: 0 → 1`, `translateY: 16px → 0`, `blur: 10px → 0` | `EASE.out` |
| `16–28f` | 开场引题 | 静止留白展示 | — |
| `28–38f` | 开场引题 | `opacity: 1 → 0`, `scale: 1 → 0.96`, `blur: 0 → 10px` | `EASE.exit` |
| `32–56f` | 6×3 画廊 18 张圆角卡片 | 按距中心欧氏距离交错扩散 `delay = dist * 3.8f`，单卡 `dur=14f`：`scale: 0.82 → 1`, `opacity: 0 → 1` | `EASE.snappy` |
| `56–62f` | 6×3 完整画廊 | 全景静止预览 | — |
| `62–82f` | 摄像机世界层（Camera） | `scale: 1.0 → 2.48`，焦点自画布中心 `(960,540)` 俯冲锁定第 1 站 `(513,540)` 并移至屏幕 `(960,472)` | `EASE.smooth` |
| `74–86f` | 底部柔光遮罩 & 注脚栏 | 遮罩 `opacity: 0 → 0.94`；注脚栏 `opacity: 0 → 1`, `translateY: 16px → 0`, `blur: 8px → 0` | `EASE.out` |
| `78–88f` | 路径信标点（第 1 站） | `scale: 0 → 1`, `opacity: 0 → 1` | `EASE.overshoot` |
| `82–96f` | 第 1 站特写 | 镜头定格第 1 站卡片与注脚 | — |
| `96–116f` | 第 1→2 站弧线巡航 | 相机 `camX: 513 → 811`（附水平 `SpeedBlur`）；上凸二次贝塞尔虚线绘制 `0 → 1`；信标沿曲线同步推进；`102–114f` 注脚模糊切换、进度胶囊 `0 → 1` | `EASE.smooth` |
| `116–124f` | 第 2 站特写 | 镜头定格第 2 站 | — |
| `124–144f` | 第 2→3 站弧线巡航 | 相机 `camX: 811 → 1109`；下凹二次贝塞尔虚线绘制 `0 → 1`；信标沿曲线同步推进；`130–142f` 注脚切换、进度胶囊 `1 → 2` | `EASE.smooth` |
| `144–152f` | 第 3 站特写 | 镜头定格第 3 站 | — |
| `152–170f` | 第 3→4 站弧线巡航 | 相机 `camX: 1109 → 1407`；上凸二次贝塞尔虚线绘制 `0 → 1`；信标沿曲线同步推进；`158–168f` 注脚切换、进度胶囊 `2 → 3` | `EASE.smooth` |
| `170–178f` | 第 4 站特写 | 镜头定格第 4 站 | — |
| `178–186f` | 底部遮罩 & 注脚栏 & 信标 | 遮罩与注脚栏 `opacity: 1 → 0`, `translateY: 0 → 12px`；信标柔化隐去 | `EASE.exit` |
| `178–194f` | 摄像机全景拉远 | `scale: 2.48 → 1.0`，焦点回归 `(960,540)`，完整呈现 4 站正弦虚线全景轨迹 | `EASE.smooth` |
| `184–198f` | 尾场画廊轻雾遮罩 | `opacity: 0 → 0.80`（取自 `L.bg[0]`，自适应深浅主题） | `EASE.out` |
| `190–204f` | 尾场收束锁版（标题/副题/胶囊） | 主标题 `190–202f` 模糊上浮；副标题 `194–204f` 上浮淡入；数据/品牌胶囊 `196–204f` 缩放落定 | `EASE.out` / `EASE.snappy` |
| `204–239f` | 最终定格呼吸 | 全部参数锁定，零位移零抖动（`36f ≥ 30f`） | — |

## 槽位表

| 槽位 | 位置 | 语义角色 | 适配方式 |
| :--- | :--- | :--- | :--- |
| `mediaUrls[0]` | Row 1, Col 1（第 1 站） | 核心主图 / 起点 | `objectFit: 'contain'` + 洁净衬底，绝不裁切 |
| `mediaUrls[1]` | Row 1, Col 2（第 2 站） | 演进节点图 | `objectFit: 'contain'` + 洁净衬底 |
| `mediaUrls[2]` | Row 1, Col 3（第 3 站） | 转折节点图 | `objectFit: 'contain'` + 洁净衬底 |
| `mediaUrls[3]` | Row 1, Col 4（第 4 站） | 终局节点图 | `objectFit: 'contain'` + 洁净衬底 |
| 周边 14 格 | Row 0 / Row 2 / Row 1 两端 | 画廊氛围阵列 | 经无撞车邻接矩阵分配槽位，支持多图自动铺满，无图时渲染 18 种确定性风物矢量卡 |
| `videoUrl`（可选） | 舞台底层环境纹理 | 实拍底视频 | 非空时以低不透明度 `<OffthreadVideo>` 柔和融合 |

## 可替换项

- `anchorTitle`：尾场核心双色大标题（自动按视觉字宽缩放字号并智能居中着色，绝不硬截字）
- `subtitle`：尾场副标题说明（自动防与 `anchorTitle` 复读）
- `kicker`：开场引题（无自定义时由 `dz()` 自动生成当期频道短语）
- `bullets[0..3]`：4 个巡航站点的底部注脚文案（通过 `pickBullet` 读取）
- `metricValue` / `metricLabel`：尾场主题强调胶囊文案（无数据时平滑降级为频道动态标签）
- `mediaUrls[0..3+]`：画廊证据图集合（`hasMedia=false` 时内置 18 组确定性 SVG 景观/建筑插画兜底）

## 命门参数（严禁改动）

- 6×3 网格尺寸 `CARD_W = 276`、`CARD_H = 276`、`GAP = 22`、`ZOOM_SCALE = 2.48` 与聚焦纵坐标 `FOCUS_SCREEN_Y = 472` 共同决定特写卡片与底部注脚栏的黄金比例。
- 正弦曲线控制点振幅 `ARC_AMP = 180`（上凸-下凹-上凸交替）与逐段采样点绘制逻辑保证虚线节距不漂移、信标点与线端 `0px` 误差重合。
- `GALLERY_JOURNEY_DURATION = 240` 与 `204f` 前全动画归零锁定，保证外部 `<ShotHoldShell>` 尾部 Hold 绝对稳定。

## 自检勾选表

- [x] 第 1 行严格为 `// @shotcraft-adapted`
- [x] 所有 import 路径严格对齐 `studio/src/shots/gallery-journey/GalleryJourney.tsx`
- [x] 未使用 `FONT.display`、`EASE.inOut`、`TextReveal variant="fade"`
- [x] 模块顶层无 `const L = LOOKS.x` 或 `L.` 引用，所有子组件显式接收 `L: Look`
- [x] 深浅 8 套主题（含 `porcelain / paper / sand / midnight / aurora / ember / graphite / lime`）均高对比可读
- [x] 全部前景 `<Img>` 使用 `objectFit: 'contain'`，`pickImage` 兜底路径全部来自真实白名单且不传 `data:`
- [x] 未对 `anchorTitle` / `subtitle` 做破坏性 `.slice()`，未硬编码 `"video-shotcraft"` 或外部品牌名
- [x] 未使用 `useVideoConfig().durationInFrames`，`_DURATION` 为纯数字字面量 `240`，结尾留有 `36f ≥ 30f` 静止
- [x] `meta.json` 包含全部 12 个必需字段