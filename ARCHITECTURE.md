# Architecture

Vite builds the React and TypeScript frontend. FastAPI serves the static build and the authenticated API under one origin. Hash routes preserve navigation on refresh in a local static mount. Lesson bodies and formula references are served by an authenticated endpoint. Fonts, libraries and diagrams are served locally.

## Curriculum and content

The build importer reads the two source Markdown files, validates the ordered 3-subdomain, 8-topic and 20-skill structure, and joins the language variants by skill identifier. The build writes public curriculum titles and a separate private guide payload. It normalizes source display math in generated content and keeps both source files intact. React Markdown uses GFM tables, remark-math and locally bundled KaTeX. The lesson UI promotes worked examples, quick checks, exam traps and revisions into dedicated display treatments.

Lab formulas live in `src/math.ts`. The labs share chart and control primitives. Synthetic sampling uses a deterministic seeded generator. Charts use explicit axes, legends where several series are present, and tabular or numeric readouts. Venn circle geometry is schematic and optimization of thresholds is intentionally limited to the fixed synthetic score bands.

## Accounts and storage

SQLite uses ordered SQL migrations and transaction-managed access. The WAL journal supports concurrent reads while progress writes are serialized by SQLite. Backups use SQLite’s snapshot API and an integrity check. Restore publishes to a fresh path and clears authentication state.

Passwords use salted scrypt hashes. A random session identifier is stored in an HttpOnly, SameSite cookie and stored as a hash in SQLite. Sessions expire after 12 hours. A custom same-origin login header, persistent login throttling and per-session CSRF tokens protect authentication and writes. Password resets and deactivation revoke all sessions for that student. Every progress query is scoped to the authenticated user. Students receive 403 for administration endpoints.

## Assessment and evaluation extension points

Migration 002 defines questions, attempts, responses and mastery. Attempts have three scope levels, **domain**, **subdomain** and **skill**. Every attempt has at most ten distinct question positions. Question formats cover single-select, multiple-select, matching, drag-and-drop, subjective, fill-in-the-blank and scenario-based prompts. The Statistics target is 50 questions per skill, or 1,000 total.

`backend/providers.py` defines adaptive selection and provider-neutral asynchronous subjective grading and tutoring contracts. No adaptive engine or AI connector is active. Mastery evidence is separate from reading completion. The application uses no Gemini credentials or LLM calls.
