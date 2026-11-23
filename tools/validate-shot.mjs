#!/usr/bin/env node
// Industrial-grade static gatekeeper for Video Shotcraft adapted & custom shots.
// Usage:
//   node tools/validate-shot.mjs              # validate all adapted shots in studio/src/shots & custom-shots
//   node tools/validate-shot.mjs <key> [...]  # validate specific shot key(s)
//   node tools/validate-shot.mjs --strict     # also treat warnings (e.g. >8.4s duration) as errors
//
// Exit code: 0 = PASS, 1 = FAIL (blocks intake / CI).

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const studioShotsDir = join(root, "studio", "src", "shots");
const customDir = join(root, "custom-shots");
const args = process.argv.slice(2);
const strict = args.includes("--strict");
const filterKeys = args.filter((a) => !a.startsWith("-")).map((k) => k.toLowerCase());

const VALID_TEXT_REVEAL_VARIANTS = new Set(["rise", "blur", "drop", "scale", "track"]);
const DAILY_MAX_SEC = 8.4;

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

function validateTsx(key, tsxPath, metaPath = null) {
  const errors = [];
  const warnings = [];
  const raw = readFileSync(tsxPath, "utf8");
  const code = stripComments(raw);
  const firstLines = raw.split(/\r?\n/).slice(0, 5).join("\n");

  // 1. @shotcraft-adapted header
  if (!firstLines.includes("@shotcraft-adapted")) {
    errors.push("missing `// @shotcraft-adapted` in first 5 lines");
  }

  // 2. Forbidden FONT.display (Polish.tsx only exports FONT.sans & FONT.mono)
  if (/\bFONT\.display\b/.test(code)) {
    errors.push("uses `FONT.display` (does not exist in Polish.tsx; use `FONT.sans` or `TYPE.display`)");
  }

  // 3. Invalid TextReveal variant
  for (const m of code.matchAll(/variant\s*=\s*["']([a-zA-Z0-9_-]+)["']/g)) {
    const v = m[1];
    if (v === "fade" || v === "clip") {
      errors.push(`invalid TextReveal variant="${v}" (allowed: ${[...VALID_TEXT_REVEAL_VARIANTS].join("|")})`);
    }
  }

  // 4. Forbidden placeholder path or data: URI passed into pickImage fallback
  if (/images\/placeholder\.png/.test(code)) {
    errors.push("references non-existent `images/placeholder.png` (use real `textures/live/cardN.png`)");
  }
  if (/pickImage\s*\([^,]+,\s*['"`]data:/.test(code)) {
    errors.push("passes `data:` URI as pickImage fallback (pickImage calls staticFile() on fallback)");
  }

  // 5. Hardcoded module-level `const L = LOOKS.<name>` (breaks --theme switching)
  if (/^\s*const\s+L\s*=\s*LOOKS\.[a-zA-Z0-9_]+\s*;/m.test(code)) {
    errors.push("hardcodes `const L = LOOKS.xxx` (destructure `look: L` from `useShotAdapter(...)` instead)");
  }

  // 6. Forbidden useVideoConfig().durationInFrames inside shot (breaks ShotHoldShell freeze/hold)
  if (/\buseVideoConfig\s*\(/.test(code) && /\bdurationInFrames\b/.test(code)) {
    errors.push("reads `useVideoConfig().durationInFrames` (breaks ShotHoldShell three-layer timing; use fixed native frame constant)");
  }

  // 7. Non-deterministic APIs
  if (/\bMath\.random\s*\(/.test(code) || /\bDate\.now\s*\(/.test(code)) {
    errors.push("uses non-deterministic `Math.random()` or `Date.now()` (use deterministic hash)");
  }

  // 8. Exported duration literal & component
  const durDirect = /export\s+const\s+[A-Z0-9_]*(?:DURATION|DUR)\s*=\s*(\d+)\s*;/.exec(code);
  const durRef = /export\s+const\s+[A-Z0-9_]*(?:DURATION|DUR)\s*=\s*([A-Za-z_$][\w$]*)\s*;/.exec(code);
  let frames = null;
  if (durDirect) {
    frames = Number(durDirect[1]);
  } else if (durRef) {
    const local = new RegExp(`const\\s+${durRef[1]}\\s*=\\s*(\\d+)\\s*;`).exec(code);
    if (local) frames = Number(local[1]);
  }
  if (!frames) {
    errors.push("missing exported numeric `*_DURATION` or `*_DUR` constant");
  } else {
    const sec = Number((frames / 30).toFixed(2));
    if (sec > DAILY_MAX_SEC) {
      warnings.push(`native duration ${sec}s (${frames}f) exceeds daily segment window <= ${DAILY_MAX_SEC}s`);
    }
  }

  const hasExportedComp =
    /export\s+const\s+[A-Z][A-Za-z0-9_]*\s*(?::\s*React\.FC[^=]*)?=\s*\(/.test(code) ||
    /export\s+function\s+[A-Z][A-Za-z0-9_]*\s*\(/.test(code);
  if (!hasExportedComp) {
    errors.push("missing named exported React component");
  }

  // 9. Optional meta.json validation (for custom-shots)
  if (metaPath && existsSync(metaPath)) {
    try {
      const m = JSON.parse(readFileSync(metaPath, "utf8"));
      if (m.min_images !== undefined && (!Number.isInteger(m.min_images) || m.min_images < 0)) {
        errors.push(`meta.json: invalid min_images (${m.min_images})`);
      }
      if (!m.slot_contract) {
        warnings.push("meta.json: missing `slot_contract` ('hero+context' | 'equal-grid')");
      }
      if (!m.function) {
        warnings.push("meta.json: missing `function` (setup|evidence|contrast|risk|plan|rule|cta|ambient)");
      }
    } catch (e) {
      errors.push(`meta.json: invalid JSON (${e.message})`);
    }
  }

  return { key, tsxPath, errors, warnings };
}

function collectTargets() {
  const targets = [];

  if (existsSync(customDir)) {
    for (const entry of readdirSync(customDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const key = entry.name;
      if (filterKeys.length && !filterKeys.includes(key.toLowerCase())) continue;
      const dir = join(customDir, key);
      const tsxs = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
      for (const f of tsxs) {
        targets.push({ key: `custom:${key}`, tsxPath: join(dir, f), metaPath: join(dir, "meta.json") });
      }
    }
  }

  if (existsSync(studioShotsDir)) {
    for (const entry of readdirSync(studioShotsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const key = entry.name;
      if (filterKeys.length && !filterKeys.includes(key.toLowerCase())) continue;
      const dir = join(studioShotsDir, key);
      const tsxs = readdirSync(dir).filter((f) => f.endsWith(".tsx") && !/Helper|Ticker|Fixture/i.test(f));
      for (const f of tsxs) {
        const full = join(dir, f);
        const head = readFileSync(full, "utf8").slice(0, 300);
        if (head.includes("@shotcraft-adapted") || filterKeys.length > 0) {
          targets.push({ key: `studio:${key}`, tsxPath: full, metaPath: null });
        }
      }
    }
  }

  return targets;
}

const targets = collectTargets();
let failCount = 0;
let warnCount = 0;

for (const t of targets) {
  const res = validateTsx(t.key, t.tsxPath, t.metaPath);
  const failed = res.errors.length > 0 || (strict && res.warnings.length > 0);
  if (failed) {
    failCount++;
    console.error(`[FAIL] ${res.key} (${basename(res.tsxPath)})`);
    for (const e of res.errors) console.error(`  x ERROR: ${e}`);
    for (const w of res.warnings) console.warn(`  ! WARN : ${w}`);
  } else if (res.warnings.length > 0) {
    warnCount += res.warnings.length;
    console.log(`[PASS*] ${res.key} (${res.warnings.join("; ")})`);
  }
}

console.log(`\nvalidate-shot: checked ${targets.length} file(s) | ${failCount} failed | ${warnCount} warning(s)`);
if (failCount > 0) process.exit(1);
