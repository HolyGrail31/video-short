

- **第 1 步（用最低配模型，花 5 秒钟生成今日代码表）**：
 
  请读取 episodes/1207_复盘/script.txt，严格按口播先后出场顺序。结合上下文将文中所有指数与个股（含前段全称与后段重复提及的脱敏简称），参照 episodes/1204_复盘/capture_plan.json 的字段格式生成 episodes/1207_复盘/capture_plan.json，如果在口播稿原件中有一些股票简称你无法识别，请查看当前素材文件夹下 \clips 已有的图片，里面应该已经包含了该股票简称的全称（只是中间有一个点，你可以去识别），以防止生成的 JSON 文件因读取股票代码错误而导致截屏错误。然后再生成相应的 JSON 文件，并将 双击一键去东方财富截图.bat， 复制到 episodes/1207_复盘/。 




（视觉主题：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝  / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙 / `aurora` 极光紫）。
题材：stock（A股复盘）/ customs（出口报关外贸）/ quant（量化教学）三选一；




## 复制以下 Prompt 发给成片智能体

```text
请严格按根目录 AGENTS.md（第四节 V5 语义分级）完成当期视频：work/1206_报关
题材：customs（出口报关外贸）；
视觉主题：`sand` 暖沙金 ；
全程自动跑完，中间不停顿等人工审单。

【红线】
1. 严禁读取或修改 video-shotcraft-main/、custom-shots/、studio/src/ 下任何源码；严禁读取 menu/director-index.json；
2. 严禁手工编辑 episode_plan.json（交给脚本）；严禁改 total_duration；
3. 第 6 步严禁加 --force-render 或 --pick。

【第 1 步 素材对齐】读 script.txt、.srt、clips/ 文件名；把 clips/ 按口播时序重命名为 01_<中文核心词>.png …，
写 clips/alignment.txt（每行：文件名 | 对应口播原句片段）。文件名核心词必须包含口播里点名的实体（个股名/公司名/术语），
脚本靠它识别"说到哪只股票就定格哪张图"。

【第 2 步 生成骨架】
python pipeline/prepare_episode.py --episode work/1206_报关
python pipeline/auto_match.py --episode work/1206_报关 --theme <主题>

【第 3 步 写叙事稿（唯一需要你动脑的一步）】
只读 work/1206_报关/timeline_grid.json 的 segments（seg_id + text）与 clips/ 文件名，
按 prompts/narrative_spec.md 写 work/1206_报关/narrative.json：顶层写 episode_title；**每个 seg 必填 short_title（2~6 字完整语义词）**；**本段口播点名了品牌 / 公司 / 个股时必填 entities（按说出顺序）**。

【第 4 步 语义排片】python pipeline/semantic_pass.py --episode work/1206_报关 --profile <题材>
读 semantic_report.md：「验收三项」必须全为 0；「实体绑定」行的张冠李戴、说到未出现必须为 0（素材缺口只提示、不阻断）；若 S 级 > 45% 或某个必须看清的个股/术语没被标为 S，只改 narrative.json 后重跑本步。

【第 5 步 门禁】node pipeline/validate_plan.mjs --plan work/1206_报关/episode_plan.json --strict  → 必须 0 errors

【第 6 步 渲染总装】python pipeline/build_capcut_draft.py --episode work/1206_报关 --theme <主题> --profile <题材>

完成后输出：剪映草稿路径、cover.png 路径、semantic_report.md 的分级分布一行（S/A/B/C 数量）。
```
