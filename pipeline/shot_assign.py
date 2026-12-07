#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
V5.4 点菜覆盖排片 (pipeline/shot_assign.py) —— 由 semantic_pass.py 调用，0 Token、确定性。

目标（有点菜单时）：
1. 覆盖优先：点菜单里每一款动效，只要在本期任何一段"合规"（槽位密度 / 实体容量 / 标题容量 / 峰值 / 品牌安全），
   就保证至少上片一次 —— 用全局最优指派（匈牙利算法）决定"哪款放哪段"，不按点菜顺序，按位置与语义适配度；
2. 补位不出池：覆盖之后剩余的段落，只在点菜池内补位（最少使用优先、冷却期内不复用、单期次数封顶），
   池内确无合规动效时才从池外借用，并在报告里列出；
3. 上不了片的点菜给出原因（如"标题最多 4 字放不下""全期无可用低密度图"），不静默丢弃。
"""

import math
from typing import Any, Callable, Dict, List, Optional, Tuple

BIG = 10 ** 9


def hungarian(cost: List[List[float]]) -> List[int]:
    """最小费用指派（行数 ≤ 列数）。返回每行分配到的列下标。O(n²m)"""
    n = len(cost)
    if n == 0:
        return []
    m = len(cost[0])
    INF = float("inf")
    u = [0.0] * (n + 1)
    v = [0.0] * (m + 1)
    p = [0] * (m + 1)
    way = [0] * (m + 1)
    for i in range(1, n + 1):
        p[0] = i
        j0 = 0
        minv = [INF] * (m + 1)
        used = [False] * (m + 1)
        while True:
            used[j0] = True
            i0 = p[j0]
            delta = INF
            j1 = 0
            for j in range(1, m + 1):
                if not used[j]:
                    cur = cost[i0 - 1][j - 1] - u[i0] - v[j]
                    if cur < minv[j]:
                        minv[j] = cur
                        way[j] = j0
                    if minv[j] < delta:
                        delta = minv[j]
                        j1 = j
            for j in range(m + 1):
                if used[j]:
                    u[p[j]] += delta
                    v[j] -= delta
                else:
                    minv[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while True:
            j1 = way[j0]
            p[j0] = p[j1]
            j0 = j1
            if j0 == 0:
                break
    res = [-1] * n
    for j in range(1, m + 1):
        if p[j]:
            res[p[j] - 1] = j - 1
    return res


def wall_repetition_penalty(c: Dict[str, Any], s: Dict[str, Any]) -> float:
    """V9.2 软扣分（思路 A：门当户对选片，不动 validate_plan.mjs / 50+ 动效源码）。

    天生需要多张不同图才好看的"多格照片墙"动效（image_readability=='multi-decor'，
    或 max_images>=5 且 asset 为 image-set/mixed 的大容量相册类，如 Reference-Picker/
    Gallery-Journey/photo-wall/page-waterfall-wall/carousel-3d），若本段实际可用的不重复
    图片数偏少（1~3 张），按稀缺程度递减扣分，引导排片把它们自然让给图多的段落：
    C 级（全片墙纸段，见 semantic_pass.py 第 3.6 步天然拿到全片素材池）或≥4张不重复图
    的段落。只是打分项、不是硬性门禁——只影响 assign_with_coverage/pick_alternative 在
    已通过 feasible()/valid() 硬约束之后的相对排序，池内确实没有其他合规动效可换时，
    这类墙仍会被选中（软保底，不会导致"无镜可选"）。

    V9.3 修复：原先统一用 len(set(c["_media_all"])) 统计"有效图数"，但 _media_all 是密度过滤
    前的全量实体图池。对 multi-decor/icons 这类走 slot_check() light-only 过滤的动效，真正能
    进槏位的只有 c["_light_avail_count"]（semantic_pass.py 第 5 步算好的只读标志）；对非
    decor_like 但同样属于"大容量相册"的动效（如 Reference-Picker，side-card + max_images=5，
    slot_check() 走的是不受 light 过滤的通用分支），仍用全量 _media_all 计数。C/S（当
    decor_under_bay=true 时 S 已在 wallpaper_tiers 里）用 c["_is_wall_tier"] 统一豁免，
    不再只硬编码判断 tier=="C"（避免误伤 S 级阅读舱背景墙纸）。
    """
    ro = s.get("image_readability")
    asset = s.get("asset")
    mx = int(s.get("max_images") or 0)
    decor_like = ro == "multi-decor" or asset == "icons"
    is_big_wall = decor_like or (mx >= 5 and asset in ("image-set", "mixed"))
    if not is_big_wall:
        return 0.0
    if c.get("_is_wall_tier"):
        return 0.0  # C 级，或 S 级（decor_under_bay=true 时）天然可借全片/宽松素材，不受此扣分影响
    if decor_like:
        n_avail = int(c.get("_light_avail_count") or 0)
    else:
        n_avail = len(set(c.get("_media_all") or []))
    if n_avail <= 0 or n_avail >= 4:
        return 0.0  # 0 张是素材缺口的另一个问题（不归这里管）；>=4 张已经够铺满，不扣分
    return -18.0 * (4 - n_avail)


def fit_score(c: Dict[str, Any], s: Dict[str, Any], i: int, n: int) -> float:
    """动效 s 放在第 i 段 c 的位置 / 语义适配度（越高越好，确定性）"""
    sc = 0.0
    role = s.get("role")
    ro = s.get("image_readability")
    tier = c.get("tier", "B")
    energy = s.get("energy_level")
    if i == 0:
        sc += 60 if role == "opening" else 25 if role == "entrance" else 0
    elif i == n - 1:
        sc += 30 if role in ("typography", "emphasis", "ambient") else -60 if role == "opening" else 0
    elif role == "opening":
        sc -= 30 if i > 2 else 0
    if tier == "S":
        sc += 25 if ro in ("hero-clear", "side-card") else 10
    elif tier in ("A", "B"):
        sc += 15 if ro == "hero-clear" else 0
        sc += 10 if energy in ("low", "medium") else 0
    elif tier == "C":
        sc += 20 if energy == "high" else 0
        sc += 12 if ro == "multi-decor" else 0
    seg = float(c.get("duration", 5.0))
    ns = float(s.get("native_sec", 5.0))
    sc += 25 if ns <= seg + 0.3 else -12.0 * (ns - seg)
    ne = int(c.get("_n_ent") or 0)
    if ne >= 2 and int(s.get("max_images") or 0) >= ne:
        sc += 25
    if ne == 1 and ro in ("hero-clear", "side-card"):
        sc += 10
    if c.get("_gap"):
        sc += 20 if (s.get("asset") in ("text", "unspecified", "ambient") or ro == "text-only") else -15
    sc += wall_repetition_penalty(c, s)
    if s.get("key") == c.get("_orig_key"):
        sc += 15
    if s.get("is_impact") and c.get("_has_metric"):
        sc += 15
    return sc


def _reduce_adjacent_collisions(
    clips: List[Dict[str, Any]],
    director: Dict[str, Dict[str, Any]],
    assign: Dict[int, str],
    style_of: Dict[str, str],
    cooldown: int,
    feasible: Callable[[Dict[str, Any], Dict[str, Any]], Tuple[bool, str]],
    window: int = 4,
) -> List[str]:
    """V9.4 铁律2：相邻防连撞（局部交换后处理）。

    全局匈牙利指派（上面的覆盖步骤）与补位循环都只看单段 fit_score，看不到相邻段，
    可能连续撞脸（同一运镜方向 style 或同一 role 的动效背靠背出现，见 1207_复盘
    真实数据 clip_06→07→08 连续三段同 role）。必须等覆盖 + 补位全部结束、assign
    已经是最终形态后才做这一步纯局部交换——只交换两个已分配 key 的位置，不新增/
    减少任何 key 的使用次数，不影响点菜覆盖率统计。

    三条保护：
      1) 不换 is_impact/peak 动效，也不换首段(i=0)/尾段(i=n-1)；
      2) 交换后必须让 (i-1,i)/(i,i+1)/(j-1,j)/(j,j+1) 四条邻接边的总撞脸数严格下降
         （防止拆东墙补西墙）；
      3) 交换后必须仍通过 feasible() 硬约束，且不违反各自 key 的冷却间距。
    一段的 outStyle 恒等于下段的 inStyle，所以"撞脸"只需比较 style_of(key) 是否相同
    （或 role 是否相同），不需要分别比较 in/outStyle。
    """
    n = len(clips)

    def collide(a: int, b: int) -> bool:
        ka, kb = assign.get(a), assign.get(b)
        if not ka or not kb:
            return False
        if style_of.get(ka, "focus") == style_of.get(kb, "focus"):
            return True
        return director.get(ka, {}).get("role") == director.get(kb, {}).get("role")

    def edges_around(idx: int) -> List[Tuple[int, int]]:
        es = []
        if idx - 1 >= 0:
            es.append((idx - 1, idx))
        if idx + 1 < n:
            es.append((idx, idx + 1))
        return es

    def cooldown_ok(idx: int, key: str) -> bool:
        return all(abs(p - idx) >= cooldown for p, k in assign.items() if k == key and p != idx)

    swap_log: List[str] = []
    for i in range(1, n - 1):
        if i not in assign:
            continue
        ki = assign[i]
        si = director.get(ki, {})
        if si.get("is_impact") or si.get("energy_level") == "peak":
            continue
        if not any(collide(a, b) for a, b in edges_around(i)):
            continue
        for j in range(max(1, i - window), min(n - 1, i + window + 1)):
            if j == i or j not in assign:
                continue
            kj = assign[j]
            sj = director.get(kj, {})
            if sj.get("is_impact") or sj.get("energy_level") == "peak":
                continue
            affected = list(dict.fromkeys(edges_around(i) + edges_around(j)))
            before = sum(1 for a, b in affected if collide(a, b))
            assign[i], assign[j] = kj, ki  # 试换
            ok_i, _ = feasible(director.get(kj, {"key": kj}), clips[i])
            ok_j, _ = feasible(director.get(ki, {"key": ki}), clips[j])
            cd_ok = cooldown_ok(i, kj) and cooldown_ok(j, ki)
            after = sum(1 for a, b in affected if collide(a, b))
            if ok_i and ok_j and cd_ok and after < before:
                swap_log.append(
                    f"{clips[i].get('clip_id')}\u21c6{clips[j].get('clip_id')}: "
                    f"{ki}\u21c6{kj}\uff08\u76f8\u90bb\u9632\u8fde\u649e\u5c40\u90e8\u4ea4\u6362\uff0c\u649e\u8138 {before}\u2192{after}\uff09"
                )
                break
            assign[i], assign[j] = ki, kj  # \u8fd8\u539f
    return swap_log


def assign_with_coverage(
    clips: List[Dict[str, Any]],
    director: Dict[str, Dict[str, Any]],
    picks: List[str],
    feasible: Callable[[Dict[str, Any], Dict[str, Any]], Tuple[bool, str]],
    cooldown: int = 4,
    max_uses: int = 2,
    peak_max: int = 3,
    peak_gap_sec: float = 25.0,
    style_of: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """返回 {assign: {clip_idx: key}, covered: [...], uncovered: [{key, reason}], borrowed: [{clip, key}], log: [...]}"""
    n = len(clips)
    log: List[str] = []
    picks = [k for k in dict.fromkeys(picks) if k in director]
    feas: Dict[Tuple[int, int], bool] = {}
    why: Dict[str, Dict[str, int]] = {}
    score: Dict[Tuple[int, int], float] = {}
    for r, k in enumerate(picks):
        s = director[k]
        for i, c in enumerate(clips):
            ok, reason = feasible(s, c)
            feas[(r, i)] = ok
            if ok:
                score[(r, i)] = fit_score(c, s, i, n)
            else:
                why.setdefault(k, {})
                why[k][reason] = why[k].get(reason, 0) + 1

    # 1. 覆盖：全局最优指派（每款点菜至多占一段；峰值镜数量 / 间距不满足时剔除冲突配对重算）
    banned: set = set()
    assign: Dict[int, str] = {}
    for _round in range(12):
        rows = [r for r in range(len(picks)) if any(feas[(r, i)] and (r, i) not in banned for i in range(n))]
        if not rows:
            break
        if len(rows) <= n:
            cost = [[(-score[(r, i)] if feas[(r, i)] and (r, i) not in banned else BIG) for i in range(n)] for r in rows]
            col = hungarian(cost)
            pairs = [(rows[a], col[a]) for a in range(len(rows)) if col[a] >= 0 and cost[a][col[a]] < BIG]
        else:
            cost = [[(-score[(r, i)] if feas[(r, i)] and (r, i) not in banned else BIG) for r in rows] for i in range(n)]
            row = hungarian(cost)
            pairs = [(rows[row[i]], i) for i in range(n) if row[i] >= 0 and cost[i][row[i]] < BIG]
        peaks = sorted(
            [(float(clips[i]["start_sec"]), r, i) for r, i in pairs if director[picks[r]].get("is_impact") or director[picks[r]].get("energy_level") == "peak"]
        )
        conflict = None
        kept: List[Tuple[float, int, int]] = []
        for t, r, i in peaks:
            if len(kept) >= peak_max or (kept and t - kept[-1][0] < peak_gap_sec):
                conflict = (r, i)
                break
            kept.append((t, r, i))
        if conflict:
            banned.add(conflict)
            continue
        assign = {i: picks[r] for r, i in pairs}
        break

    covered = sorted(set(assign.values()))
    uncovered = []
    for k in picks:
        if k in covered:
            continue
        if k in why and not any(feas[(picks.index(k), i)] for i in range(n)):
            top = sorted(why[k].items(), key=lambda x: -x[1])[0][0]
            uncovered.append({"key": k, "reason": f"全期 {n} 段均不合规（主因：{top}）"})
        else:
            r_ = picks.index(k)
            nf = sum(1 for i in range(n) if feas[(r_, i)])
            uncovered.append({"key": k, "reason": f"仅 {nf} 段合规，这些段落已按适配度分给其他点菜（点菜 {len(picks)} 款 / 本期 {n} 段）"})

    # 2. 补位：时间顺序填剩余段落，只在点菜池内补；冷却 / 次数 / 相邻不重样
    uses: Dict[str, int] = {}
    for k in assign.values():
        uses[k] = uses.get(k, 0) + 1
    peak_times = [float(clips[i]["start_sec"]) for i, k in assign.items() if director[k].get("is_impact") or director[k].get("energy_level") == "peak"]

    def dist_ok(i: int, k: str, cd: int) -> bool:
        for j, kk in assign.items():
            if kk == k and j != i and abs(j - i) < cd:
                return False
        return True

    borrowed = []

    def borrow(i: int, c: Dict[str, Any]) -> Optional[str]:
        cand: Optional[Tuple[float, str]] = None
        for k, s in director.items():
            if k in picks or s.get("is_impact") or s.get("energy_level") == "peak":
                continue
            ok, _ = feasible(s, c)
            if not ok or not dist_ok(i, k, cooldown) or uses.get(k, 0) >= max_uses:
                continue
            v = fit_score(c, s, i, n) - 45.0 * uses.get(k, 0)
            if cand is None or v > cand[0] or (v == cand[0] and k < cand[1]):
                cand = (v, k)
        return cand[1] if cand else None

    for i in range(n):
        if i in assign:
            continue
        c = clips[i]
        best: Optional[Tuple[float, str]] = None
        # 补位阶梯：严格遵守 validate_plan.mjs --strict 的硬性冷却/次数上限（cooldown、max_uses 本身），
        # 绝不越界——V5.4 早期版本的最后一档曾放宽到 (2, max_uses+2)，这会让补位阶梯自己产出一份
        # 必定被门禁拒绝的 episode_plan.json（2026-11-29 用 1122 集装箱真实点菜单复现时发现）。
        # 池内选项在严格限额下用尽时，直接进入池外借用；借用也用尽时保留该段原有镜头（不写入 assign，
        # 不触碰 apply_shot），而不是被迫选一个违规动效。
        ladder = ((cooldown, max_uses), ("borrow", 0))
        for cd, mu in ladder:
            if cd == "borrow":
                kb = borrow(i, c)
                if kb:
                    best = (0.0, kb)
                    borrowed.append({"clip": c.get("clip_id"), "key": kb})
                    log.append(f"{c.get('clip_id')}: 点菜池内合规动效已用满 → 池外借用 {kb}（避免同款第 4 次出现）")
                    break
                continue
            for r, k in enumerate(picks):
                s = director[k]
                if not feas[(r, i)]:
                    continue
                if s.get("is_impact") or s.get("energy_level") == "peak":
                    continue  # 补位不新增峰值镜
                if uses.get(k, 0) >= mu or not dist_ok(i, k, cd):
                    continue
                v = score[(r, i)] - 45.0 * uses.get(k, 0)
                if best is None or v > best[0] or (v == best[0] and k < best[1]):
                    best = (v, k)
            if best:
                if cd != cooldown:
                    log.append(f"{c.get('clip_id')}: 点菜池补位放宽冷却为 {cd} 段 / 上限 {mu} 次")
                break
        if best:
            assign[i] = best[1]
            uses[best[1]] = uses.get(best[1], 0) + 1
        else:
            log.append(f"ERROR {c.get('clip_id')}: 池内外均无合规动效，保留原镜头")
    _ = peak_times
    # V9.4 铁律2：补位循环（上面的第 2 步）全部结束、assign 是最终形态后，才做相邻防连撞
    # 局部交换——必须晚于覆盖与补位两步，否则补位阶段新填的段落仍会撞脸（见上一轮方案的
    # 时机纠偏）。style_of 为空（旧调用方未传参）时直接跳过，不改变任何既有行为。
    if style_of:
        swap_log = _reduce_adjacent_collisions(clips, director, assign, style_of, cooldown, feasible)
        log.extend(swap_log)
        uses.clear()
        for k in assign.values():
            uses[k] = uses.get(k, 0) + 1
    return {"assign": assign, "covered": covered, "uncovered": uncovered, "borrowed": borrowed, "log": log, "uses": uses}
