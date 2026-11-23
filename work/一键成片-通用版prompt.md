# 日常一键成片标准 Prompt 模板 (`prompts/produce_episode.md`)

每次制作新视频时，只需在 `work/<期号名称>/` 下放入：
1. `subtitles.srt`（或任意 `.srt` 字幕文件）
2. `voiceover.wav` / `.mp3`（克隆配音文件）
3. `script.txt`（可选，若未放会自动由 `.srt` 提取）
4. `clips/`（本期的图片素材 `.png/.jpg` 或视频素材 `.mp4`）
5. `selection.json` 或 `selection.txt`（可选：如果你在本地网页 `index.html` 点了几个必用动效就放进去；如果不放，系统 100% 全自动从菜单库匹配！）

---

## 复制以下 Prompt 发给智能体即可开工

```text
请按 AGENTS.md 与新流水线规范，处理当期视频目录：`work/20261122_复盘`
1. 题材预设：参考 `profiles/stock_16x9.md`（或 `profiles/customs_16x9.md`），画幅统一 `16:9 (1920x1080 @ 30fps)`；
2. 视觉主题：`warm_paper`（可选：`warm_paper` 杂志暖米白 / `porcelain` 现代瓷白 / `sand` 暖沙金 / `tech_dark` 电光深蓝 / `graphite` 电影石墨 / `lime` 石墨荧光绿 / `ember` 暖黑余烬橙）；
3. 配菜方式：
   - 先运行 `python pipeline/prepare_episode.py --episode work/20261122_复盘` 生成语音节拍网格；
   - 读取 `menu/director-index.json`（禁止遍历读取 `video-shotcraft-main/` 源码），结合口播语义、素材数量与三层时间模型产出 `episode_plan.json`（或运行 `python pipeline/auto_match.py --episode work/20261122_复盘 --theme warm_paper` 生成后按需微调锚点文案）；
   - 运行 `node pipeline/validate_plan.mjs --plan work/20261122_复盘/episode_plan.json --strict` 确保 0 error；
4. 渲染与剪映 5 轨总装：
   - 运行 `python pipeline/build_capcut_draft.py --episode work/20261122_复盘 --theme warm_paper` 完成 Remotion 分段断点渲染、导出 `cover.png` 并自动总装到国际版剪映（CapCut）草稿。
```
