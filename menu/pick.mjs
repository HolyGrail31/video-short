#!/usr/bin/env node
// Print the exact, minimal context for the shots you picked today, or stage
// editable per-episode TSX copies into studio/src/episodes/<episode>/.
//
//   node menu/pick.mjs card-stack circle-match-iris crash-zoom-punch
//   node menu/pick.mjs --file menu/selection.json
//   node menu/pick.mjs --stage 20261122_stock card-stack circle-match-iris
//   node menu/pick.mjs --list

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const menuDir = dirname(fileURLToPath(import.meta.url));
const root = join(menuDir, "..");
const { shots, libraryRevision } = JSON.parse(readFileSync(join(menuDir, "shots.json"), "utf8"));
const byKey = new Map(shots.map((s) => [s.key, s]));

const args = process.argv.slice(2);
let asJson = false;
let listOnly = false;
let filePath = null;
let stageEpisode = null;
const rawKeys = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--json") {
    asJson = true;
  } else if (a === "--list") {
    listOnly = true;
  } else if (a === "--file") {
    if (i + 1 >= args.length || args[i + 1].startsWith("--")) {
      console.error("missing path after --file");
      process.exit(1);
    }
    filePath = args[++i];
  } else if (a.startsWith("--file=")) {
    filePath = a.slice("--file=".length);
  } else if (a === "--stage") {
    if (i + 1 >= args.length || args[i + 1].startsWith("--")) {
      console.error("missing episode name after --stage");
      process.exit(1);
    }
    stageEpisode = args[++i];
  } else if (a.startsWith("--stage=")) {
    stageEpisode = a.slice("--stage=".length);
  } else if (!a.startsWith("--")) {
    rawKeys.push(a);
  }
}

let episode = stageEpisode || null;
let episodeNote = null;
let items = rawKeys.map((key) => ({ key, slot: "", note: "" }));

function resolveInputFile(p) {
  const direct = resolve(p);
  if (existsSync(direct)) return direct;
  const fromRoot = resolve(root, p);
  if (existsSync(fromRoot)) return fromRoot;
  return null;
}

function parseTextSelection(text) {
  const parsed = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    const cleaned = line.replace(/^(?:#?\d+[.)、:\s]+)+/, "").trim();
    if (!cleaned) continue;
    const pipeIdx = cleaned.indexOf("|");
    const left = (pipeIdx >= 0 ? cleaned.slice(0, pipeIdx) : cleaned).trim();
    const right = pipeIdx >= 0 ? cleaned.slice(pipeIdx + 1).trim() : "";
    const keyToken = left.split(/\s+/)[0];
    const inlineNote = left.slice(keyToken.length).trim();
    const slot = [inlineNote, right].filter(Boolean).join(" · ");
    if (keyToken) parsed.push({ key: keyToken, slot, note: "" });
  }
  return parsed;
}

if (filePath) {
  const target = resolveInputFile(filePath);
  if (!target) {
    console.error(`selection file not found: ${filePath}`);
    process.exit(1);
  }
  const raw = readFileSync(target, "utf8");
  const ext = extname(target).toLowerCase();
  if (ext === ".txt" || (!ext && !raw.trimStart().startsWith("{"))) {
    items = parseTextSelection(raw);
  } else {
    let spec;
    try {
      spec = JSON.parse(raw);
    } catch (err) {
      console.error(`failed to parse JSON selection file (${target}): ${err.message}`);
      process.exit(1);
    }
    episode = stageEpisode || spec.episode || null;
    episodeNote = spec.note || null;
    const rawList = spec.shots || spec.segments || [];
    items = rawList.map((s) => (
      typeof s === "string"
        ? { key: s, slot: "", note: "" }
        : { key: s.key || s.shot_key, slot: s.slot || s.anchor_title || "", note: s.note || "" }
    ));
  }
}

if (listOnly || items.length === 0) {
  const groups = new Map();
  for (const s of shots) {
    if (!groups.has(s.role)) groups.set(s.role, []);
    groups.get(s.role).push(s.key);
  }
  console.log(`library revision ${libraryRevision} · ${shots.length} shots\n`);
  for (const [role, list] of groups) console.log(`${role}: ${list.join(", ")}`);
  console.log("\nusage: node menu/pick.mjs <key> [key...] [--json] [--stage <episode>]");
  console.log("   or: node menu/pick.mjs --file <selection.json|selection.txt> [--json] [--stage <episode>]");
  process.exit(0);
}

const unknown = [...new Set(items.map((it) => it.key).filter((k) => !byKey.has(k)))];
if (unknown.length) {
  console.error(`unknown shot(s): ${unknown.join(", ")}`);
  console.error("run: node menu/pick.mjs --list");
  process.exit(1);
}

const picked = items.map((it, idx) => ({
  order: idx + 1,
  slot: it.slot || "",
  note: it.note || "",
  shot: byKey.get(it.key),
}));

// Optional staging: copy TSX files into studio/src/episodes/<episodeSlug>/ for safe per-episode customization.
// Because studio/src/episodes/<ep>/<File>.tsx has the exact same relative depth to studio/src/_fixtures/
// as demos/<cat>/<card>/<File>.tsx has to demos/_fixtures/, all '../../_fixtures/*' imports work out of the box!
const stagedMap = new Map();
if (stageEpisode) {
  const epSlug = basename(stageEpisode).replace(/[^a-zA-Z0-9_\-\u4e00-\u9fa5]/g, "_");
  const epDir = join(root, "studio", "src", "episodes", epSlug);
  mkdirSync(epDir, { recursive: true });
  for (const { shot: s } of picked) {
    if (!s.tsx || stagedMap.has(s.key)) continue;
    const srcAbs = join(root, s.tsx);
    const dstAbs = join(epDir, `${s.key}.tsx`);
    if (!existsSync(dstAbs)) {
      copyFileSync(srcAbs, dstAbs);
    }
    // Also copy any local sibling dependency (e.g. ./VerticalTicker)
    const srcText = readFileSync(srcAbs, "utf8");
    for (const m of srcText.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) {
      const sibName = m[1].endsWith(".tsx") || m[1].endsWith(".ts") ? m[1] : `${m[1]}.tsx`;
      const sibSrc = join(dirname(srcAbs), sibName);
      const sibDst = join(epDir, sibName);
      if (existsSync(sibSrc) && !existsSync(sibDst)) {
        copyFileSync(sibSrc, sibDst);
      }
    }
    stagedMap.set(s.key, relative(root, dstAbs).split(sep).join("/"));
  }
}

const total = picked.reduce((n, p) => n + (p.shot.frames || 0), 0);

if (asJson) {
  console.log(JSON.stringify({
    libraryRevision,
    episode,
    note: episodeNote,
    fps: 30,
    resolution: "1920x1080",
    count: picked.length,
    totalFrames: total,
    totalSeconds: Number((total / 30).toFixed(2)),
    shots: picked.map(({ order, slot, note, shot: s }) => ({
      order,
      ...(slot ? { slot } : {}),
      ...(note ? { note } : {}),
      key: s.key,
      card: s.card,
      role: s.role,
      asset: s.asset,
      seconds: s.seconds,
      frames: s.frames,
      video: s.video,
      card_md: s.card_md,
      tsx: s.tsx,
      ...(stagedMap.has(s.key) ? { staged_tsx: stagedMap.get(s.key) } : {}),
      hint: s.hint,
      imports_fixtures: s.imports_fixtures,
      public_assets: s.public_assets,
    })),
  }, null, 2));
  process.exit(0);
}

const headerParts = [
  `picked ${picked.length} shot(s)`,
  `${(total / 30).toFixed(1)}s (${total}f @30fps)`,
  `library ${libraryRevision}`,
];
if (episode) headerParts.unshift(`episode ${episode}`);
console.log(headerParts.join(" · "));
if (episodeNote) console.log(`note: ${episodeNote}`);
console.log("rule: keep frames/easing/stagger/hold; replace only content (images, text, colors, logos).\n");

const seenKeys = new Map();
for (const { order, slot, note, shot: s } of picked) {
  const prev = seenKeys.get(s.key);
  seenKeys.set(s.key, prev ? `${prev}, #${order}` : `#${order}`);
  const reuseTag = prev ? `  [reused from ${prev}]` : "";
  console.log(`## [${order}/${picked.length}] ${s.key}  (${s.role} · ${s.asset} · ${s.frames ?? "?"}f)${s.card !== s.key ? `  [card: ${s.card}]` : ""}${reuseTag}`);
  if (slot) console.log(`slot:    ${slot}`);
  if (note) console.log(`note:    ${note}`);
  if (s.hint) console.log(`hint:    ${s.hint}`);
  console.log(`video:   ${s.video}`);
  console.log(`card:    ${s.card_md}`);
  console.log(`tsx:     ${s.tsx}${s.imports_fixtures ? "   (imports demos/_fixtures)" : ""}`);
  if (stagedMap.has(s.key)) {
    console.log(`staged:  ${stagedMap.get(s.key)}   <-- EDIT THIS COPY (never edit upstream)`);
  }
  if (s.public_assets?.length) {
    for (const a of s.public_assets) {
      console.log(`public:  ${a.staticFile}  <-  ${a.source || "MISSING (replace with your own asset)"}`);
    }
  }
  console.log("");
}
console.log("Next: read ONLY the card + tsx above. Do not read other shots or the full library.");
