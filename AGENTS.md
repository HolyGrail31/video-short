# 本地动效菜单与 16:9 自动成片系统（AGENTS.md）

本仓库提供完整的 **“可视化动效点菜 / AI 自动匹配 → Remotion 16:9 分段断点渲染 → 国际版剪映（CapCut）5 轨草稿总装”** 工业级闭环（当前已完成 **50/50 全库 `@shotcraft-adapted` 接口打通**）。

## 一、 核心架构与目录分工

- **可视化点菜网页**：双击根目录 index.html（直达 menu/site/index.html）
- **上游只读母库**：`video-shotcraft-main/`（**永久只读，严禁修改任何原文件**）
- **私有权威扩展与改造库**：custom-shots/
  - 存放外部智能体扒片自研的标准三件套，以及所有已完成接口改造（`// @shotcraft-adapted`）的开源动效双轨备份；
  - 构建菜单时 **`custom-shots/<key>/` 优先级高于 `video-shotcraft-main/`**，并镜像至 `studio/src/shots/<key>/` 供渲染引擎直接调用，与上游物理隔离，后续升级上游母库不丢失任何改造。
- **菜单与 AI 决策索引**：
  - menu/shots.json：完整机器菜单（动态对应 `video/*.mp4`）
  - menu/director-index.json：**AI 导演自动匹配轻量索引（选片唯一必读文件，严禁遍历源码）**，包含角色 `role`、能量分级 `energy_level`、冲击标记 `is_impact`、本体帧数 `native_frames`、推荐时长窗口 `recommended_seg_sec`，以及 50/50 完整导演契约：`min_images`、`max_images`、`slot_contract`、`function`、`reveal_frames`。
  - menu/index.md：人类/智能体速查表
  - menu/pick.mjs：取菜与副本生成工具（支持 `--list`、`--json`、`--file <selection.json|txt>`、`--stage <episode>`）
- **动效质检与菜单构建工具**：`tools/`
  - `tools/validate-shot.mjs`：动效组件静态质量门禁（校验 `@shotcraft-adapted`、动态 `look`、禁止 `durationInFrames`、真实 fallback 路径与单段时长窗口）。
  - `tools/build-menu.mjs`：同步 `video/*.mp4`、`menu/meta.json` 与 `custom-shots/`，一键更新 `menu/shots.json`、`menu/director-index.json`、`menu/index.md` 与网页数据 `menu/site/data.js`。
- **唯一共享 16:9 渲染引擎**：`studio/`（`1920×1080 @ 30fps`，锁死 `concurrency=2`，绑定本地 `.remotion` 下的 `chrome-headless-shell.exe`，内置三层时间模型 `ShotHoldShell` 与 `ParameterizedStage`）
- **自动化成片与剪映总装流水线**：`pipeline/`
  - pipeline/prepare\_episode.py：解析 `.srt` + 音频 + `clips/` → 产出无缝闭合语音节拍网格 `timeline_grid.json` 与 `assets_inventory.json`
  - pipeline/auto\_match.py：按语音网格 + `director-index.json` + 可选用户点菜单 → 产出 `episode_plan.json` 与 `match_report.md`
  - pipeline/validate\_plan.mjs：`--strict` 门禁校验（时长 100% 闭合、冲击上限、相邻不重样、素材真实性校验）
  - pipeline/build\_capcut\_draft.py：一键串联预处理、配菜/复用已有分镜、校验、分段断点续渲、`cover.png` 导出与国际版剪映 5 轨草稿总装
- **题材预设与标准 Prompt**：
  - profiles/stock\_16x9.md（A 股复盘 16:9 预设）
  - profiles/customs\_16x9.md（出口报关 16:9 预设）
  - prompts/produce\_episode.md（日常一键成片 Prompt 模板）
  - prompts/reverse\_engineer\_shot.md（外部智能体扒片逆向入库 Prompt 模板）
- **单期纯数据工作区**：`work/<期号>/`（只放当期 `.srt`、配音、`script.txt`、`clips/`、可选 `selection.json`，以及自动产出的 `episode_plan.json`、`generated_clips/`、`cover.png`）

---

## 二、 标准成片工作流（全自动 & 点菜 / 分阶段混合）

1. **准备当期素材**：在 `work/<期号>/` 放入 `.srt` 字幕、配音音频、`script.txt` 与 `clips/`（图片/视频素材）。若想钦点部分镜头，可在网页点菜导出 `selection.json` / `selection.txt` 放入该目录。
2. **前置素材过筛与对齐（防图音错位）**：
   - 无论 `clips/` 中的素材是否已由外部搜图智能体初步命名，成片智能体在排片前**必须先结合 `script.txt` / `.srt` 过一遍筛**；
   - 将素材按口播时序与核心语义统一重命名为 `01_<中文核心提炼词>.png`、`02_<中文核心提炼词>.png`……，并写入/更新 `clips/alignment.txt`（格式：`文件名 | 对应口播原句片段`）；
   - 流水线内置**“自然数字排序 (`01 < 02 < ... < 10`) + 主辅图游标物理分离”**机制：每个口播段先按 `alignment.txt` 与中文文件名关键词锁定第 0 张主图，多图动效所需的第 2、3 张辅图仅从相邻图片借用，**绝不推进主图时序游标**。
3. **分镜规划与契约精修（只读 `director-index.json`，严禁遍历源码）**：
   - 先运行 `python pipeline/prepare_episode.py --episode work/<期号>` 与 `python pipeline/auto_match.py --episode work/<期号> --theme <主题>` 生成 100% 时长闭合的 `episode_plan.json` 初稿；
   - 对照 `menu/director-index.json` 精修选片与文案：确保每段 `props.mediaUrls` 数量满足 `min_images <= count <= max_images`，按 `slot_contract` 将 `anchorTitle` 浓缩为 **2~6 字**视觉锚点，并提取关键数字至 `metricValue`；
   - 运行 `node pipeline/validate_plan.mjs --plan work/<期号>/episode_plan.json --strict` 确保 **0 error**。
4. **一键生成国际版剪映 5 轨草稿**：
   ```bash
   python pipeline/build_capcut_draft.py --episode work/<期号> --theme warm_paper
   ```
   - 支持 8 套主题：`warm_paper`（杂志暖米白）、`porcelain`（现代瓷白）、`sand`（暖沙金）、`tech_dark`（电光深蓝）、`graphite`（电影石墨）、`lime`（石墨荧光绿）、`ember`（暖黑余烬橙）、`aurora`（极光紫）。
   - **防覆盖铁律**：当目录内已存在精修过的 `episode_plan.json` 时，**严禁**传入 `--force-render` 或 `--pick`（这两个参数会触发 `auto_match_episode()` 覆盖已有分镜方案）；直接运行上述命令即可自动复用 `episode_plan.json` 并走断点缓存渲染。
5. **（可选）对特定重头戏镜头做手工 TSX 精修**：
   ```bash
   node menu/pick.mjs --stage <期号> card-stack circle-match-iris
   ```
   只读输出中的 `card` 与 `staged` 副本路径（在 `studio/src/episodes/<期号>/` 下修改文案/图片，绝不碰 `video-shotcraft-main/` 原文件，绝不改帧数与缓动曲线）。

---

## 三、 硬性工程铁律

- **画幅统一**：全线固定 `1920×1080 / 30fps (16:9)`。
- **三层时间模型**：入场锚定语音段落起点；动效本体 `native_frames` 缓动/错峰一帧不改；段落多余时长由落定 Hold + `2.2%` 线性呼吸慢推吸收。
- **防抖与审美约束**：全画面级峰值冲击镜头全片 **≤ 3 处** 且间隔 **≥ 25s**；相邻两段严禁复用同一 `shot_key`；画面主视觉锚点词浓缩为 **2~6 字**，严禁把长句口播直接搬上画布。
- **日常成片零源码改动**：普通期数只操作 `work/<期号>/`，严禁修改 `video-shotcraft-main/`、`custom-shots/` 与 `studio/src/shots/` 中的动效源码。
- **扩容与动效入库一键验收**：新增或修改 `video/<key>.mp4`、`custom-shots/<key>/` 或 `menu/meta.json` 后，依次运行以下 3 条门禁命令确认全部 0 报错：
  ```bash
  node tools/validate-shot.mjs
  node tools/build-menu.mjs
  cd studio && npx tsc --noEmit
  ```
