#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
确定性预处理引擎 (pipeline/prepare_episode.py)
0 Token 消耗、0 幻觉：
1. 读取 work/<episode>/ 下的 script.txt (口播稿原件)、.srt (语音节奏时间轴)、音频与 clips/ 素材；
2. 【核心升级：script.txt × .srt 逐字时间轴双向对齐 & 跨行断词缝合 & 零逗号干净字幕】：
   - 将 .srt 展开为毫秒级逐字时间轴 (char_timeline)，把因第三方切片断开的跨行词（如“下/跌”、“估/值”）无缝缝合；
   - 若提供独立 script.txt，用 difflib.SequenceMatcher 将原稿正字与自然分句映射到 .srt 逐字时间轴上（修正同音错字）；
   - 按自然标点分句（半句话或整句话），彻底剥离上屏字幕中的逗号、句号等标点（保留 1.31 等数字小数点）；
3. 将完整语义句按【句末停顿 + 4.6s~8.4s 黄金动效窗口】聚合为无缝闭合的镜头段 timeline_grid.json；
4. 自动提炼 2~6 字视觉主锚点词、副标题、短词要点与核心量化数字。
"""

import argparse
import difflib
import json
import re
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent

METRIC_REGEX = re.compile(
    r"(\d+(?:\.\d+)?\s*(?:多|余|近)?\s*(?:[%％万亿千百倍元块美金刀]|个点|纳米|家|支|只|板|票|天|小时|分钟))"
)

CLIMAX_KEYWORDS = (
    "彻底摊牌", "核雷", "暴涨", "跌停", "冰点", "狂扫", "撕裂", "记住", "核心",
    "最关键", "致命", "真相", "底牌", "反转", "严查", "死穴", "一招", "引爆", "重磅"
)

COMPARISON_KEYWORDS = (
    "比昨天", "对比", "反之", "一边是", "另一边", "区别", "传统", "旧路", "还是", "VS", "vs", "天差地别"
)

TRANSITION_KEYWORDS = (
    "再看", "接下来", "第二", "第三", "第四", "此外", "更关键的是", "但尾盘", "与此同时", "反观", "换句话说", "那么问题来了"
)

PUNCT_SPLIT_RE = re.compile(r"[，。！？；：、,!\?;:\r\n]+")
CLAUSE_CONJ_RE = re.compile(r"(但是|但|而且|同时|其中|比如|尤其是|直接|导致|结果|甚至|哪怕|只要|如果|因为|所以|比昨天)")


def read_text_auto_encoding(file_path: Path) -> str:
    for enc in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return file_path.read_text(encoding=enc)
        except Exception:
            continue
    return file_path.read_text(encoding="utf-8", errors="ignore")


def get_audio_duration(audio_path: Optional[Path]) -> Optional[float]:
    if not audio_path or not audio_path.is_file():
        return None
    if audio_path.suffix.lower() == ".wav":
        try:
            with wave.open(str(audio_path), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                if rate > 0:
                    return round(frames / float(rate), 3)
        except Exception:
            pass
    try:
        import av
        with av.open(str(audio_path)) as container:
            if container.duration:
                return round(float(container.duration) / 1_000_000.0, 3)
            for stream in container.streams.audio:
                if stream.duration and stream.time_base:
                    return round(float(stream.duration * stream.time_base), 3)
    except Exception:
        pass
    return None


def parse_srt_timestamp(ts: str) -> float:
    ts = ts.strip().replace(",", ".")
    parts = ts.split(":")
    if len(parts) != 3:
        return 0.0
    h, m, s = int(parts[0]), int(parts[1]), float(parts[2])
    return round(h * 3600 + m * 60 + s, 3)


def parse_srt_file(srt_path: Path) -> List[Dict[str, Any]]:
    content = read_text_auto_encoding(srt_path)
    blocks = re.split(r"\r?\n\s*\r?\n", content.strip())
    entries: List[Dict[str, Any]] = []
    time_pat = re.compile(r"(\d{2}:\d{2}:\d{2}[,\.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,\.]\d{3})")

    for block in blocks:
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if len(lines) < 2:
            continue
        time_line_idx = -1
        m = None
        for idx, ln in enumerate(lines):
            m = time_pat.search(ln)
            if m:
                time_line_idx = idx
                break
        if time_line_idx < 0 or not m:
            continue
        start_sec = parse_srt_timestamp(m.group(1))
        end_sec = max(start_sec + 0.2, parse_srt_timestamp(m.group(2)))
        text = " ".join(lines[time_line_idx + 1:]).strip()
        if not text:
            continue
        entries.append({
            "index": len(entries) + 1,
            "start": start_sec,
            "end": end_sec,
            "duration": round(end_sec - start_sec, 3),
            "text": text,
        })
    return entries


def strip_display_punctuation(text: str) -> str:
    """
    剥离字幕上屏时的逗号、句号、顿号、分号、冒号、感叹号、问号等标点，
    但严格保护数字中间的小数点（如 1.31、1.83）以及百分比 %、加减号。
    """
    if not text:
        return ""
    # 保护小数点：先把 数字.数字 暂存
    protected = re.sub(r"(\d)\.(\d)", r"\1__DOT__\2", text)
    # 移除所有中英文句读标点
    cleaned = re.sub(r"[，。！？；：、,!\?;:“”‘’\"'（）()【】\[\]—…·\s]+", "", protected)
    cleaned = cleaned.replace("__DOT__", ".").strip()
    return cleaned


def split_clause_at_semantic_boundary(clause: str, max_chars: int = 16) -> List[str]:
    """
    当单个无标点半句超过 max_chars 时，优先在连词/介词边界（但/而且/比昨天/导致等）温和二分，
    绝不在双字词中间硬劈（彻底杜绝“下 / 跌”、“估 / 值”跨行断裂）。
    """
    clean = strip_display_punctuation(clause)
    if len(clean) <= max_chars:
        return [clean] if clean else []

    # 尝试在中间区域 [4, len-4] 寻找连词、或【汉字与数字新词组交界处（如“压制估值 | 14纳米”）】
    best_split = -1
    mid = len(clean) // 2
    for m in CLAUSE_CONJ_RE.finditer(clean):
        pos = m.start()
        if 4 <= pos <= len(clean) - 4:
            if best_split < 0 or abs(pos - mid) < abs(best_split - mid):
                best_split = pos

    if best_split < 0:
        for m in re.finditer(r"(?<![0-9\.])(?=[0-9]{1,4}(?:纳米|万亿|亿|万|个点|%))", clean):
            pos = m.start()
            if 4 <= pos <= len(clean) - 4:
                if best_split < 0 or abs(pos - mid) < abs(best_split - mid):
                    best_split = pos

    if best_split < 0:
        # 避开数字+量词内部：不拆在数字或紧跟的量词中间
        candidate = mid
        while candidate > 4 and re.match(r"[0-9a-zA-Z\.%％万亿百千纳米个点家支只票板]", clean[candidate]):
            candidate -= 1
        best_split = candidate if 4 <= candidate <= len(clean) - 4 else mid

    left = clean[:best_split].strip()
    right = clean[best_split:].strip()
    out: List[str] = []
    for part in (left, right):
        if len(part) > max_chars + 2:
            out.extend(split_clause_at_semantic_boundary(part, max_chars=max_chars))
        elif part:
            out.append(part)
    return out


def build_srt_char_timeline(srt_entries: List[Dict[str, Any]]) -> Tuple[str, List[Tuple[float, float, bool]]]:
    """
    将 SRT 所有行展开为连续的字符级时间轴：
    返回 (full_raw_text, char_times)
    其中 char_times[i] = (char_start_sec, char_end_sec, is_pause_after)
    当相邻两条 SRT 之间存在明显静音间隔 (>= 0.16s) 时，上一条末尾字符标记 is_pause_after=True，
    而在无静音间隔、纯粹被第三方软件硬切开的行尾（如“下”和“跌”、“估”和“值”），无缝拼接！
    """
    chars: List[str] = []
    times: List[Tuple[float, float, bool]] = []

    for idx, entry in enumerate(srt_entries):
        raw_txt = entry["text"].strip()
        if not raw_txt:
            continue
        st = float(entry["start"])
        ed = float(entry["end"])
        dur = max(0.05, ed - st)
        n = len(raw_txt)
        next_entry = srt_entries[idx + 1] if idx + 1 < len(srt_entries) else None
        gap = (float(next_entry["start"]) - ed) if next_entry else 1.0
        has_real_pause = gap >= 0.16

        for c_i, ch in enumerate(raw_txt):
            c_st = st + dur * (c_i / float(n))
            c_ed = st + dur * ((c_i + 1) / float(n))
            is_last_in_line = c_i == n - 1
            chars.append(ch)
            times.append((round(c_st, 3), round(c_ed, 3), is_last_in_line and has_real_pause))

            # 若该行末尾没有标点，但与下一条 SRT 之间有真实语音停顿 (>= 0.16s)，自动补一个隐式分句逗号
            if is_last_in_line and has_real_pause and ch not in "，。！？；：、, !?;:":
                chars.append("，")
                times.append((round(c_ed, 3), round(c_ed, 3), True))

    return "".join(chars), times


def build_clean_subtitles_from_script_and_srt(
    srt_entries: List[Dict[str, Any]],
    script_text: Optional[str] = None,
    max_chars_per_line: int = 16,
) -> List[Dict[str, Any]]:
    """
    结合口播原稿 script.txt（若有）与 .srt 时间轴，产出：
    1. 绝不跨行劈词（“下跌”、“估值”自动完整保留在同一句）；
    2. 字幕文本 100% 剥离逗号、句号等标点，只显示干净的完整半句或整句；
    3. 时间戳精确锚定在 .srt 逐字发声区间。
    """
    if not srt_entries:
        return []

    srt_full, srt_times = build_srt_char_timeline(srt_entries)
    if not srt_full:
        return []

    # 选择权威文本源：若用户提供了非空的 script.txt，则用 script.txt 的正字与标点断句；否则用缝合后的 srt_full
    use_script = bool(script_text and len(strip_display_punctuation(script_text)) >= 10)
    source_text = script_text.strip() if use_script else srt_full

    # 建立 source_text 中每个非空白字符到 srt_times 的时间映射
    src_pure_chars: List[str] = []
    for ch in source_text:
        if not ch.isspace():
            src_pure_chars.append(ch)
    src_joined = "".join(src_pure_chars)

    if use_script and src_joined != srt_full:
        matcher = difflib.SequenceMatcher(None, src_joined, srt_full, autojunk=False)
        mapped_times: List[Optional[Tuple[float, float, bool]]] = [None] * len(src_pure_chars)
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == "equal":
                for k in range(i2 - i1):
                    mapped_times[i1 + k] = srt_times[j1 + k]
            elif tag in ("replace", "delete"):
                t_start = srt_times[min(j1, len(srt_times) - 1)][0]
                t_end = srt_times[min(max(j1, j2 - 1), len(srt_times) - 1)][1]
                span = max(0.02, t_end - t_start)
                count = max(1, i2 - i1)
                for k in range(i2 - i1):
                    c_st = round(t_start + span * (k / float(count)), 3)
                    c_ed = round(t_start + span * ((k + 1) / float(count)), 3)
                    mapped_times[i1 + k] = (c_st, c_ed, False)
        # 填充任何未命中空洞
        last_t = (float(srt_entries[0]["start"]), float(srt_entries[0]["start"]) + 0.05, False)
        for idx in range(len(mapped_times)):
            if mapped_times[idx] is None:
                mapped_times[idx] = last_t
            else:
                last_t = mapped_times[idx]  # type: ignore
        char_times = [t for t in mapped_times if t is not None]
    else:
        src_joined = srt_full
        char_times = srt_times

    # 按自然标点（，。！？；：、换行）把 src_joined 切成一个个语义完整的半句/整句（连同其字符起止下标）
    raw_clauses: List[Tuple[str, int, int, bool]] = []
    cur_chars: List[str] = []
    cur_start_idx = -1

    for idx, ch in enumerate(src_joined):
        if ch in "，。！？；：、,!?;:\r\n":
            if cur_chars and cur_start_idx >= 0:
                is_sentence_end = ch in "。！？!?\r\n"
                raw_clauses.append(("".join(cur_chars), cur_start_idx, idx - 1, is_sentence_end))
                cur_chars = []
                cur_start_idx = -1
        else:
            if cur_start_idx < 0:
                cur_start_idx = idx
            cur_chars.append(ch)

    if cur_chars and cur_start_idx >= 0:
        raw_clauses.append(("".join(cur_chars), cur_start_idx, len(src_joined) - 1, True))

    # 对每个自然半句做净除标点 + 超长温和语义二分，并映射回毫秒级时间戳
    clean_subtitles: List[Dict[str, Any]] = []
    for clause_txt, st_i, ed_i, is_sent_end in raw_clauses:
        pure_clause = strip_display_punctuation(clause_txt)
        if not pure_clause:
            continue
        c_start_sec = char_times[max(0, min(st_i, len(char_times) - 1))][0]
        c_end_sec = char_times[max(0, min(ed_i, len(char_times) - 1))][1]
        if c_end_sec <= c_start_sec:
            c_end_sec = round(c_start_sec + 0.35, 3)

        sub_parts = split_clause_at_semantic_boundary(pure_clause, max_chars=max_chars_per_line)
        total_chars = sum(len(p) for p in sub_parts) or 1
        cursor_sec = c_start_sec
        span_sec = max(0.25, c_end_sec - c_start_sec)

        for p_idx, part in enumerate(sub_parts):
            is_last_part = p_idx == len(sub_parts) - 1
            part_dur = span_sec * (len(part) / float(total_chars)) if not is_last_part else (c_end_sec - cursor_sec)
            part_end = round(cursor_sec + max(0.22, part_dur), 3)
            clean_subtitles.append({
                "index": len(clean_subtitles) + 1,
                "start": round(cursor_sec, 3),
                "end": part_end,
                "duration": round(part_end - cursor_sec, 3),
                "text": part,
                "ends_sentence": bool(is_sent_end and is_last_part),
            })
            cursor_sec = part_end

    return clean_subtitles


def extract_anchor_and_bullets(clauses: List[str], seg_idx: int) -> Dict[str, Any]:
    """从段落的完整语义分句中提炼 2~6 字视觉锚点主标题、副标题、短词要点与量化指标"""
    full_text = " ".join(clauses)
    metric_match = METRIC_REGEX.search(full_text)
    metric_value = ""
    metric_label = ""
    if metric_match:
        raw_m = metric_match.group(1).replace(" ", "")
        num_m = re.match(r"^([+\-]?\d+(?:\.\d+)?)(.*)$", raw_m)
        if num_m:
            metric_value = num_m.group(1) + num_m.group(2)[:3]
        else:
            metric_value = raw_m[:8]

    def clean_clause(c: str) -> str:
        c = re.sub(r"^(?:兄弟们好|大家好|我是\w+|今天是|那么|其实|因为|所以|但是|而且|但|而|这波|全市场|更关键的是)+", "", c)
        return strip_display_punctuation(c)

    short_clauses = [clean_clause(c) for c in clauses if len(clean_clause(c)) >= 2]
    if not short_clauses:
        short_clauses = [f"核心看点{seg_idx + 1}"]

    anchor = short_clauses[0]
    if len(anchor) > 6:
        anchor = anchor[:6]

    subtitle = short_clauses[1][:14] if len(short_clauses) > 1 else short_clauses[0][:14]
    bullets = [c[:12] for c in short_clauses[:4]]
    if metric_value and not metric_label:
        metric_label = anchor

    return {
        "anchor_title": anchor,
        "subtitle": subtitle,
        "bullets": bullets,
        "metric_value": metric_value,
        "metric_label": metric_label,
    }


def group_subtitles_into_shot_segments(
    clean_subtitles: List[Dict[str, Any]],
    total_duration: float,
    target_min_sec: float = 4.6,
    target_ideal_sec: float = 5.8,
    target_max_sec: float = 8.4,
) -> List[Dict[str, Any]]:
    """
    基于已经缝合好断词的干净语义分句 clean_subtitles 聚合为 4.6s ~ 8.4s 的镜头段，
    确保镜头切点 100% 落在完整句/半句边界上，且全片无缝时长闭合。
    """
    if not clean_subtitles:
        return [{
            "seg_id": "seg_01",
            "index": 1,
            "start_sec": 0.0,
            "end_sec": round(total_duration, 3),
            "duration_sec": round(total_duration, 3),
            "text": "核心看点总览",
            "anchor_title": "核心总览",
            "subtitle": "全片关键脉络",
            "bullets": ["核心看点"],
            "metric_value": "",
            "metric_label": "",
            "tags": ["opening"],
        }]

    groups: List[List[Dict[str, Any]]] = []
    cur_group: List[Dict[str, Any]] = []
    group_start = 0.0

    for idx, sub in enumerate(clean_subtitles):
        cur_group.append(sub)
        cur_end = float(sub["end"])
        cur_dur = cur_end - group_start
        next_sub = clean_subtitles[idx + 1] if idx + 1 < len(clean_subtitles) else None
        gap_to_next = (float(next_sub["start"]) - cur_end) if next_sub else 9.9
        ends_sent = bool(sub.get("ends_sentence"))

        should_cut = False
        if next_sub is None:
            should_cut = True
        elif cur_dur >= target_max_sec:
            should_cut = True
        elif cur_dur >= target_ideal_sec and (ends_sent or gap_to_next >= 0.14):
            should_cut = True
        elif cur_dur >= target_min_sec and ends_sent:
            should_cut = True

        if should_cut:
            groups.append(cur_group)
            cur_group = []
            if next_sub is not None:
                group_start = cur_end

    if cur_group:
        groups.append(cur_group)

    if len(groups) >= 2:
        last_span = max(
            float(groups[-1][-1]["end"]) - float(groups[-1][0]["start"]),
            total_duration - float(groups[-2][-1]["end"]),
        )
        if last_span < 2.6:
            groups[-2].extend(groups.pop())

    segments: List[Dict[str, Any]] = []
    cursor_sec = 0.0
    total_groups = len(groups)

    for g_idx, g in enumerate(groups):
        is_last = g_idx == total_groups - 1
        if is_last:
            end_sec = round(max(cursor_sec + 2.0, total_duration), 3)
        else:
            next_first_start = float(groups[g_idx + 1][0]["start"])
            last_end = float(g[-1]["end"])
            end_sec = round(max(cursor_sec + 2.2, (last_end + next_first_start) / 2.0), 3)

        dur_sec = round(end_sec - cursor_sec, 3)
        clauses = [x["text"].strip() for x in g if x["text"].strip()]
        full_text = " ".join(clauses)
        extracted = extract_anchor_and_bullets(clauses, g_idx)

        tags: List[str] = []
        if g_idx == 0:
            tags.append("opening")
        if is_last:
            tags.append("outro")
        if extracted["metric_value"]:
            tags.append("has_metric")
        if any(k in full_text for k in CLIMAX_KEYWORDS):
            tags.append("is_climax")
        if any(k in full_text for k in COMPARISON_KEYWORDS):
            tags.append("is_comparison")
        if any(k in full_text for k in TRANSITION_KEYWORDS):
            tags.append("is_transition")

        segments.append({
            "seg_id": f"seg_{g_idx + 1:02d}",
            "index": g_idx + 1,
            "start_sec": round(cursor_sec, 3),
            "end_sec": end_sec,
            "duration_sec": dur_sec,
            "text": full_text,
            "anchor_title": extracted["anchor_title"],
            "subtitle": extracted["subtitle"],
            "bullets": extracted["bullets"],
            "metric_value": extracted["metric_value"],
            "metric_label": extracted["metric_label"],
            "tags": tags,
            "subtitle_indices": [x["index"] for x in g],
        })
        cursor_sec = end_sec

    return segments


def _extract_seq_and_tokens(stem: str) -> Tuple[Optional[int], List[str]]:
    """
    提取文件名前缀的时序编号（如 01_xxx / 1-xxx / [02]xxx）与语义关键词列表，
    支持自然数字排序（避免 10_xxx 排在 2_xxx 前面）。
    """
    m = re.match(r"^[\[\(（]?(\d{1,3})[\]\)）]?[_\-\.\s、]+(.*)$", stem.strip())
    if m:
        seq_num: Optional[int] = int(m.group(1))
        rest = m.group(2).strip()
    elif stem.strip().isdigit():
        seq_num = int(stem.strip())
        rest = ""
    else:
        seq_num = None
        rest = stem.strip()

    raw_tokens = [t for t in re.split(r"[_\-\s\.、，,]+", rest) if t and not t.isdigit()]
    tokens: List[str] = []
    for t in raw_tokens:
        if t not in tokens:
            tokens.append(t)
        # 若是较长的连续中文短语（>=4字），额外提取 2~3 字核心子词以便与口播台词命中
        zh_only = "".join(ch for ch in t if "\u4e00" <= ch <= "\u9fff")
        if len(zh_only) >= 4:
            for step in (2, 3):
                for i in range(0, len(zh_only) - step + 1):
                    sub = zh_only[i : i + step]
                    if sub not in tokens:
                        tokens.append(sub)
    return seq_num, tokens


def scan_episode_assets(episode_dir: Path) -> Dict[str, Any]:
    clips_dir = episode_dir / "clips"
    images: List[Dict[str, Any]] = []
    videos: List[Dict[str, Any]] = []

    if clips_dir.is_dir():
        raw_files = [p for p in clips_dir.iterdir() if p.is_file()]

        def _natural_sort_key(p: Path) -> Tuple[int, int, str]:
            seq_num, _ = _extract_seq_and_tokens(p.stem)
            return (0 if seq_num is not None else 1, seq_num if seq_num is not None else 999999, p.name.lower())

        for p in sorted(raw_files, key=_natural_sort_key):
            ext = p.suffix.lower()
            seq_num, tokens = _extract_seq_and_tokens(p.stem)
            rel_path = f"clips/{p.name}"
            item_meta = {
                "name": p.name,
                "rel_path": rel_path,
                "seq_order": seq_num,
                "keywords": tokens,
            }
            if ext in {".png", ".jpg", ".jpeg", ".webp"}:
                images.append(item_meta)
            elif ext in {".mp4", ".mov", ".mkv"}:
                videos.append(item_meta)

    return {
        "episode": episode_dir.name,
        "image_count": len(images),
        "video_count": len(videos),
        "images": images,
        "videos": videos,
    }


def prepare_episode(episode_dir: Path) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    episode_dir = episode_dir.resolve()
    if not episode_dir.is_dir():
        raise FileNotFoundError(f"未找到当期工作目录: {episode_dir}")

    srt_candidates = sorted(episode_dir.glob("*.srt"))
    if not srt_candidates:
        raise FileNotFoundError(f"在 {episode_dir} 下未找到任何 .srt 字幕文件")
    srt_path = next((p for p in srt_candidates if p.name.lower() == "subtitles.srt"), srt_candidates[0])

    audio_candidates = []
    for ext in ("*.wav", "*.mp3", "*.m4a", "*.flac"):
        audio_candidates.extend(sorted(episode_dir.glob(ext)))
    audio_path = next(
        (p for p in audio_candidates if "voiceover" in p.stem.lower() and "silent" not in p.stem.lower()),
        audio_candidates[0] if audio_candidates else None,
    )

    raw_srt = parse_srt_file(srt_path)
    audio_dur = get_audio_duration(audio_path)

    # 若配音音频有效且 .srt 包含超出音频末尾的裁切残留字幕（如副本只截取前 38s 配音），自动截断防时间轴拉爆
    if audio_dur and audio_dur > 1.0 and raw_srt:
        trimmed_srt = [e for e in raw_srt if float(e["start"]) < audio_dur + 0.8]
        if trimmed_srt:
            raw_srt = trimmed_srt

    # 读取用户提供的口播稿原件 script.txt（若有），与 .srt 联合对齐修复跨行劈词并去除字幕标点
    script_path = episode_dir / "script.txt"
    user_script_text: Optional[str] = None
    if script_path.is_file():
        user_script_text = read_text_auto_encoding(script_path)

    clean_subtitles = build_clean_subtitles_from_script_and_srt(
        raw_srt,
        script_text=user_script_text,
        max_chars_per_line=16,
    )

    if not script_path.is_file() and clean_subtitles:
        script_path.write_text("\n".join(x["text"] for x in clean_subtitles) + "\n", encoding="utf-8")

    srt_end_sec = float(clean_subtitles[-1]["end"]) if clean_subtitles else 15.0
    total_duration = round(max(srt_end_sec, audio_dur or 0.0), 3)

    segments = group_subtitles_into_shot_segments(clean_subtitles, total_duration=total_duration)
    inventory = scan_episode_assets(episode_dir)

    grid_data = {
        "episode": episode_dir.name,
        "fps": 30,
        "resolution": "1920x1080",
        "srt_file": srt_path.name,
        "script_file": script_path.name if script_path.is_file() else None,
        "audio_file": audio_path.name if audio_path else None,
        "total_duration": total_duration,
        "total_frames": int(round(total_duration * 30)),
        "segment_count": len(segments),
        "subtitle_count": len(clean_subtitles),
        "segments": segments,
        "subtitles": clean_subtitles,
    }

    (episode_dir / "timeline_grid.json").write_text(
        json.dumps(grid_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (episode_dir / "assets_inventory.json").write_text(
        json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(
        f"[prepare_episode] {episode_dir.name}: 总时长 {total_duration:.2f}s ({grid_data['total_frames']}f) · "
        f"聚合为 {len(segments)} 个语义镜头段 · 零标点完整单行字幕 {len(clean_subtitles)} 条 · "
        f"素材 {inventory['image_count']} 图 / {inventory['video_count']} 视频"
    )
    return grid_data, inventory


def main() -> None:
    parser = argparse.ArgumentParser(description="解析 script.txt + .srt 与素材，生成零劈词无逗号字幕与语音节拍网格")
    parser.add_argument("--episode", required=True, help="当期工作目录路径，如 work/20261122_复盘")
    args = parser.parse_args()
    prepare_episode(Path(args.episode))


if __name__ == "__main__":
    main()
