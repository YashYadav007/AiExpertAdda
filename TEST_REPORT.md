# Verification report

The checks ran against the production frontend and isolated temporary SQLite databases on Linux.

| Check | Result |
|---|---|
| Production TypeScript and Vite build | Passed |
| Bank structure and counts | 1,000 items, exactly 50 per skill |
| Required format distribution | Passed for every skill |
| Prompt similarity candidates above threshold | None |
| Backend, bank and assessment tests | 12 passed |
| Existing lab numerical test groups | 5 passed |
| Chromium end-to-end suite | Passed |
| Desktop screenshots | 1920×1080 and 1366×768 |
| Mobile screenshots | 390×844 |

The API suite verifies scope validation, five-or-ten limits, answer secrecy, practice locks, subjective exclusion, exact multi-select scoring, matching and sorting keys, numeric normalization, owner isolation, CSRF, retryable creation, stale writes, duplicate submissions, history, deterministic cold start, weak-skill priority, unseen-question selection, revision selection, transactional import rollback and repeatable import. Existing tests cover login, logout, deactivation, reset, revocation, private learning records, curriculum import and backup restoration.

Chromium exercises all six question types through real controls, including native dragging and mobile tap assignment. It checks practice scoring, written self-review, exam submission, all three levels, refresh persistence, flags and submitted history. The original bilingual learning checks still pass for all 20 skills. Desktop and mobile captures were inspected visually.

Question keys were reviewed separately from schema checks. All 1,000 items carry author-reviewed status. No external independent reviewer has approved the bank. Arithmetic tests independently calculate 87 numerical blank-answer examples.

The build emits a warning for a JavaScript chunk slightly above 500 kB. The Python test environment emits a Starlette/httpx deprecation warning. Both suites complete successfully. Windows scripts and company-network deployment have not been executed on the target laptop. Written responses remain ungraded self-review, and assessments are in English.
