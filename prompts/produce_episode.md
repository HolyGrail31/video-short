# 日常一键成片标准 Prompt 模板 (`prompts/produce_episode.md`)

每次制作新视频时，只需在 `work/<期号名称>/` 下放入：
1. `subtitles.srt`（或任意 `.srt` 字幕文件）
2. `voiceover.wav` / `.mp3`（克隆配音文件）
3. `script.txt`（口播稿原件，用于联合 `.srt` 修复跨行断词并净除字幕标点）
4. `clips/`（本期的图片素材 `.png/.jpg` 或视频素材 `.mp4`——无论是否已由其他智能体初步命名或未命名均可）
5. `selection.json` 或 `selection.txt`（可选：如果你在本地网页 `index.html` 点了本集想用的动效就放进去；如果不放，系统 100% 全自动从菜单库匹配！）

---

## 复制以下 Prompt 发给智能体即可开工

```text
请按 AGENTS.md 与新流水线规范，处理当期视频目录：`work/20261122_复盘`

1. 题材与视觉主题：
   - 画幅统一 `16:9 (1920x1080 @ 30fps)`，参考 `profiles/stock_16x9.md`（或 `profiles/customs_16x9.md`）；
   - 视觉主题：`warm_paper`（可选：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝 / `graphite` 电影石墨 / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙 / `aurora` 极光紫）。

2. 【关键前置工序】本地智能体素材二次过筛、重命名与口播对齐：
   - 先读取当期 `script.txt`（或 `.srt`）掌握全片口播脉络，并检视 `clips/` 目录下的所有图片/视频素材（包括外部智能体已初步命名或尚未命名的素材，若已有 `alignment.txt` 一并审阅）；
   - 请亲自对 `clips/` 下的全部素材过一遍筛：按口播出现的先后时序与画面语义，将素材统一规范重命名为 `01_<贴合口播的中文核心词>.png`、`02_<贴合口播的中文核心词>.png`……（例如 `01_散户追涨杀跌痛点.png`）；
   - 在 `clips/alignment.txt` 中生成或更新权威的图文对齐映射表（每行格式严格为：`文件名 | 对应口播原句片段`），确保每张素材与口播时间轴 100% 严丝合缝。

3. 语音节拍网格与动效排片：
   - 运行 `python pipeline/prepare_episode.py --episode work/20261122_复盘` 生成闭合语音网格 `timeline_grid.json` 与最新素材清单 `assets_inventory.json`；
   - 运行 `python pipeline/auto_match.py --episode work/20261122_复盘 --theme warm_paper` 生成 `episode_plan.json` 与 `match_report.md`（严禁遍历读取 `video-shotcraft-main/` 源码），并检查 `episode_plan.json` 中各段的 `anchorTitle`（2~6 字视觉锚点词）与 `mediaUrls` 是否精准贴合；
   - 运行 `node pipeline/validate_plan.mjs --plan work/20261122_复盘/episode_plan.json --strict` 确保 0 error。

4. 渲染与国际版剪映（CapCut）5 轨总装：
   - 运行 `python pipeline/build_capcut_draft.py --episode work/20261122_复盘 --theme warm_paper` 完成 Remotion 分段断点渲染、导出 `cover.png` 并自动总装到国际版剪映 5 轨草稿。
```
