# Cursus Mac Library Mapper (Gemini + GitHub Repo)

Repo-native toolkit implementing `LIBRARY-REFERENCING.txt` directly against the modular `dmic7995/Cursus` repository while connecting **read-only** to your Mac petroleum library (`petro_index.sqlite`).

## Files

- `mac_lib.py` — Read-only SQLite FTS5 connector (`?mode=ro`) to `Petroleum Stuff/_Claude Reference Index/petro_index.sqlite`. Supports `ping`, `search`, `ctx`, `check`, and `meta`.
- `repo_map.py` — Modular repo replacement for the legacy `cursus.py` + `vmap.py`. Handles `status`, `next`, `validate`, `addmap` (auto-splits `data/natural/entries/part-NN.json` near 400 KB), `addlib`, and `note`.
- `gemini_map_runner.py` — End-to-end orchestrator that uses Gemini (`google-genai`) to map up to 5 remaining *Biologia et Psychologia* articles per run, search and verify quotations against your Mac library, update the repo, run `tools/build_single.py` and `tools/verify_cursus.py`, and optionally push to `main`.

## Setup on Your Mac

1. **Install dependencies** (in your local clone of `dmic7995/Cursus`):
   ```bash
   pip install google-genai rapidfuzz
   ```

2. **Point to your Mac folder & Gemini key** (in `~/.zshrc` or your terminal session; never commit API keys to the repo):
   ```bash
   export CURSUS_LIBRARY_DIR="$HOME/Petroleum Stuff"
   export GEMINI_API_KEY="your-gemini-api-key"
   # Optional: folder containing psych.txt / psych2.txt OCR texts
   export CURSUS_OCR_DIR="$HOME/Petroleum Stuff/Hugon_OCR"
   ```

3. **Verify read-only access to your Mac library**:
   ```bash
   python3 tools/library_mapper/mac_lib.py ping
   ```

4. **Check remaining *Biologia et Psychologia* articles**:
   ```bash
   python3 tools/library_mapper/repo_map.py status
   python3 tools/library_mapper/repo_map.py next 5
   ```

## Running Gemini Module Mapping

- **Dry run first** (maps & verifies against your Mac library without modifying repo files):
  ```bash
  python3 tools/library_mapper/gemini_map_runner.py --count 5 --dry-run
  ```

- **Apply locally & verify** (writes to `data/natural/`, `pages/natural.html`, rebuilds `Hugon_s_Cursus_Tracker.html`, and runs `tools/verify_cursus.py`):
  ```bash
  python3 tools/library_mapper/gemini_map_runner.py --count 5 --ocr-dir "$CURSUS_OCR_DIR"
  ```

- **Apply, verify, and push to GitHub**:
  ```bash
  python3 tools/library_mapper/gemini_map_runner.py --count 5 --ocr-dir "$CURSUS_OCR_DIR" --push
  ```
