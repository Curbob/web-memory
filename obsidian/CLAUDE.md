<!--
  Template for your vault: copy this file to the top level of your Obsidian vault as CLAUDE.md.
  Claude Code (and Claude's Code tab) reads it automatically when you start a session in the vault.
  Edit the Layout table to match your vault. If you changed notes_folder in config.toml, replace "Web" throughout.
-->

# My vault

This is my Obsidian vault. Everything is plain Markdown. You can read and search the files directly, and Obsidian doesn't need to be open.

## Layout

| Path | What's there | Written by |
|---|---|---|
| `Web/YYYY/MM/*.md` | One note per web page I spent time on (my browsing memory) | Web Memory helper (automatic) |
| `Web/Daily/YYYY-MM-DD.md` | Each day's pages as a list of links with times | Web Memory helper |
| `Clippings/` | Full articles saved with Obsidian Web Clipper, if I use it | Me |
| `Web History.md` | Dataview dashboard over `Web/`, if I copied it in | Me |
| `.trash/` | Deleted notes. Ignore these when searching. | Obsidian |
| `.obsidian/` and other dot-folders | App and plugin settings. Don't edit. | Apps |

## Web Memory notes

Web Memory (https://github.com/Curbob/web-memory) writes a note whenever I stay on a page for 12+ seconds. Claude Haiku writes the summary. Each note looks like this:

```markdown
---
url: "https://www.youtube.com/watch?v=..."
title: "Video or page title"
domain: youtube.com
channel: "Channel name"       # YouTube only
duration: "1:02:23"           # YouTube only
transcript: true              # YouTube only: false means summarized from the page, no key moments
first_visited: 2026-11-27T12:53
last_visited: 2026-11-27T12:53
visits: 1
tags: [social-media, ai-search, personal-branding]
type: video                   # tool, article, reddit-thread, forum-thread, docs, repo, video, product, news, reference, other
summary_status: done          # pending = saved without a summary yet
---
# Title

**Summary:** 2–4 sentences.

- key points

## Key moments                # YouTube only: [m:ss](url&t=Ns) label

## Related                    # links chosen by shared tags when the note was first summarized
```

Times are local, with minute precision. `visits` counts separate visits; reloads within 30 minutes don't count.

## Answering "what was that…" questions

When I ask about something I saw or read ("that AI video tool from a couple weeks ago", "the reddit thread about X"), I usually mean my Web Memory notes:

1. Turn relative dates into a range using today's date, and filter on `first_visited` / `last_visited`. For a fuzzy range like "a couple weeks ago", search a few days either side.
2. Search the summaries, tags, `title`, `type`, `domain` and `channel`. I remember ideas, not exact words, so try synonyms ("video generator", "text-to-video", "AI video"). `type` narrows things fast: "tool" → `type: tool`, "video" → `type: video`, "thread" → `type: reddit-thread` / `forum-thread`.
3. `Web/Daily/` is the quickest way to see everything from a particular day.
4. Also check `Clippings/` if it exists (Web Clipper frontmatter uses `source`, `created` and `tags`).
5. Answer with the best match first, linking the note as a `[[wikilink]]` and giving the original URL. Say why it matches (date, summary detail). If several notes fit, list the top 3–5 briefly. If nothing fits, say so instead of guessing.

For videos, point me to the relevant key moment link when the question is about a specific part.

## Editing rules

- **Don't rename or move notes in `Web/` without telling me.** The helper finds notes by the `url` in their frontmatter and keeps a list of file paths while it runs. After renaming or moving notes, restart the helper, or my next visit to that page creates a duplicate. Notes moved outside `Web/` aren't found at all. To restart:
  - Linux: `systemctl --user restart web-memory`
  - macOS: `launchctl kickstart -k gui/$(id -u)/com.webmemory.helper`
  - Windows: `Stop-ScheduledTask "Web Memory helper"; Start-ScheduledTask "Web Memory helper"`
- **Leave these fields alone:** `url`, `first_visited`, `last_visited`, `visits`, `summary_status`. The helper maintains them.
- Adding my own text below a note's summary, or adding new frontmatter fields, is safe. The helper only updates `last_visited` and `visits` on existing notes.
- Delete notes by moving them to `.trash/`, never permanently. Also remove their line from that day's `Web/Daily/` note.
- Never edit `.obsidian/` or other dot-folders.

## Writing new notes

Use Obsidian conventions: `[[wikilinks]]` for links between notes, YAML frontmatter for properties, and lowercase kebab-case tags. Put new notes outside `Web/`, which belongs to the helper.
