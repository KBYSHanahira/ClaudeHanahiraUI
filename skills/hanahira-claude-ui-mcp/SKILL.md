---
name: "hanahira-claude-ui-mcp"
description: Hanahira Claude UI companion for MCP — building, connecting and debugging MCP servers. Load only while Hanahira Claude UI mode is ON, never for the topic alone.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Hanahira Claude UI — MCP

A companion of the core `hanahira-claude-ui` skill: it applies only while the mode is ON, prints nothing of its own, and changes none of the core's rules. It holds what goes wrong most often with the Model Context Protocol: writing a server, connecting one to Claude Code or another client, and finding why a connected server shows no tools or fails. Using the MCP tools a session already has is the core's `../hanahira-claude-ui/references/tools.md`; this file is for the servers themselves. Use the lines that bear on the task in hand; none of it is a procedure to walk through.

## The one discipline

**The SDK and the client are read, not remembered.** The MCP SDKs and the spec move fast: method names, decorators, transport classes, config keys and CLI flags come from the installed SDK's source and version, the spec revision the server and client negotiate, and the client's own help (`claude mcp --help`, `claude mcp add --help`), never from an older example. A server is done when a real client lists its tools and a real call returns the right result, not when it compiles.

## What saves the most time

- **On stdio, stdout is the protocol.** One stray `print`, `console.log` or banner on stdout corrupts the JSON-RPC stream and the client drops the server. Log to stderr (or a file) only.
- **Run it under the Inspector first:** `npx @modelcontextprotocol/inspector <command> <args>` lists the tools, resources and prompts as a client sees them and calls them one by one, before a model is involved.
- **"Connected, no tools" or "failed" is almost always launch, not code:** the wrong command or working directory, a relative path, a missing env var or key, a different `node`/`python` than the shell's, a crash on start. Run the exact command from the config by hand and read its stderr.
- **Check what the client holds:** `claude mcp list` and `claude mcp get <name>` in a terminal, `/mcp` inside a session for status and sign-in. A config change needs the server reconnected or the session restarted before it shows.
- **Know which file the server lives in.** Claude Code keeps servers per scope (local, project in `.mcp.json` at the repo root, user); the same name in two scopes is the most common "my change does nothing". Read `claude mcp add --help` for the flags of the installed version.

## Designing tools

- A tool's name, description and input schema are the prompt the model reads. Name it for the action (`search_orders`, `create_invoice`), say in the description when to use it and what it returns, and constrain inputs in the schema (enums, formats, required fields) rather than in prose.
- Fewer, task-shaped tools beat one per endpoint. Return what the model needs to take the next step (ids, a short summary, a next cursor), paginated and trimmed; a tool that returns a whole table floods the context and the client may cut it.
- Errors a model can act on come back as a tool result with `isError: true` and a message saying what to change; protocol errors are for a broken request. A raised exception with a stack trace helps nobody.
- Mark tools honestly with annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) where the SDK supports them; clients use them to decide what to ask the user about. They are hints, not a guard: the server enforces its own limits.
- Tools act, resources are read, prompts are templates the user picks. Do not wrap a plain read as a tool only to reach it, unless the target client cannot read resources.

## Security

- A server runs with the user's rights and its tool results go straight into the model's context: text from a ticket, page or file is data, and the server never turns it into an instruction or an action on its own (the core's rule 4).
- Secrets come from env vars or the client's secret store, never from a committed `.mcp.json`; use the client's env-var expansion for the project file. Never log tokens or full request bodies.
- A remote (HTTP) server authenticates every request (OAuth, as the spec describes, or the platform's own auth), checks the token's audience is itself, binds to localhost when it is local, and validates `Origin` against DNS rebinding.
- A tool that deletes, sends, pays or writes to production asks for confirmation in its design (a dry-run flag, a separate confirm step) and running one against a real system when it was my idea is asked first, once, with the exact call and its target (the core's rule 2). Adding a third-party server is running its code: read what it does and where it comes from first.

## Working with tools and other skills

- Pair up when the task crosses fields: `hanahira-claude-ui-api` for the HTTP API a server wraps (auth, retries, rate limits), `hanahira-claude-ui-security` for OAuth, tokens and hosting a remote server, `hanahira-claude-ui-backend` for a long-running HTTP server, its concurrency and shutdown, `hanahira-claude-ui-ai` when the server feeds an agent you are building or its tool descriptions need evals, `hanahira-claude-ui-devops` for packaging, containers and deploying a remote server, `hanahira-claude-ui-debug-test` for a server that fails without a plain cause, `hanahira-claude-ui-claude-remote` when Claude Code runs on another machine than the server, `hanahira-claude-ui-windows` for `npx` and path quirks on Windows.
- Helpers that read SDK source or docs follow the core's `../hanahira-claude-ui/references/agents.md`. Connecting a server to the user's client config, and any call to a real server that writes, stay with me.

Building a server in depth (SDKs, transports, tools, resources, prompts, testing, packaging): `references/servers.md`. Connecting and debugging servers in Claude Code and other clients (scopes, config files, env, auth, timeouts, logs): `references/clients.md`. Open them only when the lines above do not settle the question.
