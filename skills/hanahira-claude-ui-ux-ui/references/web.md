# On the web

Written in December 2026. Check the installed version first; when this file and the version's own docs differ, the docs are right.

## Every web page

- What someone would link to, reload into or go Back to belongs in the URL. A search box that filters as you type is both: the letters belong to the field at once, and the URL follows when the typing pauses. Replace the history entry while someone types, and add one when they choose a page, tab or filter.
- `fetch` does not throw on a 500; look at `ok`. Give it a time limit with an abort signal.
- For Enter during Japanese, Chinese or Korean input check `isComposing` or `keyCode === 229`.
- Use `form`, `dialog`, `details`, a real `a` with an `href` before building your own.
- HTML from outside is cleaned before it is inserted, and a link from outside is checked for its scheme.
- Everything in the bundle, its environment variables and every field of a payload is public, even fields no screen shows.
- Open it in a real browser with the console and network panel in view: no warnings, no request sent twice.

## Drawn on a server first

Both runs must draw the same thing. Time, locale, random values, `window` and storage differ between them: settle those on one side and hand the result over, or draw them after the page has woken. A hydration warning is a bug to trace, never one to silence. A variable at the top of a server module is shared by every visitor: no user's data goes there.

## React

- An effect is for keeping something outside React in step: a socket, a map, a timer. Values that follow from props or state are worked out while rendering; things caused by a click belong in its handler.
- To start a component afresh for another record, give it a `key` of that record's id.
- An effect that fetches needs a cleanup that aborts or ignores. Development's StrictMode runs effects twice to show when it is missing: fix the cleanup and leave StrictMode on.
- Updates that depend on the last value use the function form: `setN(n => n + 1)`.
- `{count && <X/>}` draws a `0`. Compare instead.
- React 19: `ref` is an ordinary prop; `useActionState` and `useOptimistic` cover form results and early display.
- If the React Compiler is on, hand-written `useMemo` and `useCallback` are mostly noise. Look at the build config before adding any.

## Next (App Router)

- Components run on the server unless a file says `'use client'`; everything that file imports goes to the browser too. Put the line as low in the tree as it will go. `import 'server-only'` guards modules that hold secrets.
- `params`, `searchParams`, `cookies()` and `headers()` are asynchronous from version 15.
- Caching defaults have changed between majors: 14 cached `fetch` by default, 15 does not. State the caching you want, and check it in a production build.
- A Server Action is a public endpoint. Check who is calling and validate its input inside the action.
- `redirect()` and `notFound()` work by throwing: do not swallow them in a `try`.
- After a write, refresh what it changed (`revalidatePath`; from Next 16, `updateTag` in an action, or `revalidateTag(tag, 'max')` where stale for a moment is fine).
- `NEXT_PUBLIC_` values are written into the bundle when it is built, and are readable by all.
- `useSearchParams` in a page rendered ahead of time needs a `Suspense` boundary around it.

## Vue and Nuxt

- Destructuring a `reactive` object, or reading `.value` early, cuts the link. Use `toRefs`, or keep the object whole. Destructured props stay reactive from Vue 3.5 only.
- `computed` has no side effects. A `watch` that fetches cancels the last request in its cleanup.
- `v-if` and `v-for` do not share an element.
- Nuxt: in `setup`, `useFetch` or `useAsyncData` passes the server's result to the browser; a bare `$fetch` there runs on both sides. Use `$fetch` in handlers. Shared state is `useState`, not a `ref` at the top of a module.

## Svelte and SvelteKit

- Svelte 5 uses runes: `$state`, `$derived`, `$effect`, `$props`. Match the style of the file you are in. If an `$effect` only sets another value, it wants to be `$derived`.
- Destructuring `$state` takes a snapshot. `$effect` does not run on the server.
- SvelteKit: load in `load`, write in form actions. `+page.server.js` keeps secrets on the server; `+page.js` runs on both sides. Use the `fetch` handed to `load`.

## Angular

- Signals for state, `computed` for what follows, `effect` for the outside world only. Match a project that still uses RxJS and zones.
- Subscriptions end: `async` pipe, `toSignal` or `takeUntilDestroyed`.
- For searches use `switchMap`, for sends `exhaustMap` or `concatMap`. The wrong one is the "late" or the "twice" bug.
- `@for` needs a `track` that is the item's own id.

## Vite and other bundlers

- Only variables with the public prefix (`VITE_`) reach the code, and those are readable by all. They are fixed at build time.
- "Works in dev, breaks in the build" is usually a path's upper or lower case, a CommonJS package, or something removed as unused. Run the build and its preview.
- A tab left open across a deploy asks for files that are gone. Catch the failed import and offer a reload.
