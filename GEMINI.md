# Cursus Mapping & Mac Library Referencing Instructions (Gemini CLI)

You are operating locally on Daniel's Mac inside `dmic7995/Cursus` (`main`).
Your backbone specification is `LIBRARY-REFERENCING.txt`, and your architecture rules are in `CONTEXT.md`. Read both before making structural changes.

## Local Mac Paths (Read-Only Sources)

- **Mac Petroleum Library (`$CURSUS_LIBRARY_DIR`):**
  `/Volumes/DANIEL'S HD/untitled folder/untitled folder 2/untitled folder/Desktop Files/Important Stuff/Petroleum Stuff`
  (Index file: `_Claude Reference Index/petro_index.sqlite`)
- **Cursus Source Files Folder (`$CURSUS_SOURCES_DIR`):**
  `/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus`
  *(Note the curly single quotes `‘` in `Seminary ‘26-‘27`.)*
  Contains the Hugon Vol. III archive.org OCR texts (`psych.txt`, `psych2.txt`), petroleum source texts (`lake`, `dai`, and supporting papers), and any other Cursus reference files. Inspect this folder (recursively if needed) before mapping new articles.

## Hard Guardrails

1. **Read-only sources:** NEVER write, move, rename, or delete anything inside `$CURSUS_LIBRARY_DIR` (`Petroleum Stuff`) or `$CURSUS_SOURCES_DIR` (`/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus`). Access `petro_index.sqlite` **only** through `tools/library_mapper/mac_lib.py` (which enforces `?mode=ro`).
2. **Budget cap:** Map and reference **at most 5 Natural Philosophy articles/modules per run** (Logic is already 74/74 complete; skip Logic unless unreferenced units appear).
3. **Protected files:** Never manually edit `Hugon_s_Cursus_Tracker.html` (rebuilt by `tools/build_single.py` and GitHub Actions), never re-run `tools/split_cursus.py`, and never modify `data/progress/` or commit tokens/keys.
4. **Source & verification standards (`LIBRARY-REFERENCING.txt` §6–§7):**
   - Catholic sources **before 1955 only**. Never invent citations, page numbers, URLs, or section labels.
   - Skip an entry rather than forcing a weak library match.
   - Library quotations (`q`) must be exact contiguous substrings from the Mac library snippet and score **100** on `mac_lib.py check` (95+ accepted only for a word broken by hyphenation).
   - New Natural Philosophy Latin (`q`) and petroleum (`pd`) quotations must score **90 or more** on `repo_map.py validate` against the files in `/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus`.
   - Keep every JSON file under 500 KB (`repo_map.py addmap` auto-splits `data/natural/entries/part-NN.json` near 400 KB).
   - Never leave unescaped `</script>` tags inside JSON/HTML data.

## Python Environment

Use Daniel's virtual environment Python: `~/cursus-venv/bin/python` (fallback: `python3`).

## Step-by-Step Mapping & Referencing Run

When Daniel asks to run the next batch of Cursus modules (default: 5):

1. **Sync & check status:**
   ```bash
   git pull origin main
   ~/cursus-venv/bin/python tools/library_mapper/mac_lib.py ping
   ~/cursus-venv/bin/python tools/library_mapper/repo_map.py status
   ~/cursus-venv/bin/python tools/library_mapper/repo_map.py next 5
   ```
   - `next 5` returns `next_free_section_id`, any `unreferenced_sections`, the next up to 5 individual `articles_to_map` from `OUTLINE`, and `existing_entry_ids_tail` for prerequisites.
   - If nothing remains to map or reference, tell Daniel the Cursus is complete and stop.

2. **Map new *Biologia et Psychologia* articles (when `articles_to_map` is non-empty):**
   - Locate `psych.txt` / `psych2.txt` and petroleum source texts (`lake`, `dai`, etc.) inside `/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus` (read-only). Use `grep -n` for `ARTICULUS` / `QUAESTIO` / `TRACTATUS` and read only the relevant article excerpts one at a time.
   - Write `/tmp/cursus_new.json` with keys `{sections, entries, auth, who, mig}`:
     - One new section per article starting at `next_free_section_id` (`S47`, `S48`, ...).
     - 4–7 entries per article in Hugon's order (`p2qXaY-N` for Tract II, `p3qXaY-N` for Tract III).
     - Every entry must include: `id`, `sec`, `ref`, `pg`, `kind` (`def|div|con|arg|obj|err|hist|nota`), `la`, `en`, `q`, `tr`, `ex`, `pe`, `pd`, `ps`, `pl`, `br`, `lim`, `d` (2–3 earlier entry IDs).
     - Map each completed `OUTLINE` item ID (e.g., `"v3-2-1-1"`) in `mig` to its new entry IDs so `addmap` removes it from `OUTLINE` and preserves progress.
   - Validate (must report `0` problems):
     ```bash
     ~/cursus-venv/bin/python tools/library_mapper/repo_map.py validate /tmp/cursus_new.json \
       --ocr-dir "/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus" \
       --petro-dir "/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus"
     ```
     *(If OCR or petroleum `.txt` files live in a subfolder inside `/Users/danielmichael/Desktop/Seminary ‘26-‘27/Cursus`, pass that exact subfolder path.)*

3. **Search Daniel's Mac petroleum library (read-only):**
   - For each entry being referenced, write 1–2 precise SQLite FTS5 queries (quoted phrases joined with `AND`, e.g., `"mobility ratio" AND "displacing fluid"`) into `/tmp/cursus_queries.json` (`{entry_id: [query, ...]}`).
   - Query in batches of ~40 entries:
     ```bash
     ~/cursus-venv/bin/python tools/library_mapper/mac_lib.py search 2 300 < /tmp/cursus_queries.json > /tmp/cursus_hits.json
     ```
   - Use `mac_lib.py ctx <doc_id> <page> 800` only if a chosen sentence is cut off.

4. **Select verbatim quotes & verify:**
   - Pick at most 1 reference per entry (prefer textbooks, handbooks, B.S. course lectures, theses; avoid index pages or weak matches).
   - Write `"how"`: 2–3 plain sentences in Daniel's terms explaining what the passage adds to the analogy for Hugon's point (and where it stops if relevant).
   - Verify all picks (`[{k, d, p, q}]`) with `mac_lib.py check`; shorten or drop anything below 100 (or 95 for hyphenation):
     ```bash
     ~/cursus-venv/bin/python tools/library_mapper/mac_lib.py check < /tmp/cursus_check.json
     ```
   - Fetch document metadata (`{id: [title, path]}`) for all verified doc IDs:
     ```bash
     ~/cursus-venv/bin/python tools/library_mapper/mac_lib.py meta < /tmp/cursus_doc_ids.json > /tmp/cursus_meta.json
     ```
   - Write `/tmp/cursus_picks.json` (`{"date": "YYYY-MM-DD", "refs": [...], "done": {"logic": [], "nat": [...]}}`).

5. **Apply to the modular repo, rebuild, verify, and push:**
   ```bash
   ~/cursus-venv/bin/python tools/library_mapper/repo_map.py addmap /tmp/cursus_new.json
   ~/cursus-venv/bin/python tools/library_mapper/repo_map.py addlib /tmp/cursus_picks.json /tmp/cursus_meta.json
   ~/cursus-venv/bin/python tools/library_mapper/repo_map.py note nat "<D Mon YYYY>" "Library references & mapped articles (<section ids>)."
   python3 -I tools/build_single.py
   python3 -I tools/verify_cursus.py
   ```
   - Confirm `verify_cursus.py` prints `ALL CHECKS PASSED`.
   - Commit and push cleanly:
     ```bash
     git add data/ pages/ assets/manifest.json Hugon_s_Cursus_Tracker.html
     git commit -m "Map & reference Natural Philosophy modules (<section ids>)"
     git push origin main
     ```

6. **Report to Daniel in 2–3 sentences:** Natural Philosophy sections/articles mapped, verified library references added, anything skipped, and how many `OUTLINE` articles remain.

## Local models (agy)

agy can call the `local-models` MCP server: GLM-OCR (`ocr`), Qwen3-Embedding (`semantic_rank`, `embed_file`) and FinBERT (`sentiment`), running locally on the Mac's CPU. Read **docs/local-models.md** before using them; its rules apply here.

<!-- skills:start (generated from .agents/skills/manifest.yml) -->
## Skills

This repo's skills are listed in `.agents/skills/manifest.yml`; agy and Gemini load them from `.agents/skills/`. Shared skills come from `dmic7995/ai-skills-library` and are installed by its `sync-to-mac.sh`.

**This repo's skills.** Use the one whose job matches; each says what it is not for.

- `cursus-library-map`: Map or verify Hugon library citations via tools/cursus_lib.py and gemini_library_mapper.py; check LIB counts. Do not use for UI styling, HTML edits, or Urbano recertification.
- `cursus-ui-verify`: Debug Cursus tracker UI, Logica/NatPhil big-tile toggles, iPad Safari taps, or run tools/verify_cursus.py and build_single.py. Do not use for citation mapping or other repos.
- `cursus-design-guard`: Apply Cursus gilt/Nocturne styling, tile motion, and #cx-veil transitions respecting DESIGN.md. Do not use for WCAG CLI audits, Tempus diagrams, or backend scripts.

**Shared skills named for this repo:** `chicago-ish`, `axe-accessibility`.

**Order for every request except quick questions:**
0. Resolve the 3-layer Matryoshka packet first (see `~/ai-skills-library/AGENTS.md`): `python3 ~/ai-skills-library/tools/resolve_chain.py --repo . --model gemini --task "<task>"`. It logs the route for the probe, so do it even when you expect no skill to fit. Skip it for quick questions. Say in one line which skill you use; if none fits, run `python3 ~/ai-skills-library/tools/route_log.py used <route id> none`. If the library isn't on this machine, say so and carry on.
1. This repo's own skill comes first when its job matches, and the repo's `DESIGN.md` (if any) overrides every skill on palette, fonts and tone.
2. For anything it doesn't cover, run `skill-router` (or `directives/00-ROUTER.md` in `ai-skills-library` for non-web tasks), which picks one shared skill to work under the local skill.
3. Finish page changes with `axe-accessibility`.

**UI, motion and interaction options:** use `ui-motion-catalog` only when Daniel asks or a pattern clearly fits. When two or more options fit, show its menu (saved config in `.agents/ui-motion.yml` if any, suggested preset, fitting IDs) and wait for his pick before coding.

**Limit:** load at most 5 skills in one session.

_After writing a skill or editing the manifest, regenerate this section and the Claude Code entries with `python3 ~/ai-skills-library/tools/wire_repo_skills.py .` from the repo root._

<!-- skills:end -->
