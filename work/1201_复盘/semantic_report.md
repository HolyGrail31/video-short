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
| `clip_01` | 0.00–5.66 | **C**·叙事稿 | `photo-wall` | multi-decor | 12月首战大洗盘 | 逍遥雷达指明路 | 5（密 5） | — | — | — | pull→rise | — |
| `clip_02` | 5.66–10.90 | **B**·叙事稿 | `scanline-assemble-flyin` | hero-clear | 首战遇冷洗盘 | 大盘直接浇了盆冰水 | 1（密 1） | — | — | — | rise→pull | — |
| `clip_03` | 10.90–17.55 | **A**·叙事稿 | `Photo-Letters` | hero-clear | 大幅缩量普跌 | 全天成交19000亿 | 1（密 1） | — | 成交19000亿 / 超3900只绿盘 | — | pull→flash | — |
| `clip_04` | 17.55–23.39 | **A**·叙事稿 | `paparazzi-flash` | hero-clear | 赚钱效应冰冻 | 涨停骤降72家 跌停18家 | 1（密 1） | — | 涨停骤降72家 / 跌停飙到18家 | — | flash→push | — |
| `clip_05` | 23.39–28.11 | **C**·叙事稿 | `crash-zoom-punch` | side-card | 别慌 | 今天绝不是全面崩盘 | 1（密 1） | — | — | — | push→push | — |
| `clip_06` | 28.11–34.93 | **A**·叙事稿 | `flying-words` | text-only | 暴力洗盘定调 | 资金正在高低切换 | 5（密 5） | — | 资金高低切换 / 狙击海外算力 | — | push→push | — |
| `clip_07` | 34.93–40.65 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 狠洗杠杆浮盈 | 主力反手闷棍洗融资盘 | 1（密 1） | — | 融资狂冲572亿 | — | push→flash | — |
| `clip_08` | 40.65–47.68 | **B**·叙事稿 | `paparazzi-flash` | hero-clear | 个股冰火分化 | 尾盘15分钟大资金托底 | 1（密 1） | — | — | — | flash→pull | — |
| `clip_09` | 47.68–52.43 | **S**·叙事稿 | `integration-hub-map` | multi-decor | 中际旭创砸盘 | 主力净砸超24亿 | 4（密 3） | 3.17s | 主力净砸超24亿 | 中际旭创@2.4s | pull→slide-up | — |
| `clip_10` | 52.43–57.47 | **S**·叙事稿 | `page-waterfall-wall` | multi-decor | 宇树科技雷区 | 碰上出口管制黑天鹅 | 10（密 3） | 2.77s | 出口管制黑天鹅 | 宇树科技@2.9s | slide-up→slide-down | — |
| `clip_11` | 57.47–62.52 | **A**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 连板梯队断层 | 暴跌超8点市值破3000亿 | 1（密 1） | — | 暴跌超8个点 / 跌破3000亿 | — | slide-down→spin | — |
| `clip_12` | 62.52–68.92 | **S**·叙事稿 | `carousel-3d` | multi-decor | 旧妖批量跌停 | 高位人气股集中封死跌停 | 8（密 4） | 4.8s·点名3 | 九阳一字跌停 / 克来核按跌停 / 真视通遭监控 | 九阳股份@0.2s / 克来机电@1.8s / 真视通@3.7s | spin→slide-left | rollcall |
| `clip_13` | 68.92–75.58 | **S**·叙事稿 | `line-carry-transition` | side-card | 高标缩量顶板 | 换手不到1个点难以介入 | 2（密 2） | 4.67s·点名2 | 证通电子5板 / 常山北明4板 / 换手不到1个点 | 证通电子@1.3s / 常山北明@2.4s | slide-left→rise | spotlight |
| `clip_14` | 75.58–80.79 | **B**·叙事稿 | `scanline-assemble-flyin` | hero-clear | 真强中军阵营 | 拒绝接飞刀拥抱真强中军 | 1（密 1） | — | — | — | rise→slide-left | — |
| `clip_15` | 80.79–87.79 | **S**·叙事稿 | `Wall-Metrics` | multi-decor | 真强中军涨停 | 超声狂扫11亿中稀直线封板 | 3（密 3） | 5.0s·点名2 | 超声狂扫11亿 / 中国稀土封板 | 超声电子@0.2s / 中国稀土@4.2s | slide-left→slide-down | rollcall |
| `clip_16` | 87.79–94.79 | **B**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 明日策略定调 | 远离虚火继续高低切换 | 1（密 1） | — | — | — | slide-down→push | — |
| `clip_17` | 94.79–99.74 | **A**·叙事稿 | `letterform-zoom` | text-only | 远离跟风虚火 | 地产跟风白酒切勿追高 | 1（密 1） | — | 极易高开低走 / 千万别追高 | — | push→push | — |
| `clip_18` | 99.74–105.81 | **S**·叙事稿 | `Gallery-Journey` | multi-decor | 明日量能标尺 | 守1.8万亿 破1.5万亿撤 | 3（密 3） | 4.47s | 18000亿上看强 / 破15000亿撤退 | — | push→rise | — |
| `clip_19` | 105.81–110.43 | **S**·叙事稿 | `Photo-Folders` | multi-decor | 情绪总锚常山 | 明早9点25分盯紧风向标 | 3（密 3） | 3.23s | 明早9点25分 / 盯死2只风向标 | 常山北明@4.3s | rise→push | — |
| `clip_20` | 110.43–115.99 | **A**·叙事稿 | `spotlight-hero-card` | hero-clear | 证通红盘验证 | 高开5个点以上退潮止血 | 1（密 1） | — | 高开5个点以上 / 证通保持红盘 | 证通电子@1.7s | push→push | — |
| `clip_21` | 115.99–120.97 | **S**·叙事稿 | `Brand-Kit` | multi-decor | 主线总锚中稀 | 平低开或爆量秒绿即退潮 | 2（密 2） | 3.47s | 主线总锚盯中稀 / 秒绿即全面退潮 | 中国稀土@4.6s | push→rise | — |
| `clip_22` | 120.97–127.78 | **S**·叙事稿 | `title-demote-to-label` | side-card | 竞价决断标准 | 高开5点确立 不及2点放弃 | 2（密 2） | 5.2s | 高开5个点以上 / 涨幅不及2个点 | — | rise→push | — |
| `clip_23` | 127.78–134.58 | **A**·叙事稿 | `letterform-zoom` | text-only | 明日黄金方向 | 第1方向战略资源重估 | 1（密 1） | — | 2大黄金方向 / 战略资源重估 | — | push→push | — |
| `clip_24` | 134.58–139.93 | **B**·叙事稿 | `flying-words` | text-only | 资源双重共振 | 稀土细则与钴出口暂停 | 4（密 4） | — | — | — | push→push | — |
| `clip_25` | 139.93–145.21 | **S**·叙事稿 | `circle-match-iris` | side-card | 盯紧中稀寒锐 | 明天看分歧承接别顶一字 | 2（密 2） | 3.47s·点名2 | 重点盯中稀寒锐 / 看分歧承接 | 中国稀土@1.7s / 寒锐钴业@2.3s | push→push | spotlight |
| `clip_26` | 145.21–151.00 | **A**·叙事稿 | `spotlight-hero-card` | hero-clear | 硬件高低切换 | 电子元件开启涨价周期 | 1（密 1） | — | 硬件高低切 / 电子元件涨价 | — | push→spin | — |
| `clip_27` | 151.00–155.99 | **S**·叙事稿 | `magician-card-flourish` | side-card | 盯紧超声三环 | 超声资金流入居首领衔 | 1（密 1） | 3.1s·点名2 | 盯紧超声三环 / 超声流入居首 | 超声电子@2.2s / 三环集团@2.8s | spin→push | rollcall |
| `clip_28` | 155.99–160.82 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 三环回踩承接 | 趋势稳健关注回踩机会 | 1（密 1） | — | 三环趋势稳健 / 适合回踩承接 | 三环集团@0.2s | push→push | — |
| `clip_29` | 160.82–167.62 | **S**·叙事稿 | `Reference-Picker` | side-card | 铁血风控纪律 | 负4点止损 5到10点落袋 | 3（密 3） | 4.77s | 负4个点防守线 / 5到10点落袋 | — | push→push | — |
| `clip_30` | 167.62–172.88 | **C**·叙事稿 | `Endless-Zoom` | multi-decor | 复盘风险提示 | 仅供复盘分享不作投资依据 | 4（密 4） | — | — | — | push→push | — |
| `clip_31` | 172.88–177.26 | **C**·叙事稿 | `type-and-filter` | side-card | 点赞关注收藏 | 觉得硬核请长按一键三连 | 3（密 3） | — | — | — | push→push | — |
| `clip_32` | 177.26–182.00 | **C**·叙事稿 | `SVG-Fly-in` | multi-decor | 评论区聊看法 | 在评论区聊聊你的看法 | 5（密 5） | — | — | — | push→片尾 | — |

## 处理日志
- clip_03: letterform-zoom → Photo-Letters（点菜覆盖）
- clip_23: Photo-Letters → letterform-zoom（点菜覆盖）
