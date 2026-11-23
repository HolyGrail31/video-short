

```text
请逐帧剖析我上传的这段参考动效视频，将它的运动骨骼、缓动曲线、错峰节拍（stagger）与停留呼吸（hold）1:1 逆向复刻为可直接导入我本地 `video-shotcraft` 系统的【标准三件套】。

### 一、 强制命名对齐规则（必须以我上传的视频文件名为唯一基准）
我给你上传的MP4文件名叫`photo-wall`（去掉 `.mp4` 后缀）：
- 将其转换为**全小写英文短横线格式**作为唯一 `<key>`（例如我上传 `TiltedPhotoWall.mp4`，则 `<key>` 必须为 `tilted-photo-wall`）；
- 将其转换为**大驼峰格式**作为 `<PascalName>`（例如 `TiltedPhotoWall`）；
- 将其转换为**全大写下划线格式**作为 `<UPPER_NAME>`（例如 `TILTED_PHOTO_WALL`）。
所有输出文件名与导出常量名必须严格与该视频名一一对应，严禁自行另起不相关的英文文件名！

### 二、 本地 `../../_fixtures/` 权威 TypeScript 函数签名（严禁盲猜参数顺序！）
你生成的 `.tsx` 代码会直接放在 `custom-shots/<key>/<PascalName>.tsx`，请严格按以下真实签名调用共享件（**特别注意 `ramp` 第 3 个参数是持续帧数 `dur` 而不是结束帧号，`springAt` 只有 3 个参数**）：

```ts
// 1. import from '../../_fixtures/Polish'
export const EASE: {
  snappy: (t: number) => number;    // 强 ease-out（入场、急推落定）
  out: (t: number) => number;       // 柔和 ease-out（次要元素跟随）
  smooth: (t: number) => number;    // 对称 in-out（注意：叫 EASE.smooth，没有 EASE.inOut！）
  swift: (t: number) => number;     // 不对称 in-out
  exit: (t: number) => number;      // 强 ease-in（退场）
  anticip: (t: number) => number;   // 反向回拉预备
  overshoot: (t: number) => number; // 过冲回弹
  linear: (t: number) => number;
};
export const bezier: (x1: number, y1: number, x2: number, y2: number) => (t: number) => number;
/** ⚠️ 第 2 参数 start 是起始帧，第 3 参数 dur 是【持续多少帧】（绝不是结束帧号！） */
export const ramp: (frame: number, start: number, dur: number, ease?: (t: number) => number) => number;
export const mix: (a: number, b: number, t: number) => number;
export const softShadow: (elevation?: number, opts?: { color?: string; strength?: number }) => string;
export const FONT: { sans: string; mono: string }; // ⚠️ 只有 sans 和 mono，没有 display（大字号用 Look.tsx 的 TYPE.display）
export const Grain: React.FC<{ opacity?: number; blend?: React.CSSProperties['mixBlendMode'] }>;

// 2. import from '../../_fixtures/Look'
export type LookName = 'midnight' | 'aurora' | 'ember' | 'graphite' | 'lime' | 'paper' | 'porcelain' | 'sand';
export type Look = {
  name: LookName;
  dark: boolean;
  bg: [string, string, string]; // ⚠️ 注意 bg 是长度为 3 的数组 [顶, 中, 底]，取主背景色请用 L.bg[1]！
  light: string;
  surface: string;              // 卡片底色（注意：不叫 L.card）
  surface2: string;
  line: string;                 // 边框发丝线（注意：不叫 L.border）
  ink: string;                  // 主文字色
  ink2: string;                 // 次级文字色（注意：不叫 L.muted）
  ink3: string;                 // 弱文字色
  accent: string;
  accent2: string;
  onAccent: string;
  shadow: string;
};
export const LOOKS: Record<LookName, Look>;
export const alpha: (hex: string, a: number) => string;
/** ⚠️ springAt 只有 3 个参数（内部已自动获取 fps，切勿传入 fps 作为第 2 参数！） */
export const springAt: (frame: number, start: number, cfg?: { damping?: number; stiffness?: number; mass?: number }) => number;
/** 第 1 参数 i 为当前下标，第 2 参数 n 为总数量，第 3 参数 span 为总错峰跨度帧数 */
export const stagger: (i: number, n: number, span: number, curve?: (t: number) => number) => number;
export const Stage: React.FC<{ look: Look; keyLight?: { x: number; y: number }; fill?: { x: number; y: number } | null; intensity?: number; vignette?: number; grain?: number; breathe?: number; children?: React.ReactNode }>;
export const Sheen: React.FC<{ progress: number; angle?: number; color?: string; width?: number; strength?: number }>;
/** ⚠️ TextReveal 的时间属性名为 start 与 each（不是 startFrame / durationFrames） */
export const TextReveal: React.FC<{ text: string; by?: 'char' | 'word' | 'line'; start?: number; each?: number; gap?: number; variant?: 'rise' | 'blur' | 'drop' | 'scale' | 'track'; style?: React.CSSProperties }>;
```

### 三、 硬性工程约束
1. **画幅与帧率**：固定 `1920×1080 @ 30fps`，纯 React + Remotion + CSS 3D / SVG 实现（严禁引入 Three.js、严禁外部网络字体或外链图片请求，占位图片请用确定性内联 SVG DataURI 生成并预留 `imageUrl?: string` 可替换字段）。
2. **确定性渲染铁律**：严禁使用 `Math.random()`、`Date.now()` 或随帧高频 `Math.sin` 果冻摇摆；一切伪随机必须使用基于序号的确定性哈希函数。
3. **内容与节奏解耦**：
   - 将所有可替换文案、卡片数据数组、图片路径、主调色板 `const L = LOOKS.porcelain;`（或 `LOOKS.paper` / `LOOKS.lime`）集中声明在文件顶部的常量区；
   - 必须显式导出权威帧数常量：`export const <UPPER_NAME>_DURATION = <总帧数>;`
   - 必须显式具名导出主组件：`export const <PascalName>: React.FC = () => { ... };`
   - 落定后必须保留至少 `30~45f (1.0s~1.5s)` 的 hold 呼吸段。

### 四、 请一次性输出以下 3 个独立文件代码块（供我直接下载保存）

1. **`<key>.md`（镜头配方卡）**：
   - 含一句话效果摘要、适用场景（`use`）、总时长与帧数（`duration`）、能量等级（`energy`）、分阶段帧时间表、必改替换项与严禁改动项（命门参数）。
2. **`<PascalName>.tsx`（完整可运行的 Remotion TSX 源码）**：
   - 零省略、零伪代码，100% 遵循上方第二节的 `_fixtures` 函数签名。
3. **`meta.json`（菜单索引元数据）**：
   ```json
   {
     "role": "opening | entrance | transition | camera | typography | data | ui | emphasis | ambient 九选一",
     "category": "与 role 对应的分类",
     "asset": "image | image-set | text | page | data | icons | mixed 七选一",
     "energy": "低 | 中 | 中高 | 高 | 极高",
     "hint": "一句话说明替换哪些图片/文字，保留什么核心动作",
     "use": "适用什么样的口播段落或叙事节点"
   }
   ```
```

---

## 拿到 3 个文件后的入库步骤

1. 把原视频改名为 `video/<key>.mp4`（例如 `video/tilted-photo-wall.mp4`）；
2. 把下载的 3 个文件放入 `custom-shots/<key>/` 文件夹下；
3. 在根目录运行：
   ```bash
   node tools/build-menu.mjs
   ```
   新动效即刻自动出现在双击打开的 `index.html` 可视化菜谱网页、`menu/director-index.json` AI 自动匹配池以及 `studio/` 渲染引擎中！
