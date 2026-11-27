---
type: decision
project: web-memory
status: accepted
date: 2026-11-26
tags: [data-model]
---
# 0002 One note per page, identified by its URL

## Context
People revisit pages. Writing a new note on each visit would fill the vault with duplicates, and rewriting the note would erase anything the user added.

## Decision
- Each page gets exactly one note. Its identity is the `url` field in the frontmatter, normalized: tracking parameters (`utm_*`, `fbclid`, …), `#fragment`, `www.` and trailing slashes removed. YouTube links are reduced to the video ID ([0007](0007-youtube-transcripts-in-helper.md)).
- On a revisit, only `last_visited` and `visits` are updated. Everything else in the note is left alone.
- Reloads within 30 minutes don't count as a new visit.
- At startup, the helper rebuilds its URL → file index by scanning the notes folder, so there's no separate database to get out of sync.

## Alternatives considered
- **A SQLite or JSON index:** faster, but can drift from the files when the user moves or deletes notes in Obsidian.
- **Filenames derived from the URL:** unreadable in Obsidian. Titles make better filenames.

## Consequences
- Users can freely edit notes below the summary.
- If a note is renamed or moved while the helper is running, its in-memory index is stale and the next visit creates a duplicate. Restarting the helper fixes it. Documented in the vault `CLAUDE.md` template.
- Notes without a summary (`summary_status: pending`) are summarized on the next visit.
