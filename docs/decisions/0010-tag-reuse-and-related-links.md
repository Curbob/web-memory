---
type: decision
project: web-memory
status: accepted
date: 2026-11-29
tags: [data-model, ai]
---
# 0010 Reuse existing tags, and link related notes locally

## Context
Pages were tagged with no knowledge of existing tags. Across 198 notes there were 509 tags, 370 used once, with singular and plural duplicates. Tags alone connected notes poorly, and almost no note linked to another.

## Decision
- Each request lists up to 150 tags used on at least two web notes, and asks the model to reuse one only when it fits.
- The helper switches each new tag to the singular or plural spelling already used most.
- When a note is first summarized, it gets a `## Related` section of up to `related_links` (default 5) wikilinks. A match shares at least two topic tags, one of them on at most max(3, 5% of) notes. Rare tags weigh more, and format tags (`reddit`, `video`, …) are ignored.
- Existing notes aren't edited. Obsidian's backlinks show the reverse direction, so [0002](0002-one-note-per-page-keyed-by-url.md) still holds.

## Alternatives considered
- **Claude reads other notes to choose links:** cost grows with the vault.
- **Embeddings:** a new dependency or service. Smart Connections already offers this inside Obsidian.
- **A fixed tag list:** can't follow new interests.

## Consequences
- Adds about 2,000 characters to each request. Tags from web notes, including ones the user added, are sent to Claude. Tags elsewhere in the vault are not.
- Links are a snapshot and can break if a note is moved outside Obsidian.
- Existing duplicate tags remain until cleaned up separately.
