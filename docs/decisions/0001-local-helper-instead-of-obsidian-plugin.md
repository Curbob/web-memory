---
type: decision
project: web-memory
status: accepted
date: 2026-11-26
tags: [architecture]
---
# 0001 Local helper instead of an Obsidian plugin

## Context
The browser extension captures pages, but something has to call the AI and write notes into the vault. A browser extension can't write files to disk, and can't safely hold an API key.

## Decision
Run a small Python HTTP service on `127.0.0.1` (the "helper"). The extension sends visits to it, and the helper calls Claude and writes Markdown files straight into the vault folder.

## Alternatives considered
- **Obsidian plugin that receives visits:** only works while Obsidian is open, and ties the project to Obsidian's plugin API.
- **Extension calls the AI directly:** would put an API key in the browser, and still couldn't write files.
- **Native messaging host:** more complex to install per browser, and gives no benefit over a localhost service.

## Consequences
- Works with Obsidian closed; the vault is just a folder.
- Users must install and run a background service (see [0008](0008-platform-native-startup.md)).
- The helper needs its own security, since any local process or web page could try to reach it (see [0004](0004-token-auth-localhost-only.md)).
