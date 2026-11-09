# Testing and known limits

## Node checks
`npm run check` runs syntax checks, content/local-state/server tests and a bounded release audit. It does not call GCP or modify your source repository. Temporary test resources use resolved filesystem paths to support repeatable local testing.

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
Automated checks validate core content, storage, server behavior and file integrity. They are not a substitute for the full browser walkthrough, audio inspection or verification that the curriculum corresponds to a particular study version.
