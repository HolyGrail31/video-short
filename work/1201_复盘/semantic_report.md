# V5.5 语义分级报告 · `1201_复盘`

- 题材预设：`stock` · 频道品牌：`逍遥雷达` · logo：未放置，几何徽标兜底
- 分级来源：narrative.json 叙事稿 + 规则兜底
- 镜头段：32 → 32（S 级同主图合并 0 处）
- 分级分布：S 12 · A 10 · B 5 · C 5
- 防重复：冷却 4 段 · 单期上限 3 次 · 独立动效 25 款 · 峰值镜 1 处
- **验收三项**：标题不合格 0 处 · 信息图进图标/装饰槽 0 处 · 外部品牌残留镜头 0 个
- 装饰槽墙纸豁免级别：['C', 'S'] · 点菜池：25 款 · 公式推演段：0 个
- **点菜覆盖（V5.4）**：点菜 25 款 · 上片 25 款 · 未上片 0 款 · 池外借用 0 段 · 使用次数 flying-words×2, letterform-zoom×2, neon-frame-forerun×2, neon-frame-orbit-drop×2, paparazzi-flash×2, scanline-assemble-flyin×2, spotlight-hero-card×2
- **实体绑定（V5.2）**：目录 11 个实体 · 严格级别 ['A', 'B', 'S'] · 张冠李戴 0 处 · 说到未出现 0 处 · 逐个点名段 5 个 · 切段修补 0 处 · 素材缺口 0 条
- A 级实体轻量展示（V8.3）：本期无 A 级段落同时满足 ≥2 实体绑定条件，未触发
- **关键语义呈现方式轮换（V8.1/V8.2）**：rollcall×3 · spotlight×2
  逐段对照表见下方 `bayVariant` 列；也可直接看 `episode_plan.json` 里每段 `props.bayVariant` 字段，这是实际渲染会读取的值，比看视频猜更准

| clip | 时间(s) | 级别 | shot_key | 可读性 | 标题 | 副标题 | 槽位图数 | S 阅读 | 点亮要点 | 实体@出场 | 衔接（本镜入场→段尾出场） | 呈现方式 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `clip_01` | 0.00–5.66 | **C**·叙事稿 | `photo-wall` | multi-decor | 暴力洗盘高低切 | 量化织网收散户 | 5（密 5） | — | — | — | pull→rise | — |
| `clip_02` | 5.66–10.90 | **B**·叙事稿 | `scanline-assemble-flyin` | hero-clear | 12月首战遇冷 | 今天是12月1日星期二 | 1（密 1） | — | — | — | rise→pull | — |
| `clip_03` | 10.90–17.55 | **A**·叙事稿 | `Photo-Letters` | hero-clear | 缩量普跌 | 全天成交19000亿 | 1（密 1） | — | 成交19000亿 / 超3900股绿盘 | — | pull→flash | — |
| `clip_04` | 17.55–23.39 | **A**·叙事稿 | `paparazzi-flash` | hero-clear | 情绪冰冻 | 涨停骤降72家 | 1（密 1） | — | 涨停骤降72家 / 跌停飙到18家 | — | flash→push | — |
| `clip_05` | 23.39–28.11 | **C**·叙事稿 | `crash-zoom-punch` | side-card | 别慌 | 听逍遥撕开主力底牌 | 1（密 1） | — | — | — | push→push | — |
| `clip_06` | 28.11–34.93 | **A**·叙事稿 | `flying-words` | text-only | 暴力洗盘 | 资金正在高低切换 | 5（密 5） | — | 资金高低切换 / 美债压制估值 | — | push→push | — |
| `clip_07` | 34.93–40.65 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 狠洗杠杆浮盈 | 昨天融资客刚狂冲572亿 | 1（密 1） | — | 融资狂冲572亿 / 主力反手闷棍 | — | push→flash | — |
| `clip_08` | 40.65–47.68 | **B**·叙事稿 | `paparazzi-flash` | hero-clear | 尾盘资金托底 | 尾盘15分钟 | 1（密 1） | — | — | — | flash→pull | — |
| `clip_09` | 47.68–52.43 | **S**·叙事稿 | `integration-hub-map` | multi-decor | 中际旭创 | 先看高危砸盘雷区 | 4（密 3） | 3.17s | 主力净砸超24亿 | 中际旭创@2.4s | pull→slide-up | glass-card |
| `clip_10` | 52.43–57.47 | **S**·叙事稿 | `page-waterfall-wall` | multi-decor | 宇树科技 | 高位派发 | 10（密 3） | 2.77s | 出口管制黑天鹅 | 宇树科技@2.9s | slide-up→slide-down | split-panel |
| `clip_11` | 57.47–62.52 | **A**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 连板生态断层 | 暴跌超8个点 | 1（密 1） | — | 暴跌超8个点 / 市值跌破3000亿 | — | slide-down→spin | — |
| `clip_12` | 62.52–68.92 | **S**·叙事稿 | `carousel-3d` | multi-decor | 核按钮重灾区 | 九阳股份一字跌停 | 8（密 4） | 4.8s·点名3 | 九阳一字跌停 / 克来核按跌停 / 真视通重点监控 | 九阳股份@0.2s / 克来机电@1.8s / 真视通@3.7s | spin→slide-left | rollcall |
| `clip_13` | 68.92–75.58 | **S**·叙事稿 | `line-carry-transition` | side-card | 高标缩量通道 | 旧妖全面退潮 | 2（密 2） | 4.67s·点名2 | 证通电子5板 / 常山北明4板 / 换手不到1个点 | 证通电子@1.3s / 常山北明@2.4s | slide-left→rise | spotlight |
| `clip_14` | 75.58–80.79 | **B**·叙事稿 | `scanline-assemble-flyin` | hero-clear | 真强中军阵营 | 现在谁去接飞刀谁吃面 | 1（密 1） | — | — | — | rise→slide-left | — |
| `clip_15` | 80.79–87.79 | **S**·叙事稿 | `Wall-Metrics` | multi-decor | 真强中军封板 | 超声电子 | 3（密 3） | 5.0s·点名2 | 超声主力狂扫11亿 / 中国稀土直线封板 | 超声电子@0.2s / 中国稀土@4.2s | slide-left→slide-down | rollcall |
| `clip_16` | 87.79–94.79 | **B**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 明日策略推演 | 这才是真金白银抱团 | 1（密 1） | — | — | — | slide-down→push | — |
| `clip_17` | 94.79–99.74 | **A**·叙事稿 | `letterform-zoom` | text-only | 远离跟风虚火 | 地产后排跟风和脉冲白酒 | 1（密 1） | — | 地产白酒别追高 | — | push→push | — |
| `clip_18` | 99.74–105.81 | **S**·叙事稿 | `Gallery-Journey` | multi-decor | 明日量能标尺 | 盯紧量能标尺 | 3（密 3） | 4.47s | 18000亿强观察 / 破15000亿观望 | — | push→rise | glass-card |
| `clip_19` | 105.81–110.43 | **S**·叙事稿 | `Photo-Folders` | multi-decor | 情绪总锚常山 | 明早9点25分 | 3（密 3） | 3.23s | 明早9点25分 / 情绪总锚常山 | 常山北明@4.3s | rise→push | split-panel |
| `clip_20` | 110.43–115.99 | **A**·叙事稿 | `spotlight-hero-card` | hero-clear | 退潮止血条件 | 高开5个点以上 | 1（密 1） | — | 高开5个点以上 / 证通保持红盘 | 证通电子@1.7s | push→push | — |
| `clip_21` | 115.99–120.97 | **S**·叙事稿 | `Brand-Kit` | multi-decor | 主线总锚中稀 | 平低开或爆量秒绿 | 3（密 3） | 3.47s | 平低开全面退潮 / 主线总锚中稀 | 中国稀土@4.6s | push→rise | glass-card |
| `clip_22` | 120.97–127.78 | **S**·叙事稿 | `title-demote-to-label` | side-card | 主线竞价锚点 | 竞价高开5个点以上 | 2（密 2） | 5.2s | 高开5个点确立 / 不及2个点放弃 | — | rise→push | split-panel |
| `clip_23` | 127.78–134.58 | **A**·叙事稿 | `letterform-zoom` | text-only | 两大黄金方向 | 逍遥多因子雷达数据模型 | 1（密 1） | — | 战略资源重估 | — | push→push | — |
| `clip_24` | 134.58–139.93 | **B**·叙事稿 | `flying-words` | text-only | 稀土钴双共振 | 稀土细则落地 | 3（密 3） | — | — | — | push→push | — |
| `clip_25` | 139.93–145.21 | **S**·叙事稿 | `circle-match-iris` | side-card | 资源红榜品种 | 代表品种重点盯紧中稀和寒锐 | 2（密 2） | 3.47s·点名2 | 盯紧中稀和寒锐 / 看分歧别顶一字 | 中国稀土@1.7s / 寒锐钴业@2.3s | push→push | spotlight |
| `clip_26` | 145.21–151.00 | **A**·叙事稿 | `spotlight-hero-card` | hero-clear | 硬件高低切 | 电子元件开启涨价周期 | 1（密 1） | — | 电子元件涨价 / 主力疯狂沉淀 | — | push→spin | — |
| `clip_27` | 151.00–155.99 | **S**·叙事稿 | `magician-card-flourish` | side-card | 硬件红榜品种 | 核心观察品种 | 1（密 1） | 3.1s·点名2 | 盯紧超声和三环 / 超声流入居首 | 超声电子@2.2s / 三环集团@2.8s | spin→push | rollcall |
| `clip_28` | 155.99–160.82 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 三环回踩承接 | 三环趋势稳健 | 1（密 1） | — | 三环看回踩承接 | 三环集团@0.2s | push→push | — |
| `clip_29` | 160.82–167.62 | **S**·叙事稿 | `Reference-Picker` | side-card | 铁血风控纪律 | 严守负4个点防守红线 | 3（密 3） | 4.77s | 严守负4个点红线 / 盈5到10点落袋 | — | push→push | glass-card |
| `clip_30` | 167.62–172.88 | **C**·叙事稿 | `Endless-Zoom` | multi-decor | 风险合规提示 | 绝对不作为任何投资买卖依据 | 4（密 4） | — | — | — | push→push | — |
| `clip_31` | 172.88–177.26 | **C**·叙事稿 | `type-and-filter` | side-card | 点赞关注收藏 | 觉得讲得硬核 | 3（密 3） | — | — | — | push→push | — |
| `clip_32` | 177.26–182.00 | **C**·叙事稿 | `SVG-Fly-in` | multi-decor | 评论区扣666 | 在逍遥雷达里综合评分是多少 | 5（密 5） | — | — | — | push→片尾 | — |

## 处理日志
- clip_03: letterform-zoom → Photo-Letters（点菜覆盖）
- clip_23: Photo-Letters → letterform-zoom（点菜覆盖）
