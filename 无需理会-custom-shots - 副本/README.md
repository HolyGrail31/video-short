# 私有自研 / 扒片动效扩展仓（`custom-shots/`）

本目录用于存放你通过外部智能体逐帧剖析、逆向复刻的私有动效，与上游只读母库 `video-shotcraft-main/` **物理隔离**（上游更新永远不会覆盖这里）。

## 标准三件套入库规范

每个新动效以唯一的英文短横线 `key`（如 `glass-bento-flip`）命名，放入：

1. **预览样片**：`video/<key>.mp4`（`1920×1080 @ 30fps`）
2. **镜头配方卡**：`custom-shots/<key>/<key>.md`
3. **Remotion 源码**：`custom-shots/<key>/<PascalName>.tsx`
   - 必须导出帧数常量：`export const <NAME>_DURATION = 150;`（或 `export const DURATION = 150;`）
   - 必须导出主组件：`export const <PascalName>: React.FC = () => ...`
   - 若引用共享件 `_fixtures/*`，使用 `import { ... } from '../../_fixtures/Look'` 等相对路径。
4. **（可选）元数据**：`custom-shots/<key>/meta.json`（也可直接写在 `menu/meta.json`）：
   ```json
   {
     "role": "transition",
     "category": "transition",
     "asset": "image-set",
     "energy": "中高",
     "hint": "替换正反面卡片图片与主标题，保留 3D 阻尼翻转",
     "use": "核心论点反转或前后对比揭晓"
   }
   ```

## 一键入库命令

node tools/validate-shot.mjs
node tools/build-menu.mjs
cd studio && npx tsc --noEmit




放好上述文件后，在仓库根目录运行：

```bash
node tools/build-menu.mjs
```

脚本会自动扫描 `video-shotcraft-main/` 与 `custom-shots/` 双源，同步更新：
- `menu/shots.json`（完整机器菜单）
- `menu/director-index.json`（AI 导演自动匹配索引）
- `menu/index.md`（速查表）
- `menu/site/data.js`（本地可视化点菜网页）
- `studio/src/shots/`（Remotion 渲染引擎注册表）
