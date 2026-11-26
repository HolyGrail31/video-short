# 日常一键成片标准 Prompt · V5.5 语义分级版（`prompts/produce_episode_v5.md`）

> 版本：V5.0 叙事稿 → V5.1 short_title / 验收三项 → V5.2 entities 实体级图文绑定 → V5.5 formula 公式推演（本文件原地更新，旧副本请重新复制）

> V5 核心变化：**智能体只当"编剧"**，只写一份几 KB 的 `narrative.json`（叙事稿）；
> 选片防重复、阅读时长、要点跟读时间全部交给 0 Token 的确定性脚本 `pipeline/semantic_pass.py`。
> 智能体**不再读取 `menu/director-index.json`、不再手改 `episode_plan.json`**（这是 V4 最大的 token 消耗点）。

每期只需在 `work/<期号>/` 放入：`.srt`、配音 `.wav/.mp3`、`script.txt`、`clips/`；
`selection*.json` 点菜单**可选**——V5.4 起：放了点菜单，脚本保证每款合规点菜至少上片一次（位置由脚本按语义自动安排，不按点菜顺序），上不了片的会在 semantic_report.md 列出原因；智能体无需为点菜做任何额外工作。

---

## 复制以下 Prompt 发给成片智能体

```text
请严格按根目录 AGENTS.md（第四节 V5 语义分级）完成当期视频：work/<期号>
题材：stock（A股复盘）/ customs（出口报关外贸）/ quant（量化教学）三选一；视觉主题：<tech_dark 等 8 选 1>
全程自动跑完，中间不停顿等人工审单。

【红线】
1. 严禁读取或修改 video-shotcraft-main/、custom-shots/、studio/src/ 下任何源码；严禁读取 menu/director-index.json；
2. 严禁手工编辑 episode_plan.json（交给脚本）；严禁改 total_duration；
3. 第 6 步严禁加 --force-render 或 --pick。

【第 1 步 素材对齐】读 script.txt、.srt、clips/ 文件名；把 clips/ 按口播时序重命名为 01_<中文核心词>.png …，
写 clips/alignment.txt（每行：文件名 | 对应口播原句片段）。文件名核心词必须包含口播里点名的实体（个股名/公司名/术语），
脚本靠它识别"说到哪只股票就定格哪张图"。

【第 2 步 生成骨架】
python pipeline/prepare_episode.py --episode work/<期号>
python pipeline/auto_match.py --episode work/<期号> --theme <主题>

【第 3 步 写叙事稿（唯一需要你动脑的一步）】
只读 work/<期号>/timeline_grid.json 的 segments（seg_id + text）与 clips/ 文件名，
按 prompts/narrative_spec.md 写 work/<期号>/narrative.json：顶层写 episode_title；**每个 seg 必填 short_title（2~6 字完整语义词）**；**本段口播点名了品牌 / 公司 / 个股时必填 entities（按说出顺序）**；**讲公式或算账时写 formula（一行一步，数字与口播一致）**。

【第 4 步 语义排片】python pipeline/semantic_pass.py --episode work/<期号> --profile <题材>
读 semantic_report.md：「验收三项」必须全为 0；「实体绑定」行的张冠李戴、说到未出现必须为 0（素材缺口只提示、不阻断）；若 S 级 > 45% 或某个必须看清的个股/术语没被标为 S，只改 narrative.json 后重跑本步。

【第 5 步 门禁】node pipeline/validate_plan.mjs --plan work/<期号>/episode_plan.json --strict  → 必须 0 errors

【第 6 步 渲染总装】python pipeline/build_capcut_draft.py --episode work/<期号> --theme <主题> --profile <题材>

完成后输出：剪映草稿路径、cover.png 路径、semantic_report.md 的分级分布一行（S/A/B/C 数量）。
```
