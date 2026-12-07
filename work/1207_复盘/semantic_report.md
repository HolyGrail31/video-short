# V5.5 语义分级报告 · `1207_复盘`

- 题材预设：`stock` · 频道品牌：`逍遥雷达` · logo：未放置，几何徽标兜底
- 分级来源：narrative.json 叙事稿 + 规则兜底
- 镜头段：29 → 29（S 级同主图合并 0 处）
- 分级分布：S 8 · A 12 · B 5 · C 4
- 防重复：冷却 4 段 · 单期上限 2 次 · 独立动效 26 款 · 峰值镜 1 处
- **验收三项**：标题不合格 0 处 · 信息图进图标/装饰槽 0 处 · 外部品牌残留镜头 0 个
- 装饰槽墙纸豁免级别：['C', 'S'] · 点菜池：26 款 · 公式推演段：0 个
- **点菜覆盖（V5.4）**：点菜 26 款 · 上片 26 款 · 未上片 0 款 · 池外借用 0 段 · 使用次数 neon-frame-forerun×2, neon-frame-orbit-drop×2, paparazzi-flash×2
- **实体绑定（V5.2）**：目录 6 个实体 · 严格级别 ['A', 'B', 'S'] · 张冠李戴 0 处 · 说到未出现 0 处 · 逐个点名段 4 个 · 切段修补 0 处 · 素材缺口 0 条
- A 级实体轻量展示（V8.3）：本期无 A 级段落同时满足 ≥2 实体绑定条件，未触发
- **关键语义呈现方式轮换（V8.1/V8.2）**：rollcall×2 · spotlight×2
  逐段对照表见下方 `bayVariant` 列；也可直接看 `episode_plan.json` 里每段 `props.bayVariant` 字段，这是实际渲染会读取的值，比看视频猜更准

| clip | 时间(s) | 级别 | shot_key | 可读性 | 标题 | 副标题 | 槽位图数 | S 阅读 | 点亮要点 | 实体@出场 | 衔接（本镜入场→段尾出场） | 呈现方式 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `clip_01` | 0.00–7.41 | **C**·叙事稿 | `photo-wall` | multi-decor | 缩量退潮排雷 | 主力暗中狂抛24.29亿 | 5（密 3） | — | — | — | pull→push | — |
| `clip_02` | 7.41–13.73 | **A**·叙事稿 | `spotlight-hero-card` | hero-clear | 两市缩量普跌 | 12月7日周一 | 1（密 1） | — | 骤缩4489亿 / 3887股下跌 | — | push→push | — |
| `clip_03` | 13.73–21.53 | **A**·叙事稿 | `Endless-Zoom` | multi-decor | 复核格尔晋级 | 49股跌停进入退潮核按钮期 | 2（密 0） | — | 49股跌停 / 封单超5.7亿 | 格尔软件@4.8s | push→pull | — |
| `clip_04` | 21.53–29.64 | **A**·叙事稿 | `Photo-Letters` | hero-clear | 华胜排雷应验 | 高开不及预期主力狂出24亿 | 7（密 6） | — | 主力狂出24亿 | 华胜天成@0.2s | pull→push | — |
| `clip_05` | 29.64–36.38 | **B**·叙事稿 | `crash-zoom-punch` | side-card | 算力双杀 | 海外AI算力遭遇业绩双杀 | 1（密 0） | — | — | — | push→push | — |
| `clip_06` | 36.38–42.25 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 主力切大消费 | 主力借缩量狂抛科技硬件 | 1（密 0） | — | 狂抛科技硬件 / 切向大消费 | — | push→rise | — |
| `clip_07` | 42.25–47.41 | **B**·叙事稿 | `scanline-assemble-flyin` | hero-clear | 主力资金解剖 | 龙虎榜尚未披露 | 1（密 1） | — | — | — | rise→spin | — |
| `clip_08` | 47.41–53.74 | **S**·叙事稿 | `carousel-3d` | multi-decor | 华胜天成 | 先看假强派发雷区 | 8（密 4） | 4.73s·点名1 | 逆势涨3.6% / 成交126.5亿 | 华胜天成@1.5s | spin→push | rollcall |
| `clip_09` | 53.74–59.86 | **A**·叙事稿 | `letterform-zoom` | text-only | 主力巨额派发 | 单只流出超全场流入前四之和 | 1（密 1） | — | 换手超33% / 主力出24.29亿 | — | push→slide-down | — |
| `clip_10` | 59.86–64.47 | **A**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 借红盘派发 | 三季报亏损连发4份异动公告 | 1（密 1） | — | 连发4份异动 | — | slide-down→push | — |
| `clip_11` | 64.47–71.06 | **S**·叙事稿 | `circle-match-iris` | side-card | 中际砸穿双创 | 芯片产业链全天流出超178亿 | 2（密 2） | 4.27s·点名2 | 芯片流出178亿 / 中际出21.3亿 | 中际旭创@2.9s / 双创指数@6.0s | push→rise | spotlight |
| `clip_12` | 71.06–81.04 | **S**·叙事稿 | `title-demote-to-label` | side-card | 天量背离排雷 | 缩量普跌高位收红别当弱转强 | 2（密 2） | 8.37s | 高位逆势收红 / 换手超30% / 主力狂出排雷 | — | rise→rise | glass-card |
| `clip_13` | 81.04–89.28 | **S**·叙事稿 | `Photo-Folders` | multi-decor | 五粮液真合力 | 主力净流入7.05亿登顶第一 | 3（密 2） | 5.73s | 逆势涨3.2% / 净流入7.05亿 | 五粮液@3.8s | rise→pull | split-panel |
| `clip_14` | 89.28–96.03 | **B**·叙事稿 | `integration-hub-map` | multi-decor | 扩内需护城河 | 双11动销回暖叠加扩内需政策 | 4（密 0） | — | — | 格尔软件@6.1s | pull→push | — |
| `clip_15` | 96.03–103.62 | **A**·叙事稿 | `Brand-Kit` | multi-decor | 格尔6天5板 | 后量子催化封单5.72亿 | 1（密 0） | — | 封单5.72亿 / 换手仅0.52% | 格尔软件@0.2s | push→push | — |
| `clip_16` | 103.62–110.80 | **S**·叙事稿 | `type-and-filter` | side-card | 格尔三道红线 | 但盘后已亮三道红线 | 3（密 2） | 5.57s | 10日涨79.23% / 逼近100%异动 / 实控人减持 | — | push→push | glass-card |
| `clip_17` | 110.80–118.96 | **A**·叙事稿 | `Gallery-Journey` | multi-decor | 英伟达排雷区 | 明天先看两大排雷区 | 2（密 0） | — | 美股23小时 / 严禁接飞刀 | 英伟达@1.7s | push→flash | — |
| `clip_18` | 118.96–123.91 | **A**·叙事稿 | `paparazzi-flash` | hero-clear | 严防量化砸盘 | 量子后排 | 1（密 1） | — | 量子后排排雷 / 高开防砸盘 | — | flash→push | — |
| `clip_19` | 123.91–131.88 | **S**·叙事稿 | `Reference-Picker` | side-card | 格尔竞价锚点 | 只盯两只风向标 | 4（密 3） | 5.47s·点名1 | 一字封单超4亿 / 高开5%到8% | 格尔软件@3.7s | push→slide-left | rollcall |
| `clip_20` | 131.88–138.03 | **A**·叙事稿 | `line-carry-transition` | side-card | 格尔绿灯条件 | 竞价1.2到2.5亿回封绿灯 | 2（密 0） | — | 1.2到2.5亿 / 15分钟不破4% | — | slide-left→spin | — |
| `clip_21` | 138.03–143.04 | **B**·叙事稿 | `magician-card-flourish` | side-card | 观察低位轮动 | 后量子低位与扩内需消费轮动 | 1（密 0） | — | — | — | spin→push | — |
| `clip_22` | 143.04–152.06 | **A**·叙事稿 | `neon-frame-forerun` | hero-clear | 格尔红灯回避 | 封单低且爆量破昨收即回避 | 1（密 1） | — | 封单低于1.5亿 / 爆量超3.5亿 | — | push→flash | — |
| `clip_23` | 152.06–162.93 | **S**·叙事稿 | `100k` | multi-decor | 华胜竞价锚点 | 温和开1%到3%稳住阳线中轴 | 3（密 2） | 8.87s·点名1 | 温和开1%到3% / 竞价2到3.8亿 / 稳住阳线中轴 | 华胜天成@0.8s | flash→slide-down | spotlight |
| `clip_24` | 162.93–169.77 | **A**·叙事稿 | `neon-frame-orbit-drop` | hero-clear | 华胜红灯条件 | 低开超3%或爆量破昨开即红灯 | 1（密 0） | — | 低开超3%红灯 / 爆量超5.5亿 | — | slide-down→flash | — |
| `clip_25` | 169.77–176.42 | **B**·叙事稿 | `paparazzi-flash` | hero-clear | 黄金消费避险 | 向大消费与央行黄金避险收缩 | 1（密 0） | — | — | — | flash→push | — |
| `clip_26` | 176.42–186.12 | **S**·叙事稿 | `SVG-Fly-in` | multi-decor | 量能风控红线 | 紧盯前30分钟推演成交量能 | 5（密 3） | 7.63s | 破1.4万亿禁追 / 站上1.75万亿 / 15分钟收不回 | — | push→slide-up | split-panel |
| `clip_27` | 186.12–192.66 | **C**·叙事稿 | `page-waterfall-wall` | multi-decor | 投资风险提示 | 绝不构成任何投资买卖建议 | 10（密 7） | — | — | — | slide-up→slide-left | — |
| `clip_28` | 192.66–199.23 | **C**·叙事稿 | `Wall-Metrics` | multi-decor | 明日策略选择 | 选1大消费防御还是选2科技 | 4（密 2） | — | — | — | slide-left→push | — |
| `clip_29` | 199.23–206.00 | **C**·叙事稿 | `flying-words` | text-only | 关注拆解底牌 | 评论区打1或2聊聊筹码逻辑 | 29（密 19） | — | — | — | push→片尾 | — |

## 处理日志
- 无
