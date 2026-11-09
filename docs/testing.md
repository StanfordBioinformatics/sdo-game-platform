# Testing and known limits

## Node checks
`npm run check` runs syntax checks, content/local-state/server tests and a bounded release audit. It does not call GCP or modify your source repository. Tests use canonical temporary paths to avoid the macOS `/var` versus `/private/var` fixture failure encountered in the earlier importer.

`npm run verify` checks the distribution checksums. A changed file means intentional edits or unexpected modification; do not assume corruption without reviewing the change. After deliberate source changes, use the manifest refresh workflow, not hand-edited hashes.

## Original UI browser smoke test
This optional dependency is only for testing, not for running the game:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-browser.txt
.venv/bin/python -m playwright install chromium
.venv/bin/python scripts/browser-smoke.py
```

The script creates a local server on a free port, checks selector/pre-survey/intro, local persistence, runtime requests and basic layout, then shuts it down. It does not use production credentials or real participant records. Test browser data is temporary. Screenshots/reports are excluded from distribution and Git.

The full 11-lesson manual walkthrough and audio listening test are still required. The smoke test does not prove that every teacher can be reached or every optional mini-game works on every device.

## Evidence distinctions
The build kit's tests exercise its transformation logic, media handling and isolated local adapter using synthetic fixtures. They are not a completed visual/browser test of the owner's unmounted original assets. After assembling from your original repository, the generated tests and real-browser/manual review operate on the actual selected source/media.
