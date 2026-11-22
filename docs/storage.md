# Surveys and local saving

## What stays local
Progress, quiz activity and the full original pre/post answers are saved in this browser's localStorage under the isolated `sdo-story1-native-v1:` namespace. The local server never receives a submission. There is no email, access code, participant login, remote profile, cloud database or API key.

Answers include ratings, selections and optional written comments. The store retains local event timestamps and bounded activity history (last 1,500 events), so exported records can contain user-entered information. Do not type sensitive material and do not add exported JSON to Git. A privacy warning appears in the survey footer.

## Completion rules
The pre-survey must have all original required answers. All exact required lesson/question identifiers must be represented before the post-survey can save. Full completion requires pre-survey, required quizzes including the finale, and post-survey. Missing required survey configuration blocks normal completion. Valid low ratings are accepted.

A stored `completed: true` flag alone is not accepted by the local adapter. These checks prevent ordinary accidental skips; because everything is local and the code/answer keys are public, they do not stop a user or AI agent from modifying browser data or source code. This is not a protected certificate exam.

## Storage boundary
LocalStorage is scoped to origin (scheme/hostname/port), not simply to a folder. Stay on the same printed local URL to resume. Clearing site storage, private mode, quotas, browser policy or device loss can remove results. Export deliberately for a backup. A blocked storage write is an error, not a successful survey submission.

## Export/reset
Export creates `story1-local-results.json` containing only this edition's state and answer/activity records. It never exports session credentials or an account profile. Reset removes only this edition's namespace. Use separate browser profiles or reset between testers on a shared computer.

## Cloud storage extension
The optional cloud recipe hosts the files; it does not change this data model. Central collection is intentionally not wired to any provider. Build a separate authenticated, authorized API, validate schema and scoring server-side, document retention/consent, and keep secrets server-side before using real research data. See [Cloud hosting](cloud-hosting.md).
