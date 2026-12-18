# Python

A look-up for code in Python: scripts, services, data work and packages.

## Read first

- **Version**: `.python-version`, `requires-python` in `pyproject.toml`, the CI image, the Dockerfile. Syntax and the standard library move between minor versions (pattern matching, `|` in types, `tomllib`, `ExceptionGroup`).
- **Environment and installer**: `uv.lock` (uv), `poetry.lock` (Poetry), `Pipfile.lock` (Pipenv), `requirements*.txt` with or without hashes, `environment.yml` (conda). Use only that one, inside the project's virtual environment — never the system Python, never `sudo pip`.
- **Tools**: the formatter and linter (`ruff`, `black`, `isort`, `flake8`), the type checker (`mypy`, `pyright`) and the test runner (`pytest`, `unittest`), with their settings in `pyproject.toml`, `setup.cfg` or their own files.
- **Which interpreter is running**: `python -c "import sys; print(sys.executable, sys.version)"`. "Installed but cannot import" is almost always a second interpreter.

## Code that holds

- Type hints on public functions and on data shapes (`dataclass`, `TypedDict`, a validation model where data enters); run the project's type checker if it has one.
- Data from outside (JSON, env, files, requests) is validated where it enters; a `KeyError` deep in the code is a missing check at the edge.
- Use `pathlib` for paths, `with` for every file, lock and connection, `logging` instead of `print` in anything that runs unattended.
- Raise specific exceptions; catch the narrowest type that the code can actually handle. A bare `except:` also catches `KeyboardInterrupt` and `SystemExit`.

## Pitfalls

- **Mutable default arguments** (`def f(x=[])`) are shared across calls; use `None` and create inside.
- **Late binding in closures**: lambdas in a loop all see the last value; bind it as a default argument.
- **Integers and floats**: integers are unbounded, floats are binary; use `decimal.Decimal` for money and `math.isclose` to compare floats.
- **Time**: `datetime.now()` is naive; use timezone-aware datetimes (`datetime.now(timezone.utc)`), and `zoneinfo` for named zones.
- **Text and bytes**: open text files with an explicit `encoding="utf-8"`; the default depends on the platform.
- **Imports**: a local file named like a standard or installed module (`json.py`, `requests.py`) shadows it. Circular imports show up as half-initialised modules; move the import or the shared code.
- **Copying**: assignment shares the object; `copy.copy` is one level, `copy.deepcopy` all.
- **Concurrency**: threads share the GIL (CPU-bound work does not speed up); `asyncio` needs every blocking call moved off the loop; `multiprocessing` needs picklable work and a `__main__` guard.
- **Iteration**: changing a dict or list while looping over it skips or errors; loop over a copy.

## Async

- One event loop per thread; `asyncio.run` at the top only. A coroutine not awaited never runs (look for "coroutine was never awaited").
- A blocking call (file I/O, `requests`, a CPU loop, `time.sleep`) inside `async def` stalls every task; use the async library, `asyncio.to_thread`, or a process pool.
- `asyncio.gather` with `return_exceptions=False` cancels nothing on the first error; use `TaskGroup` (3.11+) for structured cancellation.

## Packages

- New dependencies weighed first (rule 3): the standard library covers a great deal (`pathlib`, `json`, `csv`, `sqlite3`, `argparse`, `concurrent.futures`, `urllib`, `dataclasses`, `itertools`, `functools`).
- Pin in the lock file, not with hand-edited version ranges; add the dependency with the project's tool so the lock updates.
- Packaging is `pyproject.toml`; a `setup.py` is legacy and kept only where the project still uses it.

## Tests

- `pytest` with fixtures for setup, `parametrize` for cases, `tmp_path` for files, `monkeypatch` for env and attributes. Run one test with `pytest path::name -x` while iterating.
- Freeze time (a fixture or library the project uses); never `sleep` in tests.
- Notebooks: restart and run all before trusting a result; hidden state from out-of-order cells is the classic wrong answer.

## Formatting and linting

Run the project's formatter and linter as configured (often `ruff format` and `ruff check`, or `black` and `flake8`). Do not add a tool the project does not use, and do not reformat untouched lines.
