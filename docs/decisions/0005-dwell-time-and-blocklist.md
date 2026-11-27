---
type: decision
project: web-memory
status: accepted
date: 2026-11-26
tags: [privacy, extension]
---
# 0005 Log after a dwell time, and check the blocklist before reading anything

## Context
Logging every page would clutter the vault with bounces, and would send sensitive pages (banking, email, health) to an AI service.

## Decision
- The content script only counts time while the page is visible. After 12 seconds (configurable) it reads the page text and sends the visit.
- Before counting at all, it asks the background script whether the URL is blocked. Blocked pages are never read.
- The default blocklist covers email, accounts and password managers, banks and payments, `.gov`, health portals, local addresses and chat apps. Entries are domains (including subdomains), `*` wildcards, or a domain with a path prefix (`discord.com/channels`).
- The manifest sets `"incognito": "not_allowed"`, so the extension never runs in incognito windows.
- Page text is capped at 60,000 characters.

## Alternatives considered
- **Logging on page load:** too noisy.
- **Filtering in the helper:** the page text would already have been read and sent from the browser.

## Consequences
- Single-page apps (YouTube, Reddit) are handled by watching for URL changes.
- Once a user saves settings, their blocklist no longer picks up changes to the default list. New default entries have to be added by hand.
