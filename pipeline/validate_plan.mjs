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

// ───── V5 语义分级门禁（仅对经过 pipeline/semantic_pass.py 的 plan 生效；旧 plan 行为不变） ─────
if (plan.semantic_pass_version) {
  const rules = plan.semantic_rules || {};
  const COOLDOWN = Number(rules.cooldown ?? 4);
  const MAX_USES = Number(rules.max_uses ?? (clips.length > 30 ? 3 : 2));
  const MIN_READ = Number(rules.min_read_frames ?? 60);
  const lastSeen = new Map();
  const uses = new Map();
  let sCount = 0;
  clips.forEach((c, i) => {
    const label = c.clip_id || `clip_${i + 1}`;
    const k = c.shot_key;
    if (lastSeen.has(k) && i - lastSeen.get(k) < COOLDOWN) {
      (strict ? errors : warnings).push(`${label}: shot_key "${k}" reused within cooldown (${i - lastSeen.get(k)} < ${COOLDOWN} clips)`);
    }
    lastSeen.set(k, i);
    uses.set(k, (uses.get(k) || 0) + 1);
    const tier = c.props?.tier || c.tier;
    if (!["S", "A", "B", "C"].includes(tier)) {
      warnings.push(`${label}: missing/invalid semantic tier "${tier}"`);
    }
    if (tier === "S") {
      sCount++;
      const tf = Number(c.total_frames || c.props?.durationInFrames || 0);
      const bay = Number(c.props?.bayStartFrame);
      if (!Number.isFinite(bay)) {
        errors.push(`${label}: S tier without props.bayStartFrame`);
      } else if (tf - bay < MIN_READ) {
        errors.push(`${label}: S tier reading time ${(tf - bay)}f < ${MIN_READ}f (${(MIN_READ / 30).toFixed(1)}s) — 观众看不清`);
      }
      const hasFormula = Array.isArray(c.props?.formula?.lines) && c.props.formula.lines.length > 0;
      if (!(c.props?.mediaUrls || []).length && !c.props?.heroUrl && !hasFormula) {
        errors.push(`${label}: S tier without hero image (props.mediaUrls empty)`);
      }
      if (hasFormula) {
        const fl = c.props.formula.lines;
        const tf2 = Number(c.total_frames || c.props?.durationInFrames || 0);
        fl.forEach((ln, k) => {
          if (!ln.text || !Number.isFinite(Number(ln.f))) errors.push(`${label}: formula line ${k + 1} invalid`);
          else if (Number(ln.f) >= tf2 - 8) errors.push(`${label}: formula line ${k + 1} starts at ${ln.f}f, too late to be written (clip ${tf2}f)`);
        });
      }
      if (c.is_impact) {
        warnings.push(`${label}: S tier uses a peak impact shot (wasted under reading bay)`);
      }
    }
  });
  for (const [k, n] of uses) {
    if (n > MAX_USES) (strict ? errors : warnings).push(`shot_key "${k}" used ${n} times (> ${MAX_USES} per episode)`);
  }
  if (clips.length && sCount / clips.length > 0.5) {
    warnings.push(`S tier share ${(100 * sCount / clips.length).toFixed(0)}% > 50% — 画面会偏"幻灯片"，建议在 narrative.json 降级部分 S`);
  }
  console.log(`[validate_plan] V5 semantic: S${sCount} · cooldown ${COOLDOWN} · max_uses ${MAX_USES} · min_read ${MIN_READ}f`);
}

// ───── V5.1 文字完整性 / 图片槽位 / 品牌安全门禁（仅对 semantic_pass v5.1+ 的 plan 生效） ─────
if (plan.semantic_pass_version && plan.semantic_pass_version !== "v5.0") {
  const rules = plan.semantic_rules || {};
  const BAD_END = String(rules.bad_end_chars ?? "的了到超和与在是第");
  const TITLE_MAX = Number(rules.title_max ?? 8);
  const WALL = new Set(rules.decor_wallpaper_tiers || []);
  const UNSAFE = new Set(rules.brand_unsafe_shots || []);
  let director = {};
  try {
    const di = JSON.parse(readFileSync(join(root, "menu", "director-index.json"), "utf8"));
    for (const s of di.shots || []) director[s.key] = s;
  } catch (e) {
    warnings.push(`cannot read menu/director-index.json for slot checks (${e.message})`);
  }
  const cutNumber = (title, text) => {
    if (!title || !/\d$/.test(title)) return false;
    const t = String(text || "").replace(/\s+/g, "");
    let at = t.indexOf(title);
    while (at >= 0) {
      const nx = t.charAt(at + title.length);
      if (nx && /[\d.．]/.test(nx)) return true;
      at = t.indexOf(title, at + 1);
    }
    return false;
  };
  const titleProblem = (title, subtitle, text) => {
    if (!title || title.length < 2 || title.length > TITLE_MAX) return `length ${title ? title.length : 0} not in 2~${TITLE_MAX}`;
    if (BAD_END.includes(title.charAt(title.length - 1))) return `ends with dangling char "${title.charAt(title.length - 1)}"`;
    if (cutNumber(title, text)) return "number cut off";
    if (subtitle && (subtitle === title || subtitle.startsWith(title))) return "repeats subtitle";
    return "";
  };
  let titleBad = 0, denseBad = 0;
  clips.forEach((c, i) => {
    const label = c.clip_id || `clip_${i + 1}`;
    const p = c.props || {};
    const tp = titleProblem(String(p.anchorTitle || ""), String(p.subtitle || ""), c.text);
    if (tp) { titleBad++; errors.push(`${label}: anchorTitle "${p.anchorTitle}" ${tp}`); }
    if (!p.subtitle) warnings.push(`${label}: empty subtitle (shot may fall back to upstream demo text)`);
    const tier = p.tier || c.tier;
    if (tier === "S") {
      const hp = titleProblem(String(p.heroTitle || ""), "", c.text);
      if (hp) { titleBad++; errors.push(`${label}: heroTitle "${p.heroTitle}" ${hp}`); }
    }
    const shot = director[c.shot_key] || {};
    const decorLike = shot.asset === "icons" || shot.image_readability === "multi-decor";
    const dens = c.media_density || {};
    const media = p.mediaUrls || [];
    if (decorLike && !WALL.has(tier) && media.some((m) => dens[m] === "dense")) {
      denseBad++;
      errors.push(`${label}: dense infographic placed into ${shot.asset === "icons" ? "icon" : "multi-decor"} slots of "${c.shot_key}"`);
    }
    if (!decorLike && tier !== "S" && !WALL.has(tier) && c.hero_density === "dense" && media.length && dens[media[0]] === "dense"
        && !["hero-clear", "text-only"].includes(shot.image_readability)) {
      denseBad++;
      errors.push(`${label}: dense hero image in "${shot.image_readability}" shot "${c.shot_key}" (only hero-clear or S reading bay)`);
    }
    if (UNSAFE.has(c.shot_key)) errors.push(`${label}: shot "${c.shot_key}" is listed in brand_unsafe_shots`);
  });
  console.log(`[validate_plan] V5.1 text/slot/brand: title issues ${titleBad} · dense-in-decor ${denseBad} · unsafe ${clips.filter((c) => UNSAFE.has(c.shot_key)).length}`);
}

// ───── V5.2 实体级图文门禁（仅对含 entity_catalog 的 plan 生效） ─────
// 报错（ERROR）只针对 narrative.json 明确声明的实体（declared）；自动识别的实体只给 WARN。素材缺口不阻断渲染。
if (plan.entity_catalog) {
  const cat = plan.entity_catalog;
  const rules = plan.semantic_rules || {};
  const STRICT = new Set(rules.entity_strict_tiers || ["S", "A", "B"]);
  const TOL = Number(rules.card_sync_tol_frames ?? 30);
  // 一张图可以被叙事稿合法地同时声明给两个实体（如同一张合照兼顾商业发票 + 贸易合同），
  // 升级为一对多集合，避免用单一归属名误判另一个合法实体的"张冠李戴"
  const img2ents = {};
  for (const [name, v] of Object.entries(cat)) for (const im of v.images || []) (img2ents[im] ||= new Set()).add(name);
  let miscast = 0, missing = 0, offsync = 0;
  clips.forEach((c, i) => {
    const label = c.clip_id || `clip_${i + 1}`;
    const p = c.props || {};
    const tier = p.tier || c.tier;
    if (!STRICT.has(tier)) return;
    const ents = Array.isArray(c.entities) ? c.entities : [];
    const names = new Set(ents.map((e) => e.name));
    const rc = Array.isArray(p.rollcall) ? p.rollcall : [];
    const shown = [...(p.mediaUrls || []), ...(p.heroUrl ? [p.heroUrl] : []), ...rc.flatMap((x) => x.images || [])];
    for (const m of new Set(shown)) {
      const owners = img2ents[m];
      if (owners && ![...owners].some((o) => names.has(o))) {
        miscast++;
        const ownerLabel = [...owners].join("/");
        const isDeclared = [...owners].some((o) => cat[o]?.declared);
        (isDeclared ? errors : warnings).push(`${label}: image of "${ownerLabel}" shown but none of [${ownerLabel}] is mentioned in this clip (张冠李戴 / 预告)`);
      }
    }
    const bay = Number(p.bayStartFrame ?? -1);
    for (const e of ents) {
      const imgs = e.images || [];
      if (!imgs.length) continue;
      const declared = Boolean(e.declared || cat[e.name]?.declared);
      if (!imgs.some((m) => shown.includes(m))) {
        missing++;
        (declared ? errors : warnings).push(`${label}: "${e.name}" is mentioned but none of its images is on screen (说到未出现)`);
        continue;
      }
      if (rc.length && Number(e.f) >= bay) {
        const card = rc.find((x) => (x.images || []).some((m) => imgs.includes(m)));
        if (card && Math.abs(Number(card.f) - Number(e.f)) > TOL) {
          offsync++;
          (declared ? errors : warnings).push(`${label}: roll-call card "${e.name}" at ${card.f}f vs spoken at ${e.f}f (> ±${TOL}f)`);
        }
      }
    }
  });
  console.log(`[validate_plan] V5.2 entity: miscast ${miscast} · missing ${missing} · off-sync ${offsync} (errors only for narrative-declared entities)`);
}

// ───── V5.4 点菜覆盖门禁（仅含 selection_coverage 的 plan） ─────
if (plan.selection_coverage) {
  const cov = plan.selection_coverage;
  const used = new Set(clips.map((c) => c.shot_key));
  const listed = new Set((cov.uncovered || []).map((x) => x.key));
  for (const x of cov.uncovered || []) {
    if (!x.reason) errors.push(`selection: picked shot "${x.key}" not used and no reason given`);
    else warnings.push(`selection: picked shot "${x.key}" not used — ${x.reason}`);
  }
  if (Number(cov.covered) + listed.size !== Number(cov.picked)) {
    errors.push(`selection: coverage bookkeeping mismatch (${cov.covered} + ${listed.size} != ${cov.picked})`);
  }
  for (const b of cov.borrowed || []) warnings.push(`selection: ${b.clip} borrowed non-picked shot "${b.key}"`);
  const usedPicked = Object.keys(cov.uses || {}).filter((k) => used.has(k)).length;
  console.log(`[validate_plan] V5.4 selection: picked ${cov.picked} · on screen ${cov.covered} · not used ${listed.size} · borrowed ${(cov.borrowed || []).length} · distinct used ${usedPicked}`);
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
