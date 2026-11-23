#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
AI 导演自动配菜与三层时间模型排线引擎 (pipeline/auto_match.py)
核心原则：
1. 读取 menu/director-index.json + 当期 timeline_grid.json + assets_inventory.json + 可选 selection.json/.txt；
2. 遵循三层时间模型：入场锚定语音段落起点、动效本体 native_frames 一帧不改、差值由落定 Hold 呼吸吸收；
3. 遵循审美与防抖铁律：全片 peak 冲击镜头 <= 3 处且间隔 >= 25s；相邻不重样；高光手法全片去重轮换；
4. 自动将当期 clips/ 中的图片与视频按关键词/顺位分配给每个镜头段，输出 episode_plan.json 与 match_report.md。
"""

import argparse
import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from prepare_episode import prepare_episode, scan_episode_assets

ROOT_DIR = Path(__file__).resolve().parent.parent
DIRECTOR_INDEX_PATH = ROOT_DIR / "menu" / "director-index.json"


def load_user_selection(episode_dir: Path, pick_file: Optional[Path] = None) -> List[Dict[str, str]]:
    candidates: List[Path] = []
    if pick_file and pick_file.is_file():
        candidates.append(pick_file)
    for name in ("selection.json", "selection.txt"):
        p = episode_dir / name
        if p.is_file():
            candidates.append(p)
    for p in sorted(episode_dir.glob("selection-*.json")) + sorted(episode_dir.glob("selection-*.txt")):
        candidates.append(p)

    if not candidates:
        return []

    target = candidates[0]
    raw = target.read_text(encoding="utf-8-sig")
    if target.suffix.lower() == ".txt" or not raw.lstrip().startswith("{"):
        out = []
        for line in raw.splitlines():
            s = line.strip()
            if not s or s.startswith("#") or s.startswith("//"):
                continue
            s = re.sub(r"^(?:#?\d+[.)、:\s]+)+", "", s).strip()
            parts = s.split("|", 1)
            key = parts[0].strip().split()[0] if parts[0].strip() else ""
            slot = parts[1].strip() if len(parts) > 1 else ""
            if key:
                out.append({"key": key, "slot": slot})
        return out

    data = json.loads(raw)
    return [
        {"key": x, "slot": ""} if isinstance(x, str) else {"key": x.get("key", ""), "slot": x.get("slot", "")}
        for x in data.get("shots", [])
        if (x if isinstance(x, str) else x.get("key"))
    ]


def load_clip_alignments(episode_dir: Path, inventory: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    自动解析 clips/alignment.txt 或 alignment.txt（格式：文件名 | 对应口播台词片段）。
    同时支持按完整文件名匹配，以及按前缀时序数字（01_ / 02_）跨重命名自动绑定。
    """
    candidates = [
        episode_dir / "clips" / "alignment.txt",
        episode_dir / "alignment.txt",
    ]
    target = next((p for p in candidates if p.is_file()), None)
    if not target:
        return []

    images = inventory.get("images", [])
    img_by_name = {img["name"].lower(): (idx, img["rel_path"]) for idx, img in enumerate(images)}
    img_by_seq = {
        int(img["seq_order"]): (idx, img["rel_path"])
        for idx, img in enumerate(images)
        if img.get("seq_order") is not None
    }

    out: List[Dict[str, Any]] = []
    raw = target.read_text(encoding="utf-8-sig")
    for line in raw.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "|" not in s:
            continue
        fname, quote = [x.strip() for x in s.split("|", 1)]
        hit = img_by_name.get(fname.lower())
        if not hit:
            m_seq = re.match(r"^[\[\(（]?(\d{1,3})[\]\)）]?[_\-\.\s、]+", fname)
            if m_seq:
                hit = img_by_seq.get(int(m_seq.group(1)))
        if hit and quote:
            img_idx, rel_path = hit
            clean_q = re.sub(r"[^\w\u4e00-\u9fff]+", "", quote.lower())
            out.append({
                "name": fname,
                "img_idx": img_idx,
                "rel_path": rel_path,
                "quote": quote,
                "clean_quote": clean_q,
            })
    return out


def _quote_overlap_score(clean_seg: str, clean_quote: str) -> float:
    if not clean_seg or not clean_quote:
        return 0.0
    if clean_quote in clean_seg or clean_seg in clean_quote:
        return 100.0 + min(len(clean_seg), len(clean_quote))
    # 计算 2-gram 重合字符数
    if len(clean_seg) < 2 or len(clean_quote) < 2:
        return 0.0
    seg_grams = {clean_seg[i : i + 2] for i in range(len(clean_seg) - 1)}
    quote_grams = [clean_quote[i : i + 2] for i in range(len(clean_quote) - 1)]
    hits = sum(1 for g in quote_grams if g in seg_grams)
    if hits < 2:
        return 0.0
    return (hits / max(1, len(quote_grams))) * 50.0 + hits


def assign_media_to_segment(
    seg: Dict[str, Any],
    seg_idx: int,
    total_segs: int,
    shot_meta: Dict[str, Any],
    inventory: Dict[str, Any],
    img_cursor: int,
    vid_cursor: int,
    alignments: Optional[List[Dict[str, Any]]] = None,
) -> Tuple[List[str], str, int, int]:
    """
    主辅图彻底分离分配算法：
    1. 每个口播段落先精准锁定唯一个【主图 primary_idx】（优先级：alignment.txt 原句对齐 -> 文件名中文/英文关键词命中 -> 时序单调游标）；
    2. 多图动效所需的第 2、3 张【辅图】仅从 primary_idx 相邻图片借用做背景/卡片群衬托，绝不推进主图时序游标 img_cursor，
       彻底杜绝“一个多图镜头吃掉 3 张图导致后续口播时序全部错位”的问题！
    """
    images = inventory.get("images", [])
    videos = inventory.get("videos", [])
    seg_text = seg.get("text", "")
    clean_seg = re.sub(r"[^\w\u4e00-\u9fff]+", "", seg_text.lower())

    chosen_imgs: List[str] = []
    chosen_vid = ""

    # 若有视频素材且当前镜头非纯字卡，优先按关键词或顺位分配视频
    if videos and shot_meta.get("asset") not in {"text", "ambient"} and vid_cursor < len(videos):
        chosen_vid = videos[vid_cursor]["rel_path"]
        vid_cursor += 1

    if not images:
        return chosen_imgs, chosen_vid, img_cursor, vid_cursor

    n_imgs = len(images)
    asset_type = shot_meta.get("asset", "image")
    declared_min = int(shot_meta.get("min_images") or 0)
    if declared_min > 3:
        need_count = min(declared_min, n_imgs)
    elif asset_type == "image-set":
        need_count = min(max(3, declared_min or 4), n_imgs)
    else:
        need_count = min(3, n_imgs)

    primary_idx: Optional[int] = None

    # 优先级 1：按 clips/alignment.txt 精准对齐口播原句
    if alignments:
        scored_align = []
        for al in alignments:
            sc = _quote_overlap_score(clean_seg, al["clean_quote"])
            if sc >= 8.0:
                scored_align.append((sc, int(al["img_idx"])))
        if scored_align:
            scored_align.sort(key=lambda x: x[0], reverse=True)
            primary_idx = scored_align[0][1]
            img_cursor = max(img_cursor, primary_idx + 1)

    # 优先级 2：按文件名关键词（支持本地智能体重命名后的中文核心词）匹配当前口播台词
    if primary_idx is None:
        best_kw_score = 0.0
        best_kw_idx: Optional[int] = None
        expected_idx = (seg_idx / float(max(1, total_segs - 1))) * max(0, n_imgs - 1)
        for i_img, img in enumerate(images):
            kws = img.get("keywords", [])
            hit_len = sum(len(kw) for kw in kws if len(kw) >= 2 and kw.lower() in seg_text.lower())
            if hit_len > 0:
                # 兼顾关键词命中长度与时序邻近度，防止跨首尾误匹配同名通用词
                dist_penalty = abs(i_img - expected_idx) * 0.35
                sc = hit_len * 10.0 - dist_penalty
                if sc > best_kw_score:
                    best_kw_score = sc
                    best_kw_idx = i_img
        if best_kw_idx is not None and best_kw_score >= 12.0:
            primary_idx = best_kw_idx
            img_cursor = max(img_cursor, primary_idx + 1)

    # 优先级 3：按单调时序游标分配主图（每次仅推进 1 张主图，若素材少于段落数则按时间轴比例平滑步进）
    if primary_idx is None:
        if n_imgs < total_segs:
            prop_idx = min(n_imgs - 1, int(round((seg_idx / float(max(1, total_segs - 1))) * (n_imgs - 1))))
            primary_idx = min(n_imgs - 1, max(prop_idx, min(img_cursor, prop_idx + 1)))
        else:
            primary_idx = img_cursor % n_imgs
        img_cursor = primary_idx + 1

    # 锁定第 0 张主图
    chosen_imgs.append(images[primary_idx]["rel_path"])

    # 填充辅图槽位（仅从主图相邻序号借用，不推进 img_cursor！）
    offset = 1
    while len(chosen_imgs) < need_count and offset < n_imgs * 2:
        neighbor_idx = (primary_idx + offset) % n_imgs
        cand = images[neighbor_idx]["rel_path"]
        if cand not in chosen_imgs or n_imgs < need_count:
            chosen_imgs.append(cand)
        offset += 1

    return chosen_imgs, chosen_vid, img_cursor, vid_cursor


def score_shot_for_segment(
    shot: Dict[str, Any],
    seg: Dict[str, Any],
    seg_idx: int,
    total_segs: int,
    used_counts: Dict[str, int],
    prev_key: str,
    prev_role: str,
    peak_count: int,
    last_peak_sec: float,
    total_images: int,
    in_user_pool: bool = False,
) -> float:
    key = shot["key"]
    role = shot["role"]
    energy = shot["energy_level"]
    is_impact = bool(shot.get("is_impact"))
    is_adapted = bool(shot.get("adapted"))
    tags = set(seg.get("tags", []))
    seg_dur = float(seg.get("duration_sec", 5.0))
    native_sec = float(shot.get("native_sec", 5.0))
    start_sec = float(seg.get("start_sec", 0.0))

    # 硬约束 1：相邻两镜绝不允许用同一个 key
    if key == prev_key:
        return -9999.0

    # 硬约束 2：全片冲击镜头 <= 3 且间隔 >= 25s
    if is_impact:
        if peak_count >= 3 or (start_sec - last_peak_sec < 25.0):
            return -9999.0
        if "is_climax" not in tags and "has_metric" not in tags:
            if not in_user_pool:
                return -500.0
            # 若是用户自选池里的冲击镜头，仅温和降权，确保全片仍能出场
            score = -20.0
        else:
            score = 45.0
    else:
        score = 0.0

    # 0. 全自动模式下，优先选用已完成真源码 Props 打通 (@shotcraft-adapted) 的动效
    if not in_user_pool and is_adapted:
        score += 110.0

    # 1. 位置与语义角色匹配
    if seg_idx == 0:
        if role == "opening":
            score += 120.0
        elif role == "entrance":
            score += 45.0
        else:
            score -= 40.0
    elif seg_idx == total_segs - 1:
        if role in {"typography", "emphasis", "ambient"}:
            score += 65.0
        elif role == "opening":
            score -= 80.0
    else:
        if role == "opening":
            score -= 70.0

    if "has_metric" in tags and role in {"data", "emphasis"}:
        score += 55.0
    if "is_transition" in tags or "is_comparison" in tags:
        if role == "transition":
            score += 60.0
    if "is_climax" in tags:
        if energy in {"high", "peak"} or role == "emphasis":
            score += 58.0
    else:
        # 普通叙述段偏爱中/低能量运镜、入场与界面展示
        if energy in {"low", "medium"} and role in {"camera", "entrance", "ui", "data"}:
            score += 38.0

    # 2. 三层时间模型契合度（偏好 seg_dur >= native_sec，落定 Hold 在 0.6s ~ 3.5s）
    hold_sec = seg_dur - native_sec
    if 0.4 <= hold_sec <= 3.6:
        score += 42.0 - abs(hold_sec - 1.5) * 6.0
    elif -0.6 <= hold_sec < 0.4:
        score += 18.0
    elif hold_sec > 3.6:
        score += max(0.0, 22.0 - (hold_sec - 3.6) * 5.0)
    else:
        # 段落比动效本体短太多时扣分，避免截断尾巴
        score -= abs(hold_sec) * 28.0

    # 3. 素材充裕度匹配
    if total_images >= 4 and shot.get("asset") == "image-set":
        score += 24.0
    elif total_images == 1 and shot.get("asset") == "image":
        score += 24.0
    elif total_images == 0 and shot.get("asset") in {"text", "data", "ambient", "icons"}:
        score += 30.0

    # 4. 去重与均匀轮转（确保用户自选池里的每个动效都能优先登场，然后再均匀进入第二轮）
    used_n = used_counts.get(key, 0)
    if used_n == 0:
        score += 150.0 if in_user_pool else 52.0
    else:
        score -= used_n * (95.0 if in_user_pool else 65.0)

    if role == prev_role:
        score -= 22.0

    return round(score, 3)


def auto_match_episode(
    episode_dir: Path,
    theme: str = "warm_paper",
    render_mode: str = "parameterized",
    pick_file: Optional[Path] = None,
) -> Dict[str, Any]:
    episode_dir = episode_dir.resolve()
    grid_path = episode_dir / "timeline_grid.json"
    inv_path = episode_dir / "assets_inventory.json"
    if not grid_path.is_file():
        grid_data, inventory = prepare_episode(episode_dir)
    else:
        grid_data = json.loads(grid_path.read_text(encoding="utf-8"))
        # 始终实时重新扫描 clips/，确保本地智能体二次重命名图片或更新 alignment.txt 后立即生效
        inventory = scan_episode_assets(episode_dir)
        inv_path.write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    director_index = json.loads(DIRECTOR_INDEX_PATH.read_text(encoding="utf-8"))
    shots_list: List[Dict[str, Any]] = director_index["shots"]
    shots_by_key = {s["key"]: s for s in shots_list}

    user_picks = load_user_selection(episode_dir, pick_file=pick_file)
    alignments = load_clip_alignments(episode_dir, inventory)
    segments = grid_data["segments"]
    total_segs = len(segments)
    total_images = inventory.get("image_count", 0)

    valid_picks = [p for p in user_picks if p["key"] in shots_by_key]
    pinned_by_seg_idx: Dict[int, Dict[str, str]] = {}
    user_pool_shots: List[Dict[str, Any]] = []

    if valid_picks:
        seen_keys = []
        for p in valid_picks:
            if p["key"] not in seen_keys:
                seen_keys.append(p["key"])
                user_pool_shots.append(shots_by_key[p["key"]])

        # 若用户明确在 txt 中指定了 clip_XX 槽位，或选片数 >= 总段落数，则直接按位锁定
        for p_i, p in enumerate(valid_picks):
            slot_m = re.search(r"clip_(\d+)", p.get("slot", ""), re.I)
            if slot_m:
                s_idx = int(slot_m.group(1)) - 1
                if 0 <= s_idx < total_segs:
                    pinned_by_seg_idx[s_idx] = p
        if len(valid_picks) >= total_segs and not pinned_by_seg_idx:
            for i in range(total_segs):
                pinned_by_seg_idx[i] = valid_picks[i]

    used_counts: Dict[str, int] = {}
    prev_key = ""
    prev_role = ""
    peak_count = 0
    last_peak_sec = -999.0
    img_cursor = 0
    vid_cursor = 0

    plan_segments: List[Dict[str, Any]] = []
    is_customs = any(k in episode_dir.name for k in ("报关", "1039", "9610", "外贸", "集装箱", "海运", "航运", "船司", "出口", "货代"))
    kicker_prefix = "CUSTOMS // TRADE" if is_customs else "ALPHA // QUANT"
    use_strict_user_pool = len(user_pool_shots) >= 2

    for idx, seg in enumerate(segments):
        if idx in pinned_by_seg_idx and pinned_by_seg_idx[idx]["key"] != prev_key:
            chosen_key = pinned_by_seg_idx[idx]["key"]
            chosen_shot = shots_by_key[chosen_key]
            match_reason = f"用户点菜单指定 ({pinned_by_seg_idx[idx].get('slot') or '钦点主菜'})"
        elif use_strict_user_pool:
            scored = sorted(
                user_pool_shots,
                key=lambda s: score_shot_for_segment(
                    s, seg, idx, total_segs, used_counts, prev_key, prev_role, peak_count, last_peak_sec, total_images, in_user_pool=True
                ),
                reverse=True,
            )
            chosen_shot = scored[0]
            chosen_key = chosen_shot["key"]
            match_reason = f"用户点菜单智能排片 ({chosen_shot['role']} · {chosen_shot['energy_level']})"
        else:
            scored = sorted(
                shots_list,
                key=lambda s: score_shot_for_segment(
                    s, seg, idx, total_segs, used_counts, prev_key, prev_role, peak_count, last_peak_sec, total_images, in_user_pool=False
                ),
                reverse=True,
            )
            chosen_shot = scored[0]
            chosen_key = chosen_shot["key"]
            match_reason = f"AI 自动匹配 ({chosen_shot['role']} · {chosen_shot['energy_level']} · {chosen_shot['asset']})"

        used_counts[chosen_key] = used_counts.get(chosen_key, 0) + 1
        prev_key = chosen_key
        prev_role = chosen_shot["role"]
        if chosen_shot.get("is_impact"):
            peak_count += 1
            last_peak_sec = float(seg["start_sec"])

        media_urls, video_url, img_cursor, vid_cursor = assign_media_to_segment(
            seg, idx, total_segs, chosen_shot, inventory, img_cursor, vid_cursor, alignments=alignments
        )

        # 三层时间模型帧数换算（只在最后一步将浮点秒转为 30fps 帧号）
        start_sec = float(seg["start_sec"])
        end_sec = float(seg["end_sec"])
        dur_sec = round(end_sec - start_sec, 3)
        start_frame = int(round(start_sec * 30))
        end_frame = int(round(end_sec * 30))
        total_frames = max(45, end_frame - start_frame)
        native_frames = int(chosen_shot.get("native_frames") or 150)
        hold_frames = max(0, total_frames - native_frames)

        plan_segments.append({
            "clip_id": f"clip_{idx + 1:02d}",
            "order": idx + 1,
            "start_sec": start_sec,
            "end_sec": end_sec,
            "duration": dur_sec,
            "start_frame": start_frame,
            "end_frame": end_frame,
            "total_frames": total_frames,
            "native_frames": native_frames,
            "hold_frames": hold_frames,
            "shot_key": chosen_key,
            "card": chosen_shot["card"],
            "role": chosen_shot["role"],
            "energy_level": chosen_shot["energy_level"],
            "is_impact": bool(chosen_shot.get("is_impact")),
            "match_reason": match_reason,
            "text": seg["text"],
            "theme": theme,
            "render_mode": render_mode,
            "props": {
                "shotKey": chosen_key,
                "durationInFrames": total_frames,
                "nativeFrames": native_frames,
                "theme": theme,
                "renderMode": render_mode,
                "anchorTitle": seg["anchor_title"],
                "subtitle": seg["subtitle"],
                "kicker": f"{kicker_prefix} // {chosen_shot['role'].upper()}",
                "bullets": seg["bullets"],
                "metricValue": seg["metric_value"],
                "metricLabel": seg["metric_label"],
                "mediaUrls": media_urls,
                "videoUrl": video_url,
                "clipIndex": idx,
            },
        })

    plan = {
        "episode": episode_dir.name,
        "fps": 30,
        "resolution": "1920x1080",
        "aspect_ratio": "16:9",
        "theme": theme,
        "render_mode": render_mode,
        "libraryRevision": director_index.get("libraryRevision", ""),
        "total_duration": grid_data["total_duration"],
        "total_frames": grid_data["total_frames"],
        "peak_impact_count": peak_count,
        "unique_shots_used": len(used_counts),
        "clips": plan_segments,
    }

    plan_path = episode_dir / "episode_plan.json"
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 生成人类可读的 Markdown 分镜确认表
    md_lines = [
        f"# 分镜自动匹配报告 · `{episode_dir.name}`",
        "",
        f"- **画幅与规格**：`1920×1080 @ 30fps (16:9)` · 主题：`{theme}` · 渲染模式：`{render_mode}`",
        f"- **总时长**：`{grid_data['total_duration']:.2f}s`（`{grid_data['total_frames']}f`） · 共 **{len(plan_segments)}** 个无缝闭合镜头段",
        f"- **动效多样性**：调用 **{len(used_counts)}** 款不同动效 · 全片峰值冲击镜头：**{peak_count} 处**（硬上限 ≤ 3）",
        "",
        "| # | 时间区间 | 时长 (本体+Hold) | 匹配动效 `shot_key` | 角色/能量 | 画面视觉锚点 | 绑定素材 | 口播原文摘要 |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for c in plan_segments:
        p = c["props"]
        media_desc = p["videoUrl"] or (", ".join(p["mediaUrls"]) if p["mediaUrls"] else "—")
        hold_s = c["hold_frames"] / 30.0
        native_s = c["native_frames"] / 30.0
        txt_short = c["text"][:26] + ("…" if len(c["text"]) > 26 else "")
        md_lines.append(
            f"| `{c['clip_id']}` | `{c['start_sec']:.1f}s–{c['end_sec']:.1f}s` | `{c['duration']:.1f}s` (`{native_s:.1f}s+{hold_s:.1f}s`) | "
            f"**`{c['shot_key']}`** | {c['role']} / {c['energy_level']} | **{p['anchorTitle']}** {p['metricValue']} | `{media_desc}` | {txt_short} |"
        )
    md_lines.append("")
    (episode_dir / "match_report.md").write_text("\n".join(md_lines), encoding="utf-8")

    print(
        f"[auto_match] 已生成 {plan_path.name} 与 match_report.md: "
        f"{len(plan_segments)} 段 · 覆盖 {len(used_counts)} 种不同动效 · 峰值冲击 {peak_count} 处"
    )
    return plan


def main() -> None:
    parser = argparse.ArgumentParser(description="根据语音网格与导演索引自动匹配动效并产出 episode_plan.json")
    parser.add_argument("--episode", required=True, help="当期工作目录，如 work/20261122_复盘")
    parser.add_argument("--theme", default="warm_paper", help="视觉主题: warm_paper / porcelain / sand / tech_dark / graphite / lime / ember / aurora")
    parser.add_argument("--mode", default="parameterized", choices=["parameterized", "raw_demo", "hybrid_overlay"], help="渲染模式")
    parser.add_argument("--pick", default=None, help="可选：指定 selection.json 或 selection.txt 点菜单路径")
    args = parser.parse_args()
    auto_match_episode(
        Path(args.episode),
        theme=args.theme,
        render_mode=args.mode,
        pick_file=Path(args.pick) if args.pick else None,
    )


if __name__ == "__main__":
    main()
