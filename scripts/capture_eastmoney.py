#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
东方财富 PC 客户端 (mainfree.exe) 纯净【日K线】批量截图采集器 (scripts/capture_eastmoney.py)
设计职责（与成片智能体零冲突分工）：
1. 本脚本只负责“去东方财富把日K线截出来放进 clips/”，文件命名为 `东财_{官方全称}_{6位代码}.png`；
2. 故意不抢先编排 01..N 序号、不提前生成半成品的 asset_manifest.json，从而与用户手动放入 clips/ 的
   PDF 截图（屏幕截图*.png）和平共处、零冲突（先后放入顺序任意）；
3. 随后由成片智能体按 GEMINI.md 规范，将 clips/ 下的【东财日K图 + 用户PDF图】统一归档至 clips_raw/，
   对照 script.txt 一次性完成 01..N 全局穿插排号、双键命名与 asset_manifest.json 生成。
"""

import argparse
import ctypes
import json
import os
import re
import subprocess
import sys
import time
import traceback
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

if os.name == "nt":
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass

import mss
import pyautogui
import win32con
import win32gui
import win32process
from PIL import Image

pyautogui.FAILSAFE = False


def get_eastmoney_pids() -> List[int]:
    """通过 tasklist 获取所有 mainfree.exe (东方财富) 的 PID"""
    pids: List[int] = []
    try:
        out = subprocess.check_output(
            ["tasklist", "/FI", "IMAGENAME eq mainfree.exe", "/FO", "CSV", "/NH"],
            text=True,
            encoding="gbk",
            errors="ignore",
        )
        for line in out.splitlines():
            parts = [p.strip('"') for p in line.split('","')]
            if len(parts) >= 2 and parts[0].lower() == "mainfree.exe":
                try:
                    pids.append(int(parts[1]))
                except ValueError:
                    pass
    except Exception:
        pass
    return pids


def find_eastmoney_hwnd() -> Optional[int]:
    """通过 mainfree.exe 进程 PID 或窗口标题定位东方财富主窗口句柄"""
    target_pids = set(get_eastmoney_pids())
    scored: List[tuple[int, int]] = []

    def _enum_cb(hwnd: int, _) -> bool:
        if not win32gui.IsWindow(hwnd):
            return True
        _, pid = win32process.GetWindowThreadProcessId(hwnd)
        title = win32gui.GetWindowText(hwnd) or ""
        cls_name = win32gui.GetClassName(hwnd) or ""
        visible = win32gui.IsWindowVisible(hwnd)

        if pid in target_pids or "东方财富" in title or "eastmoney" in cls_name.lower():
            if not visible and not win32gui.IsIconic(hwnd):
                return True
            try:
                l, t, r, b = win32gui.GetWindowRect(hwnd)
                area = max(0, r - l) * max(0, b - t)
            except Exception:
                area = 0
            score = (1000000 if "东方财富" in title else 0) + (500000 if pid in target_pids and title else 0) + area
            if score > 0:
                scored.append((score, hwnd))
        return True

    win32gui.EnumWindows(_enum_cb, None)
    if not scored:
        return None
    scored.sort(reverse=True)
    return scored[0][1]


def minimize_console_window() -> Optional[int]:
    """最小化当前 CMD 黑框窗口，防止黑框被截进画面"""
    try:
        console_hwnd = ctypes.windll.kernel32.GetConsoleWindow()
        if console_hwnd:
            win32gui.ShowWindow(console_hwnd, win32con.SW_MINIMIZE)
            return int(console_hwnd)
    except Exception:
        pass
    return None


def restore_console_window(console_hwnd: Optional[int]) -> None:
    """截图完成后恢复 CMD 窗口显示结果"""
    if not console_hwnd:
        return
    try:
        win32gui.ShowWindow(console_hwnd, win32con.SW_RESTORE)
        win32gui.SetForegroundWindow(console_hwnd)
    except Exception:
        pass


def activate_and_maximize(hwnd: int) -> None:
    """将东方财富窗口从最小化/后台状态恢复并最大化置顶"""
    try:
        if win32gui.IsIconic(hwnd):
            win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
            time.sleep(0.5)
        win32gui.ShowWindow(hwnd, win32con.SW_SHOWMAXIMIZED)
        pyautogui.press("alt")
        win32gui.SetForegroundWindow(hwnd)
    except Exception:
        pass
    time.sleep(1.0)


# 高频歧义简称优先映射表（防止 2 字简称命中冷门股）
PRIORITY_SHORT_ALIASES: Dict[str, Tuple[str, str, str]] = {
    "上证": ("INDEX", "F3", "上证指数"),
    "沪指": ("INDEX", "F3", "上证指数"),
    "大盘": ("INDEX", "F3", "上证指数"),
    "深成指": ("INDEX", "F4", "深证成指"),
    "创指": ("INDEX", "399006", "创业板指"),
    "创业板": ("INDEX", "399006", "创业板指"),
    "科创50": ("INDEX", "000688", "科创50"),
    "科创": ("INDEX", "000688", "科创50"),
    "华东": ("STOCK", "002685", "华东重机"),
    "华胜": ("STOCK", "600410", "华胜天成"),
    "沪电": ("STOCK", "002463", "沪电股份"),
    "生益": ("STOCK", "600183", "生益科技"),
    "旭创": ("STOCK", "300308", "中际旭创"),
    "中际": ("STOCK", "300308", "中际旭创"),
    "三花": ("STOCK", "002050", "三花智控"),
    "九阳": ("STOCK", "002242", "九阳股份"),
    "九阳电器": ("STOCK", "002242", "九阳股份"),
    "长川": ("STOCK", "300604", "长川科技"),
    "华工": ("STOCK", "000988", "华工科技"),
    "寒武纪": ("STOCK", "688256", "寒武纪"),
    "卡莱特": ("STOCK", "301391", "卡莱特"),
    "北纬": ("STOCK", "002148", "北纬科技"),
    "北方华创": ("STOCK", "002371", "北方华创"),
}

STOP_WORDS = {
    "今天", "明天", "明早", "昨晚", "中午", "尾盘", "午后", "早盘", "全天", "半日", "本周",
    "主力", "资金", "散户", "兄弟", "逍遥", "雷达", "市场", "两市", "宽基", "基金", "方向",
    "情绪", "风向", "红榜", "逻辑", "铁律", "底线", "仓位", "算力", "芯片", "设备", "存储",
    "分歧", "承接", "高标", "妖股", "概念", "科技", "权重", "板块", "趋势", "行情", "美股",
    "半导体", "电路板", "与半导体", "芯片与半导体", "硬科技", "纯概念",
}


def query_eastmoney_suggest(keyword: str) -> Optional[Tuple[str, str, str]]:
    """调用东方财富官方搜索建议接口，将股票全称/简称还原为 (type, 6位代码, 官方全称)"""
    kw = keyword.strip()
    if not kw or kw in STOP_WORDS:
        return None
    if kw in PRIORITY_SHORT_ALIASES:
        return PRIORITY_SHORT_ALIASES[kw]
    try:
        url = (
            "https://searchadapter.eastmoney.com/api/suggest/get?input="
            + urllib.parse.quote(kw)
            + "&type=14&count=6"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        rows = data.get("QuotationCodeTable", {}).get("Data") or []
        for row in rows:
            code = str(row.get("Code", "")).strip()
            name = str(row.get("Name", "")).strip()
            classify = str(row.get("Classify", ""))
            if classify == "AStock" or (
                len(code) == 6 and code.startswith(("00", "30", "60", "68")) and "ST" not in name
            ):
                return ("STOCK", code, name)
    except Exception:
        pass
    return None


def auto_build_plan_from_script(script_path: Path) -> List[Dict[str, Any]]:
    """
    当当期目录下没有 capture_plan.json 时，自动扫描 script.txt 提取指数与个股（含脱敏简称），
    通过东方财富接口还原为 6 位代码并生成 capture_plan.json，实现零 JSON 复制直接双击 .bat 运行！
    """
    text = script_path.read_text(encoding="utf-8", errors="ignore")
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    candidates: List[str] = []

    # 常见企业后缀匹配（如 紫金矿业、九阳股份、锋龙股份、沪电股份、生益科技 等）
    full_pattern = re.compile(
        r"([\u4e00-\u9fa5]{2,4}(?:股份|科技|矿业|电子|新材|重机|天成|智控|智能|医药|通信|光电|电气|集团|微电|信息|半导体|证券|银行|动力|精密|实业|发展|控股|国际|能源|机械|软件|传媒|文化))"
    )
    # 动作提示词后的简称匹配（如 盯紧华胜，辅看华东 / 盯死沪电和生益 / 观察长川和卡莱特）
    cue_pattern = re.compile(
        r"(?:盯死|盯紧|辅看|观察|关注|还有|以及|首选|反观)([\u4e00-\u9fa5A-Za-z0-9、，和与]{2,18})"
    )

    for line in lines:
        # 1. 先扫整行内出现的标准指数与已知高频词
        for m in re.finditer(r"(上证指数|上证|沪指|创业板指|创业板|创指|深成指|科创50|寒武纪|中际旭创|卡莱特|北方华创)", line):
            candidates.append(m.group(1))
        # 2. 扫带后缀的完整公司名
        for m in full_pattern.finditer(line):
            w = m.group(1)
            # 剥离可能粘连在前面的动词/形容词（如 "妖股九阳股份" -> "九阳股份", "中军沪电股份" -> "沪电股份"）
            w = re.sub(r"^.*?(?:妖股|中军|龙头|高标|抱团|及|和|与|看|盯)", "", w)
            if len(w) >= 3:
                candidates.append(w)
        # 3. 扫动作词后面的并列脱敏简称（如 "盯紧沪电和旭创，还有生益和华工"）
        for m in cue_pattern.finditer(line):
            seg = m.group(1)
            for sub in re.split(r"[和与、，,\s]+", seg):
                sub = re.sub(r"^(?:盯死|盯紧|辅看|观察|关注|还有|以及|首选)+", "", sub).strip()
                sub = re.sub(r"(?:量化|获利盘|高开|一字|封死|方向|分歧).*$", "", sub).strip()
                if 2 <= len(sub) <= 4 and sub not in STOP_WORDS:
                    candidates.append(sub)

    items: List[Dict[str, Any]] = []
    seq = 1
    for raw_w in candidates:
        res = query_eastmoney_suggest(raw_w)
        if not res:
            continue
        itype, code, official = res
        short_root = re.sub(
            r"(?:股份|科技|矿业|电子|新材|重机|天成|智控|智能|医药|通信|光电|电气|集团|微电|信息|半导体|指数)$",
            "",
            official,
        )
        if len(short_root) < 2:
            short_root = official[:2]
        code_num = "000001" if code.upper() == "F3" else ("399001" if code.upper() == "F4" else code)
        items.append(
            {
                "order": f"{seq:02d}",
                "type": itype,
                "code": code,
                "official_name": official,
                "core_short_name": short_root,
                "spoken_word": raw_w,
                "aliases": list(dict.fromkeys([short_root, raw_w, official, code_num])),
                "shot_grammar": "WALL" if itype == "INDEX" else "DIVE",
            }
        )
        seq += 1

    return items


def run_capture(ep_dir: Path, wait_sec: float = 3.5) -> None:
    clips_dir = ep_dir / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)

    plan_file = ep_dir / "capture_plan.json"
    if plan_file.is_file():
        items: List[Dict[str, Any]] = json.loads(plan_file.read_text(encoding="utf-8"))
    else:
        script_file = ep_dir / "script.txt"
        if not script_file.is_file():
            raise FileNotFoundError(f"未找到 {script_file}，请先放入今日口播稿 script.txt！")
        print(f"[capture] 正在从 {script_file.name} 自动识别今日股票与指数代码...")
        items = auto_build_plan_from_script(script_file)
        if not items:
            raise RuntimeError("未能从 script.txt 中识别出有效股票，请检查文稿内容。")
        plan_file.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[capture] 已自动生成 capture_plan.json（共识别 {len(items)} 处出场标的）")

    # 按股票代码去重采集（同一只票只需去东方财富截 1 张高清日K图，后续按口播多次出场克隆交给成片智能体统一排号）
    unique_items: List[Dict[str, Any]] = []
    seen_codes = set()
    for it in items:
        code = str(it.get("code", "")).strip()
        code_key = "000001" if code.upper() == "F3" else code
        if code_key and code_key not in seen_codes:
            seen_codes.add(code_key)
            unique_items.append(it)

    hwnd = find_eastmoney_hwnd()
    if hwnd is None:
        raise RuntimeError(
            "未找到【东方财富 (mainfree.exe)】窗口！请确认东方财富 PC 客户端已打开。"
        )

    title = win32gui.GetWindowText(hwnd)
    print(f"[capture] 已锁定东方财富窗口: HWND={hwnd}, 标题='{title}'")
    print(f"[capture] 共 {len(unique_items)} 只不重复标的（强制切换【日线】+ 每张等待 {wait_sec} 秒加载行情）...")
    time.sleep(1.2)

    console_hwnd = minimize_console_window()
    time.sleep(0.4)
    activate_and_maximize(hwnd)

    try:
        with mss.mss() as sct:
            mon = sct.monitors[1]
            screen_w = mon["width"]
            screen_h = mon["height"]
            taskbar_crop = 72 if screen_h >= 1400 else 48
            grab_rect = {
                "left": mon["left"],
                "top": mon["top"],
                "width": screen_w,
                "height": screen_h - taskbar_crop,
            }

            daily_k_btn_x = mon["left"] + int(screen_w * 0.205)
            daily_k_btn_y = mon["top"] + int((screen_h - taskbar_crop) * 0.096)

            safe_x = mon["left"] + screen_w - 24
            safe_y = mon["top"] + screen_h - taskbar_crop - 80
            pyautogui.moveTo(safe_x, safe_y, duration=0.15)
            time.sleep(0.3)

            for idx, item in enumerate(unique_items):
                code = str(item["code"]).strip()
                code_suffix = "000001" if code.upper() == "F3" else code
                official = str(item["official_name"]).strip()
                itype = str(item.get("type", "STOCK")).strip()

                pyautogui.press("esc")
                time.sleep(0.2)

                if code.upper() in {"F3", "F4"}:
                    pyautogui.press(code.lower())
                else:
                    pyautogui.write(code, interval=0.06)
                    time.sleep(0.2)
                    pyautogui.press("enter")

                time.sleep(0.8)
                pyautogui.click(daily_k_btn_x, daily_k_btn_y)
                time.sleep(0.15)
                pyautogui.moveTo(safe_x, safe_y, duration=0.15)

                actual_wait = float(wait_sec) + (0.8 if idx == 0 else 0.0)
                time.sleep(max(2.5, actual_wait))

                raw_shot = sct.grab(grab_rect)
                img = Image.frombytes("RGB", raw_shot.size, raw_shot.bgra, "raw", "BGRX")
                if img.size != (1920, 1080):
                    img = img.resize((1920, 1080), Image.Resampling.LANCZOS)

                out_name = f"东财_{itype}_{official}_{code_suffix}.png"
                out_path = clips_dir / out_name
                img.save(str(out_path), format="PNG")
                print(f"[capture] {idx + 1:02d}/{len(unique_items):02d} 已采集 -> clips/{out_name}")
    finally:
        restore_console_window(console_hwnd)

    print(
        f"\n[capture] 全部 {len(unique_items)} 张东方财富日K线已存入 {clips_dir}（保留了你放入的 PDF 截图）！\n"
        "现在可直接回 Antigravity 发送成片 Prompt，由智能体统一将 PDF 图与日K图按口播顺序排号命名并生成草稿。"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="东方财富 PC 客户端零遮挡【日K线】纯净采集工具")
    parser.add_argument("--episode-dir", type=str, default=None, help="当期目录路径")
    parser.add_argument("--wait", type=float, default=3.5, help="切换日K线后的等待加载秒数（默认 3.5s）")
    args = parser.parse_args()

    default_ep = Path.cwd() if (Path.cwd() / "script.txt").is_file() else (Path(__file__).resolve().parent.parent / "episodes" / "1118_复盘")
    ep_dir = Path(args.episode_dir).resolve() if args.episode_dir else default_ep

    log_file = ep_dir / "_capture.log"
    try:
        run_capture(ep_dir, wait_sec=args.wait)
    except Exception:
        err_msg = traceback.format_exc()
        print("\n[capture] 发生错误:\n" + err_msg)
        try:
            log_file.write_text(err_msg, encoding="utf-8")
        except Exception:
            pass
        sys.exit(1)


if __name__ == "__main__":
    main()
