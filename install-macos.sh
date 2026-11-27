#!/usr/bin/env bash
# Installs the Web Memory helper as a launchd agent (starts at login).
# Usage: ./install-macos.sh /path/to/your/obsidian/vault
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
VAULT="${1:-}"
[ -n "$VAULT" ] || { echo "Usage: $0 /path/to/your/obsidian/vault"; exit 1; }
[ -d "$VAULT" ] || { echo "Vault folder not found: $VAULT"; exit 1; }

VENV="$HERE/helper/.venv"
echo "==> Creating Python environment in helper/.venv"
if command -v uv >/dev/null; then
  [ -x "$VENV/bin/python" ] || uv venv --quiet --python ">=3.11" "$VENV"
  uv pip install --quiet --python "$VENV/bin/python" -r "$HERE/helper/requirements.txt"
else
  python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || {
    echo "Python 3.11+ is required. Install it with 'brew install python' or install uv."; exit 1; }
  [ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
  "$VENV/bin/pip" install --quiet -r "$HERE/helper/requirements.txt"
fi

"$VENV/bin/python" "$HERE/helper/web_memory.py" setup --vault "$VAULT" >/dev/null
TOKEN="$("$VENV/bin/python" "$HERE/helper/web_memory.py" token)"

LABEL="com.webmemory.helper"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/web-memory.log"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$VENV/bin/python</string>
    <string>$HERE/helper/web_memory.py</string>
    <string>serve</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
PLIST

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"

echo
echo "==> Helper running. Logs: tail -f $LOG"
echo "==> If your vault is in Documents, Desktop or iCloud Drive and the log shows"
echo "    'Operation not permitted', see the macOS note in README.md."
echo "==> Paste this token into the extension's options page:"
echo "$TOKEN"
