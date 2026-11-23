# 本地动效菜单与 16:9 自动成片系统（AGENTS.md）

本仓库提供完整的 **“可视化动效点菜 / AI 自动匹配 → Remotion 16:9 分段断点渲染 → 国际版剪映（CapCut）5 轨草稿总装”** 工业级闭环。

## 一、 核心架构与目录分工

- **可视化点菜网页**：双击根目录 [index.html](file:///d:/video-shotcraft/index.html)（直达 [menu/site/index.html](file:///d:/video-shotcraft/menu/site/index.html)）
- **上游只读母库**：`video-shotcraft-main/`（**永久只读，严禁修改任何原文件**）
- **私有自研扩展库**：[custom-shots/](file:///d:/video-shotcraft/custom-shots/README.md)（存放外部智能体扒片自研的标准三件套，与上游物理隔离）
- **菜单与 AI 决策索引**：
  - [menu/shots.json](file:///d:/video-shotcraft/menu/shots.json)：完整机器菜单（动态对应 `video/*.mp4`）
  - [menu/director-index.json](file:///d:/video-shotcraft/menu/director-index.json)：**AI 导演自动匹配轻量索引**（含角色、能量分级、冲击标记、本体帧数、推荐段落时长窗口、素材槽位数）
  - [menu/index.md](file:///d:/video-shotcraft/menu/index.md)：人类/智能体速查表
  - [menu/pick.mjs](file:///d:/video-shotcraft/menu/pick.mjs)：取菜与副本生成工具（支持 `--list`、`--json`、`--file <selection.json|txt>`、`--stage <episode>`）
- **唯一共享 16:9 渲染引擎**：`studio/`（`1920×1080 @ 30fps`，锁死 `concurrency=2`，绑定本地 `.remotion` 下的 `chrome-headless-shell.exe`，内置三层时间模型 `ShotHoldShell` 与 `ParameterizedStage`）
- **自动化成片与剪映总装流水线**：`pipeline/`
  - [pipeline/prepare_episode.py](file:///d:/video-shotcraft/pipeline/prepare_episode.py)：解析 `.srt` + 音频 + `clips/` → 产出无缝闭合语音节拍网格 `timeline_grid.json` 与 `assets_inventory.json`
  - [pipeline/auto_match.py](file:///d:/video-shotcraft/pipeline/auto_match.py)：按语音网格 + `director-index.json` + 可选用户点菜单 → 产出 `episode_plan.json` 与 `match_report.md`
  - [pipeline/validate_plan.mjs](file:///d:/video-shotcraft/pipeline/validate_plan.mjs)：`--strict` 门禁校验（时长 100% 闭合、冲击 ≤3 处、相邻不重样、素材真实性校验）
  - [pipeline/build_capcut_draft.py](file:///d:/video-shotcraft/pipeline/build_capcut_draft.py)：一键串联预处理、配菜、校验、分段断点续渲、`cover.png` 导出与国际版剪映 5 轨草稿总装
- **题材预设与标准 Prompt**：
  - [profiles/stock_16x9.md](file:///d:/video-shotcraft/profiles/stock_16x9.md)（A 股复盘 16:9 预设）
  - [profiles/customs_16x9.md](file:///d:/video-shotcraft/profiles/customs_16x9.md)（出口报关 16:9 预设）
  - [prompts/produce_episode.md](file:///d:/video-shotcraft/prompts/produce_episode.md)（日常一键成片 Prompt 模板）
  - [prompts/reverse_engineer_shot.md](file:///d:/video-shotcraft/prompts/reverse_engineer_shot.md)（外部智能体扒片逆向入库 Prompt 模板）
- **单期纯数据工作区**：`work/<期号>/`（只放当期 `.srt`、配音、`script.txt`、`clips/`、可选 `selection.json`，以及自动产出的 `episode_plan.json`、`generated_clips/`、`cover.png`）

---

## 二、 标准成片工作流（全自动 & 点菜混合）

1. **准备当期素材**：在 `work/<期号>/` 放入 `.srt` 字幕、配音音频、`script.txt` 与 `clips/`（图片/视频素材）。若想钦点部分镜头，可在网页点菜导出 `selection.json` / `selection.txt` 放入该目录。
2. **本地成片智能体前置素材过筛与对齐（防跨智能体割裂）**：
   - 无论 `clips/` 中的素材是否已由外部搜图智能体初步命名（或部分未命名），本地成片智能体在跑排片前**必须先结合 `script.txt` / `.srt` 过一遍筛**；
   - 将素材按口播时序与核心语义统一规范化重命名为 `01_<中文核心提炼词>.png`、`02_<中文核心提炼词>.png`……，并同步写入/更新 `clips/alignment.txt`（格式：`文件名 | 对应口播原句片段`）。
   - 流水线内置**“自然数字排序 (`01 < 02 < ... < 10`) + 主辅图游标物理分离”**机制：每个口播段先按 `alignment.txt` 与中文文件名关键词锁定第 0 张主图，多图动效所需的第 2、3 张辅图仅从相邻图片借用，**绝不推进主图时序游标**，彻底杜绝多图镜头吃掉后续图片导致时序错位。
3. **一键生成国际版剪映 5 轨草稿**：
   ```bash
   python pipeline/build_capcut_draft.py --episode work/<期号> --theme warm_paper
   ```
   支持主题：`warm_paper`（杂志暖米白）、`porcelain`（现代瓷白）、`sand`（暖沙金）、`tech_dark`（电光深蓝）、`graphite`（电影石墨）、`lime`（石墨荧光绿）、`ember`（暖黑余烬橙）、`aurora`（极光紫）。
3. **（可选）对特定重头戏镜头做手工 TSX 精修**：
   ```bash
   node menu/pick.mjs --stage <期号> card-stack circle-match-iris
   ```
   只读输出中的 `card` 与 `staged` 副本路径（在 `studio/src/episodes/<期号>/` 下修改文案/图片，绝不碰 `video-shotcraft-main/` 原文件，绝不改帧数与缓动曲线）。

---

## 三、 硬性工程铁律

- **画幅统一**：全线固定 `1920×1080 / 30fps (16:9)`。
- **三层时间模型**：入场锚定语音段落起点；动效本体 `native_frames` 缓动/错峰一帧不改；段落多余时长由落定 Hold + `2.2%` 线性呼吸慢推吸收。
- **防抖与审美约束**：全画面级峰值冲击镜头全片 **≤ 3 处** 且间隔 **≥ 25s**；相邻两段严禁复用同一 `shot_key`；画面主视觉锚点词浓缩为 **2~6 字**，严禁把长句口播直接搬上画布。
- **扩容一键同步**：新增 `video/<key>.mp4`（官方 150 库）或 `custom-shots/<key>/`（自研三件套）后，只需运行：
  ```bash
  node tools/build-menu.mjs
  ```
