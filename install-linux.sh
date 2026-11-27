#!/usr/bin/env bash
# Installs the Web Memory helper as a systemd user service (starts at login).
# Usage: ./install-linux.sh /path/to/your/obsidian/vault
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
VAULT="${1:-}"
[ -n "$VAULT" ] || { echo "Usage: $0 /path/to/your/obsidian/vault"; exit 1; }
[ -d "$VAULT" ] || { echo "Vault folder not found: $VAULT"; exit 1; }
command -v systemctl >/dev/null || { echo "systemd not found. See 'Running it yourself' in README.md."; exit 1; }

VENV="$HERE/helper/.venv"
echo "==> Creating Python environment in helper/.venv"
if command -v uv >/dev/null; then
  [ -x "$VENV/bin/python" ] || uv venv --quiet --python ">=3.11" "$VENV"
  uv pip install --quiet --python "$VENV/bin/python" -r "$HERE/helper/requirements.txt"
else
  python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || { echo "Python 3.11+ is required (or install uv)"; exit 1; }
  [ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
  "$VENV/bin/pip" install --quiet -r "$HERE/helper/requirements.txt"
fi

"$VENV/bin/python" "$HERE/helper/web_memory.py" setup --vault "$VAULT" >/dev/null
TOKEN="$("$VENV/bin/python" "$HERE/helper/web_memory.py" token)"

UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$UNIT_DIR"
cat > "$UNIT_DIR/web-memory.service" <<UNIT
[Unit]
Description=Web Memory helper (browser history -> Obsidian notes)
After=network-online.target

[Service]
ExecStart=$VENV/bin/python $HERE/helper/web_memory.py serve
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now web-memory.service
systemctl --user restart web-memory.service

echo
echo "==> Helper running. Logs: journalctl --user -u web-memory -f"
echo "==> Paste this token into the extension's options page:"
echo "$TOKEN"
