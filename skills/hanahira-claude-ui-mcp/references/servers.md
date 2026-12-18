# Building an MCP server

A look-up for writing a server. Every API name below is a starting point to find in the installed SDK, not a signature to copy: check the package version in the lock file and read its source or README before writing against it.

## 1. Pick the pieces

| Choice | Default | When to pick the other |
|---|---|---|
| Language | The one the wrapped system's client library is best in | — |
| SDK | The official one: TypeScript `@modelcontextprotocol/sdk`, Python `mcp` (its `FastMCP` server class); other official SDKs exist for C#, Java, Kotlin, Go, Ruby, Rust, Swift | A framework the project already uses |
| Transport | stdio, for a server the client starts on the same machine | Streamable HTTP for a shared or remote server; the older HTTP+SSE transport only for a client that has nothing else |
| State | Stateless per request | Sessions only when a tool really needs them; they make scaling and restarts harder |

## 2. The shape of a server

- One server object with a name and version; tools, resources and prompts are registered on it; a transport is connected last.
- The client and server negotiate a protocol version and capabilities at `initialize`. Only declare what the server implements.
- Tools: name, description, an input schema (JSON Schema; the SDKs build it from Zod or type hints), and optionally an output schema with `structuredContent` in the result for clients that read it. Return `content` (text, image, resource links) as well, for clients that do not.
- Resources: a URI and a MIME type, read by the client; templates (`users://{id}`) for families. Subscriptions and list-changed notifications only if the data really changes under the client.
- Prompts: named templates with arguments, shown to the user to pick; not a place to hide instructions.
- Client features a server may ask for when the client offers them: sampling (the client's model), roots (the folders it may use), elicitation (asking the user for input). Check the capability before using one and degrade without it.

## 3. Tool results that work

- Short, structured text the model can act on: ids it will pass to the next tool, counts, a next cursor. Trim fields nobody reads.
- Page large lists; give a `limit` with a sane default and a cap. Clients may cut long output (Claude Code warns and truncates past a limit set by `MAX_MCP_OUTPUT_TOKENS`).
- A failure the model can fix (`order 123 not found`, `date must be YYYY-MM-DD`) is a normal result with `isError: true`. Throw only for a broken request or a server fault.
- Long work reports progress when the client sent a progress token, and honours cancellation. Otherwise keep each call under the client's timeout, or start the job and give a tool to poll it.

## 4. stdio specifics

- stdout carries JSON-RPC only. Route every log line, warning and library banner to stderr; check dependencies that print on import.
- The client starts the process with its own environment and working directory: resolve paths from the script's location or config, not `cwd`, and read every setting from env vars with a clear error on stderr when one is missing.
- Exit cleanly when stdin closes. Never prompt on the terminal; there is none.

## 5. Streamable HTTP specifics

- One endpoint taking POST (and GET for a server-to-client stream when needed). Return JSON or an SSE stream per request as the spec revision in use says.
- Sessions use the `Mcp-Session-Id` header when the server keeps state; a stateless server skips it and can scale behind a plain load balancer.
- Auth on every request. For OAuth, the server is a resource server: it publishes its protected-resource metadata, validates the token's audience is itself, and never passes the client's token on to an upstream API.
- Validate `Origin`, bind a local server to `127.0.0.1`, and set timeouts and body limits like any public endpoint (`hanahira-claude-ui-backend`, `hanahira-claude-ui-security`).

## 6. Testing

1. Unit-test the tool functions as plain functions.
2. Run the Inspector (`npx @modelcontextprotocol/inspector <command>` for stdio, or point it at the URL) and call every tool with good and bad input.
3. Use the SDK's in-memory client/transport, where it has one, for tests that go through the protocol.
4. Connect it to the real client and ask for a task that needs each tool; read which tool the model picks and with what arguments. A tool picked wrongly is a description problem.
5. Write about ten questions that a model can answer only by chaining several read-only calls, each with one stable answer checkable as exact text (an id, a count, a name). Answer each myself through the tools first, then let a fresh model answer them with nothing but the server; every miss points at a tool, a description or a result shape to fix.

Before any of this, read the API the server wraps: its main resources, how it authenticates, the shape of its records and errors. Start with the few operations people need most, and put examples and limits in each input field's description (`"ISO date, e.g. 2026-03-01; at most 90 days back"`). Where the SDK has two major versions, new servers use the current one; an existing server stays on its own until it is moved on purpose.

## 7. Packaging

- stdio servers ship as a package the client runs (`npx -y <pkg>`, `uvx <pkg>`) or a single binary; pin the version in the client config for anything important.
- Remote servers deploy like any web service (`hanahira-claude-ui-devops`), with health checks that do not need auth.
- Document the exact client config, every env var and what each tool can change.
