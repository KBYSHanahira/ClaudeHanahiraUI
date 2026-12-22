# C# and .NET

A look-up for code in C# on .NET: services, desktop apps, libraries and tools.

## Read first

- **SDK and target**: `global.json` pins the SDK; `<TargetFramework>` in each `.csproj` sets the runtime (`net10.0`, `netstandard2.0` …; .NET 8 and 9 left support in November 2026: say so, do not upgrade unasked). `<LangVersion>`, `<Nullable>` and `<ImplicitUsings>` change what compiles and what warns.
- **Shared settings**: `Directory.Build.props`, `Directory.Packages.props` (central package versions) and `.editorconfig` apply to every project beneath them; read them before changing a single `.csproj`.
- **Solution layout**: `dotnet sln list`; build and test the solution or the one project the change is in.
- **`dotnet --info`** names the SDKs installed; a missing one explains most "framework not found" errors.

## Code that holds

- Nullable reference types on: treat each warning as a bug report, and use `?`, null checks, or `required` members rather than `!` to silence it.
- Records for immutable data; `init` setters; pattern matching with `switch` expressions over flag fields.
- `using` declarations for everything disposable; `await using` for async-disposable.
- Exceptions: throw the specific type with the cause; `throw;` to rethrow (not `throw ex;`, which loses the stack). Do not catch `Exception` to log and continue.
- Dependency injection lifetimes: a singleton must not hold a scoped service (a `DbContext` above all); register with the lifetime the dependency needs.

## Async

- Async all the way: `.Result` and `.Wait()` on a task can deadlock and always block a thread. Return `Task`, not `async void` (only event handlers may be `async void`).
- Pass `CancellationToken` down every async call that accepts one.
- `ConfigureAwait(false)` in library code where the project does so; it does not matter in ASP.NET Core apps.
- A `Task` started and not awaited loses its exception; await it or observe it deliberately.

## Pitfalls

- **LINQ**: queries are deferred; enumerating twice runs twice (and twice against the database). On `IQueryable`, a method the provider cannot translate throws at run time or pulls the whole table into memory.
- **EF Core**: a context is not thread-safe and is meant to be short-lived; tracking loads cost memory on read-only queries (`AsNoTracking`); a missing `Include` or a lazy load in a loop is an N+1.
- **Numbers**: `decimal` for money; `double` comparisons with a tolerance; integer overflow is silent unless `checked`.
- **Time**: `DateTime.Now` is local; use `DateTimeOffset` or `DateTime.UtcNow`, `TimeProvider` (8+) for testable time, and `TimeZoneInfo` with IANA or Windows ids as the platform needs.
- **Strings**: culture-sensitive by default in `ToUpper`, `Compare`, `Parse` and formatting; use `StringComparison.Ordinal` for identifiers and `CultureInfo.InvariantCulture` for machine formats.
- **Structs**: copied on assignment and when passed; a mutable struct in a collection changes a copy.
- **Static state**: shared across requests and tests; avoid it or make it thread-safe.

## Packages and builds

- Add packages with `dotnet add package` (or the central versions file when the project uses one); check `dotnet list package --vulnerable` and `--outdated` before an upgrade.
- `dotnet build -warnaserror` where the project treats warnings as errors; do not suppress a warning without a reason in a comment.
- Publishing: framework-dependent versus self-contained, the runtime identifier, trimming and AOT each change what breaks; read the project's publish profile.

## Tests

- xUnit, NUnit or MSTest as the project uses; `dotnet test --filter "FullyQualifiedName~Name"` for one test while iterating. TUnit has its own `--treenode-filter`.
- The framework's in-memory test host or a container for a real database (the in-memory EF provider differs from a real database in ways that hide bugs).
- Fake time with `TimeProvider`, never `Thread.Sleep`.

## Formatting and linting

`dotnet format` with the repository's `.editorconfig`; analyzers configured in the project files.
