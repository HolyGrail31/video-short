#!/usr/bin/env node
// Generate menu/site/data.js from menu/shots.json.
// The page has no build step and no network dependency: data is a plain
// script file, videos are referenced by relative path.
// Upstream sources are never touched.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const root = join(dirname(__filename), "..");

export function buildSite() {
  const menu = JSON.parse(readFileSync(join(root, "menu", "shots.json"), "utf8"));
  const site = join(root, "menu", "site");

  const problems = [];
  const shots = menu.shots.map((s) => {
    const videoAbs = join(root, s.video);
    const cardAbs = join(root, s.card_md);
    const tsxAbs = s.tsx ? join(root, s.tsx) : null;
    if (!existsSync(videoAbs)) problems.push(`${s.key}: missing ${s.video}`);
    if (!existsSync(cardAbs)) problems.push(`${s.key}: missing ${s.card_md}`);
    if (!tsxAbs || !existsSync(tsxAbs)) problems.push(`${s.key}: missing ${s.tsx || "(unresolved tsx)"}`);
    return {
      key: s.key,
      source: s.source || "shotcraft",
      adapted: Boolean(s.adapted),
      card: s.card,
      role: s.role,
      category: s.category,
      asset: s.asset,
      min_images: s.min_images ?? 0,
      max_images: s.max_images ?? (s.min_images ?? 0),
      slot_contract: s.slot_contract || null,
      function: s.function || null,
      hint: s.hint || "",
      summary: s.summary || "",
      use: s.use || "",
      seconds: s.seconds,
      frames: s.frames,
      energy: s.energy || "",
      // Relative to menu/site/index.html. Works both over http:// and file://.
      video: `../../${s.video}`,
      card_md: `../../${s.card_md}`,
      tsx: `../../${s.tsx}`,
      // Repo-root relative paths for agent handoff and exports.
      repo_video: s.video,
      repo_card_md: s.card_md,
      repo_tsx: s.tsx,
      tsx_name: s.tsx ? s.tsx.split("/").pop() : "",
      imports_fixtures: Boolean(s.imports_fixtures),
      deps: (s.public_assets || []).map((a) => a.staticFile),
    };
  });

  if (problems.length) {
    console.error("build-site: refusing to write data.js");
    for (const p of problems) console.error(" - " + p);
    return { ok: false, count: shots.length, problems };
  }

  const data = {
    generatedAt: new Date().toISOString(),
    libraryRevision: menu.libraryRevision,
    libraryStats: menu.libraryStats || null,
    fps: 30,
    resolution: "1920x1080",
    count: shots.length,
    shots,
  };

  writeFileSync(join(site, "data.js"), `window.SHOT_MENU = ${JSON.stringify(data, null, 2)};\n`);
  console.log(`site: menu/site/data.js (${shots.length} shots)`);
  return { ok: true, count: shots.length, problems: [] };
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(__filename).toLowerCase()) {
  const res = buildSite();
  if (!res.ok) process.exit(1);
}
