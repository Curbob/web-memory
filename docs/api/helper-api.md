---
type: api
project: web-memory
date: 2026-11-27
tags: [api, helper]
---
# Helper HTTP API

The helper listens on `http://127.0.0.1:8765` (`host` and `port` in `config.toml`).

## Authentication
Every request needs:
- `X-Web-Memory-Token: <token>`, matching `token` in `config.toml`
- either no `Origin` header, or one starting with `chrome-extension://`

Failing either check returns `401 {"error": "bad token"}`. See [decision 0004](../decisions/0004-token-auth-localhost-only.md).

## `GET /health`
```json
{"ok": true, "vault": "/path/to/vault", "ai": true, "model": "claude-haiku-5-5", "queued": 0}
```
`ai` is false when no Claude credentials were found. `queued` is the number of visits waiting to be processed.

## `POST /visit`
Queues a page visit. Returns `202 {"queued": true}` straight away; summarizing and writing happen on a single worker thread.

| Field | Type | Notes |
|---|---|---|
| `url` | string, required | Must be `http` or `https` |
| `title` | string | Truncated to 300 characters |
| `text` | string | Page text, up to 60,000 characters from the extension |
| `visited_at` | ISO 8601 string | Converted to local time; defaults to now |

Sign-in and 2FA pages aren't queued: `202 {"queued": false, "skipped": "sign-in page"}`. Secrets are removed from the URL before anything else happens ([decision 0011](../decisions/0011-strip-url-secrets-and-skip-sign-in-pages.md)).

Errors: `400` for a bad body or a non-http URL, and `413` for an empty body or one over 2 MB.

## `GET /lookup?url=<url>`
Is there a note for this page? The URL is normalized the same way as when notes are written ([decision 0002](../decisions/0002-one-note-per-page-keyed-by-url.md)).
```json
{"found": true, "note": { ...note object... }}
{"found": false, "note": null}
```

## `GET /search?q=<words>&limit=<1-100>`
Keyword search ([decision 0006](../decisions/0006-keyword-search-in-helper.md)). An empty `q` returns the most recently visited pages. `limit` defaults to 20.
```json
{"results": [ ...note objects, best first... ]}
```

## Note object
```json
{
  "url": "https://www.youtube.com/watch?v=UF8uR6Z6KLc",
  "title": "Steve Jobs' 2005 Stanford Commencement Address",
  "domain": "youtube.com",
  "channel": "Stanford",
  "duration": "15:03",
  "type": "video",
  "first_visited": "2026-11-27T13:00",
  "last_visited": "2026-11-28T09:00",
  "visits": 2,
  "tags": ["commencement-speech", "steve-jobs"],
  "summary": "…",
  "key_points": ["…"],
  "obsidian_uri": "obsidian://open?path=%2Fpath%2Fto%2Fnote.md"
}
```
`channel` and `duration` are empty strings for non-video pages. `key_points` holds up to 5 bullets from the summary section, not key moments.

## Extension ↔ background messages
The popup and content script talk to `background.js` with `chrome.runtime.sendMessage`:

| `type` | Sent by | Does |
|---|---|---|
| `shouldTrack` | content script | Checks pause, token and blocklist; returns `{track, dwellSeconds}` |
| `visit` | content script | Posts to `/visit`; queues for retry if the helper is down (`force: true` skips the blocklist for "Log this page now") |
| `health` | popup, options | Calls `/health`, plus the retry queue length |
| `lookup` / `search` | popup | Proxies `/lookup` and `/search` |
| `logNow` | popup → content script | Sends the current page immediately |
