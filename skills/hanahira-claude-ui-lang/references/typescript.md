# TypeScript and JavaScript

A look-up for code in TypeScript or JavaScript, on Node, Bun, Deno or in the browser.

## Read first

- **Runtime and version**: `.nvmrc`, `.node-version`, `engines` in `package.json`, `bun.lock`, `deno.json`. Node APIs differ between majors; Bun and Deno differ from Node in places.
- **Package manager**: the lock file names it (`package-lock.json` npm, `pnpm-lock.yaml` pnpm, `yarn.lock` yarn, `bun.lock` bun). Use only that one.
- **Module system**: `"type": "module"` in `package.json`, `.mjs`/`.cjs`, and `module`/`moduleResolution` in `tsconfig.json`. Mixing ESM and CommonJS is the most common cause of "cannot use import", "require is not defined" and default-export surprises.
- **Compiler settings**: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` change what is an error. Read `tsconfig.json` (and what it `extends`) before arguing with the compiler.
- **Scripts**: `package.json` `scripts` is how this project builds, lints, type-checks and tests.

## Types that hold

- Type the edges (function parameters, return types of exported functions, data from outside); let inference do the inside.
- Data from outside (JSON, env, request bodies, storage) is `unknown` until it is checked. A cast (`as Foo`) is a claim, not a check: validate with a schema or a type guard where the data enters.
- Prefer unions of literal types and discriminated unions over enums and flags; switch on the discriminant and let `never` catch a missed case.
- `any` spreads silently; `unknown` forces a check. A `// @ts-expect-error` with a reason beats an `any` that hides the next error too.
- Optional (`x?: T`) and `T | undefined` are not the same under `exactOptionalPropertyTypes`; `null` and `undefined` are not the same anywhere. Pick one meaning for "absent" per codebase.

## Pitfalls

- **Async**: a missing `await` returns a pending promise and loses its error; `forEach` with an async callback does not wait (use `for … of` or `Promise.all`); an unhandled rejection can crash the process. `Promise.all` fails fast; `Promise.allSettled` collects all.
- **Equality and truthiness**: `0`, `''` and `NaN` are falsy, so `x || default` replaces them; use `??` for "absent only". Use `===`.
- **Numbers**: one float type; integers are exact only up to 2^53. Use `bigint` or strings for large ids, integer cents or a decimal library for money.
- **Dates**: `new Date('2026-01-02')` is UTC, `new Date('2026-01-02T00:00')` is local. Months are 0-based. Store and send ISO strings in UTC.
- **Mutation**: arrays and objects are shared by reference; `sort()` and `reverse()` mutate in place (`toSorted()`, `toReversed()` do not). Spread copies only one level.
- **`this`**: lost when a method is passed as a callback; use arrow functions or bind.
- **Iteration**: `for … in` walks keys including inherited ones; `for … of` walks values. Object key order is not the insertion order for integer-like keys.

## Packages and builds

- A new dependency is weighed first (rule 3): size, maintenance, whether the platform already does it (`fetch`, `structuredClone`, `crypto.randomUUID`, `Intl`, `AbortController`).
- `dependencies` ship; `devDependencies` do not. Types for a package go where the package goes.
- A bundler, the type checker and the test runner can each resolve modules differently; a path alias in `tsconfig.json` needs the same alias in the bundler and the test runner.
- `npm ci` (or the manager's frozen-lock install) in CI, never a plain install that rewrites the lock.

## Tests

- Use the runner the project has (Vitest, Jest, Node's `node:test`, Bun's `bun test`, Playwright for browsers); run a single file or a single test while iterating, the whole suite at the end.
- Fake timers and clocks for time; never real sleeps. Restore every mock after each test.
- Type-check is a separate step from the tests in most setups (`tsc --noEmit`): green tests with red types is not done.

## Formatting and linting

Prettier, Biome or ESLint as configured; run the project's script. Do not add a formatter the project does not use, and do not reformat untouched lines.
