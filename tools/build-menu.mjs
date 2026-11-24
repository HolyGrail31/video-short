#!/usr/bin/env node
// Build the local shot menu, AI director index, visual site data, and studio shot registry.
// Inputs : custom-shots/<key>/*                          (private custom & adapted shots — HIGHEST PRIORITY)
//          video-shotcraft-main/gallery/api/library.json (read-only upstream)
//          video/*.mp4                                   (the shots in your active menu)
//          menu/meta.json                                (role/asset/hint/function/slot annotations)
// Output : menu/shots.json                               (machine menu)
//          menu/director-index.json                      (compact AI matching index)
//          menu/index.md                                 (human/agent quick table)
//          menu/site/data.js                             (visual menu webpage data)
//          studio/src/shots/registry.ts                  (Remotion studio component registry)
// Upstream files in video-shotcraft-main/ are NEVER modified.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSite } from "./build-site.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const upstream = join(root, "video-shotcraft-main");
const gallery = join(upstream, "gallery");
const demos = join(upstream, "demos");
const customDir = join(root, "custom-shots");
const videoDir = join(root, "video");
const menuDir = join(root, "menu");
const studioShotsDir = join(root, "studio", "src", "shots");

const rel = (p) => relative(root, p).split(sep).join("/");
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const CATEGORY_DEFAULT_ROLE = {
  opening: "opening",
  "ui-entrance": "entrance",
  transition: "transition",
  camera: "camera",
  typography: "typography",
  data: "data",
  interaction: "ui",
  effects: "emphasis",
  rhythm: "emphasis",
  ambient: "ambient",
};

const IMPACT_KEYS = new Set([
  "crash-zoom-punch",
  "card-flock-tumble",
  "hit-counter",
  "speed-lines-overlay",
  "countdown-arc-scatter",
]);

function walk(dir, predicate, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, predicate, out);
    else if (predicate(p)) out.push(p);
  }
  return out;
}

const library = JSON.parse(readFileSync(join(gallery, "api", "library.json"), "utf8"));
const metaPath = join(menuDir, "meta.json");
const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, "utf8")) : {};

// style key -> { card, style }
const styleIndex = new Map();
for (const card of library.cards) {
  for (const style of card.styles) styleIndex.set(style.key, { card, style });
}

// Case-insensitive lookup map for custom-shots/<dir> (safe on Windows & Linux/CI).
const customDirIndex = new Map();
if (existsSync(customDir)) {
  for (const entry of readdirSync(customDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      customDirIndex.set(entry.name.toLowerCase(), join(customDir, entry.name));
    }
  }
}

// Only tsx that belong to the current upstream library (skip _legacy).
const tsxFiles = walk(demos, (p) => p.endsWith(".tsx") && !p.includes(`${sep}_legacy${sep}`));

function candidatesFor(cardName) {
  return tsxFiles.filter((p) => p.split(sep).includes(cardName));
}

function resolveTsx(cardName, styleKey, styleCount, override) {
  if (override) {
    const p = existsSync(join(root, override)) ? join(root, override) : join(upstream, override);
    if (existsSync(p)) return { files: [p], how: "meta override" };
  }
  const byKey = tsxFiles.filter((p) => norm(basename(p, ".tsx")) === norm(styleKey));
  if (byKey.length === 1) return { files: byKey, how: "stem=style-key" };
  if (byKey.length > 1) return { files: byKey, how: "stem=style-key (multiple)" };

  const inCard = candidatesFor(cardName);
  if (styleCount === 1 && inCard.length === 1) return { files: inCard, how: "single tsx in card folder" };
  const byCard = inCard.filter((p) => norm(basename(p, ".tsx")) === norm(cardName));
  if (byCard.length === 1) return { files: byCard, how: "stem=card-name" };
  return { files: inCard, how: "unresolved" };
}

function resolveCustomShot(key, allowWithoutMd = false) {
  const dir = customDirIndex.get(key.toLowerCase());
  if (!dir || !existsSync(dir)) return null;
  const files = readdirSync(dir);
  const mdFile = files.find((f) => f.toLowerCase() === `${key.toLowerCase()}.md`) || files.find((f) => f.endsWith(".md")) || null;
  const tsxList = files.filter((f) => f.endsWith(".tsx"));
  const primaryTsx = tsxList.find((f) => norm(basename(f, ".tsx")) === norm(key)) || tsxList[0] || null;
  const localMetaPath = join(dir, "meta.json");
  const localMeta = existsSync(localMetaPath) ? JSON.parse(readFileSync(localMetaPath, "utf8")) : {};
  if (!primaryTsx) return null;
  if (!allowWithoutMd && !mdFile) return null;
  return {
    cardName: localMeta.card || key,
    category: localMeta.category || localMeta.role || "custom",
    mdAbs: mdFile ? join(dir, mdFile) : null,
    tsxAbs: join(dir, primaryTsx),
    localMeta,
  };
}

function parseDuration(text = "") {
  const seconds = /(\d+(?:\.\d+)?)\s*s/i.exec(text);
  const frames = /(\d+(?:\.\d+)?)\s*f(?:rames)?\b/i.exec(text);
  return {
    seconds: seconds ? Number(seconds[1]) : null,
    frames: frames ? Number(frames[1]) : null,
  };
}

function demoFrames(src) {
  const direct = /export const [A-Z0-9_]*(?:DURATION|DUR)\s*=\s*(\d+)\s*;/.exec(src);
  if (direct) return Number(direct[1]);
  const ref = /export const [A-Z0-9_]*(?:DURATION|DUR)\s*=\s*([A-Za-z_$][\w$]*)\s*;/.exec(src);
  if (ref) {
    const local = new RegExp(`const\\s+${ref[1]}\\s*=\\s*(\\d+)\\s*;`).exec(src);
    if (local) return Number(local[1]);
  }
  return null;
}

function detectExportedComponent(src, fileStem) {
  const comps = [...src.matchAll(/export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::\s*React\.FC[^=]*)?=\s*\(/g)].map((m) => m[1]);
  const fns = [...src.matchAll(/export\s+function\s+([A-Z][A-Za-z0-9_]*)\s*\(/g)].map((m) => m[1]);
  const all = [...comps, ...fns];
  return all.find((c) => norm(c) === norm(fileStem)) || all[0] || null;
}

function classifyEnergy(energyText = "", key = "", role = "") {
  if (IMPACT_KEYS.has(key) || /极高|顶点|纯冲击/.test(energyText)) return "peak";
  if (/中高|高/.test(energyText)) return "high";
  if (/低|氛围|起步/.test(energyText) || role === "ambient") return "low";
  return "medium";
}

function inferMinImages(asset, hint = "", summary = "", explicitMin = null) {
  if (explicitMin !== null && explicitMin !== undefined && Number.isFinite(Number(explicitMin))) {
    return Math.max(0, Math.floor(Number(explicitMin)));
  }
  if (asset === "image") return 1;
  if (asset === "text" || asset === "ambient") return 0;
  const text = `${hint} ${summary}`;
  const m = /(\d+)\s*(?:张|卡|层|个槽|槽)/.exec(text);
  if (m) return Math.max(1, Number(m[1]));
  if (/三张|三层|三个|三卡/.test(text)) return 3;
  if (/四张|四个|四站|四卡/.test(text)) return 4;
  if (/五张|五个|五卡/.test(text)) return 5;
  if (/八张|八个|八卡/.test(text)) return 8;
  if (/九张|九个|九卡/.test(text)) return 9;
  if (asset === "image-set") return 3;
  if (asset === "page" || asset === "mixed") return 1;
  return 0;
}

const videoKeys = readdirSync(videoDir)
  .filter((f) => f.toLowerCase().endsWith(".mp4"))
  .map((f) => basename(f, ".mp4"))
  .sort();

const shots = [];
const problems = [];
const warnings = [];

for (const key of videoKeys) {
  const hit = styleIndex.get(key);
  // custom-shots/<key>/ ALWAYS takes priority over upstream when present.
  const customHit = resolveCustomShot(key, Boolean(hit));

  if (!hit && !customHit) {
    problems.push(`${key}: not found in library.json or custom-shots/${key}/`);
    continue;
  }

  let entryShot;
  if (hit) {
    const { card, style } = hit;
    const localMeta = customHit?.localMeta || {};
    const entry = { ...localMeta, ...(meta[key] || {}) };
    if (!meta[key] && !customHit) {
      warnings.push(`${key}: not in menu/meta.json (auto-filled from library.json; optional to customize)`);
    }

    let primary = null;
    let resolvedHow = "unresolved";
    let resolvedFiles = [];

    if (customHit?.tsxAbs) {
      primary = customHit.tsxAbs;
      resolvedHow = "custom-override";
      resolvedFiles = [customHit.tsxAbs];
    } else {
      const resolved = resolveTsx(card.name, key, card.styles.length, entry?.tsx);
      resolvedFiles = resolved.files;
      resolvedHow = resolved.how;
      primary = resolved.files.length === 1
        ? resolved.files[0]
        : resolved.files.find((p) => norm(basename(p, ".tsx")) === norm(key)) || null;
    }

    const primarySrc = primary ? readFileSync(primary, "utf8") : "";
    const d = parseDuration(card.duration);
    const frames = primary ? (demoFrames(primarySrc) || d.frames || 150) : (d.frames || 150);
    const summary = entry.summary || style.description || card.summary || "";
    const use = entry.use || style.use || card.use || "";
    const defaultRole = CATEGORY_DEFAULT_ROLE[card.category] || "unspecified";
    const componentName = primary ? detectExportedComponent(primarySrc, basename(primary, ".tsx")) : null;
    const cardMdRel = customHit?.mdAbs ? rel(customHit.mdAbs) : `video-shotcraft-main/${card.source}`;
    const minImages = inferMinImages(
      entry.asset || "unspecified",
      entry.hint || summary,
      summary,
      entry.min_images ?? null
    );

    entryShot = {
      key,
      source: customHit ? "custom-override" : "shotcraft",
      card: card.name,
      category: entry.category || card.category,
      role: entry.role || defaultRole,
      asset: entry.asset || "unspecified",
      min_images: minImages,
      max_images: entry.max_images ?? minImages,
      slot_contract: entry.slot_contract || null,
      function: entry.function || null,
      reveal_frames: Array.isArray(entry.reveal_frames) ? entry.reveal_frames : null,
      image_readability: entry.image_readability || null,
      hint: entry.hint || summary,
      summary,
      use,
      duration: card.duration || `${(frames / 30).toFixed(1)}s (${frames}f@30fps)`,
      frames,
      seconds: frames ? Number((frames / 30).toFixed(2)) : d.seconds,
      fps: 30,
      resolution: "1920x1080",
      energy: entry.energy || card.energy || "",
      video: rel(join(videoDir, `${key}.mp4`)),
      card_md: cardMdRel,
      tsx: primary ? rel(primary) : null,
      component: componentName,
      tsx_candidates: primary ? [] : resolvedFiles.map(rel),
      resolve: resolvedHow,
      imports_fixtures: primary ? /from\s+['"][^'"]*_fixtures\//.test(primarySrc) : false,
      public_assets: primary
        ? [...primarySrc.matchAll(/staticFile\(\s*['"]([^'"]+)['"]/g)]
            .map((m) => m[1])
            .filter((v, i, a) => a.indexOf(v) === i)
            .map((target) => {
              const local = join(demos, "_textures", basename(target));
              return { staticFile: target, source: existsSync(local) ? rel(local) : null };
            })
        : [],
    };

    if (resolvedHow === "unresolved" || !primary) {
      problems.push(`${key}: tsx not uniquely resolved (${resolvedFiles.map(rel).join(", ") || "none"})`);
    }
    if (!existsSync(join(root, entryShot.card_md))) {
      problems.push(`${key}: card markdown missing -> ${entryShot.card_md}`);
    }
  } else if (customHit) {
    const entry = { ...customHit.localMeta, ...(meta[key] || {}) };
    const primarySrc = readFileSync(customHit.tsxAbs, "utf8");
    const frames = demoFrames(primarySrc) || entry.frames || 150;
    const componentName = detectExportedComponent(primarySrc, basename(customHit.tsxAbs, ".tsx"));
    const assetType = entry.asset || "mixed";
    const hintText = entry.hint || entry.summary || "自定义扩展动效";
    const summaryText = entry.summary || entry.hint || "";
    const minImages = inferMinImages(assetType, hintText, summaryText, entry.min_images ?? null);

    entryShot = {
      key,
      source: "custom",
      card: customHit.cardName,
      category: customHit.category,
      role: entry.role || CATEGORY_DEFAULT_ROLE[customHit.category] || "emphasis",
      asset: assetType,
      min_images: minImages,
      max_images: entry.max_images ?? minImages,
      slot_contract: entry.slot_contract || null,
      function: entry.function || null,
      reveal_frames: Array.isArray(entry.reveal_frames) ? entry.reveal_frames : null,
      image_readability: entry.image_readability || null,
      hint: hintText,
      summary: summaryText,
      use: entry.use || "",
      duration: `${(frames / 30).toFixed(1)}s (${frames}f@30fps)`,
      frames,
      seconds: Number((frames / 30).toFixed(2)),
      fps: 30,
      resolution: "1920x1080",
      energy: entry.energy || "中",
      video: rel(join(videoDir, `${key}.mp4`)),
      card_md: rel(customHit.mdAbs),
      tsx: rel(customHit.tsxAbs),
      component: componentName,
      tsx_candidates: [],
      resolve: "custom-shots",
      imports_fixtures: /from\s+['"][^'"]*_fixtures\//.test(primarySrc),
      public_assets: [],
    };
  }

  if (entryShot.tsx) {
    const studioFile = join(studioShotsDir, entryShot.key, basename(entryShot.tsx));
    const srcFile = join(root, entryShot.tsx);
    const studioAdapted = existsSync(studioFile) && readFileSync(studioFile, "utf8").includes("@shotcraft-adapted");
    const srcAdapted = existsSync(srcFile) && readFileSync(srcFile, "utf8").includes("@shotcraft-adapted");
    entryShot.adapted = Boolean(studioAdapted || srcAdapted);
  } else {
    entryShot.adapted = false;
  }

  shots.push(entryShot);
}

for (const key of Object.keys(meta)) {
  if (!videoKeys.includes(key)) warnings.push(`meta.json: "${key}" has no matching video/*.mp4`);
}

shots.sort((a, b) => a.category.localeCompare(b.category) || a.key.localeCompare(b.key));

const out = {
  generatedAt: new Date().toISOString(),
  libraryRevision: library.revision,
  libraryStats: library.stats,
  count: shots.length,
  note: "Menu layer only. Upstream files stay untouched. custom-shots/<key>/ takes priority over upstream.",
  shots,
};
writeFileSync(join(menuDir, "shots.json"), JSON.stringify(out, null, 2) + "\n");

// Build compact AI Director matching index for automated shot selection.
const directorIndex = {
  generatedAt: out.generatedAt,
  libraryRevision: library.revision,
  fps: 30,
  resolution: "1920x1080",
  rules: {
    threeLayerTiming: "trigger=speech_segment_start_sec; body=native_frames_untouched; hold=absorb_remaining_sec_with_2pct_linear_breathe",
    maxPeakImpactShots: 3,
    minPeakGapSec: 25,
    oneHeroTechniquePerEpisode: true,
    recommendedHoldSec: [0.8, 3.5],
  },
  count: shots.length,
  shots: shots.map((s) => {
    const energyLevel = classifyEnergy(s.energy, s.key, s.role);
    const nativeSec = s.seconds || 5.0;
    const minImages = s.min_images ?? inferMinImages(s.asset, s.hint, s.summary);
    const soundDep = /声音强依赖|karaoke|beat-step|paparazzi/.test(`${s.key} ${s.summary}`);
    return {
      key: s.key,
      source: s.source || "shotcraft",
      adapted: Boolean(s.adapted),
      card: s.card,
      role: s.role,
      energy_level: energyLevel,
      is_impact: energyLevel === "peak",
      sound_dep: soundDep,
      asset: s.asset,
      min_images: minImages,
      max_images: s.max_images ?? minImages,
      slot_contract: s.slot_contract || null,
      function: s.function || null,
      reveal_frames: s.reveal_frames || null,
      image_readability: s.image_readability || null,
      native_frames: s.frames || 150,
      native_sec: nativeSec,
      recommended_seg_sec: [
        Number(Math.max(2.5, nativeSec - 0.4).toFixed(2)),
        Number((nativeSec + 3.5).toFixed(2)),
      ],
      hint: s.hint,
      use: s.use,
    };
  }),
};
writeFileSync(join(menuDir, "director-index.json"), JSON.stringify(directorIndex, null, 2) + "\n");

// Compact table for agents: ~1 line per shot.
const lines = [
  `# Shot menu (${shots.length} local shots)`,
  "",
  `Source library revision: \`${library.revision}\` · generated ${out.generatedAt.slice(0, 10)}`,
  "",
  "Pick shots by `key`. For AI auto-matching, read `menu/director-index.json` first, then run `node menu/pick.mjs <keys...>`.",
  "Never re-time or re-ease a shot: swap images/text/colors inside the tsx copy, keep duration, easing, stagger, hold.",
  "",
  "| key | adapted | role | energy | asset | min_imgs | sec | frames | card | tsx |",
  "|---|---|---|---|---|---:|---:|---:|---|---|",
  ...shots.map(
    (s) =>
      `| \`${s.key}\` | ${s.adapted ? "yes" : "no"} | ${s.role} | ${classifyEnergy(s.energy, s.key, s.role)} | ${s.asset} | ${s.min_images ?? 0} | ${s.seconds ? s.seconds + "s" : "?"} | ${s.frames ?? "?"} | ${s.card} | ${s.tsx ? "`" + basename(s.tsx) + "`" : "**missing**"} |`
  ),
  "",
];
writeFileSync(join(menuDir, "index.md"), lines.join("\n"));

// Synchronize copies into studio/src/shots/<key>/ and generate studio/src/shots/registry.ts
// Priority rule:
// - If source is custom or custom-override -> ALWAYS sync from custom-shots/<key>/ (authoritative source of truth).
// - If source is shotcraft (upstream) -> preserve existing @shotcraft-adapted file in studio/src/shots/ to prevent silent overwrite.
if (problems.length === 0 && existsSync(join(root, "studio", "src"))) {
  mkdirSync(studioShotsDir, { recursive: true });
  const regImports = [];
  const regEntries = [];

  shots.forEach((s, idx) => {
    if (!s.tsx || !s.component) return;
    const srcAbs = join(root, s.tsx);
    const srcFolder = dirname(srcAbs);
    const dstFolder = join(studioShotsDir, s.key);
    mkdirSync(dstFolder, { recursive: true });

    const fileName = basename(srcAbs);
    const dstFile = join(dstFolder, fileName);
    const isCustomAuthoritative = s.source === "custom" || s.source === "custom-override";
    const preserveAdapted =
      !isCustomAuthoritative &&
      existsSync(dstFile) &&
      readFileSync(dstFile, "utf8").includes("@shotcraft-adapted");
    if (!preserveAdapted) {
      copyFileSync(srcAbs, dstFile);
    }

    // Copy local sibling helpers (e.g. VerticalTicker.tsx) if referenced via ./
    const content = readFileSync(srcAbs, "utf8");
    for (const m of content.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) {
      const sibName = m[1].endsWith(".tsx") || m[1].endsWith(".ts") ? m[1] : `${m[1]}.tsx`;
      const sibSrc = join(srcFolder, sibName);
      if (existsSync(sibSrc)) {
        copyFileSync(sibSrc, join(dstFolder, sibName));
      }
    }

    const alias = `Shot_${idx}_${s.component}`;
    const stem = basename(fileName, ".tsx");
    regImports.push(`import { ${s.component} as ${alias} } from './${s.key}/${stem}';`);
    regEntries.push(
      `  ${JSON.stringify(s.key)}: { key: ${JSON.stringify(s.key)}, component: ${alias}, nativeFrames: ${s.frames || 150}, role: ${JSON.stringify(s.role)}, asset: ${JSON.stringify(s.asset)} },`
    );
  });

  const registryTs = [
    "// AUTO-GENERATED by tools/build-menu.mjs — DO NOT EDIT MANUALLY",
    "import type React from 'react';",
    ...regImports,
    "",
    "export interface RegisteredShot {",
    "  key: string;",
    "  component: React.FC<any>;",
    "  nativeFrames: number;",
    "  role: string;",
    "  asset: string;",
    "}",
    "",
    "export const SHOT_REGISTRY: Record<string, RegisteredShot> = {",
    ...regEntries,
    "};",
    "",
  ].join("\n");
  writeFileSync(join(studioShotsDir, "registry.ts"), registryTs, "utf8");
}

console.log(`menu: ${shots.length} shots -> menu/shots.json, menu/director-index.json, menu/index.md`);

if (warnings.length) {
  console.log(`\n${warnings.length} note(s):`);
  for (const w of warnings) console.log(" - " + w);
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(" - " + p);
  process.exitCode = 1;
} else {
  const siteRes = buildSite();
  if (!siteRes.ok) {
    process.exitCode = 1;
  } else {
    console.log(`all ${shots.length} resolved cleanly`);
  }
}
