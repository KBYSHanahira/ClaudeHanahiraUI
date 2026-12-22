# Connecting and debugging MCP servers

A look-up for the client side. Flags and file locations differ between versions and clients: confirm them with the installed client's help (`claude mcp --help`, `claude mcp add --help`) or docs before telling the user to run them.

## 1. Claude Code

| Task | Where |
|---|---|
| Add a stdio server | `claude mcp add <name> [options] -- <command> [args...]`; env with `-e KEY=value`, scope with `--scope` |
| Add a remote server | `claude mcp add --transport http <name> <url>` (headers with `-H`/`--header`; OAuth client with `--client-id`, `--callback-port`) |
| Add from a JSON config | `claude mcp add-json <name> '<json>'` |
| Add as a claude.ai connector instead | `claude mcp add --web <name> <url>` |
| See what is configured | `claude mcp list`, `claude mcp get <name>` |
| Remove one | `claude mcp remove <name>` (with the same scope it was added in) |
| Status, sign-in, reconnect inside a session | `/mcp` |
| Share with the team | `.mcp.json` at the repo root (project scope); each person approves a project server before it runs, and `list` shows it as pending until then |

- **Scopes:** local (this project, only me), project (`.mcp.json`, everyone), user (all my projects). The same name in more than one scope: the narrower one wins, so an edit to the wrong scope "does nothing".
- **`.mcp.json` env:** reference secrets as `${VAR}` (with `${VAR:-default}` for a fallback) so the file can be committed without them.
- **Tool names** reach the model as `mcp__<server>__<tool>`; that is the name for permission rules and hooks.
- **Plugins** can carry MCP servers too; a server that appears without being added may come from one.
- **Timeouts and size:** server start-up time is set by `MCP_TIMEOUT`; a text result beyond `MAX_MCP_OUTPUT_TOKENS` is saved to a file and the model gets its path instead. Check the current names in the docs before relying on them.
- **Desktop app and remote sessions:** the server runs on the machine where Claude Code runs. An SSH or cloud session cannot start a server that exists only on the user's laptop (`hanahira-claude-ui-claude-remote`).

## 2. Other clients

- Claude Desktop reads `claude_desktop_config.json` (`mcpServers` with `command`, `args`, `env`); it needs a full restart after an edit, and its logs are in its own logs folder (`mcp*.log`).
- Remote servers on claude.ai are added as connectors in its settings, not by config file.
- Other clients (IDEs, agents) use the same `mcpServers` idea under their own file and key names: read their docs rather than copying another client's file.

## 3. When a server will not work

| Symptom | First check |
|---|---|
| Failed / disconnected at start | Run the exact command and args from the config by hand, with the same env; read stderr |
| `command not found`, `spawn ENOENT` | The client's PATH is not the shell's: give the full path to `node`, `npx`, `uvx` or `python`, or the version manager's shim |
| Connects, then drops; parse errors | Something writes to stdout on a stdio server |
| Not started, "Not checked" | The folder is not trusted yet, or the project server is still pending approval |
| Connected, but no tools | Listing failed or the server declared no tools capability; check with the Inspector |
| Works in the Inspector, not in the client | Different env or working directory, a different scope's config, or the client was not restarted |
| Needs sign-in / 401 | Authenticate through `/mcp` (Claude Code) or the client's connector settings; a token from another app will not do |
| Times out on start | Slow install on first `npx` run, or a server waiting on network: pre-install, or raise the start timeout |
| Tool call times out | The tool needs progress reporting or a start/poll split (`servers.md` §3); `MCP_TOOL_TIMEOUT` raises the client's limit |
| Windows: `npx` will not start | Wrap it as `cmd /c npx ...` (`hanahira-claude-ui-windows`) |

## 4. Before adding a server

- Where it comes from and who maintains it; it runs with the user's rights.
- What its tools can change, and whether it reaches the network.
- Which scope it belongs in, and that no secret ends up in a committed file.
- After adding it, list its tools and make one read-only call to check it, then tell the user what it can do.
