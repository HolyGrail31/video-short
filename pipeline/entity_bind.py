#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
V5.2 实体级图文绑定 (pipeline/entity_bind.py) —— 由 semantic_pass.py 调用，0 Token、确定性。

解决"说到哪个品牌 / 股票，画面就出哪张图"：
1. 实体目录 catalog：
   - 叙事稿 narrative.json 每段 `entities` 声明（权威，declared=True，门禁按它报错）；
   - 题材开启 auto_infer（如 customs）时，从 clips/ 文件名自动归并（"地中海航运Logo" + "地中海航运货轮实拍" → 地中海航运）。
2. 实体出现时刻：在 timeline_grid 字幕（已用口播稿校正同音字）上建逐字时间轴，按别名定位每次被说出的时间。
3. 切段修补：品牌名被段落边界劈开（"蓝箱高 | 丽海运"），或下一段以"是…"开头接上一段主语（"佛罗伦排第三 | 是中远旗下…"），
   把那一行字幕挪回上一段（总时长 100% 闭合不变）。
4. 每段绑定：严格级别（默认 S/A/B）只允许出现【本段点名】的实体图，禁止预告 / 借相邻品牌图；
   本段无实体时按题材策略：customs → 不放品牌图（降级文字 / 列表类动效，报告列"素材缺口"）；
   stock / quant → 未标注实体的图照旧可用（不影响 A 股信息图）。C 级氛围段不受限（墙纸豁免）。
"""

import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

IMG_EXT = (".png", ".jpg", ".jpeg", ".webp")


def norm(s: str) -> str:
    """匹配用归一化：去空白与标点，拉丁字母转大写"""
    return re.sub(r"[\s，。！？；：、,.!?;:“”\"'（）()【】\[\]《》<>|/\\\-—_·]+", "", s or "").upper()


def char_timeline(subs: List[Dict[str, Any]]) -> Tuple[str, List[float]]:
    """把字幕展开为逐字时间轴：返回（归一化全文, 每个字符的时间秒）"""
    text, times = [], []
    last = -1.0
    for s in subs:
        t = norm(s.get("text", ""))
        if not t:
            continue
        s0, s1 = float(s.get("start", 0)), float(s.get("end", 0))
        n = len(t)
        for k, ch in enumerate(t):
            # 时间单调递增：上游字幕偶有重叠 / 压缩（如 0.22s 一行），保证"先说的先出场"
            tt = max(s0 + (k + 0.5) / n * max(0.0, s1 - s0), last + 0.001)
            text.append(ch)
            times.append(tt)
            last = tt
    return "".join(text), times


def _core(stem: str, generic: List[str]) -> str:
    c = re.sub(r"^\d+[\s_\-.]*", "", stem)
    c = re.sub(r"[（(].*?[）)]", "", c)
    for w in sorted(generic, key=len, reverse=True):
        c = c.replace(w, "")
    return norm(c)


def _aliases(core: str, suffixes: List[str]) -> List[str]:
    out = [core] if len(core) >= 2 else []
    for suf in sorted(suffixes, key=len, reverse=True):
        if core.endswith(suf) and len(core) - len(suf) >= 2:
            out.append(core[: -len(suf)])
    return list(dict.fromkeys(out))


def list_clip_images(episode_dir: Path) -> List[str]:
    d = episode_dir / "clips"
    if not d.is_dir():
        return []
    files = [f for f in d.iterdir() if f.is_file() and f.suffix.lower() in IMG_EXT]

    def key(f: Path):
        m = re.match(r"^(\d+)", f.name)
        return (int(m.group(1)) if m else 10 ** 6, f.name)

    return [f"clips/{f.name}" for f in sorted(files, key=key)]


def infer_catalog(images: List[str], cfg: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    """文件名 → 实体目录（共享别名的图片归并为同一实体）"""
    generic = list(cfg.get("generic_words", []))
    suffixes = list(cfg.get("strip_suffixes", []))
    items = []
    for rel in images:
        core = _core(Path(rel).stem, generic)
        if len(core) < 2:
            continue
        items.append((rel, core, set(_aliases(core, suffixes))))
    parent = list(range(len(items)))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if items[i][2] & items[j][2]:
                parent[find(i)] = find(j)
    groups: Dict[int, List[int]] = {}
    for i in range(len(items)):
        groups.setdefault(find(i), []).append(i)
    cat: Dict[str, Dict[str, Any]] = {}
    for idxs in groups.values():
        cores = [items[i][1] for i in idxs]
        name = max(cores, key=lambda x: (len(x), x))
        aliases = sorted({a for i in idxs for a in items[i][2]}, key=len, reverse=True)
        cat[name] = {"images": [items[i][0] for i in idxs], "aliases": aliases, "source": "auto", "declared": False}
    return cat


def merge_declared(cat: Dict[str, Dict[str, Any]], units: Dict[int, Dict[str, Any]], images: List[str],
                   episode_dir: Path, log: List[str]) -> Dict[int, List[str]]:
    """合并叙事稿 entities 声明；返回 {clip_idx: [声明的实体名]}（该段权威实体清单）"""
    declared_by_clip: Dict[int, List[str]] = {}
    for idx, u in units.items():
        ents = u.get("entities")
        if not isinstance(ents, list):
            continue
        names: List[str] = []
        for e in ents:
            if isinstance(e, str):
                e = {"name": e}
            if not isinstance(e, dict) or not str(e.get("name") or "").strip():
                continue
            raw = str(e["name"]).strip()
            key = norm(raw)
            al = [norm(a) for a in ([raw] + list(e.get("alias") or e.get("aliases") or [])) if norm(a)]
            hit = next((n for n, v in cat.items() if n == key or key in v["aliases"] or set(al) & set(v["aliases"])), None)
            imgs = []
            for im in e.get("images") or []:
                rel = im if str(im).startswith("clips/") else f"clips/{im}"
                if (episode_dir / rel).is_file():
                    imgs.append(rel)
                else:
                    log.append(f"WARN 叙事稿实体 {raw} 的图片不存在：{rel}")
            if hit is None:
                hit = key
                cat[hit] = {"images": [], "aliases": [], "source": "declared", "declared": True}
            v = cat[hit]
            v["declared"] = True
            v["display"] = raw
            v["aliases"] = sorted(set(v["aliases"]) | set(al), key=len, reverse=True)
            if imgs:
                v["images"] = list(dict.fromkeys(imgs + [x for x in v["images"] if x not in imgs]))
            names.append(hit)
        if names:
            declared_by_clip[idx] = list(dict.fromkeys(names))
    return declared_by_clip


def find_mentions(cat: Dict[str, Dict[str, Any]], text: str, times: List[float], cfg: Dict[str, Any]) -> List[Dict[str, Any]]:
    """在归一化全文中定位所有实体提及（同一位置取最长别名，"X旗下"类从属提及忽略）"""
    ignore_after = [norm(x) for x in cfg.get("ignore_after", [])]
    stop_words = [norm(x) for x in cfg.get("alias_stop_words", []) if norm(x)]
    pairs = sorted(((a, n) for n, v in cat.items() for a in v["aliases"] if len(a) >= 2), key=lambda x: -len(x[0]))
    taken = [False] * len(text)
    out: List[Dict[str, Any]] = []
    for alias, name in pairs:
        start = text.find(alias)
        while start >= 0:
            end = start + len(alias)
            # 命中落在停用词内部（如「太平」∈「跨太平洋」）不算提及
            blocked = any(
                text.startswith(w, p0)
                for w in stop_words if len(w) > len(alias)
                for p0 in range(max(0, end - len(w)), start + 1)
            )
            if not any(taken[start:end]) and not blocked:
                tail = text[end:end + 4]
                if not any(tail.startswith(x) for x in ignore_after if x):
                    for k in range(start, end):
                        taken[k] = True
                    out.append({"name": name, "i0": start, "i1": end, "t0": times[start], "t1": times[end - 1], "alias": alias})
            start = text.find(alias, start + 1)
    return sorted(out, key=lambda m: m["t0"])


def _recompute(c: Dict[str, Any], fps: int, start_frame: int, end_sec: float, end_frame: int) -> None:
    c["start_frame"] = start_frame
    c["end_sec"] = round(end_sec, 3)
    c["end_frame"] = end_frame
    c["duration"] = round(float(c["end_sec"]) - float(c["start_sec"]), 3)
    c["total_frames"] = max(1, end_frame - start_frame)
    c["hold_frames"] = max(0, c["total_frames"] - int(c.get("native_frames", 150)))
    c.setdefault("props", {})["durationInFrames"] = c["total_frames"]


def _clip_text(subs: List[Dict[str, Any]], st: float, ed: float) -> str:
    return " ".join(s.get("text", "") for s in subs if st <= (float(s["start"]) + float(s["end"])) / 2 < ed).strip()


def repair_boundaries(clips: List[Dict[str, Any]], subs: List[Dict[str, Any]], mentions: List[Dict[str, Any]],
                      cfg: Dict[str, Any], fps: int, log: List[str]) -> int:
    """把劈开实体名 / 主语的那一行字幕挪回上一段；保持全片无缝闭合。返回修补处数"""
    if not subs or len(clips) < 2:
        return 0
    lead_words = [x for x in cfg.get("dangling_lead_words", []) if x]
    min_left = float(cfg.get("min_clip_sec_after_repair", 2.2))
    fixed = 0
    for i in range(len(clips) - 1):
        a, b = clips[i], clips[i + 1]
        bt = float(b["start_sec"])
        reason = ""
        for m in mentions:
            if m["t0"] < bt <= m["t1"] + 1e-6:
                reason = f"实体名「{m['alias']}」被劈开"
                break
        first = next((s for s in subs if float(s["start"]) >= bt - 0.05), None)
        lastA = next((s for s in reversed(subs) if float(s["end"]) <= bt + 0.05), None)
        if not reason and first is not None and lastA is not None and not lastA.get("ends_sentence", True):
            if any(first.get("text", "").startswith(w) for w in lead_words):
                reason = f"下一段以「{first['text'][:4]}…」开头，主语留在上一段"
        if not reason or first is None:
            continue
        new_t = float(first["end"])
        nxt = next((s for s in subs if float(s["start"]) >= new_t - 0.05), None)
        if nxt is not None:
            new_t = float(nxt["start"])
        if float(b["end_sec"]) - new_t < min_left:
            log.append(f"WARN 切段修补跳过 {a.get('clip_id')}|{b.get('clip_id')}：{reason}，但下一段会短于 {min_left}s")
            continue
        new_f = int(round(new_t * fps))
        old = bt
        _recompute(a, fps, int(a["start_frame"]), new_t, new_f)
        b["start_sec"] = round(new_t, 3)
        _recompute(b, fps, new_f, float(b["end_sec"]), int(b["end_frame"]))
        a["text"] = _clip_text(subs, float(a["start_sec"]), float(a["end_sec"])) or a.get("text", "")
        b["text"] = _clip_text(subs, float(b["start_sec"]), float(b["end_sec"])) or b.get("text", "")
        log.append(f"切段修补 {a.get('clip_id')}|{b.get('clip_id')}：{reason}，边界 {old:.2f}s → {new_t:.2f}s")
        fixed += 1
    return fixed


def order_images(imgs: List[str], prefer: str = "photo") -> List[str]:
    """实体内图片排序：prefer=photo 实拍在前（底层动效用），prefer=logo 标志在前（点名卡左右成对用）"""
    def is_logo(x: str) -> bool:
        return bool(re.search(r"logo|标志|徽标", Path(x).stem, re.I))

    if prefer == "logo":
        return sorted(imgs, key=lambda x: (0 if is_logo(x) else 1, imgs.index(x)))
    return sorted(imgs, key=lambda x: (1 if is_logo(x) else 0, imgs.index(x)))


def bind_clip(c: Dict[str, Any], cat: Dict[str, Dict[str, Any]], mentions: List[Dict[str, Any]],
              declared: Optional[List[str]], fps: int, seg_images: Optional[Dict[str, List[str]]] = None) -> Dict[str, Any]:
    """计算一段的实体出场：返回 {ents: [{name,f,declared,images}], pool: [按出场轮转排序的实体图]}"""
    st, ed = float(c["start_sec"]), float(c["end_sec"])
    seen: Dict[str, Dict[str, Any]] = {}
    for m in mentions:
        if st <= m["t0"] < ed and m["name"] not in seen:
            if declared is not None and m["name"] not in declared:
                continue
            seen[m["name"]] = {"name": m["name"], "f": max(0, int(round((m["t0"] - st) * fps))), "via": m["alias"]}
    if declared:
        for k, n in enumerate(declared):
            if n not in seen:
                seen[n] = {"name": n, "f": 6 + 12 * k, "via": "declared"}
    ents = sorted(seen.values(), key=lambda e: e["f"])
    for e in ents:
        v = cat.get(e["name"], {})
        e["declared"] = bool(v.get("declared"))
        # V9.3 修复：本段 narrative.json 若对该实体显式声明了非空 images，本段局部 e["images"]
        # 优先锁死为本段声明图，不污染全局 cat[name]["images"]（那份全集池仍保留给其它段用）。
        # 没写 images 时无缝回退到全集池，与改动前行为完全一致（customs auto_infer 场景）。
        seg_imgs = (seg_images or {}).get(e["name"])
        e["images"] = list(seg_imgs) if seg_imgs else [x for x in v.get("images", [])]
        e["display"] = v.get("display") or e["name"]
    pool: List[str] = []
    lists = [order_images(e["images"], "photo") for e in ents]
    depth = max([len(x) for x in lists] or [0])
    for r in range(depth):
        for lst in lists:
            if r < len(lst) and lst[r] not in pool:
                pool.append(lst[r])
    return {"ents": ents, "pool": pool}
