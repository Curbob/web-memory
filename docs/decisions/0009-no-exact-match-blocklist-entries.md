---
type: decision
project: web-memory
status: rejected
date: 2026-11-27
tags: [extension, blocklist]
---
# 0009 Don't add exact-page blocklist entries

## Context
Path entries match a prefix, so `youtube.com/` blocks all of YouTube. There's no way to block only a site's front page, which occasionally gets logged.

## Proposal
Make an entry ending in `/` match only that exact page.

## Decision
Rejected. Changing what a trailing slash means could start blocking pages people want, and an occasional front-page note is harmless.

## Consequences
- Specific sections can still be blocked with path entries, such as `youtube.com/results` and `google.com/search`.
- Revisit if front pages become a real nuisance, ideally with explicit syntax (like a leading `=`) rather than changing what existing entries mean.
