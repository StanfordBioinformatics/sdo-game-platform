# SDO Game Platform — Original Story 1, Local Edition

This is the **original game UI**, not the earlier miniature replacement demo. It uses the native renderer, walking scenes, two heroes, teacher lessons, mini-games, quizzes, pre/post surveys, images and songs selected from the owner’s source repository.

```bash
npm run verify
npm run check
npm start
```

Open the printed URL, normally `http://127.0.0.1:4175`. No login, password, access code, GCP account, database, npm runtime installation, or production connection is required. Keep the server running while playing. Stop with Control+C.

Progress, full survey answers and bounded quiz activity stay in this browser. **Local save** provides Export/Reset. Use the same origin to resume. The game server serves files only; it never stores submitted results. Treat exports as private local records, not repository content.

**Private review candidate:** code/media/branding rights and public release metadata require owner approval. This is not a protected assessment, research data-collection platform, or verified certificate workflow. Do not deploy into the production SDO project.

## Guides

[Quick start](docs/quick-start.md) · [Learners](docs/learner-guide.md) · [Authors](docs/authoring.md) · [Architecture](docs/architecture.md) · [Images and music](docs/assets.md) · [Surveys/storage](docs/storage.md) · [Testing](docs/testing.md) · [Reviewers](docs/reviewer-guide.md) · [Paper/editor notes](docs/paper-alignment.md) · [Security](docs/security.md) · [Publication](docs/publication.md) · [Optional cloud hosting](docs/cloud-hosting.md)

The running game also links to the local HTML documentation. The original shared renderer remains shared code; only Story 1 content modules/media are loaded. English presentation is included; no font files or translation services are copied.

`provenance.json` describes source hashes and intentional adaptations. `media-manifest.json` lists selected media. Neither certifies license ownership or exact correspondence to the evaluated study version.
