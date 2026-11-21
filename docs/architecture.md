# Architecture and source boundaries

## Browser-first original UI
`public/app/engine/game.js` is adapted from the original shared renderer, not replaced by a new game. `public/styles.css` is the original stylesheet. `public/index.html` is derived from the original game-tab page, with account-related markup and deployment clients removed.

`public/content/manifest.js` is the module registry. It loads only Story 1, its two heroes, required concept records and relevant mini-games. `content-loader.js` and `register.js` preserve the original modular loading model. The shared renderer still contains reusable helper branches; other stories' content modules and media are not included.

`public/local/english.js` supplies the canonical English display interface. Translation services, translation tables and font files are not bundled. This edition preserves the English experience rather than claiming multilingual verification.

`public/local/state.js` validates and persists local progress and full survey responses. `public/local/runtime.js` exposes Export/Reset and wires the store to the original game. The adapted survey client keeps the original survey presentation while saving locally instead of calling a server.

`server.mjs` serves allowlisted static files only. It has no writable API, no account/session service, no database client, and no cloud credentials. A separate deployment can host the exact same static files; it still does not collect participant responses centrally.

## Why not simply delete login?
The old unauthenticated fallback stored survey completion markers but not the answer payloads. The local adapter explicitly stores the original survey answers and validates required items. It also distinguishes gameplay completion from terminal completion that includes both surveys.

## Provenance
`provenance.json` records selected original source paths, SHA-256 digests, the original and patched curriculum fingerprints, and adaptation descriptions without the owner's original absolute filesystem path. The lesson/questionnaire projection hash can detect unintentional content edits. `media-manifest.json` lists the copied images/audio and hashes. Neither file is a security certification or a substitute for licensing approval.

The supplied quiz fingerprints only obscure the literal answer-index fields; the local score is still untrusted. See [Quiz answer hardening](quiz-answer-hardening.md).
