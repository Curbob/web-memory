---
type: decision
project: web-memory
status: accepted
date: 2026-11-27
tags: [youtube, ai]
---
# 0007 Fetch YouTube transcripts in the helper

## Context
A YouTube page's text is mostly the description and comments, so video summaries said little about the actual content.

## Decision
- For YouTube URLs, the helper fetches the transcript with `youtube-transcript-api`, preferring English (hand-made, then auto-generated), otherwise any language. The channel name comes from YouTube's public oEmbed endpoint.
- The transcript is grouped into lines with `[m:ss]` timestamps about every 30 seconds, and sent with a video-specific prompt. The model returns 3–6 key moments, and the helper discards any timestamp outside the video.
- Video notes get `channel`, `duration`, `transcript`, and a `## Key moments` section of `&t=Ns` links.
- watch, `youtu.be`, shorts, live, embed and playlist/timestamp links all normalize to `https://youtube.com/watch?v=ID`.
- Without captions, the note is summarized from the page as before.

## Alternatives considered
- **Reading captions inside the extension** (the page's caption track, or the "Show transcript" panel): no new dependency, but YouTube keeps locking down caption URLs and changing its layout, so it breaks often.

## Consequences
- A new Python dependency. When YouTube changes something, the fix is usually updating that library.
- Transcripts are long, but an hour-long video still costs well under a cent on Haiku. Input is capped at 400,000 characters.
