#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
乱码素材 / 多候选图低 Token 视觉过筛工具 (tools/build_contact_sheet.py)
═══════════════════════════════════════════════════════════════════════
独立辅助链路，零侵入：不依赖、不修改 pipeline/、studio/、profiles/、
video-shotcraft-main/ 下任何现有代码；只读 clips/ 原图，只写
work/<期号>/_sheet/ 这一个新目录，绝不碰 clips/ 本身。

用途：当 clips/ 下的文件名是乱码或系统默认名（IMG_*、wx_* 之类），或候选图
数量多（≥30 张同语义素材需要优中选优）时，文件名策略已经不够用——这时不是
逐张打开几十张原图（会撑爆上下文），而是把它们等比缩放铺成几张联系表
（contact sheet），一次性看清全局，再回头决定哪些图留用、哪些该被归堆、
哪些该被剔除。

依赖：仅标准库 + Pillow（项目已有，不引入新第三方包）。

用法：
    python tools/build_contact_sheet.py --episode work/<期号>
    python tools/build_contact_sheet.py --episode work/<期号> --cols 6 --rows 6

输出（全部写入 work/<期号>/_sheet/，不碰 clips/）：
    sheet_01.png, sheet_02.png, ...   每格等比缩放居中显示原图（不裁切），
                                       顶部压半透明深色角标条，纯 ASCII 标注
                                       "#01 | 1920x1080 [H]"，避免中文字体
                                       缺失在 Windows 上渲染乱码。
    index.txt                         UTF-8，逐行 "#01 | 原文件名 | 宽x高 | H/V"
                                       精确映射表，供后续按编号回查原文件。
"""

import argparse
from pathlib import Path
from typing import List, Tuple

from PIL import Image, ImageDraw, ImageFont

IMG_EXTS = {".png", ".jpg", ".jpeg", ".webp"}

# 单格渲染尺寸（像素）：16:9 留白足够看清内容，不裁切原图比例
CELL_W = 320
CELL_H = 200
# 单格内图片区域（底部留给角标条）
BADGE_H = 22
PAD = 6

LOW_RES_THRESHOLD = 800  # 宽 < 此值判定为低分辨率，标 [LOW]


def _natural_key(p: Path):
    """与项目既有素材扫描一致的自然排序：优先数字前缀，其次文件名本身。"""
    stem = p.stem
    digits = ""
    for ch in stem:
        if ch.isdigit():
            digits += ch
        else:
            break
    if digits:
        return (0, int(digits), p.name.lower())
    return (1, 0, p.name.lower())


def _list_images(clips_dir: Path) -> List[Path]:
    if not clips_dir.is_dir():
        return []
    files = [p for p in clips_dir.iterdir() if p.is_file() and p.suffix.lower() in IMG_EXTS]
    return sorted(files, key=_natural_key)


def _load_mono_font(size: int):
    """只用内置的等宽位图字体 —— 纯 ASCII 角标永远不依赖系统中文字体，
    不会在没装中文字体的机器上渲染出方块乱码。"""
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        # 旧版 Pillow 的 load_default() 不接受 size 参数，固定尺寸也够用
        return ImageFont.load_default()


def _cell_image(src_path: Path, idx: int) -> Image.Image:
    """把一张原图等比缩放、居中贴进一个 CELL_W×CELL_H 的格子，
    顶部盖一条半透明深色角标条，写 "#序号 | 宽x高 [H/V/LOW]"。"""
    cell = Image.new("RGB", (CELL_W, CELL_H), (24, 24, 28))
    orient = "?"
    dims_txt = "ERR"
    try:
        with Image.open(src_path) as im:
            im = im.convert("RGB")
            ow, oh = im.size
            avail_h = CELL_H - BADGE_H - PAD
            avail_w = CELL_W - PAD * 2
            scale = min(avail_w / ow, avail_h / oh)
            nw, nh = max(1, int(ow * scale)), max(1, int(oh * scale))
            resized = im.resize((nw, nh), Image.LANCZOS)
            x = (CELL_W - nw) // 2
            y = BADGE_H + (avail_h - nh) // 2 + PAD // 2
            cell.paste(resized, (x, y))
            if ow < LOW_RES_THRESHOLD:
                orient = "LOW"
            elif ow >= oh:
                orient = "H"
            else:
                orient = "V"
            dims_txt = f"{ow}x{oh}"
    except Exception as e:  # noqa: BLE001 — 坏图也要出现在联系表里，不静默跳过
        dims_txt = f"ERR:{type(e).__name__}"

    draw = ImageDraw.Draw(cell)
    draw.rectangle([0, 0, CELL_W, BADGE_H], fill=(10, 10, 14))
    label = f"#{idx:02d} | {dims_txt} [{orient}]"
    font = _load_mono_font(13)
    draw.text((4, 4), label, fill=(235, 235, 235), font=font)
    draw.rectangle([0, 0, CELL_W - 1, CELL_H - 1], outline=(70, 70, 78), width=1)
    return cell


def build_contact_sheets(episode_dir: Path, cols: int = 6, rows: int = 6) -> List[Path]:
    clips_dir = episode_dir / "clips"
    out_dir = episode_dir / "_sheet"
    out_dir.mkdir(parents=True, exist_ok=True)

    images = _list_images(clips_dir)
    per_sheet = cols * rows
    sheet_paths: List[Path] = []
    index_lines: List[str] = []

    for sheet_i in range(0, max(1, (len(images) + per_sheet - 1) // per_sheet) if images else 0):
        batch = images[sheet_i * per_sheet : (sheet_i + 1) * per_sheet]
        sheet = Image.new("RGB", (cols * CELL_W, rows * CELL_H), (16, 16, 18))
        for k, src_path in enumerate(batch):
            global_idx = sheet_i * per_sheet + k + 1
            cell = _cell_image(src_path, global_idx)
            r, c = divmod(k, cols)
            sheet.paste(cell, (c * CELL_W, r * CELL_H))
            # 为 index.txt 重新读一次尺寸（_cell_image 内部已读过，这里为了函数职责单一不做缓存传递，
            # 文件通常不大，重复一次 I/O 成本可忽略；坏图场合写 ERR，不让整个流程中断）
            try:
                with Image.open(src_path) as im:
                    w, h = im.size
                if w < LOW_RES_THRESHOLD:
                    o = "LOW"
                elif w >= h:
                    o = "H"
                else:
                    o = "V"
                dims = f"{w}x{h}"
            except Exception as e:  # noqa: BLE001
                dims, o = f"ERR:{type(e).__name__}", "?"
            index_lines.append(f"#{global_idx:02d} | {src_path.name} | {dims} | {o}")
        sheet_path = out_dir / f"sheet_{sheet_i + 1:02d}.png"
        sheet.save(sheet_path)
        sheet_paths.append(sheet_path)

    (out_dir / "index.txt").write_text("\n".join(index_lines) + ("\n" if index_lines else ""), encoding="utf-8")
    return sheet_paths


def main() -> None:
    ap = argparse.ArgumentParser(
        description="把 work/<期号>/clips/ 下的静态图片等比缩放拼成联系表（_sheet/sheet_*.png + index.txt），"
        "供乱码文件名或大量候选图场景下的低 Token 视觉过筛使用。只读 clips/，只写 _sheet/。"
    )
    ap.add_argument("--episode", required=True, help="当期目录，如 work/1202_货代报关")
    ap.add_argument("--cols", type=int, default=6, help="每张联系表的列数（默认 6）")
    ap.add_argument("--rows", type=int, default=6, help="每张联系表的行数（默认 6，即每张最多 36 格）")
    args = ap.parse_args()

    episode_dir = Path(args.episode).resolve()
    clips_dir = episode_dir / "clips"
    if not clips_dir.is_dir():
        print(f"[build_contact_sheet] ERROR: 找不到 {clips_dir}")
        return

    images = _list_images(clips_dir)
    if not images:
        print(f"[build_contact_sheet] {clips_dir} 下没有 .png/.jpg/.jpeg/.webp 静态图片，什么都没做。")
        return

    sheets = build_contact_sheets(episode_dir, cols=args.cols, rows=args.rows)
    per_sheet = args.cols * args.rows
    print(
        f"[build_contact_sheet] {episode_dir.name} · 扫描到图片 {len(images)} 张 · "
        f"每张联系表 {args.cols}x{args.rows}={per_sheet} 格 · 生成 {len(sheets)} 张联系表"
    )
    for p in sheets:
        print(f"  -> {p}")
    print(f"  -> {episode_dir / '_sheet' / 'index.txt'}")


if __name__ == "__main__":
    main()
