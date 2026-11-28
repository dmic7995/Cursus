#!/usr/bin/env python3
"""Repo-native Cursus mapper and verifier for dmic7995/Cursus.

Replaces the legacy single-file `cursus.py` and `vmap.py` scripts so new
Biologia et Psychologia articles and petroleum library references write
directly to the modular GitHub Pages layout documented in CONTEXT.md and
LIBRARY-REFERENCING.txt (Sections 3, 6, 7, 12).
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

try:
    from rapidfuzz import fuzz as _rf_fuzz
except ImportError:
    _rf_fuzz = None

REPO_ROOT = Path(__file__).resolve().parents[2]
MAX_PART_BYTES = 400_000  # Stay safely below GitHub's 500 KB / 1 MB ceiling
VALID_KINDS = {"def", "div", "con", "arg", "obj", "err", "hist", "nota"}
REQUIRED_ENTRY_FIELDS = {
    "id",
    "sec",
    "ref",
    "pg",
    "kind",
    "la",
    "en",
    "q",
    "tr",
    "ex",
    "pe",
    "pd",
    "ps",
    "pl",
    "br",
    "lim",
    "d",
}


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: Any, compact: bool = True) -> None:
    if compact:
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    else:
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    path.write_text(text, encoding="utf-8")


def natural_entry_parts(repo_root: Path) -> list[Path]:
    entries_dir = repo_root / "data" / "natural" / "entries"
    return sorted(entries_dir.glob("part-*.json"))


def load_all_natural_entries(repo_root: Path) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for part in natural_entry_parts(repo_root):
        entries.extend(load_json(part))
    return entries


def extract_js_const_json(html: str, name: str) -> tuple[Any, tuple[int, int]]:
    """Extract a `const NAME = ...;` JSON literal and its character span."""
    pattern = re.compile(rf"(const\s+{re.escape(name)}\s*=\s*)")
    m = pattern.search(html)
    if not m:
        raise ValueError(f"Could not find `const {name} =` in HTML.")
    start_val = m.end()
    decoder = json.JSONDecoder()
    obj, end_offset = decoder.raw_decode(html, start_val)
    return obj, (start_val, end_offset)


def replace_js_const_json(html: str, name: str, value: Any) -> str:
    _, (start_val, end_val) = extract_js_const_json(html, name)
    encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    encoded = encoded.replace("</", "<\\/").replace("<!--", "<\\!--")
    return html[:start_val] + encoded + html[end_val:]


def flatten_outline(outline: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Flatten grouped OUTLINE rows `[{g, vol, items: [[id, art, la, en, pg], ...]}]`."""
    flat: list[dict[str, Any]] = []
    for group in outline:
        g_name = group.get("g", "")
        vol = group.get("vol", "")
        items = group.get("items")
        if isinstance(items, list):
            for row in items:
                if isinstance(row, list) and len(row) >= 4:
                    flat.append(
                        {
                            "id": row[0],
                            "art": row[1],
                            "la": row[2],
                            "en": row[3],
                            "pg": row[4] if len(row) > 4 else "",
                            "group": g_name,
                            "vol": vol,
                        }
                    )
        elif isinstance(group, dict) and group.get("id"):
            flat.append(group)
    return flat


def next_free_section_id(sections: list[dict[str, Any]]) -> str:
    nums = []
    for s in sections:
        m = re.match(r"^S(\d+)$", str(s.get("id", "")))
        if m:
            nums.append(int(m.group(1)))
    return f"S{(max(nums) if nums else 0) + 1}"


def normalize_latin(text: str) -> str:
    """Normalize Latin per LIBRARY-REFERENCING.txt Section 7."""
    s = re.sub(r"-\s*\n\s*", "", text)
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.lower()
    s = s.replace("æ", "ae").replace("œ", "oe")
    s = s.replace("j", "i").replace("v", "u")
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_english(text: str) -> str:
    s = re.sub(r"-\s*\n\s*", "", text)
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^a-z0-9]+", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def partial_ratio_score(needle: str, haystack: str) -> float:
    if not needle or not haystack:
        return 0.0
    if needle in haystack:
        return 100.0
    if _rf_fuzz is not None:
        return float(_rf_fuzz.partial_ratio(needle, haystack))
    matcher = difflib.SequenceMatcher(None, needle, haystack, autojunk=False)
    m = matcher.find_longest_match(0, len(needle), 0, len(haystack))
    start = max(0, m.b - m.a)
    end = min(len(haystack), start + len(needle) + 20)
    return difflib.SequenceMatcher(None, needle, haystack[start:end], autojunk=False).ratio() * 100.0


def format_lib_title(raw_title: str) -> str:
    """Format library title per Section 3: underscores -> spaces, ' - ' -> en dash."""
    return raw_title.replace("_", " ").replace(" - ", " – ").strip()


def format_lib_pg(path: str, page: Any) -> str:
    """Format pg label per Section 3: pptx -> slide N, pdf -> PDF p. N, else page N."""
    lower = (path or "").lower()
    if lower.endswith(".pptx") or lower.endswith(".ppt"):
        return f"slide {page}"
    if lower.endswith(".pdf"):
        return f"PDF p. {page}"
    return f"page {page}"


def cmd_status(repo_root: Path) -> int:
    logic_lib = load_json(repo_root / "data" / "logica" / "lib.json")
    nat_lib = load_json(repo_root / "data" / "natural" / "lib.json")
    sections = load_json(repo_root / "data" / "natural" / "sections.json")
    entries = load_all_natural_entries(repo_root)
    nat_html = (repo_root / "pages" / "natural.html").read_text(encoding="utf-8")

    try:
        outline, _ = extract_js_const_json(nat_html, "OUTLINE")
    except ValueError:
        outline = []

    flat_outline = flatten_outline(outline)
    unreferenced_secs = [
        s["id"] for s in sections if s["id"] not in nat_lib.get("done", {})
    ]

    summary = {
        "logic": {
            "modules_done": len(logic_lib.get("done", {})),
            "entries_with_refs": len(logic_lib.get("e", {})),
            "total_refs": sum(len(v) for v in logic_lib.get("e", {}).values()),
        },
        "natural": {
            "mapped_sections": len(sections),
            "mapped_entries": len(entries),
            "sections_referenced": len(nat_lib.get("done", {})),
            "unreferenced_mapped_sections": unreferenced_secs,
            "outline_groups_remaining": len(outline),
            "outline_articles_remaining": len(flat_outline),
            "next_free_section_id": next_free_section_id(sections),
            "total_refs": sum(len(v) for v in nat_lib.get("e", {}).values()),
        },
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


def cmd_next(repo_root: Path, count: int) -> int:
    count = max(1, min(count, 5))  # Enforce Section 8 budget cap (max 5/run)
    nat_lib = load_json(repo_root / "data" / "natural" / "lib.json")
    sections = load_json(repo_root / "data" / "natural" / "sections.json")
    entries = load_all_natural_entries(repo_root)
    nat_html = (repo_root / "pages" / "natural.html").read_text(encoding="utf-8")

    try:
        outline, _ = extract_js_const_json(nat_html, "OUTLINE")
    except ValueError:
        outline = []

    done_secs = set(nat_lib.get("done", {}).keys())
    unreferenced = [s for s in sections if s["id"] not in done_secs][:count]

    by_sec: dict[str, list[dict[str, Any]]] = {}
    for e in entries:
        by_sec.setdefault(e["sec"], []).append(
            {
                "id": e["id"],
                "H": e.get("en") or e.get("la", ""),
                "P": e.get("pe", ""),
            }
        )

    need_to_map = max(0, count - len(unreferenced))
    to_map = flatten_outline(outline)[:need_to_map]

    out = {
        "budget_cap": count,
        "next_free_section_id": next_free_section_id(sections),
        "unreferenced_sections": [
            {
                "id": s["id"],
                "title": s.get("title") or s.get("t", ""),
                "entries": by_sec.get(s["id"], []),
            }
            for s in unreferenced
        ],
        "articles_to_map": to_map,
        "existing_entry_ids_tail": [e["id"] for e in entries[-40:]],
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))
    return 0


def cmd_validate(
    repo_root: Path,
    new_json_path: Path,
    ocr_dir: Path | None = None,
    petro_dir: Path | None = None,
) -> int:
    data = load_json(new_json_path)
    problems: list[str] = []

    sections = load_json(repo_root / "data" / "natural" / "sections.json")
    entries = load_all_natural_entries(repo_root)
    existing_sec_ids = {s["id"] for s in sections}
    existing_entry_ids = {e["id"] for e in entries}

    new_secs = data.get("sections", [])
    new_entries = data.get("entries", [])

    if not new_secs:
        problems.append("new.json has no 'sections'.")
    if not new_entries:
        problems.append("new.json has no 'entries'.")

    seen_new_secs: set[str] = set()
    for s in new_secs:
        sid = s.get("id")
        if not sid:
            problems.append("Section missing 'id'.")
        elif sid in existing_sec_ids or sid in seen_new_secs:
            problems.append(f"Duplicate section id: {sid}")
        seen_new_secs.add(str(sid))

    ocr_texts: list[str] = []
    if ocr_dir and ocr_dir.is_dir():
        for name in ("psych.txt", "psych2.txt"):
            f = ocr_dir / name
            if f.is_file():
                ocr_texts.append(normalize_latin(f.read_text(encoding="utf-8", errors="ignore")))

    petro_texts: dict[str, str] = {}
    if petro_dir and petro_dir.is_dir():
        for f in petro_dir.glob("*.txt"):
            petro_texts[f.stem.lower()] = normalize_english(
                f.read_text(encoding="utf-8", errors="ignore")
            )

    seen_new_entries: set[str] = set()
    all_valid_prereqs = existing_entry_ids | {e.get("id") for e in new_entries if e.get("id")}

    for e in new_entries:
        eid = e.get("id", "<missing-id>")
        missing = REQUIRED_ENTRY_FIELDS - set(e.keys())
        if missing:
            problems.append(f"Entry {eid} missing required fields: {sorted(missing)}")
        if eid in existing_entry_ids or eid in seen_new_entries:
            problems.append(f"Duplicate entry id: {eid}")
        seen_new_entries.add(eid)

        if e.get("sec") not in seen_new_secs and e.get("sec") not in existing_sec_ids:
            problems.append(f"Entry {eid} references unknown section: {e.get('sec')}")

        if e.get("kind") not in VALID_KINDS:
            problems.append(f"Entry {eid} has invalid kind: {e.get('kind')}")

        prereqs = e.get("d", [])
        if not isinstance(prereqs, list):
            problems.append(f"Entry {eid} field 'd' must be a list of prerequisite IDs.")
        else:
            for dep in prereqs:
                if dep not in all_valid_prereqs:
                    problems.append(f"Entry {eid} has unknown prerequisite id: {dep}")

        raw_dump = json.dumps(e, ensure_ascii=False)
        if "</script" in raw_dump.lower():
            problems.append(f"Entry {eid} contains unescaped </script> tag.")

        if ocr_texts and e.get("q"):
            norm_q = normalize_latin(str(e["q"]))
            best = max(partial_ratio_score(norm_q, txt) for txt in ocr_texts)
            if best < 90.0:
                problems.append(
                    f"Entry {eid} Latin quote 'q' scored {best:.1f} (< 90) against OCR."
                )

        ps_key = str(e.get("ps", "")).lower()
        if petro_texts and ps_key in petro_texts and e.get("pd"):
            norm_pd = normalize_english(str(e["pd"]))
            sc = partial_ratio_score(norm_pd, petro_texts[ps_key])
            if sc < 90.0:
                problems.append(
                    f"Entry {eid} petroleum quote 'pd' scored {sc:.1f} (< 90) against '{ps_key}'."
                )

    result = {
        "ok": len(problems) == 0,
        "problems_count": len(problems),
        "sections_checked": len(new_secs),
        "entries_checked": len(new_entries),
        "ocr_checked": bool(ocr_texts),
        "petro_checked": bool(petro_texts),
        "problems": problems,
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if not problems else 1


def cmd_addmap(repo_root: Path, new_json_path: Path) -> int:
    data = load_json(new_json_path)
    new_secs: list[dict[str, Any]] = data.get("sections", [])
    new_entries: list[dict[str, Any]] = data.get("entries", [])
    new_auth: dict[str, Any] = data.get("auth", {})
    new_who: dict[str, Any] = data.get("who", {})
    new_mig: dict[str, Any] = data.get("mig", {})

    # 1. Update data/natural/sections.json
    sec_path = repo_root / "data" / "natural" / "sections.json"
    sections = load_json(sec_path)
    sections.extend(new_secs)
    save_json(sec_path, sections)

    # 2. Append entries to data/natural/entries/part-NN.json (split near 400 KB)
    parts = natural_entry_parts(repo_root)
    if not parts:
        raise FileNotFoundError("No data/natural/entries/part-*.json files found.")
    latest_part = parts[-1]
    part_entries = load_json(latest_part)
    created_new_part: str | None = None

    for entry in new_entries:
        candidate = part_entries + [entry]
        encoded_size = len(
            json.dumps(candidate, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        )
        if encoded_size > MAX_PART_BYTES and part_entries:
            save_json(latest_part, part_entries)
            next_num = int(re.search(r"part-(\d+)\.json$", latest_part.name).group(1)) + 1
            latest_part = latest_part.parent / f"part-{next_num:02d}.json"
            created_new_part = f"data/natural/entries/{latest_part.name}"
            part_entries = [entry]
        else:
            part_entries = candidate

    save_json(latest_part, part_entries)

    if created_new_part:
        manifest_path = repo_root / "assets" / "manifest.json"
        if manifest_path.is_file():
            manifest = load_json(manifest_path)
            nat_parts = (
                manifest.get("natural", {}).get("entries")
                if isinstance(manifest.get("natural"), dict)
                else None
            )
            if isinstance(nat_parts, list) and created_new_part not in nat_parts:
                nat_parts.append(created_new_part)
                save_json(manifest_path, manifest, compact=False)

    # 3. Merge data/natural/authorities.json
    if new_auth:
        auth_path = repo_root / "data" / "natural" / "authorities.json"
        if auth_path.is_file():
            auth = load_json(auth_path)
            if isinstance(auth, dict):
                auth.update(new_auth)
                save_json(auth_path, auth)

    # 4. Surgically update grouped OUTLINE, WHO, MIG, and entry count in pages/natural.html
    nat_html_path = repo_root / "pages" / "natural.html"
    html = nat_html_path.read_text(encoding="utf-8")

    mapped_outline_ids = set(new_mig.keys())
    if mapped_outline_ids:
        try:
            outline, _ = extract_js_const_json(html, "OUTLINE")
            updated_outline: list[dict[str, Any]] = []
            for group in outline:
                if isinstance(group, dict) and isinstance(group.get("items"), list):
                    remaining_items = [
                        row
                        for row in group["items"]
                        if not (isinstance(row, list) and row and row[0] in mapped_outline_ids)
                    ]
                    if remaining_items:
                        new_group = dict(group)
                        new_group["items"] = remaining_items
                        updated_outline.append(new_group)
                elif isinstance(group, dict):
                    if group.get("id") not in mapped_outline_ids:
                        updated_outline.append(group)
            html = replace_js_const_json(html, "OUTLINE", updated_outline)
        except ValueError:
            pass

        try:
            mig, _ = extract_js_const_json(html, "MIG")
            if isinstance(mig, dict):
                mig.update(new_mig)
                html = replace_js_const_json(html, "MIG", mig)
        except ValueError:
            pass

    if new_who:
        try:
            who, _ = extract_js_const_json(html, "WHO")
            if isinstance(who, dict):
                who.update(new_who)
                html = replace_js_const_json(html, "WHO", who)
        except ValueError:
            pass

    all_entries = load_all_natural_entries(repo_root)
    total_entries = len(all_entries)
    psych_sec_ids = {s["id"] for s in sections if s.get("vol") == "psych"}
    psych_entries = sum(1 for e in all_entries if e.get("sec") in psych_sec_ids)
    html = re.sub(
        r"Biologia et Psychologia \(\d+ entries so far\)",
        f"Biologia et Psychologia ({psych_entries} entries so far)",
        html,
    )

    try:
        verify, _ = extract_js_const_json(html, "VERIFY")
        if isinstance(verify, dict):
            verify["n"] = int(verify.get("n", 0)) + len(new_entries)
            verify["total"] = int(verify.get("total", 0)) + len(new_entries)
            if new_auth:
                added_auth = sum(len(v) for v in new_auth.values() if isinstance(v, list))
                verify["an"] = int(verify.get("an", 0)) + added_auth
            html = replace_js_const_json(html, "VERIFY", verify)
    except ValueError:
        pass

    nat_html_path.write_text(html, encoding="utf-8")
    print(
        json.dumps(
            {
                "ok": True,
                "sections_added": len(new_secs),
                "entries_added": len(new_entries),
                "total_natural_entries": total_entries,
                "new_part_created": created_new_part,
            },
            indent=2,
        )
    )
    return 0


def cmd_addlib(repo_root: Path, picks_path: Path, meta_path: Path) -> int:
    picks = load_json(picks_path)
    meta = load_json(meta_path)
    run_date = picks["date"]

    targets = {
        "logic": repo_root / "data" / "logica" / "lib.json",
        "nat": repo_root / "data" / "natural" / "lib.json",
    }
    loaded = {tr: load_json(path) for tr, path in targets.items()}
    added_counts = {"logic": 0, "nat": 0}

    for ref in picks.get("refs", []):
        tr = ref["tr"]
        key = ref["k"]
        doc_id = str(ref["d"])
        page = ref["p"]
        quote = ref["q"]
        how = ref["how"]

        if doc_id == "0":
            title = ref.get("t", "Online – Reference")
            if not title.startswith("Online – "):
                title = f"Online – {title}"
            path_str = ref.get("path", "")
            pg_str = "online"
        else:
            raw_title, path_str = meta[doc_id]
            title = format_lib_title(raw_title)
            pg_str = format_lib_pg(path_str, page)

        entry_obj = {
            "t": title,
            "pg": pg_str,
            "path": path_str,
            "q": quote,
            "how": how,
            "doc": doc_id,
            "p": page,
        }

        existing = loaded[tr].setdefault("e", {}).setdefault(key, [])
        dup = any(
            str(x.get("doc")) == doc_id and str(x.get("p")) == str(page) and x.get("q") == quote
            for x in existing
        )
        if not dup:
            existing.append(entry_obj)
            added_counts[tr] += 1

    for tr, mod_ids in picks.get("done", {}).items():
        done_map = loaded[tr].setdefault("done", {})
        for mid in mod_ids:
            done_map[mid] = run_date

    for tr, path in targets.items():
        save_json(path, loaded[tr])

    print(
        json.dumps(
            {"ok": True, "date": run_date, "refs_added": added_counts},
            indent=2,
        )
    )
    return 0


def cmd_note(repo_root: Path, tracker: str, date_str: str, message: str) -> int:
    html_path = repo_root / "pages" / ("logic.html" if tracker == "logic" else "natural.html")
    html = html_path.read_text(encoding="utf-8")
    versions, _ = extract_js_const_json(html, "VERSIONS")
    if not isinstance(versions, list):
        raise ValueError("VERSIONS is not a JSON list.")
    versions.insert(0, [date_str, message])
    html = replace_js_const_json(html, "VERSIONS", versions)
    html_path.write_text(html, encoding="utf-8")
    print(json.dumps({"ok": True, "tracker": tracker, "date": date_str, "message": message}))
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Repo-native Cursus mapper and verifier.")
    p.add_argument("--repo", default=str(REPO_ROOT), help="Path to Cursus repo root")
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("status", help="Show mapping and library referencing counts.")

    s_next = sub.add_parser("next", help="List next up to 5 modules/articles to process.")
    s_next.add_argument("count", nargs="?", type=int, default=5)

    s_val = sub.add_parser("validate", help="Validate new.json against schema and OCR/sources.")
    s_val.add_argument("new_json", type=Path)
    s_val.add_argument("--ocr-dir", type=Path, default=None)
    s_val.add_argument("--petro-dir", type=Path, default=None)

    s_map = sub.add_parser("addmap", help="Merge validated new.json into repo modules.")
    s_map.add_argument("new_json", type=Path)

    s_lib = sub.add_parser("addlib", help="Merge verified picks.json + meta.json into lib.json.")
    s_lib.add_argument("picks_json", type=Path)
    s_lib.add_argument("meta_json", type=Path)

    s_note = sub.add_parser("note", help="Add a changelog entry to VERSIONS.")
    s_note.add_argument("tracker", choices=["logic", "nat"])
    s_note.add_argument("date_str")
    s_note.add_argument("message")
    return p


def main() -> int:
    args = build_parser().parse_args()
    repo_root = Path(args.repo).resolve()

    if args.cmd == "status":
        return cmd_status(repo_root)
    if args.cmd == "next":
        return cmd_next(repo_root, args.count)
    if args.cmd == "validate":
        return cmd_validate(repo_root, args.new_json, args.ocr_dir, args.petro_dir)
    if args.cmd == "addmap":
        return cmd_addmap(repo_root, args.new_json)
    if args.cmd == "addlib":
        return cmd_addlib(repo_root, args.picks_json, args.meta_json)
    if args.cmd == "note":
        return cmd_note(repo_root, args.tracker, args.date_str, args.message)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
