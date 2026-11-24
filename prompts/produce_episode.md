# 日常一键成片标准 Prompt（V4.1 全自动直出无停顿版 · `prompts/produce_episode.md`）

每次制作新视频时，只需在 `work/<期号名称>/` 下放入：
1. `subtitles.srt`（或任意 `.srt` 字幕文件）
2. `voiceover.wav` / `.mp3`（克隆配音文件）
3. `script.txt`（当期口播稿）
4. `clips/`（本期的图片素材 `.png/.jpg` 或视频素材 `.mp4`）
5. `selection*.json` 或 `selection*.txt`（**可选**：网页 `index.html` 点菜导出的自选清单；若放了自选清单，系统将严格优先排入）

---

## 复制以下 Prompt 发给 Antigravity 即可一键直出成片

```text
请严格按根目录 `AGENTS.md` 与 49 套全库动效契约，一站式完成当期视频制作并直出剪映草稿：`work/20261124_复盘`（按实际期号目录替换）

【基础参数】
- 题材预设：参考 `profiles/stock_16x9.md`（或 `profiles/customs_16x9.md`），画幅锁死 `16:9 (1920x1080 @ 30fps)`；
- 视觉主题：`aurora`（可选 8 套：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝 / `graphite` 电影石墨 / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙 / `aurora` 极光紫）；
- 执行方式：**全程自动一口气跑完第 1~5 步直出国际版剪映草稿，中间无需停顿等待人工审单**。

【工程绝对红线（严禁触碰）】
1. 严禁读取或修改 `video-shotcraft-main/`、`custom-shots/`、`studio/src/shots/` 中的任何动效源码文件（选片只读 `menu/director-index.json`）；
2. 严禁篡改顶层 `total_duration` 及制造时间轴断层/重叠（必须保持 100% 音频闭合）；
3. 第 5 步执行 `build_capcut_draft.py` 时，**严禁**传入 `--force-render` 或 `--pick`（否则会覆盖冲掉第 3 步精修好的 `episode_plan.json`）。

---

【标准 5 步执行流水线】

### 第 1 步：前置素材过筛与音画对齐（防图音错位）
1. 读取当期 `script.txt`、`.srt` 与 `clips/` 下的全部素材文件名；
2. 将 `clips/` 中尚未按口播时序编号的图片/视频，按出现顺序统一重命名为 `01_<中文核心词>.png`、`02_<中文核心词>.png`……；
3. 生成或更新 `work/<期号>/clips/alignment.txt`，每行严格按 `文件名 | 对应口播原句片段` 对齐。

### 第 2 步：运行脚本生成 100% 时长闭合的分镜骨架
在仓库根目录依次执行：
1. `python pipeline/prepare_episode.py --episode work/<期号>`
2. `python pipeline/auto_match.py --episode work/<期号> --theme <视觉主题>`

### 第 3 步：AI 视觉导演语义精修 `episode_plan.json`（核心提质步骤）
仅读取 `menu/director-index.json`、当期 `episode_plan.json`（以及目录中若存在的 `selection*.json`），逐段做导演级升级：
1. **用户自选清单最高优先级铁律（若目录中存在 `selection*.json` / `selection*.txt`）**：
   - 先把用户自选清单去重，作为本期的**首选主池**；只要满足素材数与时长条件，**必须优先将自选池里尽可能多的特效全部排进正片（目标自选命中率 ≥ 85%）**；
   - **严禁在自选池尚未用尽时擅自去池外拉回老特效顶班**；只有当自选池内实在没有合适的大画幅 `hero-clear` 特效承接具体个股 K 线时，才允许极少量从池外补位，并在最终交付报告中明确列出借用了哪几个；
   - **自选超长特效合并通道**：若用户自选了本体时长 `> 8.0s` 的重头戏特效（如 `photo-wall` 8.33s、`terminal-3d` 8.2s、`100k` 11.2s、`cursor-flyover` 8.0s），而单段切片最长不足其 `native_sec`，**允许将开场/结尾或语义连贯的相邻 2 个短段合并为 1 个 9~12s 大段**（重算合并段的 `end_sec`/`duration`/`end_frame`/`total_frames` 并顺延 `clip_id`，保持整片 100% 闭合），绝不简单粗暴直接丢弃用户自选特效！
2. **语义权重 → `image_readability` 精准分级（防“一刀切挤死创意特效”）**：
   - **严格克制 `hero-clear` 范围（占全片约 25%~45%，绝不一刀切超过 55%）**：只对**真正需要手机看清小字的硬核段**（具体个股东财 K 线、细密研报数据表、关键买卖红线/明日重点个股卡）强制锁定 `image_readability === "hero-clear"`；
   - **大盘情绪定调、板块逻辑串联、核心观点金句、开场/收尾段**：大胆放行用户自选的 `multi-decor`（如 `multiplane`、`card-stack`、`integration-hub-map`、`photo-wall`）、`side-card`（如 `line-carry-transition`、`draw-svg-trace`、`cursor-flyover`）与 `text-only`（如 `terminal-3d`、`voice-waveform-live`），拉开画面新鲜感与节奏张力。
3. **联动字段与防呆校验**：
   - 每次替换 `shot_key` 必须同步更新全部 8 个联动字段：`card`、`role`、`energy_level`、`is_impact`、`native_frames`、`hold_frames`（`= Math.max(0, total_frames - native_frames)`）、`props.shotKey`、`props.nativeFrames`；
   - 全片 `is_impact === true`（或 `energy_level === "peak"`）镜头 **≤ 3 处** 且间隔 **≥ 25 秒**；相邻两段严禁复用同一 `shot_key`；
   - 确保每段 `min_images <= props.mediaUrls.length <= max_images`，路径均为 `clips/` 下真实文件且段内不重复；
   - 文案精修：`anchorTitle` 浓缩为 **2~6 字**、`subtitle` 为 **8~18 字**（严禁照抄 `anchorTitle`）、关键数字提取到 `metricValue` + `metricLabel`；同步更新顶层 `peak_impact_count` 与 `unique_shots_used`。

### 第 4 步：严格门禁校验（必须 0 error）
执行 `node pipeline/validate_plan.mjs --plan work/<期号>/episode_plan.json --strict`，若有任意 `ERROR` 立即定点修复并重跑，直到输出 `PASS (strict) ... 0 errors` 后**直接进入第 5 步**。

### 第 5 步：Remotion 断点渲染与剪映 5 轨总装
执行（**禁止附加 `--force-render` 或 `--pick`**）：
`python pipeline/build_capcut_draft.py --episode work/<期号> --theme <视觉主题>`
全部完成后输出：① 国际版剪映草稿路径与 `cover.png` 路径；② 若本期有自选清单，简要列出自选命中率及是否借用了池外特效。
```