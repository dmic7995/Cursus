#!/usr/bin/env python3
"""Gemini + Mac Library orchestrator for remaining Cursus module mapping.

Connects:
  1. Your local Cursus git repository (`dmic7995/Cursus`)
  2. Your Mac petroleum library folder (read-only via `mac_lib.py`)
  3. Gemini API (`google-genai`, reading `GEMINI_API_KEY` from env)

Workflow (follows LIBRARY-REFERENCING.txt Sections 4, 6, 7, 8, 12):
  - Respects the budget cap (default 5 articles/modules per run).
  - Maps unmapped Biologia et Psychologia OUTLINE articles with Gemini.
  - Validates new.json (0 problems required).
  - Generates 1-2 FTS5 queries per entry, queries your Mac SQLite index
    read-only in batches of 40, lets Gemini pick verbatim quotes and write
    2-3 sentence "how" bridges, and verifies every quote scores 100 (or >=95
    for hyphenation) via `mac_lib.py check`.
  - Applies changes to the modular repo, rebuilds Hugon_s_Cursus_Tracker.html,
    runs `tools/verify_cursus.py`, and optionally commits & pushes to GitHub.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
MAC_LIB = HERE / "mac_lib.py"
REPO_MAP = HERE / "repo_map.py"


def run_json_cmd(cmd: list[str], stdin_obj: Any | None = None) -> tuple[int, Any]:
    stdin_text = json.dumps(stdin_obj, ensure_ascii=False) if stdin_obj is not None else None
    proc = subprocess.run(
        cmd,
        input=stdin_text,
        text=True,
        capture_output=True,
        cwd=str(REPO_ROOT),
    )
    if proc.stdout.strip():
        try:
            return proc.returncode, json.loads(proc.stdout)
        except json.JSONDecodeError:
            return proc.returncode, {"raw_stdout": proc.stdout, "raw_stderr": proc.stderr}
    return proc.returncode, {"raw_stdout": proc.stdout, "raw_stderr": proc.stderr}


def get_gemini_client():
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY environment variable is not set. "
            "Export it in your shell (never commit keys to the repo)."
        )
    try:
        from google import genai
    except ImportError as exc:
        raise RuntimeError(
            "Install the Gemini SDK first: pip install google-genai rapidfuzz"
        ) from exc
    return genai.Client(api_key=api_key)


def ask_gemini_json(client: Any, model: str, prompt: str) -> Any:
    from google.genai import types

    resp = client.models.generate_content(
        model=model,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.2,
        ),
    )
    return json.loads(resp.text)


def load_ocr_excerpt(ocr_dir: Path | None, article: dict[str, Any], max_chars: int = 12000) -> str:
    """Locate approximate Latin OCR text for an article if ocr_dir is provided."""
    if not ocr_dir or not ocr_dir.is_dir():
        return ""
    search_terms = [
        str(article.get("la") or ""),
        str(article.get("title") or ""),
        str(article.get("ref") or ""),
    ]
    for fname in ("psych.txt", "psych2.txt"):
        fpath = ocr_dir / fname
        if not fpath.is_file():
            continue
        text = fpath.read_text(encoding="utf-8", errors="ignore")
        lower = text.lower()
        for term in search_terms:
            clean = term.strip().lower()
            if len(clean) >= 6:
                idx = lower.find(clean[:40])
                if idx != -1:
                    start = max(0, idx - 500)
                    return text[start : start + max_chars]
    return ""


def map_articles_with_gemini(
    client: Any,
    model: str,
    next_info: dict[str, Any],
    ocr_dir: Path | None,
) -> dict[str, Any]:
    articles = next_info.get("articles_to_map", [])
    ocr_blobs = {
        a.get("id") or a.get("ref") or str(i): load_ocr_excerpt(ocr_dir, a)
        for i, a in enumerate(articles)
    }

    prompt = f"""You are mapping remaining Biologia et Psychologia articles for Hugon's Cursus Philosophicus Natural Philosophy tracker.
Follow LIBRARY-REFERENCING.txt Sections 6 and 7 strictly:
- Catholic sources ONLY from before 1955.
- Never invent citations, page numbers, URLs, or section labels.
- Start new section IDs from: {next_info["next_free_section_id"]}
- Create 4 to 7 entries per article covering every numbered point in Hugon's order.
- Entry IDs follow the pattern p2qXaY-N (Tract II -> p2, Tract III -> p3).
- Every entry MUST include all fields:
  id, sec, ref, pg, kind (one of def|div|con|arg|obj|err|hist|nota),
  la, en, q (Hugon's exact Latin thesis from the OCR), tr, ex,
  pe (petroleum engineering analogy), pd (exact sentence from a petroleum source),
  ps (source key e.g. lake, dai), pl (printed location e.g. "Sec. 11.2.1"),
  br (how the engineering idea pictures Hugon's point),
  lim (where the analogy stops),
  d (list of 2-3 earlier prerequisite entry IDs from existing IDs or earlier in this batch).

Existing tail entry IDs you may reference in "d":
{json.dumps(next_info.get("existing_entry_ids_tail", []))}

Articles to map this run:
{json.dumps(articles, ensure_ascii=False, indent=2)}

OCR excerpts (if available on Mac):
{json.dumps(ocr_blobs, ensure_ascii=False)}

Return a single JSON object with keys: "sections", "entries", "auth", "who", "mig".
"""
    return ask_gemini_json(client, model, prompt)


def reference_entries_with_mac_library(
    client: Any,
    model: str,
    entries_for_ref: list[dict[str, Any]],
    lib_args: list[str],
    run_date: str,
    done_sec_ids: list[str],
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Run Steps 4-7: FTS5 query generation -> Mac SQLite search -> Gemini selection -> check."""
    # Step 4a: Ask Gemini for 1-2 FTS5 queries per entry
    q_prompt = f"""Write 1 to 2 precise SQLite FTS5 queries per entry using quoted phrases joined with AND
(example: "\\"mobility ratio\\" AND \\"displacing fluid\\"").
Target petroleum textbooks, handbooks, lectures, and SPE papers that deepen the analogy for Hugon's point.

Entries:
{json.dumps(entries_for_ref, ensure_ascii=False, indent=2)}

Return JSON mapping entry_id -> list of 1-2 FTS5 query strings.
"""
    queries_map: dict[str, list[str]] = ask_gemini_json(client, model, q_prompt)

    # Step 4b: Query Mac SQLite index in batches of 40 (read-only)
    all_hits: dict[str, list[dict[str, Any]]] = {}
    keys = list(queries_map.keys())
    for i in range(0, len(keys), 40):
        batch = {k: queries_map[k] for k in keys[i : i + 40]}
        rc, res = run_json_cmd(
            [sys.executable, str(MAC_LIB), *lib_args, "search", "2", "300"],
            stdin_obj=batch,
        )
        if rc != 0:
            raise RuntimeError(f"mac_lib.py search failed: {res}")
        all_hits.update(res)

    # Step 5: Ask Gemini to choose best hit and draft verbatim quote + 2-3 sentence "how"
    pick_prompt = f"""Choose at most ONE best library reference per entry from the search snippets below
(skip an entry rather than forcing a weak match; prefer textbooks, handbooks, lectures, theses).
CRITICAL RULES:
- "q" MUST be a contiguous substring copied EXACTLY verbatim from the snippet text.
- "how" MUST be 2 to 3 plain sentences explaining what the passage adds to the tracker's analogy for Hugon's point (and where it stops if relevant). No claims beyond the passage.

Entries:
{json.dumps(entries_for_ref, ensure_ascii=False, indent=2)}

Mac Library Search Hits:
{json.dumps(all_hits, ensure_ascii=False, indent=2)}

Return a JSON list of objects: [{{"tr": "nat", "k": entry_id, "d": doc_id, "p": page, "q": exact_quote, "how": bridge_text}}]
"""
    raw_refs: list[dict[str, Any]] = ask_gemini_json(client, model, pick_prompt)

    # Step 6: Verify every quotation against petro_index.sqlite
    check_payload = [
        {"k": r["k"], "d": r["d"], "p": r["p"], "q": r["q"]} for r in raw_refs
    ]
    _, check_res = run_json_cmd(
        [sys.executable, str(MAC_LIB), *lib_args, "check"], stdin_obj=check_payload
    )
    score_by_key = {
        (r["k"], str(r["d"]), str(r["p"])): r["score"]
        for r in check_res.get("results", [])
    }

    verified_refs = [
        r
        for r in raw_refs
        if score_by_key.get((r["k"], str(r["d"]), str(r["p"])), 0) >= 95
    ]

    doc_ids = sorted({str(r["d"]) for r in verified_refs if str(r["d"]) != "0"})
    rc, meta = run_json_cmd(
        [sys.executable, str(MAC_LIB), *lib_args, "meta"], stdin_obj=doc_ids
    )
    if rc != 0:
        raise RuntimeError(f"mac_lib.py meta failed: {meta}")

    picks = {
        "date": run_date,
        "refs": verified_refs,
        "done": {"logic": [], "nat": done_sec_ids},
    }
    return picks, meta


def main() -> int:
    p = argparse.ArgumentParser(
        description="Run Gemini Cursus mapping + Mac library referencing against dmic7995/Cursus."
    )
    p.add_argument("--count", type=int, default=5, help="Max modules/articles this run (cap: 5)")
    p.add_argument("--model", default="gemini-2.5-pro", help="Gemini model name")
    p.add_argument("--db", help="Explicit path to petro_index.sqlite")
    p.add_argument("--library-dir", help="Path to Mac 'Petroleum Stuff' folder")
    p.add_argument("--ocr-dir", type=Path, default=None, help="Folder containing psych.txt / psych2.txt")
    p.add_argument("--petro-dir", type=Path, default=None, help="Folder containing petroleum source .txt files")
    p.add_argument("--dry-run", action="store_true", help="Generate and verify without modifying repo files")
    p.add_argument("--push", action="store_true", help="Commit and push changes to origin main after verify passes")
    args = p.parse_args()

    lib_args: list[str] = []
    if args.db:
        lib_args.extend(["--db", args.db])
    if args.library_dir:
        lib_args.extend(["--library-dir", args.library_dir])

    # 1. Verify Mac library connection (read-only)
    rc, ping = run_json_cmd([sys.executable, str(MAC_LIB), *lib_args, "ping"])
    if rc != 0 or not ping.get("ok"):
        print(f"Mac library unavailable: {ping}", file=sys.stderr)
        return 1
    print(f"Connected read-only to Mac library: {ping['docs']} docs, {ping['pages']} pages")

    # 2. Check next modules/articles to map
    rc, next_info = run_json_cmd([sys.executable, str(REPO_MAP), "next", str(args.count)])
    if rc != 0:
        print(f"repo_map.py next failed: {next_info}", file=sys.stderr)
        return 1

    if not next_info["unreferenced_sections"] and not next_info["articles_to_map"]:
        print("All Logic and Natural Philosophy modules are mapped and referenced!")
        return 0

    client = get_gemini_client()
    run_date = dt.date.today().isoformat()
    date_label = dt.date.today().strftime("%-d %b %Y")

    with tempfile.TemporaryDirectory(prefix="cursus_gemini_") as tmp:
        tmp_dir = Path(tmp)
        new_json_path: Path | None = None
        entries_for_ref: list[dict[str, Any]] = []
        done_sec_ids: list[str] = []
        mapped_titles: list[str] = []

        # Collect any unreferenced already-mapped sections
        for sec in next_info["unreferenced_sections"]:
            done_sec_ids.append(sec["id"])
            for e in sec["entries"]:
                entries_for_ref.append(e)

        # Map new Biologia et Psychologia articles if any
        if next_info["articles_to_map"]:
            print(f"Mapping {len(next_info['articles_to_map'])} Biologia et Psychologia articles with {args.model}...")
            new_data = map_articles_with_gemini(client, args.model, next_info, args.ocr_dir)
            new_json_path = tmp_dir / "new.json"
            new_json_path.write_text(json.dumps(new_data, ensure_ascii=False, indent=2), encoding="utf-8")

            val_cmd = [sys.executable, str(REPO_MAP), "validate", str(new_json_path)]
            if args.ocr_dir:
                val_cmd.extend(["--ocr-dir", str(args.ocr_dir)])
            if args.petro_dir:
                val_cmd.extend(["--petro-dir", str(args.petro_dir)])

            rc, val_res = run_json_cmd(val_cmd)
            if rc != 0 or not val_res.get("ok"):
                print(f"Validation failed ({val_res.get('problems_count')} problems):", file=sys.stderr)
                print(json.dumps(val_res, ensure_ascii=False, indent=2), file=sys.stderr)
                return 1

            for s in new_data.get("sections", []):
                done_sec_ids.append(s["id"])
                mapped_titles.append(s.get("title") or s.get("t") or s["id"])
            for e in new_data.get("entries", []):
                entries_for_ref.append(
                    {"id": e["id"], "H": e.get("en") or e.get("la", ""), "P": e.get("pe", "")}
                )

        # Reference all entries against Mac library
        print(f"Referencing {len(entries_for_ref)} entries against Mac petroleum library...")
        picks, meta = reference_entries_with_mac_library(
            client, args.model, entries_for_ref, lib_args, run_date, done_sec_ids
        )

        picks_path = tmp_dir / "picks.json"
        meta_path = tmp_dir / "meta.json"
        picks_path.write_text(json.dumps(picks, ensure_ascii=False, indent=2), encoding="utf-8")
        meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

        if args.dry_run:
            print("Dry run complete. Verified output summary:")
            print(
                json.dumps(
                    {
                        "mapped_sections": mapped_titles,
                        "verified_refs": len(picks["refs"]),
                        "done_sec_ids": done_sec_ids,
                    },
                    indent=2,
                )
            )
            return 0

        # Apply edits to modular repo
        if new_json_path is not None:
            rc, res = run_json_cmd([sys.executable, str(REPO_MAP), "addmap", str(new_json_path)])
            if rc != 0:
                print(f"addmap failed: {res}", file=sys.stderr)
                return 1

        rc, res = run_json_cmd(
            [sys.executable, str(REPO_MAP), "addlib", str(picks_path), str(meta_path)]
        )
        if rc != 0:
            print(f"addlib failed: {res}", file=sys.stderr)
            return 1

        note_text = f"Library references & mapped articles ({', '.join(done_sec_ids)})."
        run_json_cmd([sys.executable, str(REPO_MAP), "note", "nat", date_label, note_text])

    # Rebuild single-file backup and verify repo integrity
    subprocess.run([sys.executable, "-I", "tools/build_single.py"], cwd=str(REPO_ROOT), check=True)
    subprocess.run([sys.executable, "-I", "tools/verify_cursus.py"], cwd=str(REPO_ROOT), check=True)

    if args.push:
        msg = f"Map & reference Natural Philosophy modules ({', '.join(done_sec_ids)})"
        subprocess.run(["git", "add", "data/", "pages/", "assets/manifest.json", "Hugon_s_Cursus_Tracker.html"], cwd=str(REPO_ROOT), check=True)
        subprocess.run(["git", "commit", "-m", msg], cwd=str(REPO_ROOT), check=True)
        subprocess.run(["git", "push", "origin", "main"], cwd=str(REPO_ROOT), check=True)
        print(f"Pushed commit: {msg}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
