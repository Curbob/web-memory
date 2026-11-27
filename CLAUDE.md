# Web Memory

A Chromium extension (`extension/`) plus a local Python helper (`helper/web_memory.py`) that writes a summarized Obsidian note for each page the user reads. The user-facing documentation is in `README.md`.

## Project notes

- `docs/decisions/` holds architecture decision records. Read the relevant ones before changing architecture, data format, security or search behavior. They explain why things are the way they are, including what was rejected.
- `docs/api/` describes the helper's HTTP API, the extension's internal messages, and the external services used.
- `docs/README.md` is the index.

Keep these current as part of the work:
- When you make an architectural choice (a new dependency, a change to the note format, the security model, or how something fundamentally works), add a decision record. Use the next number and the existing format, and add it to the table in `docs/README.md`. Don't rewrite accepted records. Supersede them with a new one.
- When you change an endpoint, a payload, a message type, or how an external service is called, update `docs/api/`.
- Don't create debugging logs unless asked.

## Things to know

- Note identity is the normalized `url` in the frontmatter (`normalize_url`). Changing normalization changes which notes count as the same page, so treat it as a data migration.
- On revisits, the helper only updates `last_visited` and `visits`. Never rewrite user notes beyond that, except for notes marked `summary_status: pending`.
- Every helper endpoint requires the token and rejects web-page origins. Keep it that way for new endpoints.
- `obsidian/CLAUDE.md` is a template for users' vaults, not instructions for this repo.
- After changing the helper, restart the local service (`systemctl --user restart web-memory` on Linux). After changing `extension/`, reload the extension in `chrome://extensions`.
