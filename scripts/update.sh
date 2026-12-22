#!/usr/bin/env bash
# Update Hanahira Claude UI with one command.
#
#   scripts/update.sh            # pick the right way for this machine
#   CLAUDE=/path/to/claude scripts/update.sh
#
# - Installed from the marketplace: refreshes the marketplace and updates the plugin.
# - SSH host (has ~/.claude/hanahira-ssh): git pull in the clone, then install-ssh.sh. The clone is
#   this one, or, piped from curl, the one the last install-ssh.sh ran from.
# Afterwards start a NEW session; open sessions do not pick up the change.
set -euo pipefail
unset CDPATH # with it, `cd` prints where it went, into SRC

# Piped from curl there is no script path, hence no clone to pull.
SRC="$( [ -n "${BASH_SOURCE[0]:-}" ] && cd "$(dirname "${BASH_SOURCE[0]}")/.." 2>/dev/null && pwd || true )"
PLUGIN=hanahira-claude-ui
MARKET=hanahira-plugins
SSH_DIR="${HANAHIRA_SSH_DIR:-$HOME/.claude/hanahira-ssh}"

CLAUDE="${CLAUDE:-$(command -v claude || true)}"
CLAUDE="${CLAUDE:-$(ls -d "$HOME"/.claude/remote/ccd-cli/* 2>/dev/null | sort -V | tail -1 || true)}"

if [ -d "$SSH_DIR" ]; then
  # `.git` is a file in a worktree.
  is_clone() { [ -n "$1" ] && [ -e "$1/.git" ] && [ -f "$1/scripts/install-ssh.sh" ]; }
  is_clone "$SRC" || SRC="$(sed -n 's/^clone=//p' "$SSH_DIR/installed-from" 2>/dev/null || true)"
  if ! is_clone "$SRC"; then
    echo "SSH install detected, but not the clone it came from. In that clone run: git pull --ff-only && bash scripts/install-ssh.sh" >&2
    exit 1
  fi
  echo "SSH install detected: pulling $SRC and reinstalling..."
  git -C "$SRC" pull --ff-only
  exec bash "$SRC/scripts/install-ssh.sh"
fi

{ [ -f "${CLAUDE:-}" ] && [ -x "$CLAUDE" ]; } || { echo "claude CLI not found; set CLAUDE=/path/to/claude" >&2; exit 1; }
"$CLAUDE" plugin marketplace update "$MARKET"
# Installed by v1.10.0 under the name HanahiraClaudeUI: swap it for hanahira-claude-ui.
if "$CLAUDE" plugin uninstall "HanahiraClaudeUI@$MARKET" >/dev/null 2>&1; then
  "$CLAUDE" plugin install "$PLUGIN@$MARKET"
else
  "$CLAUDE" plugin update "$PLUGIN@$MARKET"
fi
echo "Done. Start a new session to use the new version."
