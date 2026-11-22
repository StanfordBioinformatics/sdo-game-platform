# Privacy and security boundaries

## Included protections
The local server binds to `127.0.0.1` by default. It serves only paths in the generated file inventory, accepts only GET/HEAD, rejects symlink escapes, blocks unexpected Host and cross-site requests in local mode, and has no writable API or outbound requests. Raw source folders, .env files, credentials, reports and browser exports are not served.

The browser policy permits local scripts/styles/images/audio and blocks fetch/XHR/WebSocket connections with `connect-src 'none'`. External forms, production signup, polling and certificate redirects are removed. The canonical English display adapter does not call a translation service. All media is local.

## Deliberate inherited limitation
The original renderer generates inline event handlers and trusted teaching HTML. To keep that UI working, the supplied Content Security Policy allows inline scripts/styles; it does not claim the protection of a nonce-only strict CSP. Edit source/content only as trusted code. Do not accept arbitrary instructor HTML or untrusted lesson uploads without a sanitization/design review.

## Local data is not a security vault
Browser storage is readable by same-origin JavaScript and editable by its user. Do not store medical records, secrets or sensitive research responses in this example. The game now carries salted quiz-answer fingerprints, not plain numeric answer indices. These are **not** secret: for a small set of visible multiple-choice options, anyone can test every option locally. Local scores and progress are not evidence of human-only participation. There is no CAPTCHA, proctoring or credentialed completion certificate.

## Release review
The exporter selects files explicitly, strips common media metadata, excludes production services, and records hashes. `npm run audit:release` catches unexpected files and common credential patterns. These bounded checks do not prove the complete absence of secrets or vulnerabilities, inspect all pixels/audio, review the production backend, or replace institutional approval.

## Hosting
Use a separate origin/project, HTTPS and deliberate access policy. Hosting platforms may log IP addresses and requests even though the application never uploads answers. Review those logs and retention. Do not deploy this source into the production SDO project as a shortcut.

No production code, storage, account, deployment or permissions are changed by this export.

## Quiz fingerprint hardening

See [Quiz answer hardening](quiz-answer-hardening.md) for the exact limitations and content authoring workflow. This change cannot authenticate scores or completion.
