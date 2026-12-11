# Portable bash in the "PATH without node" exit-code test

**Author:** jgoetzmann (with Claude Code)
**Date:** 2026-12-07
**Sprint:** Backlog batch
**Pod:** Build

## Intent

Fix #788: `scripts/__tests__/verify-exit-codes.test.ts > PATH without node` fails on
Windows with `spawn /usr/bin/bash ENOENT`, which turns the husky pre-push hook red on a
healthy tree and pushes Windows contributors toward `--no-verify`.

## Prompt

```
Fix GitHub issue #788 "bug(test): verify-exit-codes.test.ts 'PATH without node' fails on
Windows (spawn /usr/bin/bash ENOENT)" in Bright-Bots-Initiative/brightboost and open a draft
PR. First read and follow the shared fix brief exactly.
Branch: claude/issue-788-portable-bash-in-exit-code-test.

Issue specifics:
- Find the test (git grep -n "PATH without node" -- scripts) and every other hard-coded
  `/usr/bin/bash` or `/bin/bash` spawn in scripts/__tests__ and scripts/*.mjs (there is a
  `scripts/run-bash.mjs` helper — check whether it already resolves bash portably and reuse
  it rather than inventing a second resolver).
- The test deliberately runs with a PATH that lacks node, so it needs an absolute bash path
  that exists on the host. Resolve bash portably (e.g. reuse run-bash.mjs's resolution; or
  `which`/`where` lookup before stripping PATH; Git-for-Windows locations), and if no bash
  can be resolved on win32, `it.skipIf`/skip with an explicit reason string. Keep the
  exit-code assertions byte-for-byte intact on POSIX (they must still assert the specific
  code, not just non-zero).
- Evidence: you can't run Windows here. Prove it with (a) the test still passing on Linux
  unchanged in what it asserts; (b) a unit test or a simulated run where the resolver is
  given a fake platform/filesystem lacking /usr/bin/bash and either finds an alternative or
  produces the named skip — i.e. RED on the old hard-coded path (simulate by pointing at a
  non-existent bash path and observing ENOENT), GREEN with the resolver. Don't
  over-engineer: minimal diff.
- Note in the PR that the husky pre-push hook runs this suite, so the fix removes the
  pressure toward --no-verify on Windows.
```

## What Claude Code Did

- Root cause: the test asks `bash -c "command -v bash"` for an absolute path. Git Bash
  answers with its MSYS path `/usr/bin/bash`; `path.isAbsolute` accepts it on win32, but
  Windows cannot spawn it. No other hard-coded `/usr/bin/bash` or `/bin/bash` spawn exists
  in `scripts/__tests__` or `scripts/*.mjs` (shebangs only).
- Files created/modified:
  - `scripts/lib/find-bash.mjs` (new): `findBash()` moved out of `scripts/run-bash.mjs`
    unchanged and exported.
  - `scripts/run-bash.mjs`: imports `findBash` from the lib; CLI behavior unchanged.
  - `scripts/__tests__/verify-exit-codes.test.ts`: a probed bash path must exist on disk;
    otherwise fall back to `findBash()`; on win32 with no bash, skip with a named `#788`
    reason; on POSIX with no bash, still throw. Assertions unchanged.
- Tests passed: yes (see PR for RED/GREEN runs: simulated MSYS path RED on main, GREEN on
  branch; simulated win32 without Git gives the named skip; simulated POSIX without bash
  still fails).
- Build clean: lint, typecheck, format check, docs/agent checks run (see PR).

## What Worked

Simulating the Windows failure on Linux with a `bash` shim on PATH whose
`command -v bash` reports a path that does not exist reproduced the exact
`spawn <path> ENOENT` signature.

## What Needed Editing

Not yet reviewed on a Windows host.

## Lessons

The test's spawn-error handler maps `ENOENT` to status 2, the same value the test expects;
only the output-text assertion caught the Windows failure.

## Rating

4/5
