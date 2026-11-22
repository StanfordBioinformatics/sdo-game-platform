# Quiz answer hardening (2026-11-21)

This edition retains original gameplay and **local, synchronous scoring** while replacing the 41 zero-based correct-answer indices in Story 1 (and 10 unused reference concept question indices) with per-question salted SHA-256 fingerprints.

## What changed

Each question now contains `answerSalt` (16 random bytes, hex-encoded) and `answerHash` (SHA-256 of `answerSalt + NUL + exact prompt + NUL + exact correct-choice text`). The salt and fingerprint are shipped to every visitor. The local verifier in `public/app/engine/quizHash.js` checks every choice and returns the matching index; it refuses to grade if no or multiple matches exist. Existing answer feedback, scoring, lesson order, surveys and offline behavior are intentionally retained.

**This is casual answer-key obfuscation, not access control or anti-cheat security.** With three or four visible options, anyone can hash each option and recover the correct one. Learners can inspect or rewrite the local verifier, award points, alter local progress, or look at the legitimate feedback. Neither quiz hashes nor the existing SHA-256 file integrity manifest proves verified student learning. This package has no account system or server-based grading. Do **not** use its local completion as trusted certification evidence.

## Editing a question

1. Edit `public/content/stories/statistics-visualization/lessons.js` (or the appropriate concept file). Set the exact prompt and correct-choice text first.
2. Generate new fields: `node scripts/hash-quiz-answer.mjs 'exact question prompt' 'exact correct choice text'`.
3. Replace both `answerSalt` and `answerHash` in that question; **do not** add back a `correct` field. Even a punctuation/spacing change in prompt/choice requires regeneration.
4. Run `npm run check` to test all fingerprints and record the intentional curriculum change in `provenance.json` before regenerating hashes with `npm run refresh-manifest -- --reviewed`.
5. Run `npm run verify` and, in a browser, try one correct and one incorrect answer in a normal lesson and the final exam. Inspect both quiz feedback and progress restoration.

## Recommended next step for verified completion

Move the answer key and grading to a server and **derive** completion status from server-verified answers and prerequisites. Client-reported `completed`, `completedLessons`, score, and event types must be treated as untrusted. A single batch request per lesson is possible; it is not necessary to make one request per question. Harden against replay, answer harvesting and bypasses before awarding official credentials.

This artifact changes only the supplied local demo source; it does not patch or deploy the production platform.
