# Rust

A look-up for code in Rust: binaries, libraries, services and tools.

## Read first

- **Toolchain**: `rust-toolchain.toml` pins the channel and version; `rust-version` in `Cargo.toml` is the minimum supported. `edition` changes language rules.
- **Workspace**: the root `Cargo.toml` `[workspace]` lists members and shared dependencies; run a command for one crate with `-p <crate>`.
- **Features**: `[features]` and `default-features`; code behind a feature compiles only when it is on, so check with the features CI uses (`--all-features`, or the matrix it runs).
- **Commands**: `cargo check` for fast compile feedback, `cargo clippy` for lints, `cargo test` for tests, `cargo fmt` for formatting — with the flags the project's CI uses.

## Code that holds

- Errors: `Result` everywhere a call can fail; `?` to pass them up; a library defines its own error type (an enum, often with a derive helper the project already uses); an application may use a boxed or context-carrying error. `unwrap` and `expect` only where failure is a bug, with an `expect` message that says why it cannot happen.
- Ownership: borrow (`&T`, `&mut T`) by default; take ownership when the function keeps the value; return owned data rather than references tied to a temporary. `clone()` to satisfy the borrow checker is a smell worth a second look, not a ban.
- Strings: `&str` in parameters, `String` when owned; `Path`/`PathBuf` for paths, `OsStr` at the OS boundary.
- Types that make wrong states impossible: enums over boolean flags, newtypes over bare integers for ids and units.
- `unsafe` only with a comment stating the invariant it relies on, kept as small as the operation.

## Pitfalls

- **Integer overflow** panics in debug and wraps in release; use `checked_*`, `saturating_*` or `wrapping_*` deliberately on outside input. `as` casts truncate silently; prefer `try_from`.
- **Indexing and slicing** panic on out-of-range (and on a non-char boundary for strings); use `get` where the index comes from outside.
- **Floats**: no `Eq` or `Ord`; compare with a tolerance; use a decimal crate or integer minor units for money.
- **Shared state**: `Rc`/`RefCell` are single-threaded; across threads use `Arc` with `Mutex` or `RwLock`, and keep lock scopes short. A `RefCell` borrowed twice panics at run time.
- **Iterators** are lazy: an adapter chain with no consumer does nothing (the compiler warns; read it).
- **Drop order** matters for locks and guards: a guard held to the end of a scope holds its lock too.

## Async

- One runtime per program, the one the project uses; do not mix runtimes. `#[tokio::main]` or the project's equivalent at the top only.
- Blocking work (file I/O with the standard library, CPU loops, a blocking client) inside async code stalls the executor; use the runtime's blocking pool or an async library.
- A `std::sync::Mutex` guard held across an `.await` makes the future not `Send` and can deadlock; use the runtime's async mutex or release before awaiting.
- Futures do nothing until polled; a spawned task's panic or error is only seen if its handle is awaited.

## Crates and builds

- New crates weighed first (rule 3): the standard library and crates already in the tree come first. Check a crate's maintenance and its own dependency count.
- `Cargo.lock`: follow what the repository does; `cargo new` tracks it by default, libraries included. `cargo update -p <crate>` changes one, not the world.
- Compile times: features off by default where possible; `cargo check` while iterating, a full build at the end.

## Tests

- Unit tests in a `#[cfg(test)] mod tests` beside the code; integration tests in `tests/`; doc tests run as tests too.
- `cargo test <name>` to run a subset; `-- --nocapture` to see output.
- Property tests or fuzzing where the project already uses them, for parsers and anything taking outside input.

## Formatting and linting

`cargo fmt` and `cargo clippy` with the project's settings (`rustfmt.toml`, `clippy.toml`, `#![deny(...)]` attributes). Fix the lint rather than `#[allow]` it, or give the reason beside the allow.
