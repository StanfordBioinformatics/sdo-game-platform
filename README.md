
<div align="center">
  <img src="docs/images/sdo-game.png" alt="SDO Game logo" width="200">

  <h1>SDO Game</h1>

  <strong>Learn omics through stories, exploration, and play.</strong>
</div>

**SDO Game** is a story-driven educational game from the Stanford Deep Data Research Center. It introduces learners to bioinformatics, multi-omics, and data-driven biomedical concepts through interactive characters, challenges, and hands-on activities.

## Original Story 1 — Local Edition

**This repository contains a locally runnable, private-review version of the original Story 1 experience, not the production SDO platform.** The setup and deployment limitations below apply to this edition.

This is the locally runnable **original Story 1 game interface**. It includes the native renderer, walking scenes, two playable heroes, teachers, mini-games, quizzes, pre/post surveys, illustrations and music curated by the Stanford Deep Data Research Center.

```bash
npm run verify
npm run check
npm start
```

Open the printed URL, normally `http://127.0.0.1:4175`. No login, password, access code, GCP account, database, npm runtime installation, or production connection is required. Keep the server running while playing. Stop with Control+C.

Progress, full survey answers and bounded quiz activity stay in this browser. **Local save** provides Export/Reset. Use the same origin to resume. The game server serves files only; it never stores submitted results. Treat exports as private local records, not repository content.

**Private review candidate:** the software uses MIT, while media reuse, institutional authority and branding remain subject to separate review. This is not a protected assessment, research data-collection platform, or verified certificate workflow. Do not deploy into the production SDO project.

## Guides

[Quick start](docs/quick-start.md) · [Learners](docs/learner-guide.md) · [Authors](docs/authoring.md) · [Architecture](docs/architecture.md) · [Images and music](docs/assets.md) · [Surveys/storage](docs/storage.md) · [Testing](docs/testing.md) · [Reviewers](docs/reviewer-guide.md) · [Research alignment](docs/paper-alignment.md) · [Security](docs/security.md) · [Quiz hardening](docs/quiz-answer-hardening.md) · [Publication](docs/publication.md) · [Optional cloud hosting](docs/cloud-hosting.md)

The running game also links to the local HTML documentation. The original shared renderer remains shared code; only Story 1 content modules/media are loaded. English presentation is included; no font files or translation services are copied.

`provenance.json` describes source hashes and intentional adaptations. `media-manifest.json` lists selected media. Neither certifies license ownership or exact correspondence to the evaluated study version.

## Credits and licensing

**Author:** Stanford Deep Data Research Center. The software code uses the MIT license in [LICENSE](LICENSE); images, music, sound effects and trademarks are **not licensed under MIT**. See [MEDIA-LICENSE.md](MEDIA-LICENSE.md), [MEDIA-CREDITS.md](MEDIA-CREDITS.md) and [LICENSE-NOTICE.md](LICENSE-NOTICE.md).

The team developed the software with OpenAI GPT coding assistance, generated visual assets with GPT-5.5, and generated music with Mozart AI **before June 20, 2026**, according to team records. Music created before the June 24, 2026 Vested Output cutoff has personal and commercial-use rights under Section 6.1 of Mozart AI's terms, subject to verification of individual generation dates. This does not by itself grant downstream music or artwork reuse rights; see [MEDIA-LICENSE.md](MEDIA-LICENSE.md).
