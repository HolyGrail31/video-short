# svg-photo-wall

## 一句话效果
星芒品牌标弧线波浪入场后下沉让位，主标题砸落挤压并铺亮高光条，随后全屏主卡两段式缩入 6x5 共 30 张动态作品墙并倾斜进入 3D 透视巡礼，最终高速俯冲潜入 0 号主视觉槽位，借漫画锯齿闪电切屏定格为波普风全屏主卡。

## 适用场景（use）
产品/策略体系重磅开场亮相、多案例矩阵总览后直切核心主视觉，或由“宏观全貌”高速下钻至“单点核心图”的高能叙事段落。

## 总帧数与时长
- **权威常量**：`SVG_PHOTO_WALL_DURATION = 225`
- **画幅 / 帧率**：`1920 x 1080 @ 30fps`
- **总时长**：`7.50s`（含结尾 `f190..f224` 共 `35f / 1.17s` 完全静止呼吸段）

## 能量等级
`高`

## 骨骼表

| 帧号 | 元素 | transform / opacity | 缓动函数 |
| :--- | :--- | :--- | :--- |
| `f0 ~ f8` | 星芒图标（Sunburst） | `scale: 0 -> 1`, `opacity: 0 -> 1`, `rotate: 0 -> 9.2deg` | `ramp(f, 0, 8, EASE.overshoot)` |
| `f0 ~ f22` | 品牌波浪字符逐字 | `translateY: -92px -> 0` + 弧线波峰归平, `rotate: -9deg -> 0`, `opacity: 0 -> 1` | `stagger(i, n, 13)` + `ramp(f, s, 9, EASE.snappy)` + `ramp(f, 14, 9, EASE.smooth)` |
| `f22 ~ f27` | 品牌锁标全行 | 水平基线稳态短停（`5f`） | 静态保持 |
| `f27 ~ f37` | 品牌锁标下沉 | `scale: 1 -> 0.54`, `translateY: 0 -> 192px` | `ramp(f, 27, 10, EASE.snappy)` |
| `f28 ~ f34` | 主标题前缀 `The` | `translateY: -220px -> 0`, `scale: 0.9 -> 1`, `opacity: 0 -> 1` | `ramp(f, 28, 6, EASE.snappy)` |
| `f34 ~ f40` | 副前缀 `to` | `translateX: 16px -> 0`, `opacity: 0 -> 1` | `ramp(f, 34, 6, EASE.out)` |
| `f35 ~ f45` | 主标题核心词砸落挤压 | `translateY: -240px -> 0`, `scaleY: 1.28 -> 0.68 -> 1`, `scaleX: 0.92 -> 1.14 -> 1` | `ramp(f, 35, 6, EASE.snappy)` + 挤压 `ramp(f, 38, 3, EASE.out)` / 回弹 `ramp(f, 41, 5, EASE.overshoot)` |
| `f41 ~ f48` | 荧光高光底条 | `scaleX: 0 -> 1`（`transformOrigin: left center`） | `ramp(f, 41, 7, EASE.snappy)` |
| `f42 ~ f48` | 主标题第二行砸入 | `scale: 2.30 -> 1.0`, `translateY: 18px -> 0`, `opacity: 0.12 -> 1` | `ramp(f, 42, 6, EASE.snappy)` |
| `f48 ~ f82` | 开场主标题屏 | 稳态阅读呼吸段（`34f`） | 静态保持 |
| `f82 ~ f96` | 主卡拉远 A 段 | `box: 1920x1080 -> 1498x842`, `borderRadius: 0 -> 22px`, 阴影浮起 | `ramp(f, 82, 14, EASE.smooth)` |
| `f95 ~ f112` | 29 张环绕作品墙卡 | 以 `(2,2)` 为圆心径向浮现：`scale: 0.92 -> 1`, `opacity: 0 -> 1` | `ramp(f, 95 + radialDelay, 10, EASE.out)` |
| `f96 ~ f114` | 主卡拉远 B 段入槽 | `box: 1498x842 -> 292x184` 落入 `(col=2, row=2)`, `borderRadius: 22 -> 12px` | `ramp(f, 96, 18, bezier(0.22, 1, 0.36, 1))` |
| `f114 ~ f122` | 6x5 平面作品墙 | 平面全貌停顿（`8f`） | 静态保持 |
| `f122 ~ f140` | 30 卡墙 3D 倾斜 | `rotateX: 0 -> 9deg`, `rotateY: 0 -> -10.5deg`, `rotateZ: 0 -> -5deg`, `scale: 1 -> 1.05` | `ramp(f, 122, 18, EASE.smooth)` |
| `f140 ~ f170` | 3D 巡礼微推 + 扫光 | `scale: 1.05 -> 1.09`, `rotateZ: -5 -> -5.8deg`, `<Sheen>` 斜扫 + 墙内数据计数/开关动效 | `ramp(f, 140, 30, EASE.linear)` + `ramp(f, 130, 26, EASE.smooth)` |
| `f170 ~ f181` | 高速潜入 `(col=0, row=2)` | `translate3d` 居中 `(0,2)` 槽位（`9f`）+ `scale: 1.09 -> 6.55`（`11f`）+ 3D 倾角归零 | 平移 `EASE.snappy` / 缩放 `bezier(0.65, 0, 0.35, 1)` / 倾角 `EASE.smooth` |
| `f179 ~ f184` | 漫画锯齿闪电切屏 | 对角粗黑边黄闪电划过 + 终卡切入 `opacity: 0 -> 1`, `scale: 1.04 -> 1` | `ramp(f, 179, 5, EASE.linear)` / `ramp(f, 180, 5, EASE.snappy)` |
| `f181 ~ f190` | 终卡主徽标与爆炸贴 | 主徽标 `scale: 0.84 -> 1`，爆炸贴 `scale: 0.55 -> 1`，右上三点步进完结并锁死 | `springAt(f, 181, {damping:15, stiffness:260, mass:0.75})` + `f188..f190` 硬锁定 |
| `f190 ~ f224` | 终卡波普海报全屏 | 全屏所有元素 100% 静止呼吸（`35f`），最后一帧零运动 | 完全静止 |

## 槽位表（`slot_contract: "hero+context"`）

| 槽位索引 | 语义角色 | 画面落位 | 占位兜底策略 |
| :--- | :--- | :--- | :--- |
| `0` | 主视觉（Hero） | 墙面 `(col=0, row=2)` 潜入目标卡 + 终卡波普海报中央画幅 | 内联确定性 SVG（`1952 Cut-outs` / `1962 POP ART` 矢量主视觉） |
| `1` | 上下文辅图 A | 作品墙上排语境卡片组（按确定性索引分布） | 确定性多风格内联 SVG 作品预览 |
| `2` | 上下文辅图 B | 作品墙中排左侧/核心邻接语境卡片组 | 确定性多风格内联 SVG 作品预览 |
| `3` | 上下文辅图 C | 作品墙中排右侧/下排语境卡片组 | 确定性多风格内联 SVG 作品预览 |
| `4` | 上下文辅图 D | 作品墙外缘与底排语境卡片组 | 确定性多风格内联 SVG 作品预览 |

## 可替换项
- **主题调色**：自动通过 `useShotAdapter(LOOKS.paper)` 注入 `look`，无需改代码即可支持 `--theme`。
- **文本注入**：
  - `anchorTitle`（2–14 字自动分两行与字号自适应）替换开场主标题；
  - `subtitle` 替换开场波浪入场与下沉品牌行文案；
  - `metricValue` / `metricLabel` 替换墙内数据卡与终卡右上角大号标牌；
  - `bullets[0..3]`（经 `pickBullet`）替换终卡左栏金句、顶部旁白框、爆炸贴短词与墙内海报主词；
  - `kicker` 仅作为非语义装饰角标展示。
- **媒体注入**：`mediaUrls[0..4]`（5 张，1 主 + 4 辅）经 `pickImage(slot, FALLBACK_STATIC_IMAGE)` 自动替换目标主卡、终卡中央视觉及作品墙语境卡；可选 `videoUrl` 作为最底层视频底景。
- **静态兜底路径常量**：文件顶部 `FALLBACK_STATIC_IMAGE = 'placeholder.png'`（对应 `studio/public/` 下的真实相对路径）。

## 命门参数（严禁改动）
1. **两段式拉远时序差**：主卡 `f82..f96` 先脱离满屏成为圆角悬浮卡，其余 29 张墙卡必须在 `f95` 才以 `(2,2)` 为圆心径向浮现，提前会破坏层次。
2. **开场双爆点**：核心词 `f38..f45` 的纵横挤压回弹（`scaleY -> 0.68`）与第二行 `f42..f48` 的 `2.3x -> 1.0x` 巨幅砸入不可弱化为淡入。
3. **潜入平移与缩放错速**：`(0,2)` 居中平移（`9f`, `EASE.snappy`）必须快于指数放大（`11f`, `bezier(0.65, 0, 0.35, 1)`），防止目标卡高速放大时甩出视口。
4. **结尾完全静止锁死**：所有动画在 `f190` 前彻底归位并钳制，确保 `f190..f224` 保留 `35f`（`≥30f`）静止呼吸且最后 1 帧零位移。

## 接口自检表
- [x] 第 1 行为 `// @shotcraft-adapted`
- [x] `import` 路径为 `../../components/ShotPropsContext` 与 `../../_fixtures/Polish`、`../../_fixtures/Look`
- [x] 无 `const L = LOOKS.xxx`，全局配色使用 `useShotAdapter(LOOKS.paper)` 返回的 `look: L`
- [x] 全部图片节点均分 `hasMedia ? <Img src={pickImage(slot, FALLBACK_STATIC_IMAGE)} /> : <img src={svgDataUri} />`
- [x] 全部文案节点均分 `hasCustomProps ? 注入值 : 原版默认值`
- [x] 零 `durationInFrames` 依赖，全部进度严格基于 `useCurrentFrame()` 的 `0..224`
- [x] `SVG_PHOTO_WALL_DURATION = 225` 为整数字面量；`SvgPhotoWall` 具名导出、无 props、无 default export
- [x] 结尾 `f190..f224` 共 `35f` 完全静止，最后一帧无运动
- [x] 零 `Math.random` / `Date.now` / 外链字体与外链图片
- [x] `meta.min_images = 5` 与代码 `MAX_SLOTS = 5`（槽位 `0..4`）严格一致，`hint` 含「5 张」，已声明 `slot_contract: "hero+context"`