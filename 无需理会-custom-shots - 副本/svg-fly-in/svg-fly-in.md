# SVG Fly-In (`svg-fly-in`)

- **一句话效果**：三幕式高能科技产品发布连招——浏览器授权点击爆裂横甩切入 SVG 中心辐射拓扑连线与印章重击，经中心极速推镜闪白炸开 3D 针孔 Z 轴卡片飞入隧道，最终由主视觉大窗稳态落定并静置 32f 收口。
- **适用场景 (`use`)**：产品发布核心高潮段、多平台/多端生态打通展示、模板库/功能库集中爆发，以及「一键接入 → 生态互联 → 核心能力总览」的完整叙事段落。
- **总帧数与时长**：`300f`（`10.00s @ 30fps`，含 `f268–f299` 共 `32f` 完全静止呼吸段）。
- **能量等级 (`energy`)**：`高`

---

## 骨骼表

| 帧号 | 元素 | transform / opacity | 缓动函数 |
| :--- | :--- | :--- | :--- |
| `f0 – f16` | Act 1 授权浏览器 | `translateX(0px) scale(1)`，`opacity: 1` | 静止待机 |
| `f16 – f19` | 授权按钮（按下） | `scale(1 → 0.93)`，底色黑→绿 | `ramp(f, 16, 3, EASE.exit)` |
| `f19 – f34` | 授权按钮（回弹）与 10 枚像素粒子 | 按钮 `scale(0.92 → 1)`；粒子径向位移 `0 → (dx, dy)`，`opacity: 1 → 0` | `springAt(f, 19, {damping:14, stiffness:260, mass:0.75})` / `ramp(f, 19+d, 16, EASE.snappy)` |
| `f22 – f32` | 授权成功绿字提示 | `translateY(12px → 0px)`，`opacity: 0 → 1` | `ramp(f, 22, 10, EASE.out)` |
| `f36 – f54` | 浏览器右移 + 左侧终端露出 | 浏览器 `translateX(0 → 336px) scale(1 → 0.88)`；终端 `translateX(-420 → 0px)`，`opacity: 0.35 → 1` | `ramp(f, 36, 18, EASE.snappy)` |
| `f62 – f72` | Act 1 整体横甩退场 | `translateX(0 → -1960px)`，叠加速度线 `opacity: sin(πt)*0.85` | `ramp(f, 62, 10, EASE.swift)` |
| `f66 – f77` | Act 2 拓扑舞台横甩入场 | `translateX(1920px → 0px)` | `ramp(f, 66, 11, EASE.snappy)` |
| `f70 – f86` | 中心 `/` 徽章 + 点阵穹顶 + 透视地格 | 徽章 `scale(0.84 → 1)`；点阵与地格 `opacity: 0 → 1` | `springAt(f, 70, {damping:16, stiffness:190, mass:0.9})` / `ramp(f, 70, 14, EASE.out)` |
| `f76 – f106` | 6 张生态节点卡 + 6 条 SVG 连线 | 节点 `translateX(±170 → 0px)`，`opacity: 0 → 1`；导线 `strokeDashoffset: len → 0` + 白色数据脉冲循环 | `stagger(i, 6, 15)` + `ramp(f, start, 14, EASE.snappy)` |
| `f82 – f118` | Act 2 左下角眉标与打字机标题 | 眉标 `translateY(10 → 0px)`；主句逐字显示 `0 → len` | `ramp(f, 82, 10, EASE.out)` / `ramp(f, 88, 30, EASE.linear)` |
| `f113 – f122` | 倾斜 `-5°` 印章重击 + 6 帧微震 | 印章 `scale(1.75 → 1) rotate(-5deg)`，`opacity: 0 → 1`；镜头按固定 6 帧衰减表位移 | `springAt(f, 113, {damping:13, stiffness:280, mass:0.8})` |
| `f122 – f148` | Act 2 居中呼吸微推 | `scale(1.0 → 1.06)`（锚点 `960px 480px`） | `ramp(f, 122, 26, EASE.out)` |
| `f148 – f165` | 极速钻入中心推镜 + 白闪爬升 | 镜头 `scale(1.06 → 4.8)`；白闪 `opacity: 0 → 1`（`f155–f165`） | `ramp(f, 148, 17, EASE.exit)` / `ramp(f, 155, 10, EASE.exit)` |
| `f165 – f176` | 白闪退去暴露 Act 3 隧道 | 白闪 `opacity: 1 → 0` | `1 - ramp(f, 165, 11, EASE.out)` |
| `f152 – f258` | 8 张上下文卡片 3D 针孔隧道飞入 | `z = mix(1600, 92, p)`，`proj = 260 / z`，`translate(ux*R*proj, uy*R*proj) scale(proj)`，淡入 `10f` 淡出 `6f` | `ramp(f, spawn, 54, EASE.linear)`（`1/z` 非线性透视加速） |
| `f165 – f268` | 28 条径向速度线 | `f165–f252` 匀速喷射；`f252–f268` 减速并淡隐至 `opacity: 0.16` 后锁死 | `ramp(f, 252, 16, EASE.out)` |
| `f168 – f228` | Act 3 左下角眉标与打字机主标题 | 眉标 `f168–f178`；打字机 `f174–f216`；方块光标 `f216–f228` 淡出 | `ramp(f, 174, 42, EASE.linear)` / `ramp(f, 216, 12, EASE.out)` |
| `f226 – f258` | 落定主视觉 Hero 大窗（Slot 0） | `translate(-50%, -50%) scale(0.16 → 1.0)`，`opacity: 0 → 1` | `ramp(f, 226, 32, EASE.snappy)` |
| `f258 – f268` | Hero 大窗高光扫过 (`Sheen`) | `progress: 0 → 1` | `ramp(f, 258, 10, EASE.smooth)` |
| `f268 – f299` | 结尾完全静止呼吸段 (`32f`) | 全画面所有元素 `velocity = 0`，`Stage breathe={0}` | 静止锁帧 |

---

## 槽位表（`hero+context` · 共 5 张）

| 槽位 | 角色 | 展示位置与视觉权重 |
| :--- | :--- | :--- |
| `slot 0` | **主视觉（Hero）** | 落定 Hero 大窗核心展示画幅（`f226–f299` 全屏 C 位长驻并静置 32f） |
| `slot 1` | 辅图 A（Context） | 3D 隧道飞入卡片（波次 1 左上 / 波次 2 右下）+ Hero 底部 4 联缩略图第 1 格 |
| `slot 2` | 辅图 B（Context） | 3D 隧道飞入卡片（波次 1 右上 / 波次 2 左下）+ Hero 底部 4 联缩略图第 2 格 |
| `slot 3` | 辅图 C（Context） | 3D 隧道飞入卡片（波次 1 左下 / 波次 2 左上）+ Hero 底部 4 联缩略图第 3 格 |
| `slot 4` | 辅图 D（Context） | 3D 隧道飞入卡片（波次 1 右下 / 波次 2 右上）+ Hero 底部 4 联缩略图第 4 格 |

---

## 可替换项

- **主题调色 (`--theme`)**：通过 `useShotAdapter(LOOKS.midnight)` 注入的 `look: L` 自动切换全片背景 (`L.bg[1]`)、卡片底色 (`L.surface`)、边框 (`L.line`)、字色 (`L.ink/ink2/ink3`) 与品牌强调色 (`L.accent`)。
- **核心文案**：`anchorTitle`（主标题，2–14 字自动缩放、最多两行防溢出）、`subtitle`（副标题）、`kicker`（眉标装饰）、`metricValue` / `metricLabel`（印章/状态/指标徽章与第 5–6 号拓扑节点）。
- **列表项 (`bullets`，≤4 条)**：驱动 Act 2 前 4 个拓扑节点名称、Act 3 飞入卡片前 4 条标签以及 Hero 窗口底部 4 联精选标签。
- **图片与视频素材**：`mediaUrls[0..4]` 通过 `pickImage` 渲染 `<Img>`；无图时自动回退确定性内联 SVG DataURI (`<img>`)；传入 `videoUrl` 时自动作为最底层 `<OffthreadVideo>` 氛围铺底。

---

## 命门参数（严禁改动）

1. **针孔透视公式**：`z = mix(1600, 92, p)` 与 `proj = 260 / z` 是卡片远端可读、近镜指数级掠过的核心力学，严禁改为线性 `scale`。
2. **预生成过门重叠**：首批飞入卡片从 `f152`（白闪峰值 `f165` 之前）出生，保证白闪退去瞬间隧道已充满纵深层次，严禁后移至 `f166` 之后。
3. **静止收口边界**：所有飞入卡片须在 `f258` 退出完毕，Hero 大窗在 `f258` 落位，Sheen 与速度线在 `f268` 归零/锁死，严禁在 `f268–f299` 引入任何连续位移或 `Math.sin` 摇摆。
4. **帧基准铁律**：禁止使用 `useVideoConfig().durationInFrames` 计算任何进度，所有关键帧均锚定字面量 `SVG_FLY_IN_DURATION = 300`。

---

## 接口自检表

- [x] 第 1 行为 `// @shotcraft-adapted`
- [x] `import` 路径指向 `../../components/ShotPropsContext` 与 `../../_fixtures/*`
- [x] 全文无 `const L = LOOKS.xxx`，统一使用 `useShotAdapter(LOOKS.midnight)` 的 `look: L`
- [x] 所有图片节点均有 `hasMedia` 分支（真图 `<Img src={pickImage(...)} />`，占位图 `<img src={dataUri} />`），兜底路径为相对静态路径且无 `data:`
- [x] 所有文案节点均有 `hasCustomProps` 分支；`pickBullet` 仅用于 `0..3`（≤4 条），第 5–6 节点走 `metricValue` / `metricLabel`
- [x] `anchorTitle` 自适应字号 + 最多 2 行防溢出；`kicker` 仅作装饰眉标
- [x] 未使用 `durationInFrames`；`SVG_FLY_IN_DURATION = 300` 为字面量；组件具名导出 `SvgFlyIn`、无 props、无 `export default`
- [x] 结尾 `f268–f299` (`32f ≥ 30f`) 完全落定，最后一帧 `f299` 静止
- [x] 零 `Math.random` / `Date.now` / Three.js / 外链资源
- [x] `meta.json` 含 `min_images: 5`、`max_images: 5`、`slot_contract: "hero+context"`、5 项 `slots` 及含「5 张」字样的 `hint`