---
type: project
project: web-memory
status: active
repo: https://github.com/Curbob/web-memory
tags: [project]
---
# Web Memory: project notes

Design records and API notes for [Web Memory](../README.md), a Chromium extension plus a local Python helper that turns pages you read into summarized Obsidian notes.

**Stack:** Manifest V3 extension (plain JS) · Python 3.11+ standard-library HTTP server · `anthropic` SDK (Claude Haiku) · `youtube-transcript-api` · systemd / launchd / Task Scheduler.

## Decisions

| # | Decision | Status |
|---|---|---|
| [0001](decisions/0001-local-helper-instead-of-obsidian-plugin.md) | Local helper instead of an Obsidian plugin | accepted |
| [0002](decisions/0002-one-note-per-page-keyed-by-url.md) | One note per page, identified by its URL | accepted |
| [0003](decisions/0003-claude-haiku-for-summaries.md) | Claude Haiku via the API for summaries | accepted |
| [0004](decisions/0004-token-auth-localhost-only.md) | Localhost only, with a shared token | accepted |
| [0005](decisions/0005-dwell-time-and-blocklist.md) | Log after a dwell time; check the blocklist before reading | accepted |
| [0006](decisions/0006-keyword-search-in-helper.md) | Keyword search in the helper, not embeddings | accepted |
| [0007](decisions/0007-youtube-transcripts-in-helper.md) | Fetch YouTube transcripts in the helper | accepted |
| [0008](decisions/0008-platform-native-startup.md) | Platform-native startup with a shared setup command | accepted |
| [0009](decisions/0009-no-exact-match-blocklist-entries.md) | Don't add exact-page blocklist entries | rejected |
| [0010](decisions/0010-tag-reuse-and-related-links.md) | Reuse existing tags, and link related notes locally | accepted |
| [0011](decisions/0011-strip-url-secrets-and-skip-sign-in-pages.md) | Strip secrets from URLs, and never log sign-in pages | accepted |

## API notes
- [Helper HTTP API](api/helper-api.md): endpoints, auth, the note object, and extension messages
- [External services](api/external-services.md): Claude, YouTube oEmbed, youtube-transcript-api

## Adding a decision
Copy the format of an existing record into `decisions/NNNN-short-title.md` with the next number. Sections: Context, Decision, Alternatives considered, Consequences. Never rewrite an accepted decision. If it changes, write a new record, set the old one's `status: superseded`, and link the two. Add it to the table above.
