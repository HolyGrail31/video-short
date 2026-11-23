# 题材预设：A 股复盘与量化追踪 (`profiles/stock_16x9.md`)

- **画幅与帧率**：固定 `1920×1080 @ 30fps (16:9)`
- **推荐主题（`--theme`）**：
  - 浅底机构研报风：`"warm_paper"`（暖米白纸感）或 `"porcelain"`（冷瓷白 + 钴蓝高对比，托深色 K 线图极佳）
  - 深底实盘终端风：`"tech_dark"`（电光深蓝夜）或 `"lime"`（石墨暗场 + 荧光黄绿数据冲击）
- **配镜与能量分配铁律**：
  1. **开场（0~6s）**：优先选 `orbit-ring-title-open` 或 `basic-3d-scene`，抛出当日盘面定调主锚点；
  2. **盘面/个股 K 线与截图展示（占全片 55%~65% 时长）**：按 `clips/` 图片顺位与关键词匹配，交替使用 `card-stack`、`multiplane`、`tilt-reveal`、`spotlight-hero-card`、`freeze-annotate`、`card-flip-reveal`；
  3. **核心成交额/涨跌幅/连板数据（占 20%~25% 时长）**：优先匹配 `oscilloscope-stream`、`unit-dot-swarm-regroup`、`bullet-time-freeze-orbit`、`countdown-arc-scatter`；
  4. **冲击上限**：`crash-zoom-punch` / `hit-counter` 等峰值冲击全片 **≤ 3 处**，仅钉在“尾盘大资金摊牌”“外围核雷”等最强转折句。
- **字幕规范**：16:9 原生单行字幕 `<= 15` 字，每行最多高亮 1 个带单位的金额或涨跌幅（1.15 倍）。
