# Java and Kotlin on the JVM

A look-up for code on the JVM: Java and Kotlin, with Maven or Gradle, plain or with a framework.

## Read first

- **JDK version**: `maven.compiler.release` or `<release>` in `pom.xml`, `toolchain`/`jvmToolchain` in Gradle, `.java-version`, `.sdkmanrc`, the CI image. Language features (records, sealed types, pattern matching, virtual threads, text blocks) depend on it.
- **Build tool and wrapper**: use `./mvnw` or `./gradlew` from the repository, not a system-wide Maven or Gradle, so the version matches.
- **Framework and its version**: the parent POM or the plugin block names it. Annotations, configuration keys and defaults change between major versions; read the version's own docs.
- **Module layout**: multi-module builds run a task in one module with `-pl <module>` (Maven) or `:<module>:test` (Gradle).

## Code that holds

- Immutable value types (`record`, `final` fields, Kotlin `val` and `data class`) for data; builders or named arguments when a constructor grows.
- Null: one rule per codebase. `Optional` for return values that may be absent (not for fields or parameters); annotations (`@Nullable`, `@NonNull`) where the project uses them; Kotlin's types where the code is Kotlin, with care at Java boundaries (platform types are unchecked).
- Close every resource with try-with-resources (`use` in Kotlin).
- Exceptions: checked exceptions for what a caller can handle; wrap with the cause (`new X("…", e)`), never lose it. Do not catch `Exception` to log and continue.
- Equality: `equals` and `hashCode` together, always; `==` on objects compares references (strings included).

## Pitfalls

- **Collections**: `List.of` and `Map.of` are immutable and reject null; `Arrays.asList` is fixed-size; changing a collection while iterating throws `ConcurrentModificationException`.
- **Numbers**: `int` overflows silently; `Integer` caching makes `==` true for small values only; use `BigDecimal` with an explicit `RoundingMode` for money, and construct it from a string, not a double.
- **Time**: `java.time` only (`Instant` for moments, `LocalDate` for dates, `ZonedDateTime` with a named zone); never `Date` or `Calendar` in new code.
- **Concurrency**: `HashMap` is not thread-safe; shared mutable state needs a concurrent collection, a lock, or confinement. `ThreadLocal` leaks in pools if not cleared. Virtual threads and `synchronized` around blocking calls can pin carrier threads on some JDK versions.
- **Strings**: build in loops with `StringBuilder`; set the charset explicitly on every byte/char conversion.
- **Streams**: lazy and single-use; side effects inside `map` are a bug waiting; `parallel()` only with measurement.
- **Frameworks**: a proxied method called from the same class skips its annotations (transactions, caching, security); a bean's default scope is a singleton shared by every request.

## Builds and dependencies

- Add a dependency in the build file with an explicit version or through the platform/BOM the project uses; check the dependency tree (`mvn dependency:tree`, `gradle dependencies`) for a conflicting transitive version before blaming the code.
- Do not upgrade a framework major version as a side effect of another task.

## Tests

- JUnit 5 (or the version in the build), with the project's assertion library; Mockito or MockK for collaborators at the boundary you own; Testcontainers for a real database where the project uses it.
- Run one class or method (`-Dtest=Class#method`, `--tests`) while iterating, the whole build at the end. A test that needs the whole application context is slow; use the narrowest slice the framework offers.

## Formatting and linting

Use the formatter the build applies (Spotless, google-java-format, ktlint, detekt, Checkstyle); run its check task. Do not reformat untouched lines.
