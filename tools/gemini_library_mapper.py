#!/usr/bin/env python3
"""Unified CLI entry point for the Cursus Gemini + Mac Library Mapper.

Wraps the modular toolkit in `tools/library_mapper/`:
  - `mac_lib.py`          (strictly read-only `?mode=ro` SQLite FTS5 connector)
  - `repo_map.py`         (modular repo status, next, validate, addmap, addlib, note)
  - `gemini_map_runner.py` (end-to-end Gemini API mapping & verification runner)

Pre-wires Daniel's read-only Mac paths from `GEMINI.md` as automatic defaults
when `CURSUS_LIBRARY_DIR` / `CURSUS_SOURCES_DIR` are not exported in the shell.

Examples:
  # Check read-only Mac library connection and remaining OUTLINE articles
  ~/cursus-venv/bin/python tools/gemini_library_mapper.py ping
  ~/cursus-venv/bin/python tools/gemini_library_mapper.py status
  ~/cursus-venv/bin/python tools/gemini_library_mapper.py next 5

  # Run Gemini API mapping + referencing (defaults to `run` if no subcommand)
  ~/cursus-venv/bin/python tools/gemini_library_mapper.py --count 5 --dry-run
  ~/cursus-venv/bin/python tools/gemini_library_mapper.py run --count 5 --push
"""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent
MAPPER_DIR = TOOLS_DIR / "library_mapper"

MAC_LIB = MAPPER_DIR / "mac_lib.py"
REPO_MAP = MAPPER_DIR / "repo_map.py"
RUNNER = MAPPER_DIR / "gemini_map_runner.py"

DEFAULT_MAC_LIBRARY_DIR = Path(
    "/Volumes/DANIEL'S HD/untitled folder/untitled folder 2/untitled folder/"
    "Desktop Files/Important Stuff/Petroleum Stuff"
)
DEFAULT_MAC_SOURCES_DIR = Path(
    "/Users/danielmichael/Desktop/Seminary \u201826-\u201827/Cursus"
)

MAC_LIB_CMDS = {"ping", "search", "ctx", "check", "meta"}
REPO_MAP_CMDS = {"status", "next", "validate", "addmap", "addlib", "note"}


def build_env() -> dict[str, str]:
    """Return a subprocess env with read-only Mac paths defaulted when present."""
    env = os.environ.copy()
    if not env.get("CURSUS_LIBRARY_DIR") and DEFAULT_MAC_LIBRARY_DIR.is_dir():
        env["CURSUS_LIBRARY_DIR"] = str(DEFAULT_MAC_LIBRARY_DIR)
    if not env.get("CURSUS_SOURCES_DIR") and DEFAULT_MAC_SOURCES_DIR.is_dir():
        env["CURSUS_SOURCES_DIR"] = str(DEFAULT_MAC_SOURCES_DIR)
    if not env.get("CURSUS_OCR_DIR") and DEFAULT_MAC_SOURCES_DIR.is_dir():
        env["CURSUS_OCR_DIR"] = str(DEFAULT_MAC_SOURCES_DIR)
    return env


def has_flag(argv: list[str], *flags: str) -> bool:
    for arg in argv:
        for flag in flags:
            if arg == flag or arg.startswith(f"{flag}="):
                return True
    return False


def print_usage() -> None:
    print(
        "Usage: gemini_library_mapper.py <command> [args...]\n\n"
        "Commands:\n"
        "  run [flags]      Run Gemini mapping + Mac library referencing (default)\n"
        "  ping             Verify read-only connection to petro_index.sqlite\n"
        "  status           Show Logic & Natural Philosophy mapping/ref counts\n"
        "  next [N]         Show next up to N (max 5) modules/articles to map\n"
        "  validate <file>  Validate new.json against schema and OCR/sources\n"
        "  addmap <file>    Merge validated new.json into modular repo files\n"
        "  addlib <p> <m>   Merge verified picks.json + meta.json into lib.json\n"
        "  note <t> <d> <m> Append a changelog note to VERSIONS\n"
        "  search|ctx|check|meta  Pass through directly to mac_lib.py\n\n"
        "Any flags without a subcommand (e.g. `--count 5 --dry-run`) are forwarded\n"
        "to `tools/library_mapper/gemini_map_runner.py`."
    )


def main(argv: list[str] | None = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    if not args or args[0] in {"-h", "--help", "help"}:
        print_usage()
        return 0

    env = build_env()
    cmd_name = args[0]

    if cmd_name in MAC_LIB_CMDS:
        cmd = [sys.executable, str(MAC_LIB), *args]
    elif cmd_name in REPO_MAP_CMDS:
        extra = list(args)
        if cmd_name == "validate" and DEFAULT_MAC_SOURCES_DIR.is_dir():
            if not has_flag(extra, "--ocr-dir"):
                extra.extend(["--ocr-dir", str(DEFAULT_MAC_SOURCES_DIR)])
            if not has_flag(extra, "--petro-dir"):
                extra.extend(["--petro-dir", str(DEFAULT_MAC_SOURCES_DIR)])
        cmd = [sys.executable, str(REPO_MAP), *extra]
    else:
        runner_args = args[1:] if cmd_name == "run" else args
        if DEFAULT_MAC_SOURCES_DIR.is_dir():
            if not has_flag(runner_args, "--ocr-dir"):
                runner_args.extend(["--ocr-dir", str(DEFAULT_MAC_SOURCES_DIR)])
            if not has_flag(runner_args, "--petro-dir"):
                runner_args.extend(["--petro-dir", str(DEFAULT_MAC_SOURCES_DIR)])
        cmd = [sys.executable, str(RUNNER), *runner_args]

    return subprocess.call(cmd, cwd=str(REPO_ROOT), env=env)


if __name__ == "__main__":
    raise SystemExit(main())
