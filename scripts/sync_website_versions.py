#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""magicvoice-site/scripts/sync_website_versions.py

每次新包上传后一键同步官网五端版本胶囊标签（.cbadge）与下载链接单一真源工具（v1.0.0）：
1) 自动读取 aria-magic-voice-download/{android,windows}/latest.json 最新线上版本号与下载 URL；
2) 支持通过 --and / --win / --mac / --ios / --hm 显式指定任意端最新版本号（自动规范化 v 前缀）；
3) 原子同步写入：
   - apps/versions.json（运行时热更新清单）
   - apps/index.html（首屏零闪烁内嵌 ARIA_PLAT_VERS + VER_AND / VER_WIN / VER.aria / BAKED）
   - apps/beta.html（同源同步，彻底消除 index.html 与 beta.html 版本漂移）
4) --verify 模式对三处文件与下载仓 latest.json 执行一致性硬校验，任一处漂移即非零退出。
"""
from __future__ import annotations

import argparse
import datetime
import json
import re
import sys
from pathlib import Path

SITE_DIR = Path(__file__).resolve().parent.parent
VERSIONS_JSON = SITE_DIR / "apps/versions.json"
INDEX_HTML = SITE_DIR / "apps/index.html"
BETA_HTML = SITE_DIR / "apps/beta.html"
DL_REPO = Path("/Users/harrywood/Mac本地项目/aria-magic-voice-download")


def norm_v(ver: str) -> str:
    s = str(ver).strip()
    if not s:
        raise ValueError("Empty version string")
    return s if s.startswith("v") else f"v{s}"


def strip_v(ver: str) -> str:
    s = str(ver).strip()
    return s[1:] if s.startswith("v") else s


def strip_proto(url: str) -> str:
    return re.sub(r"^https?://", "", str(url).strip(), flags=re.I)


def build_baked_js(platforms: dict) -> str:
    compact = {}
    for k in ("win", "mac", "and", "ios", "hm"):
        p = platforms[k]
        v = norm_v(p["version"])
        cards = [norm_v(x) for x in (p.get("cards") or [v, v, v])]
        compact[k] = {"ver": v, "cards": cards}
    blob = json.dumps(compact, ensure_ascii=False, separators=(",", ":"))
    return f"/*ARIA_VERSIONS_BAKED_START*/const ARIA_PLAT_VERS={blob};/*ARIA_VERSIONS_BAKED_END*/"


def sync_html_file(html_path: Path, platforms: dict, write: bool = True) -> list[str]:
    txt = html_path.read_text(encoding="utf-8")
    orig = txt
    issues: list[str] = []

    baked_re = re.compile(r"/\*ARIA_VERSIONS_BAKED_START\*/.*?/\*ARIA_VERSIONS_BAKED_END\*/", re.S)
    expected_baked = build_baked_js(platforms)
    if not baked_re.search(txt):
        issues.append(f"{html_path.name}: missing ARIA_VERSIONS_BAKED markers")
    else:
        cur_m = baked_re.search(txt).group(0)
        if cur_m != expected_baked:
            issues.append(f"{html_path.name}: ARIA_PLAT_VERS drift")
            txt = baked_re.sub(lambda _: expected_baked, txt, count=1)

    # Sync VER_AND
    and_off = strip_proto(platforms["and"]["officialUrl"])
    and_gh = strip_proto(platforms["and"]["githubUrl"])
    ver_and_expected = (
        "const VER_AND={\n"
        f"  beta:[{{n:'官网',u:'{and_off}',i:'official'}},{{n:'GitHub',u:'{and_gh}',i:'gh'}}],\n"
        f"  free:'{and_off}', pro:'ariamagicvoice.com/aria/pay-android.html', price:'$19.99'}};"
    )
    ver_and_re = re.compile(r"const VER_AND=\{\s*beta:\[.*?\],\s*free:'[^']*',\s*pro:'[^']*',\s*price:'[^']*'\};", re.S)
    if not ver_and_re.search(txt):
        issues.append(f"{html_path.name}: missing VER_AND block")
    elif ver_and_re.search(txt).group(0) != ver_and_expected:
        issues.append(f"{html_path.name}: VER_AND URL drift")
        txt = ver_and_re.sub(lambda _: ver_and_expected, txt, count=1)

    # Sync VER_WIN
    win_off = strip_proto(platforms["win"]["officialUrl"])
    win_gh = strip_proto(platforms["win"]["githubUrl"])
    win_ms = strip_proto(platforms["win"].get("storeUrl", "apps.microsoft.com/detail/9NMW7BL4V6N3"))
    ver_win_expected = (
        "const VER_WIN={\n"
        f"  beta:[{{n:'官网',u:'{win_off}',i:'official'}},{{n:'Microsoft Store',u:'{win_ms}',i:'ms'}},{{n:'GitHub',u:'{win_gh}',i:'gh'}}],\n"
        f"  free:'{win_off}', pro:'buy.paddle.com', price:'$19.99'}};"
    )
    ver_win_re = re.compile(r"const VER_WIN=\{\s*beta:\[.*?\],\s*free:'[^']*',\s*pro:'[^']*',\s*price:'[^']*'\};", re.S)
    if not ver_win_re.search(txt):
        issues.append(f"{html_path.name}: missing VER_WIN block")
    elif ver_win_re.search(txt).group(0) != ver_win_expected:
        issues.append(f"{html_path.name}: VER_WIN URL drift")
        txt = ver_win_re.sub(lambda _: ver_win_expected, txt, count=1)

    # Sync Mac VER.aria & BAKED
    mac_off = strip_proto(platforms["mac"]["officialUrl"])
    mac_tag = strip_proto(platforms["mac"]["githubTagUrl"])
    mac_re = re.compile(
        r"(aria:\{beta:\[\{n:'GitHub',u:')[^']*('.*,i:'gh'\}\],\s*free:')[^']*(')",
        re.S,
    )
    m_mac = mac_re.search(txt)
    if not m_mac:
        issues.append(f"{html_path.name}: missing VER.aria Mac block")
    else:
        replaced = mac_re.sub(lambda m: f"{m.group(1)}{mac_tag}{m.group(2)}{mac_off}{m.group(3)}", txt, count=1)
        if replaced != txt:
            issues.append(f"{html_path.name}: VER.aria Mac URL drift")
            txt = replaced

    baked_links_re = re.compile(r"/\*BAKED-START\*/const BAKED=(\{.*?\});/\*BAKED-END\*/")
    m_bl = baked_links_re.search(txt)
    if m_bl:
        b_obj = json.loads(m_bl.group(1))
        links = b_obj.setdefault("__links", {})
        if links.get("aria:beta:0") != mac_tag or links.get("aria:free") != mac_off:
            issues.append(f"{html_path.name}: BAKED __links Mac drift")
            links["aria:beta:0"] = mac_tag
            links["aria:free"] = mac_off
            new_bl = "/*BAKED-START*/const BAKED=" + json.dumps(b_obj, ensure_ascii=False, separators=(",", ":")) + ";/*BAKED-END*/"
            txt = baked_links_re.sub(lambda _: new_bl, txt, count=1)

    if write and txt != orig:
        html_path.write_text(txt, encoding="utf-8")
    return issues


def main() -> int:
    ap = argparse.ArgumentParser(description="Sync Aria 5-platform version badges & download URLs across website")
    ap.add_argument("--and", dest="ver_and", default="", help="Override Android version (e.g. 10.757)")
    ap.add_argument("--win", dest="ver_win", default="", help="Override Windows version (e.g. 20.131)")
    ap.add_argument("--mac", dest="ver_mac", default="", help="Override Mac version (e.g. 90.950)")
    ap.add_argument("--ios", dest="ver_ios", default="", help="Override iOS version (e.g. 1.0.124)")
    ap.add_argument("--hm", dest="ver_hm", default="", help="Override HarmonyOS version (e.g. 5.0.158)")
    ap.add_argument("--no-latest-json", action="store_true", help="Do not auto-pull from aria-magic-voice-download/*/latest.json")
    ap.add_argument("--verify", action="store_true", help="Read-only verification mode (exit 1 on any drift)")
    args = ap.parse_args()

    doc = json.loads(VERSIONS_JSON.read_text(encoding="utf-8"))
    platforms = doc["platforms"]
    manifest_drift: list[str] = []

    if not args.no_latest_json:
        and_latest = DL_REPO / "android/latest.json"
        if and_latest.is_file():
            aj = json.loads(and_latest.read_text(encoding="utf-8"))
            av = norm_v(aj["versionName"])
            a_off = strip_proto(aj["downloadUrl"])
            a_gh = strip_proto(aj["githubFallbackUrl"])
            if platforms["and"]["version"] != av or strip_proto(platforms["and"]["officialUrl"]) != a_off or strip_proto(platforms["and"]["githubUrl"]) != a_gh:
                manifest_drift.append(f"versions.json Android ({platforms['and']['version']}) != android/latest.json ({av})")
                if not args.verify:
                    platforms["and"]["version"] = av
                    platforms["and"]["cards"] = [av, av, av]
                    platforms["and"]["officialUrl"] = a_off
                    platforms["and"]["githubUrl"] = a_gh

        win_latest = DL_REPO / "windows/latest.json"
        if win_latest.is_file():
            wj = json.loads(win_latest.read_text(encoding="utf-8"))
            wv = norm_v(wj["versionName"])
            w_off = strip_proto(wj["downloadUrl"])
            w_gh = strip_proto(wj["githubFallbackUrl"])
            if platforms["win"]["version"] != wv or strip_proto(platforms["win"]["officialUrl"]) != w_off or strip_proto(platforms["win"]["githubUrl"]) != w_gh:
                manifest_drift.append(f"versions.json Windows ({platforms['win']['version']}) != windows/latest.json ({wv})")
                if not args.verify:
                    platforms["win"]["version"] = wv
                    platforms["win"]["cards"] = [wv, wv, wv]
                    platforms["win"]["officialUrl"] = w_off
                    platforms["win"]["githubUrl"] = w_gh

    overrides = {
        "and": args.ver_and,
        "win": args.ver_win,
        "mac": args.ver_mac,
        "ios": args.ver_ios,
        "hm": args.ver_hm,
    }
    for k, val in overrides.items():
        if not val:
            continue
        nv = norm_v(val)
        sv = strip_v(nv)
        platforms[k]["version"] = nv
        platforms[k]["cards"] = [nv, nv, nv]
        if k == "and":
            platforms[k]["officialUrl"] = f"downloads.ariamagicvoice.com/releases/aria/android/{sv}/AriaInputMethod-Android-v{sv}.apk"
            platforms[k]["githubUrl"] = f"github.com/andywu1206/aria-magic-voice-download/releases/download/aria-android-v{sv}-free/AriaInputMethod-Android-v{sv}.apk"
        elif k == "win":
            platforms[k]["officialUrl"] = f"downloads.ariamagicvoice.com/releases/aria/windows/{sv}/Aria.Magic.Voice.v{sv}.exe"
            platforms[k]["githubUrl"] = f"github.com/andywu1206/aria-magic-voice-download/releases/download/aria-windows-v{sv}-free/Aria.Magic.Voice.v{sv}.exe"
        elif k == "mac":
            platforms[k]["officialUrl"] = f"github.com/andywu1206/aria-magic-voice-download/releases/download/aria-magic-voice-mac-v{sv}-free/AriaMagicVoice_Free_Website_v{sv}.dmg"
            platforms[k]["githubTagUrl"] = f"github.com/andywu1206/aria-magic-voice-download/releases/tag/aria-magic-voice-mac-v{sv}-free"

    if not args.verify:
        tz = datetime.timezone(datetime.timedelta(hours=8))
        doc["updatedAt"] = datetime.datetime.now(tz).isoformat(timespec="seconds")
        VERSIONS_JSON.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    issues_idx = sync_html_file(INDEX_HTML, platforms, write=(not args.verify))
    issues_beta = sync_html_file(BETA_HTML, platforms, write=(not args.verify))

    all_issues = manifest_drift + issues_idx + issues_beta
    if args.verify:
        ok = len(all_issues) == 0
        print(json.dumps({
            "mode": "VERIFY",
            "ok": ok,
            "versions": {k: platforms[k]["version"] for k in ("win", "mac", "and", "ios", "hm")},
            "issues": all_issues,
        }, ensure_ascii=False, indent=2))
        return 0 if ok else 1

    # Re-verify after write
    post_issues = sync_html_file(INDEX_HTML, platforms, write=False) + sync_html_file(BETA_HTML, platforms, write=False)
    ok = len(post_issues) == 0
    print(json.dumps({
        "mode": "SYNCED",
        "ok": ok,
        "versions": {k: platforms[k]["version"] for k in ("win", "mac", "and", "ios", "hm")},
        "fixed_count": len(all_issues),
        "remaining_issues": post_issues,
    }, ensure_ascii=False, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
