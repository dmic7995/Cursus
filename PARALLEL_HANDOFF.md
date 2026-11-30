# Parallel Handoff & Mutual Cross-Check Protocol (`dmic7995/Cursus`)

To conserve tokens across both models during Hugon mapping, library referencing, and study-guide updates, **Claude** and **Gemini** operate concurrently as a producer–consumer pipeline and **must check each other's work at least once per batch**.

## 1. Division of Labor & Token Conservation
* **Claude (Collector — Source Extraction & Philosophical Judgement):**
  * **Collect raw Hugon Latin extracts, library hits, and study-guide source notes only.** Do not spend Claude tokens formatting `part-NN.json` chunks, updating `assets/manifest.json`, or rebuilding index tables during collection.
  * Emit small raw chunks immediately via `tools/parallel_handoff.py emit --batch <batch_id> --source <section_id>` (e.g., `--batch S52-S56 --source S52`).
  * Emit `BATCH_COMPLETE.json` (`tools/parallel_handoff.py finish --batch <batch_id>`) when collection ends.
* **Gemini (Organizer — Structuring, Chunk Sizing & Verification):**
  * Runs concurrently via `tools/parallel_handoff.py watch` (Mac `agy`) or `pending` (GitHub MCP).
  * Processes **only** newly landed chunks from `data/staging/raw/` — keeping every `part-NN.json` chunk safely under 500 KB (~400 KB target).
  * Structures entries, verifies syntax (`tools/verify_cursus.py`, `node --check`), preserves `data/progress/` and `assets/sync.js`, and never manually edits `Hugon_s_Cursus_Tracker.html` or re-runs `tools/split_cursus.py`.

## 2. Mandatory Mutual Cross-Check (At Least Once Each Way)
Both models must review each other's work at least once before closing a mapping/referencing batch (enforced by `tools/parallel_handoff.py gate`). Self-review is blocked in code.

| Review Direction | Reviewer | Checks What | Command |
| :--- | :--- | :--- | :--- |
| **Claude → Gemini** | Claude | Gemini's mapped entries, Latin-to-English accuracy, philosophical precision, and "how" bridges against Hugon & Mac library hits | `python3 tools/parallel_handoff.py review --batch <id> --reviewer claude --subject gemini --status approved --notes "..."` |
| **Gemini → Claude** | Gemini | Claude's raw extracts/commits for JSON validity, <500 KB chunk ceiling, `verify_cursus.py` pass, `CONTEXT.md` currency, and `mac_lib.py check` scores | `python3 tools/parallel_handoff.py review --batch <id> --reviewer gemini --subject claude --status approved --notes "..."` |

Verify both checks passed:
```bash
python3 tools/parallel_handoff.py gate --batch <batch_id>
```

## 3. Disjoint Write Paths (Zero Merge Conflicts)
| Role | Exclusive Write Paths | Never Edits |
| :--- | :--- | :--- |
| **Claude** | `data/staging/raw/<batch_id>/chunk-NNN.json`<br>`data/staging/raw/<batch_id>/BATCH_COMPLETE.json`<br>`data/staging/reviews/<batch_id>/claude_checked_gemini.json` | `data/staging/organized/`, `data/staging/done/`, `gemini_checked_claude.json`, `Hugon_s_Cursus_Tracker.html` |
| **Gemini** | `data/staging/organized/<batch_id>/chunk-NNN.json`<br>`data/staging/done/<batch_id>/chunk-NNN.done.json`<br>`data/staging/reviews/<batch_id>/gemini_checked_claude.json`<br>Structured `data/*/part-NN.json` & `assets/manifest.json` | `data/staging/raw/`, `claude_checked_gemini.json`, `Hugon_s_Cursus_Tracker.html` |

## 4. Guardrails
* Follow `CONTEXT.md`, `GEMINI.md`, and `LIBRARY-REFERENCING.txt` (read-only `petro_index.sqlite`, ≥90 OCR Latin quote match, 100-score library passages).
* `tools/parallel_handoff.py` automatically runs `git pull --rebase && git -c push.negotiate=true push`.
