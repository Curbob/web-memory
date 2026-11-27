---
type: decision
project: web-memory
status: accepted
date: 2026-11-26
tags: [security]
---
# 0004 Localhost only, with a shared token

## Context
Any web page can send requests to `http://127.0.0.1`. Without protection, a malicious site could write notes into the vault or read the browsing history through search.

## Decision
- The helper binds to `127.0.0.1` only.
- Every request needs an `X-Web-Memory-Token` header matching a random 48-character token from `config.toml`, compared in constant time.
- Requests with an `Origin` header that isn't `chrome-extension://` are rejected, even with the right token.
- The user pastes the token into the extension's options once.

## Alternatives considered
- **No auth, relying on localhost:** unsafe for the reason above.
- **Pairing the extension automatically:** nicer setup, but more moving parts for the same protection.

## Consequences
- One manual setup step: copying the token. `web_memory.py token` prints it again.
- `config.toml` and the env file are created with `0600` permissions.
