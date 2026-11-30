# Web Memory

**A searchable memory of the web pages you actually read, kept as notes in your Obsidian vault.**

Have you ever tried to find "that AI video tool I saw a couple of weeks ago" and come up empty? Web Memory is a small browser extension plus a local helper. When you stay on a page for a while, it writes a Markdown note for that page into your vault. Claude adds a short summary and tags, so you can find the page later even if all you remember is roughly what it was about.

```markdown
---
url: "https://example-video-ai.com/"
title: "ExampleAI – Text to Video Generator"
domain: example-video-ai.com
first_visited: 2026-11-12T14:03
last_visited: 2026-11-14T09:20
visits: 3
tags: [ai-tool, video-generation, text-to-video]
type: tool
summary_status: done
---
# ExampleAI – Text to Video Generator

**Summary:** Web app that generates short videos from text prompts. The free tier gives
10 clips a month, and paid plans add an API.

- Free: 10 clips/month
- API on the Pro plan
```

## How it works

```
 Browser extension ──► local helper (127.0.0.1) ──► Claude Haiku ──► <vault>/Web/2026/11/<Title>.md
  waits 12 s on a page     queues visits,           summary, tags,      plus a daily list in
  skips blocked sites      writes Markdown          page type           <vault>/Web/Daily/
```

- **Notes only for pages you read:** a page is logged after it has been visible for 12 seconds, so quick bounces are skipped.
- **One note per page:** a page you've seen before updates its existing note (`last_visited`, `visits`) instead of creating a duplicate. Only those fields change, so anything you add to a note is kept.
- **YouTube videos are summarized from what's said in them:** the helper fetches the video's transcript, so the note reflects the content rather than just the title. Notes also get clickable key moments. See [YouTube videos](#youtube-videos).
- **Notes connect to each other:** new notes reuse your existing tags where they fit, and link to related notes that share uncommon tags.
- **No Obsidian plugin needed:** the helper writes files straight into the vault folder, so it works even while Obsidian is closed.
- **Private by default:** banks, email, payments, password managers, health portals, `.gov` sites and chat apps are on the blocklist, and incognito windows are always skipped. See [Privacy](#privacy-and-security).

## Requirements

- A Chromium-based browser: Chrome, Chromium, Brave, Edge, Vivaldi or Arc.
- Python 3.11 or newer. [uv](https://docs.astral.sh/uv/) is optional; if it's installed the installers use it.
- An Obsidian vault, which is just a folder.
- Claude API access, either an API key from [console.anthropic.com](https://console.anthropic.com) or a login with the Anthropic CLI (`ant auth login`). Summaries use Claude Haiku 5.5 and cost roughly a dollar per 1,000–2,000 pages.

## Setup

### 1. Download

```bash
git clone https://github.com/Curbob/web-memory.git
cd web-memory
```

### 2. Install the helper

The installer creates a Python environment in `helper/.venv`, writes your settings to `~/.config/web-memory/config.toml`, and sets the helper to start when you log in. At the end it prints a **token**, which you'll paste into the extension.

| OS | Command | Starts at login via |
|---|---|---|
| Linux | `./install-linux.sh ~/path/to/vault` | systemd user service |
| macOS | `./install-macos.sh ~/path/to/vault` | launchd agent |
| Windows | `powershell -ExecutionPolicy Bypass -File .\install-windows.ps1 -Vault "C:\path\to\vault"` | Task Scheduler (runs hidden) |

You can run the installer again at any time, for example after moving the folder. It keeps your existing settings and token.

### 3. Give it Claude access

Use one of these:

- **API key:** open `~/.config/web-memory/env` (on Windows, `%USERPROFILE%\.config\web-memory\env`) and add the line `ANTHROPIC_API_KEY=sk-ant-...`.
- **Anthropic CLI login:** run `ant auth login`. The helper picks up the saved login automatically.

Then restart the helper (see [Managing the helper](#managing-the-helper)). Without credentials, notes are still written. They're marked `summary_status: pending` and get summarized the next time you visit the page with credentials in place.

### 4. Load the extension

1. Open `chrome://extensions`. This works in every Chromium browser; Edge also accepts `edge://extensions`.
2. Turn on **Developer mode**, click **Load unpacked**, and choose the `extension/` folder.
3. Click **Details**, then **Extension options**. Paste the token and click **Test connection**. You should see *Summaries: on*.
4. Pin the extension so its popup is handy.

If you lose the token, print it again with `helper/.venv/bin/python helper/web_memory.py token` (on Windows: `helper\.venv\Scripts\python helper\web_memory.py token`).

## Using it

Browse as usual. Any page you stay on for 12 seconds shows up in `Web/YYYY/MM/` a few seconds later. Each day also gets a list of links in `Web/Daily/YYYY-MM-DD.md`.

**Seen before:** when you open a page you already have a note for, the extension icon shows how many times you've visited it. The popup then shows that note's summary at the top, with an **Open in Obsidian** link.

**Search from the popup:** click the icon and start typing to search the titles, tags, sites and summaries of every page you've logged. It works even when Obsidian is closed, and it doesn't use the Claude API.
- Use ↑ and ↓ to move through results.
- **Enter** opens the page again, and **Shift+Enter** opens its note in Obsidian.
- With the search box empty, the popup lists your most recent pages.

The popup also has:
- **Pause:** turns logging off and on.
- **Log this page now:** skips the wait for the current page.
- **Never log this site:** adds the current site to your blocklist.

The options page lets you change the wait time, turn the visit-count badge off, and edit the blocklist. A plain domain also blocks its subdomains, `*` works as a wildcard, and an entry with a path blocks only that part of a site (`discord.com/channels`).

If the helper is down, visits wait in the extension (up to 200) and are sent when it's back.

### YouTube videos

When you watch a YouTube video for 12 seconds or more, the helper downloads the video's transcript and summarizes that instead of the page text. Each video note gets:

- A summary of what the video actually covers, and its main takeaway.
- **Key moments:** 3–6 timestamped links that open the video at that point.
- `channel`, `duration` and `transcript: true` in the frontmatter. Popup search also matches channel names, so "fireship" finds Fireship videos.

```markdown
## Key moments

- [3:59](https://www.youtube.com/watch?v=UF8uR6Z6KLc&t=239s) Calligraphy class and the Macintosh typography link
- [9:09](https://www.youtube.com/watch?v=UF8uR6Z6KLc&t=549s) Daily mirror question about living each day as your last
```

Details:
- Playlist, share and timestamp links (`youtu.be/…`, `&list=…`, `&t=…`) all count as the same video, so a video doesn't get duplicate notes.
- English captions are used when available, otherwise any language. The note is always written in English.
- If a video has no captions, the note is written from the page instead, without key moments.
- An hour-long video costs well under a cent to summarize on Haiku.

## Finding things later

### In the extension

Click the extension icon and type. See [Using it](#using-it).

### In Obsidian

The built-in search already works well, because summaries and tags are written with search in mind:

- `tag:#ai-tool video`
- `path:Web reddit bluetooth`
- `[type:tool]` searches a frontmatter property.

### Companion plugins

| Plugin | What it adds | Good for |
|---|---|---|
| **Bases** (core, built into Obsidian 1.9+) | Database-style table and card views over frontmatter. No install needed: enable it, create a base, and filter to the `Web` folder. | Sorting by `last_visited`, filtering by `type` or `domain` |
| **[Dataview](https://github.com/blacksmithgu/obsidian-dataview)** | Query your notes like a database. Powers the dashboard below. | Saved queries, such as "every tool I looked at this month" |
| **[Omnisearch](https://github.com/scambier/obsidian-omnisearch)** | Fast, typo-tolerant full-text search that ranks results by relevance. | "What was that page…" lookups, and the best upgrade to everyday search |
| **[Smart Connections](https://github.com/brianpetro/obsidian-smart-connections)** | Semantic search with local embeddings, which finds notes by meaning rather than exact words. | Vague memories: "video AI thing" finds "text-to-video generator" |

Start with **Omnisearch**, plus **Dataview** for the dashboard. Add **Smart Connections** if you often remember the idea but not the words.

### Dashboard

Copy [`obsidian/Web History.md`](obsidian/Web%20History.md) into your vault. It needs Dataview, and shows recent pages, tools you've looked at, most-visited pages, top tags, and notes waiting for a summary.

### Ask Claude

Because everything is plain Markdown, you can point an AI assistant at the vault. For example, run `claude` in your vault folder (or start a session there in Claude's Code tab) and ask: *"what was that AI video tool I looked at a couple of weeks ago?"*

For better answers, copy [`obsidian/CLAUDE.md`](obsidian/CLAUDE.md) to the top level of your vault. Claude reads it automatically at the start of each session. It explains:
- where Web Memory notes live, and what each frontmatter field means
- how to turn vague questions ("a couple weeks ago", "that thread about…") into date ranges and searches
- rules that keep the helper working: don't move notes in `Web/` without restarting the helper, and leave the visit fields alone

Edit its Layout table to match your vault.

## Configuration

`~/.config/web-memory/config.toml`:

| Setting | Default | What it does |
|---|---|---|
| `vault_path` | set by the installer | Your Obsidian vault |
| `notes_folder` | `"Web"` | Folder inside the vault for notes |
| `daily_notes` | `true` | Write `Web/Daily/YYYY-MM-DD.md` lists |
| `related_links` | `5` | Most links in a new note's Related section. `0` turns it off. |
| `model` | `"claude-haiku-5-5"` | Claude model for summaries |
| `host` / `port` | `127.0.0.1` / `8765` | Where the helper listens. If you change the port, update the extension options too. |
| `token` | random | Shared secret between the extension and the helper |

Restart the helper after editing.

## Managing the helper

| | Linux | macOS | Windows (PowerShell) |
|---|---|---|---|
| Logs | `journalctl --user -u web-memory -f` | `tail -f ~/Library/Logs/web-memory.log` | `Get-Content -Wait $env:LOCALAPPDATA\web-memory\web-memory.log` |
| Restart | `systemctl --user restart web-memory` | `launchctl kickstart -k gui/$(id -u)/com.webmemory.helper` | `Stop-ScheduledTask "Web Memory helper"; Start-ScheduledTask "Web Memory helper"` |
| Stop | `systemctl --user stop web-memory` | `launchctl bootout gui/$(id -u)/com.webmemory.helper` | `Stop-ScheduledTask "Web Memory helper"` |

### Updating

```bash
git pull
```

Then run your installer again with the same vault path. It installs any new dependencies, keeps your settings and token, and restarts the helper. If any files in `extension/` changed, also click the reload arrow on Web Memory in `chrome://extensions`.

### Running it yourself

If you'd rather not use a startup service, for example on another OS or while developing:

```bash
python3 -m venv helper/.venv
helper/.venv/bin/pip install -r helper/requirements.txt
helper/.venv/bin/python helper/web_memory.py setup --vault ~/path/to/vault
helper/.venv/bin/python helper/web_memory.py token     # paste into the extension
helper/.venv/bin/python helper/web_memory.py serve     # Ctrl+C to stop
```

### Uninstall

1. Remove the extension in `chrome://extensions`.
2. Remove the startup entry:
   - **Linux:** `systemctl --user disable --now web-memory && rm ~/.config/systemd/user/web-memory.service`
   - **macOS:** `launchctl bootout gui/$(id -u)/com.webmemory.helper; rm ~/Library/LaunchAgents/com.webmemory.helper.plist`
   - **Windows:** `Unregister-ScheduledTask "Web Memory helper" -Confirm:$false`
3. Delete `~/.config/web-memory` and this folder. Your notes stay in the vault.

## Privacy and security

- **What leaves your machine:** for pages that aren't blocked, the URL, title and page text (up to 60,000 characters) are sent to the Claude API to write the summary. For YouTube videos, the helper also downloads the transcript and video details from YouTube, and the transcript is sent to Claude in place of the page text. The most-used tags on your web notes are sent too, so Claude can reuse them. Nothing else is sent anywhere. Notes are only written to your own disk.
- **What's never read:** blocked sites, incognito windows, and pages you leave before the wait time. Blocked pages aren't even read by the extension.
- **Sign-in pages and URL secrets:** pages that look like sign-in or 2FA steps are never logged, and parameters such as `token` and `code` are removed from URLs. This can't catch everything, such as a secret in the page text, so keep the blocklist up to date. **If you used 1.2 or earlier,** add the new "Developer consoles" lines from `extension/defaults.js` to your saved blocklist, because saved lists don't update.
- **The helper is local only:** it listens on `127.0.0.1` and rejects any request without the token. It also rejects requests that come from a web page rather than the extension, so websites can't write into your vault.
- **Page text is treated as data:** Claude is told to ignore any instructions inside pages.

Review the blocklist in the options page before you rely on it, and add any work tools or other sites you don't want summarized.

## Troubleshooting

- **The popup says "Helper not reachable":** the helper isn't running. Check its logs (above). If you changed `port`, make sure the extension options match.
- **The popup says "Helper rejected the token":** paste the token again (`web_memory.py token`).
- **Notes appear but say "No summary yet":** no Claude credentials were found, or the API call failed. The log says which. The note is summarized on your next visit to the page.
- **No notes appear for a tab that was open before you installed:** reload that tab.
- **A YouTube note has no key moments (`transcript: false`):** the video has no captions, or YouTube refused the transcript request. If it happens for every video, YouTube has probably changed something. Update the library with `helper/.venv/bin/pip install -U youtube-transcript-api` (or run your installer again), then restart the helper.
- **macOS, `Operation not permitted` in the log:** your vault is in a protected folder (Documents, Desktop or iCloud Drive). Open System Settings › Privacy & Security › Full Disk Access, add the Python binary that `helper/.venv/bin/python` points to (`readlink -f helper/.venv/bin/python` shows it), then restart the helper.
- **Windows, "running scripts is disabled":** use the `powershell -ExecutionPolicy Bypass -File ...` form shown above.

## Project layout

```
extension/            Chromium extension (Manifest V3)
  background.js       blocklist check, sends visits, retry queue, visit-count badge
  content.js          measures time on page, reads page text after the wait
  defaults.js         default settings and blocklist
  popup.*             search, seen-before card, quick controls
  options.*           settings and blocklist
helper/
  web_memory.py       local HTTP service: Claude summaries, note writer, lookup and search
obsidian/
  Web History.md      Dataview dashboard to copy into your vault
  CLAUDE.md           instructions for Claude, to copy into your vault
install-linux.sh  install-macos.sh  install-windows.ps1
```

## License

[MIT](LICENSE)
