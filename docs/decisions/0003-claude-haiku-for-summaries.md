---
type: decision
project: web-memory
status: accepted
date: 2026-11-26
tags: [ai]
---
# 0003 Claude Haiku via the API for summaries

## Context
Each logged page needs a summary, key points, tags and a page type. This runs for every page, so cost and speed matter more than peak quality. The development machine has integrated graphics and about 4.5 GB of free RAM.

## Decision
Use the Claude API with `claude-haiku-5-5`, effort `low`, and structured output (a Pydantic model through `messages.parse`). Credentials come from the SDK's normal lookup: `ANTHROPIC_API_KEY`, or a login saved by `ant auth login`. The model is configurable in `config.toml`.

## Alternatives considered
- **A local model through Ollama:** free and private, but slow on this hardware (roughly 10–30 s per page on CPU), with weaker summaries.
- **A larger Claude model:** better summaries, but many times the cost, for a task Haiku handles well.

## Consequences
- Roughly a dollar per 1,000–2,000 pages. API usage is billed separately from a Claude subscription.
- Page text leaves the machine, which is why the blocklist matters ([0005](0005-dwell-time-and-blocklist.md)).
- If the API fails or refuses, the note is still written without a summary, so the visit is never lost.
- The prompt treats page text as untrusted and tells the model to ignore instructions inside it.
