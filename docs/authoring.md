# Editing lessons, quizzes and stories

## Main editing locations
The example story is in `public/content/stories/statistics-visualization/`:

- `story.js`: scene geometry, walking lanes, actor positions, route, gates, lesson order, introductory dialogue and finale.
- `lessons.js`: lesson identifiers, overview/scaffold text, key points, quiz prompts, choices, answer fingerprints and hints.
- `life-examples.js`: teaching poster paths, summaries and notes.
- `minigames.js`: Story 1 overrides for the original interactive checks.
- `npcs.js`: teacher names, roles, portraits and sprite references.

Hero records are in `public/content/heroes/story1.js`. Shared Story 1 mini-games are in `public/content/shared/mini-games.js`. The original override precedence is preserved: Story 1 override first, shared definition second.

## Important inherited structure
Not all displayed teaching content lived in the original lessons file. The original `getRichScaffoldDeck`, teacher cinematic presets, interactive visualizations, and later Story 1 polish code remain inside `public/app/engine/game.js`. Mini-check answer rules also live in `miniCheckAnswersStandalone.js`. To change a teaching concept consistently, inspect those locations as well as the lesson record. This release documents that legacy boundary rather than claiming every string was newly modularized.

## Questions
Quiz questions use salted SHA-256 `answerSalt`/`answerHash` fields rather than a plain correct index. Generate the fields using `node scripts/hash-quiz-answer.mjs "exact prompt" "exact correct choice"`. Regenerate hashes whenever prompts or choices change. Keep prompts, choices and hints consistent. All questions must be correctly answered for their lesson. The Grand Hall remains the source-defined final lesson, `sultan_finale`. Do not reorder or remove identifiers without updating route references and tests.

## Adaptation workflow
Work on a branch or a new copy. Change one small module, run `npm run check`, play the affected lesson, then regenerate the manifest after review. The content-projection regression test intentionally fails after lesson/questionnaire edits: update `provenance.json` to record the new adaptation and its content hash only after confirming the edit. Never change hashes just to conceal an unexplained failure.

## Additional stories
The original manifest pattern supports adding content modules. The included local storage adapter deliberately restricts itself to the included Story 1. Supporting another story also requires updating local state/validation, prerequisites, media inventory, route selection and regression/browser tests. Editing only the menu is not enough.

This reference stores and grades locally; a researcher building a hosted assessment needs independent server-side grading and authorization.
