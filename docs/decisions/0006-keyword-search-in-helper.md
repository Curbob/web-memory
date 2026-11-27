---
type: decision
project: web-memory
status: accepted
date: 2026-11-27
tags: [search, extension]
---
# 0006 Keyword search in the helper, not embeddings

## Context
Users want to find pages again from the extension popup, and to see when they've been to a page before. Vault Lens already searches a vault from the browser, but needs Obsidian running with an extra plugin.

## Decision
- The helper exposes `/lookup` (is there a note for this URL?) and `/search` (keyword search). It parses note frontmatter and summaries, cached by file modification time.
- Search matches the start of words (so "ai" finds "ai-video" but not "maintain"). Every word must match somewhere. Field weights: title 5, tags 4, domain and channel 3, summary and key points 2, URL 1.
- The extension shows the visit count as a badge, and a search box in the popup.

## Alternatives considered
- **Copying Vault Lens (results next to Google's):** depends on Google's page layout, and duplicates an existing free tool.
- **Embedding-based semantic search:** better for vague memories, but adds API calls per search, or a local model. Smart Connections in Obsidian already covers this.
- **An "ask my history" box using Claude:** the most useful for vague questions, but costs money per question. Deferred until keyword search proves insufficient.

## Consequences
- Search works with Obsidian closed and costs nothing.
- Searching rereads changed notes only. Scanning thousands of notes is still fast enough, but a real index may be needed eventually.
