# Private repository and public release

## Private review first
Suggested repository: `StanfordBioinformatics/sdo-game-platform`, initially private. Use a new repository without production Git history. The generated folder is the candidate source checkout; do not add the original repository, builder fixtures, raw source-review dump, `.env`, `.venv`, reports, exported responses or unreviewed assets.

Before Git initialization, `git rev-parse --show-toplevel` should fail in a truly independent folder. After `git init -b main`, the reported top level must equal this generated game directory. Review your commit name/email and staged file list. GitHub CLI authentication is separate from game login and is never included in the game.

## Publication metadata
`publication.json` deliberately starts with approvals false. Fill accurate software authors, copyright holder, code license and media license/credits. Obtain any institutional/branding approvals. `LICENSE-NOTICE.md` is a review notice, not a public license grant. Add the real approved `LICENSE`, `MEDIA-LICENSE.md`, and `MEDIA-CREDITS.md` notices before public release. Update `CITATION.cff` with the actual approved author list and release version.

Review all changed/new files, then update integrity metadata:

```bash
npm run refresh-manifest -- --reviewed
npm run check
npm run verify
npm run pack:release -- --candidate
```

The candidate archive appears in `release/`. The packer reads the explicit distribution inventory, not the full working folder. It does not upload or deploy anything.

The public packaging command without `--candidate` additionally requires all approvals to be true. That flag check records your review; it does not obtain legal permission or prove privacy.

## Push sequence
Run local manual/browser tests first. Create the empty private organization repo, then initialize Git in this clean folder, stage deliberately and inspect `git diff --cached --name-only` and `git diff --cached --check`. Commit, add the exact new organization remote and push. No production remote should be present. Check the included CI before considering public visibility.

## Version and citation
Create an immutable tag for an approved release after packaging and tests. Archive that release using your selected archive service. Use the actual assigned identifier in the manuscript. Any teaching or implementation change should receive a new tag/package; do not silently retag.
