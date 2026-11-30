---
type: decision
project: web-memory
status: accepted
date: 2026-11-29
tags: [security, privacy]
---
# 0011 Strip secrets from URLs, and never log sign-in pages

## Context
Only tracking parameters were removed from URLs. A sign-in callback was saved with its token, and the URL was sent to Claude. The blocklist can't list every site's sign-in pages.

## Decision
- The extension and the helper both remove the `#fragment`, `user:password@`, parameters with secret-like names (`token`, `code`, `state`, `user_code`, signatures, …), and parameters whose value is a JWT or contains a nested token. The helper's copy is the backstop.
- Both refuse pages recognized as sign-in or 2FA steps by host or path, even with "Log this page now". Docs, developer, help and support hosts are exempt. The helper answers `202` with `skipped`, so the extension doesn't retry.
- A title that contains a URL is replaced with the cleaned URL.
- Developer consoles and account pages join the default blocklist ([0005](0005-dwell-time-and-blocklist.md)).
- `tests/test_url_safety.py` runs the same cases through both copies.

## Alternatives considered
- **Only a longer blocklist:** always incomplete, and saved blocklists don't receive new defaults.
- **Broad wildcards such as `*/login`:** they also block ordinary articles.
- **Dropping every query parameter:** many sites identify pages by parameter.

## Consequences
- Extends URL normalization in [0002](0002-one-note-per-page-keyed-by-url.md). None of the 198 existing notes merged.
- Pages that differ only by a parameter like `code` now share a note.
- Secrets in a URL's path or in the page text aren't detected.
