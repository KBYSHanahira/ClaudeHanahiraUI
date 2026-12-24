# Tools that show the bill

Take one from the row that fits. Prefer what is already installed. Profile the release build.

| Where | Working | Waiting and the rest |
|---|---|---|
| Any program on Linux | `perf record -g`, `perf top` | `strace -c -w -f`, `/usr/bin/time -v` (memory peak, waits), `pidstat -dru 1`, `iostat -x 1` |
| Windows, macOS | WPR and WPA; Instruments, `sample` | the same tools; Process Monitor, `fs_usage` |
| Python | `python -m cProfile -s cumtime`, `py-spy record` | `py-spy dump`, `tracemalloc`, `-X importtime` for slow starts |
| Node, Bun, Deno | `node --cpu-prof` | event loop delay from `perf_hooks`, heap snapshots |
| Java, Kotlin | Flight Recorder, async-profiler | its lock and wall modes, garbage collector log |
| .NET | `dotnet-trace`, `dotnet-counters` | `dotnet-gcdump`; count of queries logged by the ORM |
| Go | `go tool pprof` | block and mutex profiles, `go tool trace` |
| Rust, C, C++ | `perf`, `samply` | `heaptrack`, `valgrind --tool=massif` |
| PHP, Ruby | Xdebug or Excimer; `stackprof`, `rbspy` | query log |
| Browser | Performance panel with the processor slowed down | Network panel, Lighthouse, real users' LCP, INP and CLS |
| Android, iOS, Flutter | Perfetto, Instruments, DevTools; a real cheap phone | the same traces; start-up time |
| Games | the engine's profiler; processor or graphics first | halve the resolution: faster means graphics is the limit |
| PostgreSQL | `EXPLAIN (ANALYZE, BUFFERS)`, `pg_stat_statements` | `pg_stat_activity` waits, `pg_locks` |
| MySQL, SQLite | `EXPLAIN ANALYZE`; `EXPLAIN QUERY PLAN` | slow query log; journal mode |
| Whole service | a trace per request (OpenTelemetry) | queues, pool in use, the slow twentieth per step |
| Command line | `hyperfine --warmup 3 'old' 'new'` | start time with no work to do |

`EXPLAIN ANALYZE` runs the statement: wrap one that writes in a transaction and roll back.

## Reading it

- **Own time and total time.** High own time: this code is heavy. High total and low own time: it calls something heavy, or calls it too often. Look at the number of calls first.
- **Wide, not tall.** In a flame graph width is cost; depth means nothing.
- **Little processor, long clock.** Look for waiting. Sample the stacks a few times and see where it stands.
- **A plan with a large gap** between rows expected and rows found: stale statistics, or a condition the index cannot use.
- **Sawtooth memory** is a collector at work. A floor that rises after each collection is a leak: compare two snapshots and see what grew and who holds it.
- A profiler slows small, often called functions the most. Check the final gain with it off.
