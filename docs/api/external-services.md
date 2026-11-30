---
type: api
project: web-memory
date: 2026-11-27
tags: [api, claude, youtube]
---
# External services

Everything the helper calls outside the machine.

## Claude Messages API
- Called through the official `anthropic` Python SDK with `client.messages.parse(..., output_format=<Pydantic model>)`, giving structured output (`PageNote`, or `VideoNote` with `key_moments`).
- Each request includes up to 150 tags already used on web notes ([decision 0010](../decisions/0010-tag-reuse-and-related-links.md)).
- `model` from `config.toml` (default `claude-haiku-5-5`), `max_tokens=4096`, `output_config={"effort": "low"}`.
- Credentials: the SDK's default lookup (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, or an `ant auth login` profile). `ANTHROPIC_API_KEY` can also be set in `~/.config/web-memory/env`.
- Failures never lose a visit. Auth, rate-limit, API, connection and validation errors, plus a `refusal` or `max_tokens` stop reason, all result in a note marked `summary_status: pending`, which is summarized on the next visit.
- See [decision 0003](../decisions/0003-claude-haiku-for-summaries.md).

## YouTube oEmbed
- `GET https://www.youtube.com/oembed?format=json&url=<watch URL>`, with no API key.
- Used for `title` and `author_name` (the channel). On failure, the note just has no `channel`.

## youtube-transcript-api (Python library)
- `YouTubeTranscriptApi().list(video_id)`, then `find_transcript(["en", "en-US", "en-GB"])`, falling back to the first track (hand-made before auto-generated). Then `.fetch().snippets`, each with `text`, `start` and `duration`.
- Requests come from the user's own internet connection. YouTube blocks cloud IPs more often than home ones.
- When YouTube changes its caption system, every video comes back with `transcript: false`. The fix is usually `pip install -U youtube-transcript-api`.
- See [decision 0007](../decisions/0007-youtube-transcripts-in-helper.md).
