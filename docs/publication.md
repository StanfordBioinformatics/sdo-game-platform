# Release, reproducibility and rights

## Repository and scope
The canonical source repository is
[`StanfordBioinformatics/sdo-game-platform`](https://github.com/StanfordBioinformatics/sdo-game-platform).
This distribution contains the standalone, locally runnable Story 1 edition.
It does not include production authentication, private research records,
other story modules, backend services or GCP deployment requirements.

## Licensing
The project author is **Stanford Deep Data Research Center**. The software
license is **MIT** (see `LICENSE`), subject to confirmation that the named
copyright holder is authorized to issue the license. AI-assisted creation is
disclosed in `MEDIA-CREDITS.md`. Mozart AI music generated before June 20,
2026 is reported as Vested Output under Section 6.1 of the provider's terms;
its creation dates and downstream redistribution terms still require review,
as do the visual assets and sound effects (`MEDIA-LICENSE.md`). Stanford
branding is not granted for third-party reuse by the MIT license.

## Private review
The release remains private while the full Story 1 gameplay walkthrough,
browser tests, media rights, institutional ownership, brand permissions,
and privacy/security checks are completed. `publication.json` tracks the
approval gates. Refreshing checksums never substitutes for legal review.

After reviewing edits, run:

```bash
npm run refresh-manifest -- --reviewed
npm run verify
npm run check
npm run pack:release -- --candidate
```

The candidate archive is written to `release/`; packaging does not deploy
or upload files. Use a separate, newly tagged release for public publication
once approvals are complete. Do not invent a DOI; include an assigned DOI
only when the release has actually been archived.
