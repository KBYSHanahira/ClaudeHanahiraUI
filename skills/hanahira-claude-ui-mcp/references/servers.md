# Building an MCP server

A look-up for writing a server. Every API name below is a starting point to find in the installed SDK, not a signature to copy: check the package version in the lock file and read its source or README before writing against it.

## 1. Pick the pieces

| Choice | Default | When to pick the other |
|---|---|---|
| Language | The one the wrapped system's client library is best in | — |
| SDK | The official one. Current major: TypeScript `@modelcontextprotocol/server`, Python `mcp` 2.x (`MCPServer`). Before it: `@modelcontextprotocol/sdk` 1.x, `mcp` 1.x (`FastMCP`); a server on that line stays there until it is moved on purpose. Others: C#, Java, Kotlin, Go, Ruby, Rust, Swift | A framework the project already uses |
| Transport | stdio, for a server the client starts on the same machine | Streamable HTTP for a shared or remote server; the older HTTP+SSE transport only for a client that has nothing else |
| State | Stateless per request | A handle the server returns and the model passes back as a tool argument; protocol sessions only for clients on spec 2025-11-25 or older |

## 2. The shape of a server

- One server object with a name and version; tools, resources and prompts are registered on it; a transport is connected last.
- Up to spec 2025-11-25, version and capabilities are agreed at `initialize`. From 2026-07-28 there is no handshake: each request carries them in `_meta`, and the server must answer `server/discover`. The SDK handles both; only declare what the server implements.
- Tools: name, description, an input schema (JSON Schema; the SDKs build it from Zod or type hints) whose fields each say their format and limit (`"ISO date, e.g. 2026-03-01; at most 90 days back"`), and optionally an output schema with `structuredContent` in the result. Return `content` as well, for clients that do not read it.
- Resources: a URI and a MIME type, read by the client; templates (`users://{id}`) for families. Subscriptions and list-changed notifications only if the data really changes under the client.
- Prompts: named templates with arguments, shown to the user to pick; not a place to hide instructions.
- Asking the user for input is elicitation; from spec 2026-07-28 it is returned as an `input_required` result, not sent as a request. Sampling, roots and protocol logging still work but are deprecated in that spec, so a new server leaves them out: call a model API directly, take paths as tool arguments, log to `stderr`. Check the client's capability first and work without it.

## 3. Tool results that work

- Short, structured text the model can act on: ids it will pass to the next tool, counts, a next cursor. Trim fields nobody reads.
- Page large lists; give a `limit` with a sane default and a cap. Clients do not pass on any length: Claude Code saves a text result past `MAX_MCP_OUTPUT_TOKENS` to a file and hands the model its path, which costs it another read.
- A failure the model can fix (`order 123 not found`, `date must be YYYY-MM-DD`) is a normal result with `isError: true`. Throw only for a broken request or a server fault.
- Long work reports progress when the client sent a progress token, and honours cancellation. Otherwise keep each call under the client's timeout, or start the job and give a tool to poll it.

## 4. stdio specifics

- Check dependencies for anything they print to stdout on import; it breaks the protocol.
- The client starts the process with its own environment and working directory: resolve paths from the script's location or config, not `cwd`, and read every setting from env vars with a clear error on stderr when one is missing.
- Exit cleanly when stdin closes. Never prompt on the terminal; there is none.

## 5. Streamable HTTP specifics

- One endpoint taking POST, answering with JSON or an SSE stream per request. The GET stream exists only up to spec 2025-11-25; from 2026-07-28 change notifications use `subscriptions/listen`.
- `Mcp-Session-Id` exists only up to spec 2025-11-25. A server without it scales behind a plain load balancer.
- Auth on every request. For OAuth, the server is a resource server: it publishes its protected-resource metadata, validates the token's audience is itself, and never passes the client's token on to an upstream API.
- Validate `Origin`, bind a local server to `127.0.0.1`, and set timeouts and body limits like any public endpoint (`hanahira-claude-ui-backend`, `hanahira-claude-ui-security`).

## 6. Testing

1. Unit-test the tool functions as plain functions.
2. Run the Inspector (`npx @modelcontextprotocol/inspector <command>` for stdio, or point it at the URL) and call every tool with good and bad input.
3. Use the SDK's in-memory client/transport, where it has one, for tests that go through the protocol.
4. Connect it to the real client and ask for a task that needs each tool; read which tool the model picks and with what arguments. A tool picked wrongly is a description problem.

## 7. Packaging

- stdio servers ship as a package the client runs (`npx -y <pkg>`, `uvx <pkg>`) or a single binary; pin the version in the client config for anything important.
- Remote servers deploy like any web service (`hanahira-claude-ui-devops`), with health checks that do not need auth.
- Document the exact client config, every env var and what each tool can change.
