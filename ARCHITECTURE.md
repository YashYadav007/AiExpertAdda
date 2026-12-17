# Architecture

Vite builds the React and TypeScript frontend. FastAPI serves the static build and the authenticated API under one origin. Hash routes preserve navigation on refresh in a local static mount. Lesson bodies and formula references are served by an authenticated endpoint. Fonts, libraries and diagrams are served locally.

## Curriculum and content

The build importer reads the two source Markdown files, validates the ordered 3-subdomain, 8-topic and 20-skill structure, and joins the language variants by skill identifier. The build writes public curriculum titles and a separate private guide payload. It normalizes source display math in generated content and keeps both source files intact. React Markdown uses GFM tables, remark-math and locally bundled KaTeX. The lesson UI promotes worked examples, quick checks, exam traps and revisions into dedicated display treatments.

Lab formulas live in `src/math.ts`. The labs share chart and control primitives. Synthetic sampling uses a deterministic seeded generator. Charts use explicit axes, legends where several series are present, and tabular or numeric readouts. Venn circle geometry is schematic and optimization of thresholds is intentionally limited to the fixed synthetic score bands.

## Accounts and storage

SQLite uses ordered SQL migrations and transaction-managed access. The WAL journal supports concurrent reads while progress writes are serialized by SQLite. Backups use SQLite’s snapshot API and an integrity check. Restore publishes to a fresh path and clears authentication state.

Passwords use salted scrypt hashes. A random session identifier is stored in an HttpOnly, SameSite cookie and stored as a hash in SQLite. Sessions expire after 12 hours. A custom same-origin login header, persistent login throttling and per-session CSRF tokens protect authentication and writes. Password resets and deactivation revoke all sessions for that student. Every progress query is scoped to the authenticated user. Students receive 403 for administration endpoints.

## Assessment lifecycle

Migrations 002 and 003 manage the bank, attempts, responses and mastery. The importer validates every per-skill JSON file before one SQLite write transaction. Stable IDs let it upsert changed questions. The selection pool contains only the chosen scope, optionally excluding written work. A request UUID unique per user makes creation retryable. Each response row holds a server-side version snapshot with shuffled options. Attempts have five or ten unique questions.

The React client queues edits in order. A revision number rejects stale writes from competing tabs. The API checks session ownership and CSRF, validates response shapes and computes exact scores. Unchecked questions return only display fields, student input and navigation state. Practice checks lock the response. Submission and mastery recomputation share a transaction. Repeated submission reads the final result. Review links and revision priorities are derived from persisted responses.

## Selection and evidence

The local selector seeds ties with user, latest attempt ID and scope. Standard spreads items across skills, subdomains, formats and concepts, favoring unseen items and then less frequent or less recent exposure. The selector favors a graph when available in a skill test among otherwise equal candidates. Revision puts the most recently scored misses for each question ahead of the rest until corrected, filling any gaps with standard coverage.

Adaptive starts with standard coverage until five scored answers exist. Within coverage constraints it uses three times the smoothed skill error fraction, a capped bonus for mistakes on a concept and an inverse concept evidence count. Exposure includes active attempts. Error and accuracy evidence requires submitted objective answers. Recency follows attempt order. These heuristics are local and deterministic for the same history, bank, scope and runtime.

Objective results use all assigned objective items. Skill evidence uses only answered objective items. Estimated mastery is (correct + 1) / (answered + 2), a smoothed estimate shown separately from measured counts. No reading, bookmark or written-answer event grants mastery. Provider-neutral grading and tutoring contracts in backend/providers.py remain unused. There are no Gemini credentials or LLM calls.
