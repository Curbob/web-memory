---
type: decision
project: web-memory
status: accepted
date: 2026-11-27
tags: [install]
---
# 0008 Platform-native startup with a shared setup command

## Context
The helper must start at login on Linux, macOS and Windows, and the project should be usable by others without code changes.

## Decision
- `web_memory.py` has `setup` (writes `config.toml` with a fresh token), `token` and `serve` subcommands, so config logic lives in Python once.
- Thin installers handle only the platform parts: `install-linux.sh` (systemd user service), `install-macos.sh` (launchd agent), `install-windows.ps1` (Task Scheduler, running `pythonw` hidden with `--log-file`).
- Each installer requires the vault path, uses `uv` when present (falling back to `venv` and `pip`), and is safe to run again.
- `setup` prints only to stdout, and the token is read with a separate `token` call, because Windows PowerShell 5.1 can turn a native command's stderr into an error.

## Alternatives considered
- **One cross-platform Python installer:** still needs per-OS startup code, and is harder for users to read.
- **Docker:** heavy for a tiny service, and complicates writing into the user's vault.

## Consequences
- The macOS and Windows installers haven't been tested on real machines yet.
- On macOS, a vault in Documents, Desktop or iCloud Drive may need Full Disk Access for the Python binary.
