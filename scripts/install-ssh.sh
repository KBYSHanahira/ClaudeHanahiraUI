#!/usr/bin/env bash
# Install Hanahira Claude UI on a machine that Claude Code Desktop reaches over SSH.
#
# Desktop syncs a plugin to the SSH host without its hooks/ folder, and that empty copy
# (same name) overrides anything installed on the host. So the host gets its own copy
# under a different name, hanahira-claude-ui-ssh, which the synced copy cannot override.
# The synced copy brings skills/ too. In an SSH session the skills should be this clone's (the
# version being developed), so this copy carries skills/ and the synced one is switched off on
# this host only: Desktop hands it to the CLI as --plugin-dir, which makes it
# hanahira-claude-ui@inline, and enabledPlugins in this host's user settings can turn that off.
# Local sessions read their own settings, so they keep the account's copy. Every Hanahira skill
# is then listed once, and the band's version chip says which copy it is (SSH or Account).
# HANAHIRA_SSH_SKILLS=0 goes back to hooks only here, with the account's skills switched on again;
# the choice is remembered for the next run (HANAHIRA_SSH_SKILLS=1 takes it back).
#
# Run it ON THE SSH HOST, from a clone of this repository:
#   scripts/install-ssh.sh            # install or refresh
#   HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh
#   CLAUDE=/path/to/claude scripts/install-ssh.sh
# Re-run it after every `git pull` (scripts/update.sh does both). Then start a new session in Desktop.
set -euo pipefail
unset CDPATH # with it, `cd` prints where it went, into SRC

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAME=hanahira-claude-ui
SSH_NAME=$NAME-ssh
MARKET=hanahira-ssh
DEST="${HANAHIRA_SSH_DIR:-$HOME/.claude/hanahira-ssh}"
# Whole paths, no slash at the end: the script moves to another folder before it calls the CLI.
while [ "${DEST%/}" != "$DEST" ]; do DEST="${DEST%/}"; done
case "$DEST" in /*) ;; *) DEST="$PWD/$DEST" ;; esac

# Desktop runs its own CLI on the host; prefer the newest one, else `claude` on PATH.
CLAUDE="${CLAUDE:-$(ls -d "$HOME"/.claude/remote/ccd-cli/* 2>/dev/null | sort -V | tail -1 || true)}"
CLAUDE="${CLAUDE:-$(command -v claude || true)}"
CLAUDE="$(command -v -- "${CLAUDE:-claude}" || true)"
case "$CLAUDE" in ''|/*) ;; *) CLAUDE="$PWD/$CLAUDE" ;; esac
{ [ -f "$CLAUDE" ] && [ -x "$CLAUDE" ]; } || { echo "claude CLI not found; set CLAUDE=/path/to/claude" >&2; exit 1; }

# The whole folder is replaced, so it must be this installer's own: never `/` or a home.
case "$(basename "$DEST")" in
  hanahira-ssh) ;;
  *) echo "HANAHIRA_SSH_DIR must end in /hanahira-ssh (got $DEST)" >&2; exit 1 ;;
esac
# Built beside the live copy and swapped in once whole: a failed copy leaves the old one working.
STAGE="$DEST.new"
OLD="$DEST.old"
P="$STAGE/$SSH_NAME"

register() {
  "$CLAUDE" plugin marketplace add "$DEST" && "$CLAUDE" plugin install "$SSH_NAME@$MARKET" --scope user
}
# How far the run got: `build` (nothing installed is touched), `swap` (the new copy is in place but
# not registered; the old one is kept, and a failure puts it back), `installed`.
STEP=build
finish() {
  code=$?
  # Putting things back is not broken off by a second Ctrl+C.
  trap '' INT TERM HUP
  trap - EXIT
  if [ "$code" != 0 ]; then
    case "$STEP" in
      build)
        if [ ! -e "$DEST" ] && [ -d "$OLD" ]; then mv "$OLD" "$DEST"; fi
        echo "The install failed; what was installed is untouched." >&2 ;;
      installed) echo "The new copy is installed, but the last step failed: run this again once the error above is solved." >&2 ;;
      swap)
        "$CLAUDE" plugin marketplace remove "$MARKET" >/dev/null 2>&1 || true
        if [ -d "$OLD" ]; then
          rm -rf "$DEST"; mv "$OLD" "$DEST"
          if register >/dev/null 2>&1; then echo "The install failed; the copy from before is back in place." >&2
          else echo "The install failed. The copy from before is back in $DEST but is not registered: run this again once the error above is solved." >&2; fi
        else
          echo "The install failed: run this again once the error above is solved." >&2
        fi ;;
    esac
    rm -rf "$STAGE"
  fi
  rm -f "$LOCK" ${CLAIM:+"$CLAIM"} || true
  exit "$code"
}

# One run at a time: two would build in the same folder and swap it under each other. The lock is a
# file the shell itself creates, or fails to: not every `mkdir` lets only one of two in (uutils).
# A lock whose run is gone is taken over by the one run that gets to claim it.
LOCK="$DEST.lock"
mkdir -p "$(dirname "$DEST")"
take() { (set -C; : > "$1") 2>/dev/null; }
busy() {
  echo "Another install is running (${holder:+process $holder, }$LOCK). Try again when it is done; if none is, remove $LOCK." >&2
  exit 1
}
if ! take "$LOCK"; then
  holder="$(cat "$LOCK" 2>/dev/null || true)"
  case "$holder" in ''|*[!0-9]*) holder=; busy ;; esac
  if kill -0 "$holder" 2>/dev/null; then busy; fi
  CLAIM="$LOCK.$holder"
  take "$CLAIM" || busy
  if [ "$(cat "$LOCK" 2>/dev/null)" != "$holder" ]; then rm -f "$CLAIM"; busy; fi
fi
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
echo $$ > "$LOCK"
if [ -n "${CLAIM:-}" ]; then rm -f "$CLAIM"; fi
# A run killed between the two moves of the swap left the working copy under this name.
if [ ! -e "$DEST" ] && [ -d "$OLD" ]; then mv "$OLD" "$DEST"; fi
# Anything else kept under that name is not this script's to replace.
if [ -e "$DEST" ] && [ -n "$(ls -A "$DEST" 2>/dev/null)" ] && ! grep -q "\"$MARKET\"" "$DEST/.claude-plugin/marketplace.json" 2>/dev/null; then
  echo "$DEST holds something this script did not install; move it away, or set HANAHIRA_SSH_DIR to another .../hanahira-ssh" >&2
  exit 1
fi

# What the last run was told: the clone it came from (scripts/update.sh pulls it) and its skills.
NOTE=installed-from
SKILLS="${HANAHIRA_SSH_SKILLS:-$(sed -n 's/^skills=//p' "$DEST/$NOTE" 2>/dev/null || true)}"
[ "$SKILLS" = 0 ] || SKILLS=1
# Not `sed -i`: GNU and BSD (macOS) read what follows it differently.
rewrite() { sed "$1" "$2" > "$2.tmp" && mv "$2.tmp" "$2"; }

# A real copy, not links: the CLI refuses a plugin whose files resolve outside its folder.
rm -rf "$STAGE"
mkdir -p "$P/.claude-plugin" "$P/hooks" "$P/types" "$STAGE/.claude-plugin"
cp "$SRC"/hooks/*.ts "$SRC"/hooks/*.tsx "$SRC"/hooks/hooks.json "$P/hooks/"
rm -f "$P"/hooks/*.test.ts "$P"/hooks/*.test.tsx "$P"/hooks/*.spec.ts "$P"/hooks/*.spec.tsx
cp "$SRC/types/index.d.ts" "$P/types/"
cp "$SRC/LICENSE" "$P/"
if [ "$SKILLS" = 1 ]; then
  cp -r "$SRC/skills" "$P/"
  # The banner names the copy too, so a reply shows where its rules came from. Same widths.
  rewrite 's/^\(+ ╭─ -(O)- Hanahira Claude UI V[0-9]*\) · ● ACTIVE/\1 · SSH · ● ACTIVE/' "$P/skills/$NAME/SKILL.md"
  rewrite 's/┃ Version \([0-9]*\) · SKILL  /┃ Version \1 · SSH    /' "$P/skills/$NAME/references/banners.md"
  rewrite "/SKILLS_FROM/s/= 'Account'/= 'SSH'/" "$P/hooks/version.ts"
fi
# Values in $.state belong to the plugin by name, so the name inside the code follows it. Only
# the quoted name: the skills keep theirs (hanahira-claude-ui*) in either copy, and the pattern
# that recognises them must not become -ssh, or the band never sees the mode switch on.
for f in "$P/hooks/register.tsx" "$P/types/index.d.ts"; do rewrite "s/'$NAME'/'$SSH_NAME'/g" "$f"; done

cat > "$P/.claude-plugin/plugin.json" <<J
{
  "name": "$SSH_NAME",
  "version": "$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$SRC/.claude-plugin/plugin.json" | head -1)",
  "description": "Hanahira UI for SSH sessions (installed on the host itself)",
  "author": { "name": "Hanahira" },
  "license": "LicenseRef-Hanahira-1.0",
  "types": "./types/index.d.ts"
}
J
cat > "$STAGE/.claude-plugin/marketplace.json" <<J
{
  "name": "$MARKET",
  "owner": { "name": "Hanahira" },
  "plugins": [ { "name": "$SSH_NAME", "source": "./$SSH_NAME", "description": "Hanahira UI, installed on the SSH host" } ]
}
J

printf 'clone=%s\nskills=%s\n' "$SRC" "$SKILLS" > "$STAGE/$NOTE"

rm -rf "$OLD"
if [ -e "$DEST" ]; then mv "$DEST" "$OLD"; fi
STEP=swap
mv "$STAGE" "$DEST"

cd /
"$CLAUDE" plugin uninstall "$SSH_NAME@$MARKET" --scope user >/dev/null 2>&1 || true
# The copy installed by v1.10.0 under the name HanahiraClaudeUI, which would draw a second band.
"$CLAUDE" plugin uninstall "HanahiraClaudeUI-ssh@$MARKET" --scope user >/dev/null 2>&1 || true
"$CLAUDE" plugin marketplace remove "$MARKET" >/dev/null 2>&1 || true
register
STEP=installed
rm -rf "$OLD"
# The account's synced copy: off on this host while this copy has the skills, on otherwise.
if [ "$SKILLS" = 1 ]; then
  "$CLAUDE" plugin disable "$NAME@inline" --scope user >/dev/null
  echo "Skills: in this copy ($SSH_NAME:); the account's copy is off in SSH sessions on this host"
else
  "$CLAUDE" plugin enable "$NAME@inline" --scope user >/dev/null 2>&1 || true
  echo "Skills: from the account's synced copy ($NAME:)"
fi
echo "Done. Start a new session in Desktop."
