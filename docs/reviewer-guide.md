# Reviewer and tester checklist

## Automated checks
Run `npm run verify`, then `npm run check`. Verification checks the packaged bytes. Tests cover content preservation, local survey storage, completion gating, isolated resets, server read-only boundaries and audio range responses. They do not establish human participation or zero security vulnerabilities.

The supplied `scripts/browser-smoke.py` starts a temporary local server and uses Chromium. Install the optional browser-test dependencies as described in [Testing](testing.md). This test is a smoke test of the original UI and its local plumbing, not a substitute for the full manual playthrough.

## Full original UI walkthrough
1. Open the original selector with no login; see only Story 1, Sinbad and Leila. Check both hero portraits/selection artwork.
2. Start and complete the original pre-survey. Inspect both intro scenes; walk with arrow keys and touch controls.
3. Visit all 11 teachers/checkpoints. Inspect teaching pages, mini-check answers, life examples, magnifier and native optional mini-games. Deliberately answer a quiz incorrectly, then correctly.
4. Try the Grand Hall early; required earlier badges should be enforced. Finish the final questions; leave the post-survey unanswered and reload. Full completion must remain blocked until the post-survey saves.
5. Save low but valid survey ratings. Confirm the ending and review mode, export the full local answers, then reset. Verify the new session starts clean.
6. Play menu music, Story 1 music and configured actor/guard sounds with a direct click/tap. Check that image/audio requests stay on the local origin and none fail. No GCP authentication should appear.

Use developer tools to monitor console and Network. Expected requests are static files from the printed local host. There should be no login/progress/survey API calls, cloud database requests, third-party analytics, webfonts or production forms.

## Review limitations
Check macOS/Windows/Linux as needed, Safari/Firefox separately, keyboard/touch layouts, readable fonts, focus behavior and assistive technology. A Chromium pass is not cross-browser or accessibility certification. The original walking UI is retained, including any inherited accessibility limitations.

Use the same code for authors, reviewers and editors. There is no privileged reviewer account, completion bypass or hidden answer-unlock mode.
