---
name: "hanahira-claude-ui-lang"
description: Hanahira Claude UI companion for language work — TypeScript, Python, Java, .NET and Rust toolchains, idioms, pitfalls, builds, packages and tests. Only while Hanahira Claude UI mode is ON.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Hanahira Claude UI — Languages

A companion of the core `hanahira-claude-ui` skill: it applies only while the mode is ON, prints nothing of its own, and changes none of the core's rules. It holds what goes wrong most often when the work is in a particular language. Use the lines that bear on the task in hand; none of it is a procedure to walk through.

## The one discipline

**The project's toolchain decides, not the language's latest release.** Before writing a line, read which version and tools this project pins: the runtime version file, the lock file, the build file, the formatter and linter config, the test runner and its command. Write code that compiles under *that* version, formatted by *that* formatter, tested with *that* runner. A feature, flag or API I have not seen in this version's docs or the installed package's source is looked up, not assumed (the core's rule 4).

## What saves the most time

- **Run the project's own checks, in its own way.** The script in `package.json`, the `Makefile` target, the `tox`/`nox` session, the Gradle task, `dotnet test`, `cargo test`. A check run differently from CI proves little.
- **Type and lint errors are read whole, first one first.** Later errors are usually consequences of the first.
- **The lock file is part of the change.** A dependency added or bumped updates the lock file in the same change, with the project's own package manager; never two package managers in one project.
- **Match the code around the change**: naming, error style, async style, module layout, how tests are named. A file that reads like a different author is a cost for every later reader.
- **Formatter output is not a review topic.** Run the formatter the project uses before calling a change done, and do not reformat lines the task did not touch.

## Pitfalls every language shares

- Floating point for money; time zones and naive dates; string encoding at the edges (files, sockets, databases).
- Errors swallowed by an empty catch, or turned into a log line and a default value that hides them.
- Mutable shared state across threads, tasks or requests; a resource (file, connection, lock) not closed on the error path.
- Integer overflow and division by zero in arithmetic on outside input.
- Version drift: the code runs locally on a newer runtime than the one CI or production uses.

## Working with tools and other skills

- The language's own tools are the source of truth: the compiler, the type checker, the test runner, the package manager's info command, the installed package's source and its typings.
- Pair up: `hanahira-claude-ui-frontend` and `hanahira-claude-ui-backend` for what the code does in its layer, `hanahira-claude-ui-debug-test` for a failure with no plain cause and for test design, `hanahira-claude-ui-perf` for slow code, `hanahira-claude-ui-devops` for builds in CI and containers, `hanahira-claude-ui-security` for input handling and secrets, `hanahira-claude-ui-data` for the database layer. Helpers follow the core's `../hanahira-claude-ui/references/agents.md`.

Open only the file for the language in hand: TypeScript and JavaScript `references/typescript.md`, Python `references/python.md`, Java and Kotlin on the JVM `references/java.md`, C# and .NET `references/dotnet.md`, Rust `references/rust.md`.
