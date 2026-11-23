#!/usr/bin/env node
// Strict gatekeeper for episode_plan.json (pipeline/validate_plan.mjs)
// Usage:
//   node pipeline/validate_plan.mjs --plan work/<episode>/episode_plan.json --strict

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const menuShots = JSON.parse(readFileSync(join(root, "menu", "shots.json"), "utf8")).shots;
const validKeys = new Set(menuShots.map((s) => s.key));

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const planIdx = args.indexOf("--plan");
if (planIdx < 0 || !args[planIdx + 1]) {
  console.error("usage: node pipeline/validate_plan.mjs --plan <path/to/episode_plan.json> [--strict]");
  process.exit(1);
}

const planPath = resolve(args[planIdx + 1]);
if (!existsSync(planPath)) {
  console.error(`validate_plan: file not found -> ${planPath}`);
  process.exit(1);
}

const episodeDir = dirname(planPath);
const plan = JSON.parse(readFileSync(planPath, "utf8"));
const clips = Array.isArray(plan.clips) ? plan.clips : [];

const errors = [];
const warnings = [];

if (plan.resolution !== "1920x1080" || Number(plan.fps) !== 30) {
  errors.push(`resolution/fps must be 1920x1080 @ 30fps (got ${plan.resolution} @ ${plan.fps}fps)`);
}

if (clips.length === 0) {
  errors.push("episode_plan.json contains 0 clips");
}

let expectedCursor = 0.0;
let prevKey = "";
let peakCount = 0;
let lastPeakSec = -999.0;

for (let i = 0; i < clips.length; i++) {
  const c = clips[i];
  const label = c.clip_id || `clip_${i + 1}`;
  const st = Number(c.start_sec);
  const ed = Number(c.end_sec);
  const dur = Number(c.duration);

  if (!Number.isFinite(st) || !Number.isFinite(ed) || ed <= st) {
    errors.push(`${label}: invalid start_sec/end_sec (${st} -> ${ed})`);
  }
  if (Math.abs(st - expectedCursor) > 0.05) {
    errors.push(`${label}: timeline gap/overlap detected at ${st}s (expected ${expectedCursor.toFixed(3)}s)`);
  }
  if (Math.abs((ed - st) - dur) > 0.05) {
    errors.push(`${label}: duration (${dur}s) does not match end_sec - start_sec (${(ed - st).toFixed(3)}s)`);
  }
  expectedCursor = ed;

  if (!validKeys.has(c.shot_key)) {
    errors.push(`${label}: unknown shot_key "${c.shot_key}" (not in menu/shots.json)`);
  }
  if (c.shot_key === prevKey) {
    errors.push(`${label}: consecutive duplicate shot_key "${c.shot_key}"`);
  }
  prevKey = c.shot_key;

  if (c.is_impact || c.energy_level === "peak") {
    peakCount++;
    if (st - lastPeakSec < 20.0) {
      warnings.push(`${label}: peak impact shot is only ${(st - lastPeakSec).toFixed(1)}s after previous peak (recommended >= 25s)`);
    }
    lastPeakSec = st;
  }

  const totalFrames = Number(c.total_frames || c.props?.durationInFrames || 0);
  if (totalFrames < 45) {
    errors.push(`${label}: total_frames (${totalFrames}) is shorter than minimum 45f (1.5s)`);
  }

  const mediaUrls = c.props?.mediaUrls || [];
  for (const relMedia of mediaUrls) {
    if (!relMedia || relMedia.startsWith("http")) continue;
    const absMedia = resolve(episodeDir, relMedia);
    const studioPubMedia = resolve(root, "studio", "public", relMedia);
    if (!existsSync(absMedia) && !existsSync(studioPubMedia)) {
      errors.push(`${label}: missing image asset "${relMedia}"`);
    }
  }
  const vidUrl = c.props?.videoUrl;
  if (vidUrl && !vidUrl.startsWith("http")) {
    const absVid = resolve(episodeDir, vidUrl);
    const studioPubVid = resolve(root, "studio", "public", vidUrl);
    if (!existsSync(absVid) && !existsSync(studioPubVid)) {
      errors.push(`${label}: missing video asset "${vidUrl}"`);
    }
  }
}

if (peakCount > 4) {
  errors.push(`too many peak impact shots (${peakCount} > 4 max allowed)`);
}

const totalDur = Number(plan.total_duration || expectedCursor);
if (Math.abs(expectedCursor - totalDur) > 0.08) {
  errors.push(`sum of clips (${expectedCursor.toFixed(3)}s) does not match plan.total_duration (${totalDur.toFixed(3)}s)`);
}

if (warnings.length) {
  for (const w of warnings) console.warn(`[validate_plan] WARN: ${w}`);
}

if (errors.length) {
  for (const e of errors) console.error(`[validate_plan] ERROR: ${e}`);
  process.exit(1);
}

console.log(
  `[validate_plan] PASS (${strict ? "strict" : "normal"}): ${clips.length} clips · ${expectedCursor.toFixed(2)}s closed timeline · ${peakCount} peak shot(s) · 0 errors`
);
