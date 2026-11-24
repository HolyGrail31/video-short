
（可选 8 套：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝 / `graphite` 电影石墨 / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙 / `aurora` 极光紫）。


# 日常一键成片标准 Prompt 模板 (`prompts/produce_episode.md`)

每次制作新视频时，只需在 `work/<期号名称>/` 下放入：
1. `subtitles.srt`（或任意 `.srt` 字幕文件）
2. `voiceover.wav` / `.mp3`（克隆配音文件）
3. `script.txt`（当期口播稿）
4. `clips/`（本期的图片素材 `.png/.jpg` 或视频素材 `.mp4`）
5. `selection.json` 或 `selection.txt`（**可选**：如果在本地网页 `index.html` 钦点了几个必用特效就放进去；不放则 100% 全自动从 50 套全库智能匹配）

---

## 复制以下 Prompt 发给 Antigravity 即可一键成片

```text
请严格按根目录 `AGENTS.md` 与 50 套全库动效契约，一站式完成当期视频制作：`work/20261124_复盘`（按实际期号目录替换）

【基础参数】
- 题材预设：参考 `profiles/stock_16x9.md`（或 `profiles/customs_16x9.md`），画幅锁死 `16:9 (1920x1080 @ 30fps)`；
- 视觉主题：`warm_paper`（可选 8 套：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝 / `graphite` 电影石墨 / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙 / `aurora` 极光紫）。

【工程绝对红线（严禁触碰）】
1. 严禁读取或修改 `video-shotcraft-main/`、`custom-shots/`、`studio/src/shots/` 中的任何动效源码文件（选片只读 `menu/director-index.json`）；
2. 严禁从零手写时间轴，严禁篡改 `episode_plan.json` 中任何段落的 `start_sec`、`end_sec`、`duration`、`start_frame`、`end_frame`、`total_frames` 及顶层 `total_duration`（必须保持 100% 音频闭合）；
3. 第 5 步执行 `build_capcut_draft.py` 时，**严禁**传入 `--force-render` 或 `--pick`（这两个参数会触发 `auto_match_episode()` 覆盖冲掉第 3 步精修好的 `episode_plan.json`）。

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
（说明：若目录中放了 `selection.json` / `selection.txt`，`auto_match.py` 会自动优先排入钦点动效；未放则从全库 50 套自动匹配初稿。）

### 第 3 步：AI 视觉导演语义精修 `episode_plan.json`（核心提质步骤）
仅读取 `menu/director-index.json` 与刚生成的 `work/<期号>/episode_plan.json`，逐段做导演级升级：
1. **特效语义升级（`shot_key`）**：
   - 结合该段口播内容（`text`）与 `director-index.json` 的 `role` / `function` / `hint` / `use` / `native_sec`，将初稿中不够贴切的段落替换为最契合表达的 `shot_key`（若目录中有 `selection.json`，保留用户钦点动效不轻易删掉）；
   - **每次替换 `shot_key` 必须同步更新全部 8 个联动字段**：`card`、`role`、`energy_level`、`is_impact`、`native_frames`、`hold_frames`（`= Math.max(0, total_frames - native_frames)`）、`props.shotKey`、`props.nativeFrames`；
   - **节奏护栏**：全片 `is_impact === true`（或 `energy_level === "peak"`）镜头 **≤ 3 处** 且间隔 **≥ 25 秒**；相邻两段严禁复用同一 `shot_key`；优先保证 `duration >= native_sec`（落定 Hold 0.6s~3.5s），不截断动效本体。
2. **素材槽位契约校验（`min_images` / `max_images`）**：
   - 对照 `director-index.json` 的 `min_images` 与 `max_images`，确保每段 `props.mediaUrls` 数量严格满足 `min_images <= mediaUrls.length <= max_images`，且路径均为 `clips/` 下真实存在的文件；若某段无图，严禁选用 `min_images >= 1` 的动效。
   - **高信息密度图选片与文案防重复**：东财 K 线、研报表格/柱图优先匹配整图清晰展示类动效，避免分配会暴力局部放大的运镜（如 `crash-zoom-punch`、`graze-face-tour`）；每段 `subtitle` 与 `bullets` 必须补充新信息，严禁直接照抄 `anchorTitle`。
3. **电视台级中文视觉文案精修（严禁把长句口播直接搬上画布）**：
   - 对照该动效的 `slot_contract` 逐段重写 `props`：
     - `anchorTitle`：提炼为 **2~6 字**高冲击视觉锚点词；
     - `subtitle`：**8~18 字**补充观点/核心金句；
     - `kicker`：≤ 10 字栏目/阶段眉题；
     - `bullets`：2~4 条短平快要点（每条 ≤ 14 字）；
     - `metricValue` / `metricLabel`：口播出现关键数字、涨跌幅、金额、税率时，务必提取到 `metricValue` 并配 2~6 字 `metricLabel`。

4. 同步更新顶层统计字段 `peak_impact_count` 与 `unique_shots_used`。

### 第 4 步：严格门禁校验（必须 0 error）
执行：
`node pipeline/validate_plan.mjs --plan work/<期号>/episode_plan.json --strict`
若有任意 `ERROR`，立即定点修复并重跑，直到终端输出 `PASS (strict) ... 0 errors` 才允许进入第 5 步。

### 第 5 步：Remotion 断点渲染与剪映 5 轨总装
执行（**禁止附加 `--force-render` 或 `--pick`**）：
`python pipeline/build_capcut_draft.py --episode work/<期号> --theme <视觉主题>`
- 若某段渲染报错，优先排查 `episode_plan.json` 的 `props` 字段与 `clips/` 素材路径，严禁修改 `studio/src/shots/` 原组件；