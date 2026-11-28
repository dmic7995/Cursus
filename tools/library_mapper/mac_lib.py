#!/usr/bin/env python3
"""Read-only connector to Daniel's Mac petroleum library SQLite FTS5 index.

Implements the library search, context expansion, quotation verification, and
metadata lookup commands specified in LIBRARY-REFERENCING.txt (Sections 2a, 4, 7).

STRICT READ-ONLY GUARANTEE:
- Opens petro_index.sqlite exclusively with SQLite URI `?mode=ro`.
- Never writes, moves, modifies, or deletes anything inside the library folder.
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import sqlite3
import sys
from pathlib import Path
from typing import Any

SKIP_PATTERN = re.compile(
    r"\b(solution|solutions|hmwk|homework|exam|exams|test|tests|quiz|quizzes|manual|syllabus)\b",
    re.IGNORECASE,
)

DEFAULT_CANDIDATES = [
    "~/Petroleum Stuff/_Claude Reference Index/petro_index.sqlite",
    "~/mnt/Petroleum Stuff/_Claude Reference Index/petro_index.sqlite",
    "~/Documents/Petroleum Stuff/_Claude Reference Index/petro_index.sqlite",
    "~/Desktop/Petroleum Stuff/_Claude Reference Index/petro_index.sqlite",
]


def resolve_db_path(db_arg: str | None = None, lib_dir: str | None = None) -> Path:
    """Locate petro_index.sqlite from CLI flags, env vars, or standard Mac paths."""
    if db_arg:
        p = Path(db_arg).expanduser().resolve()
        if p.is_file():
            return p
        raise FileNotFoundError(f"SQLite index not found at --db path: {p}")

    env_db = os.environ.get("CURSUS_PETRO_DB")
    if env_db:
        p = Path(env_db).expanduser().resolve()
        if p.is_file():
            return p

    base_dir = lib_dir or os.environ.get("CURSUS_LIBRARY_DIR")
    if base_dir:
        base = Path(base_dir).expanduser().resolve()
        for rel in (
            "_Claude Reference Index/petro_index.sqlite",
            "petro_index.sqlite",
            "Petroleum Stuff/_Claude Reference Index/petro_index.sqlite",
        ):
            candidate = base / rel
            if candidate.is_file():
                return candidate
        raise FileNotFoundError(
            f"petro_index.sqlite not found inside library folder: {base}"
        )

    for raw in DEFAULT_CANDIDATES:
        p = Path(raw).expanduser()
        if p.is_file():
            return p.resolve()

    raise FileNotFoundError(
        "Could not locate petro_index.sqlite. Set CURSUS_LIBRARY_DIR to your Mac "
        "'Petroleum Stuff' folder or pass --db /path/to/petro_index.sqlite."
    )


def connect_ro(db_path: Path) -> sqlite3.Connection:
    """Open the SQLite database strictly read-only."""
    uri = f"file:{db_path.as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row
    return conn


def normalize_alnum(text: str) -> str:
    """Lowercase and strip everything except ASCII/Unicode letters and digits."""
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def extract_snippet(body: str, query: str, width: int = 300) -> str:
    """Extract a clean snippet of `width` chars centered around the first matched term."""
    clean = re.sub(r"\s+", " ", body or "").strip()
    if len(clean) <= width:
        return clean

    terms = re.findall(r'"([^"]+)"|([A-Za-z0-9_-]{3,})', query)
    flat_terms = [
        (a or b).strip()
        for a, b in terms
        if (a or b).strip().upper() not in {"AND", "OR", "NOT", "NEAR"}
    ]

    pos = -1
    lower_body = clean.lower()
    for term in flat_terms:
        idx = lower_body.find(term.lower())
        if idx != -1:
            pos = idx
            break

    if pos == -1:
        return clean[:width]

    half = width // 2
    start = max(0, pos - half)
    end = min(len(clean), start + width)
    start = max(0, end - width)
    return clean[start:end]


def cmd_ping(conn: sqlite3.Connection, db_path: Path) -> int:
    docs_count = conn.execute("SELECT COUNT(*) FROM docs").fetchone()[0]
    pages_count = conn.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
    print(
        json.dumps(
            {
                "ok": True,
                "mode": "read-only",
                "db": str(db_path),
                "docs": docs_count,
                "pages": pages_count,
            },
            indent=2,
        )
    )
    return 0


def cmd_search(
    conn: sqlite3.Connection, max_hits: int = 2, snippet_chars: int = 300
) -> int:
    """Read `{key: [query, ...]}` JSON from stdin and emit deduplicated FTS5 hits."""
    payload: dict[str, list[str]] = json.load(sys.stdin)
    results: dict[str, list[dict[str, Any]]] = {}

    sql = """
        SELECT p.doc_id, p.page, p.body, d.title, d.path, p.score
        FROM (
            SELECT doc_id, page, body, bm25(pages) AS score
            FROM pages
            WHERE pages MATCH ?
            ORDER BY score
            LIMIT ?
        ) p
        JOIN docs d ON d.id = p.doc_id
        ORDER BY p.score
    """
    fallback_sql = """
        SELECT p.doc_id, p.page, p.body, d.title, d.path, p.score
        FROM (
            SELECT doc_id, page, body, rank AS score
            FROM pages
            WHERE pages MATCH ?
            ORDER BY rank
            LIMIT ?
        ) p
        JOIN docs d ON d.id = p.doc_id
        ORDER BY p.score
    """

    for key, queries in payload.items():
        key_hits: list[dict[str, Any]] = []
        seen_docs: set[str] = set()
        seen_titles: set[str] = set()

        for q in queries:
            rows = []
            try:
                rows = conn.execute(sql, (q, max_hits * 12)).fetchall()
            except sqlite3.OperationalError:
                try:
                    rows = conn.execute(fallback_sql, (q, max_hits * 12)).fetchall()
                except sqlite3.OperationalError as exc:
                    key_hits.append({"error": str(exc), "query": q})
                    continue

            added_for_query = 0
            for r in rows:
                doc_id = str(r["doc_id"])
                title = str(r["title"] or "")
                path = str(r["path"] or "")
                norm_title = title.strip().lower()

                if SKIP_PATTERN.search(title) or SKIP_PATTERN.search(path):
                    continue
                if doc_id in seen_docs or norm_title in seen_titles:
                    continue

                seen_docs.add(doc_id)
                seen_titles.add(norm_title)
                snippet = extract_snippet(str(r["body"] or ""), q, snippet_chars)
                key_hits.append(
                    {
                        "doc": doc_id,
                        "p": r["page"],
                        "title": title,
                        "path": path,
                        "query": q,
                        "formatted": f"[{doc_id}|{r['page']}] {title} :: {snippet}",
                        "snippet": snippet,
                    }
                )
                added_for_query += 1
                if added_for_query >= max_hits:
                    break

        results[key] = key_hits

    print(json.dumps(results, ensure_ascii=False, indent=2))
    return 0


def fetch_page_row(
    conn: sqlite3.Connection, doc_id: Any, page: Any, with_doc: bool = False
) -> sqlite3.Row | None:
    """Fast lookup of a page body using `pmap` rowid index when available."""
    try:
        d_int, p_int = int(doc_id), int(page)
    except (TypeError, ValueError):
        d_int, p_int = doc_id, page

    if with_doc:
        try:
            row = conn.execute(
                """
                SELECT p.body, d.title, d.path
                FROM pmap m
                JOIN pages p ON p.rowid = m.rid
                JOIN docs d ON d.id = m.doc
                WHERE m.doc = ? AND m.page = ?
                LIMIT 1
                """,
                (d_int, p_int),
            ).fetchone()
            if row:
                return row
        except sqlite3.OperationalError:
            pass
        return conn.execute(
            """
            SELECT p.body, d.title, d.path
            FROM pages p
            JOIN docs d ON d.id = p.doc_id
            WHERE p.doc_id = ? AND p.page = ?
            LIMIT 1
            """,
            (d_int, p_int),
        ).fetchone()

    try:
        row = conn.execute(
            """
            SELECT p.body
            FROM pmap m
            JOIN pages p ON p.rowid = m.rid
            WHERE m.doc = ? AND m.page = ?
            LIMIT 1
            """,
            (d_int, p_int),
        ).fetchone()
        if row:
            return row
    except sqlite3.OperationalError:
        pass
    return conn.execute(
        "SELECT body FROM pages WHERE doc_id = ? AND page = ? LIMIT 1",
        (d_int, p_int),
    ).fetchone()


def cmd_ctx(
    conn: sqlite3.Connection, doc_id: str, page: str, width: int = 800, needle: str = ""
) -> int:
    """Return expanded context from a specific (doc_id, page) when a sentence is cut off."""
    row = fetch_page_row(conn, doc_id, page, with_doc=True)
    if not row:
        print(json.dumps({"ok": False, "error": f"Page not found: {doc_id}|{page}"}))
        return 1

    snippet = extract_snippet(str(row["body"] or ""), needle, width)
    print(
        json.dumps(
            {
                "ok": True,
                "doc": doc_id,
                "p": page,
                "title": row["title"],
                "path": row["path"],
                "context": snippet,
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


def score_quote(page_body: str, quote: str) -> tuple[int, str]:
    """Score quotation verbatim match per LIBRARY-REFERENCING.txt Section 7.

    100 = exact normalized substring match.
    Otherwise longest common run scored via difflib.
    """
    norm_page = normalize_alnum(page_body)
    norm_q = normalize_alnum(quote)
    if not norm_q:
        return 0, "empty quotation"
    if norm_q in norm_page:
        return 100, "exact"

    matcher = difflib.SequenceMatcher(None, norm_q, norm_page, autojunk=False)
    match = matcher.find_longest_match(0, len(norm_q), 0, len(norm_page))
    window_start = max(0, match.b - match.a)
    window_end = min(len(norm_page), window_start + len(norm_q) + 20)
    window = norm_page[window_start:window_end]
    ratio = round(difflib.SequenceMatcher(None, norm_q, window, autojunk=False).ratio() * 100)
    return int(ratio), "fuzzy"


def cmd_check(conn: sqlite3.Connection) -> int:
    """Verify a JSON list of picks `[{k, d, p, q}]` against petro_index.sqlite."""
    picks: list[dict[str, Any]] = json.load(sys.stdin)
    out: list[dict[str, Any]] = []
    all_ok = True

    for item in picks:
        k = item.get("k")
        d = str(item.get("d", ""))
        p = item.get("p")
        q = str(item.get("q", ""))

        if d == "0" and str(p) == "0":
            out.append({"k": k, "d": d, "p": p, "score": 100, "status": "online-skip"})
            continue

        row = fetch_page_row(conn, d, p, with_doc=False)
        if not row:
            all_ok = False
            out.append({"k": k, "d": d, "p": p, "score": 0, "status": "missing-page"})
            continue

        sc, mode = score_quote(str(row["body"] or ""), q)
        if sc < 95:
            all_ok = False
        status = "pass" if sc == 100 else ("hyphen-check" if sc >= 95 else "fail")
        out.append({"k": k, "d": d, "p": p, "score": sc, "mode": mode, "status": status})

    print(json.dumps({"ok": all_ok, "results": out}, ensure_ascii=False, indent=2))
    return 0 if all_ok else 1


def cmd_meta(conn: sqlite3.Connection) -> int:
    """Read JSON list of doc IDs from stdin and emit `{id: [title, path]}`."""
    doc_ids: list[Any] = json.load(sys.stdin)
    meta: dict[str, list[str]] = {}
    for raw_id in doc_ids:
        did = str(raw_id)
        if did == "0":
            continue
        row = conn.execute(
            "SELECT title, path FROM docs WHERE id = ? LIMIT 1", (did,)
        ).fetchone()
        if row:
            meta[did] = [str(row["title"] or ""), str(row["path"] or "")]
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Read-only Mac petroleum library connector for Cursus."
    )
    p.add_argument("--db", help="Explicit path to petro_index.sqlite")
    p.add_argument(
        "--library-dir",
        help="Path to Mac 'Petroleum Stuff' folder (or set CURSUS_LIBRARY_DIR)",
    )
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("ping", help="Verify read-only connection and report index counts.")

    s_search = sub.add_parser("search", help="Run batched FTS5 queries from stdin JSON.")
    s_search.add_argument("max_hits", nargs="?", type=int, default=2)
    s_search.add_argument("snippet_chars", nargs="?", type=int, default=300)

    s_ctx = sub.add_parser("ctx", help="Fetch expanded context around a page match.")
    s_ctx.add_argument("doc_id", help="Document ID")
    s_ctx.add_argument("page", help="Page number")
    s_ctx.add_argument("width", nargs="?", type=int, default=800)
    s_ctx.add_argument("--needle", default="", help="Optional phrase to center on")

    sub.add_parser("check", help="Verify picks JSON [{k, d, p, q}] from stdin.")
    sub.add_parser("meta", help="Look up {id: [title, path]} for doc IDs JSON from stdin.")
    return p


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    db_path = resolve_db_path(args.db, args.library_dir)
    with connect_ro(db_path) as conn:
        if args.cmd == "ping":
            return cmd_ping(conn, db_path)
        if args.cmd == "search":
            return cmd_search(conn, args.max_hits, args.snippet_chars)
        if args.cmd == "ctx":
            return cmd_ctx(conn, args.doc_id, args.page, args.width, args.needle)
        if args.cmd == "check":
            return cmd_check(conn)
        if args.cmd == "meta":
            return cmd_meta(conn)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
