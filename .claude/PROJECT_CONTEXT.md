# Project context: mariadb-code

> **IMPORTANT — never edit a file outside `mariadb/` and `.claude/` by hand**, not even editor or
> tool config (`.vscode/`, `package.json`, `.github/`). Those files are generated from upstream by
> `mariadb/rebrand.mjs`: a hand edit is wiped by the next `mariadb/sync-upstream.sh` run and fails
> CI's "Generated files match the rebrand" (`--check`) on the push to `main`. Make the change as a
> rule in `mariadb/rebrand/` (`patch`/`patchJson`) or a patch in `mariadb/patches/`, commit it, then
> run `mariadb/sync-upstream.sh --regenerate`. Such a PR must not carry `[bypass-ci]`: the PR would
> skip the check that `main` then fails. When something in a generated file "came back" after a
> sync, the cause is a missing rule, not a merge.

## Project

A fork of [Qwen Code](https://github.com/QwenLM/qwen-code) rebranded as **MariaDB Shell Agent** (former name MariaDB Code / `mariadb-code` / `mdbc`;
nothing migrates from `~/.mariadb-code`; repository
`github.com/mariadb-corporation/mariadb-shell-agent`, private for now, to go public): the CLI
(`mariadb-shell-agent`, short `msa`), the VS Code extension `MariaDB.mariadb-shell-agent` (used in desktop VS Code and
in the Theia app of the sibling `mariadb-shell-workbench` repository, the MariaDB Cloud Workbench) and the daemon's Web
Shell. The fork follows upstream closely (synced as soon as upstream moves), ships no Alibaba endpoints and
does not identify itself as Qwen Code to anyone. The maintenance workflow is documented for humans in
`mariadb/README.md`.

## Context files

Read the file for the area you work on.

| File | What is in it |
| ---- | ------------- |
| [context/fork-mechanism.md](context/fork-mechanism.md) | how the fork is built: generated files, `sync-upstream.sh`, sync PR merging, `rebrand.mjs` and its rule order, third-party notices, copyright headers, GitHub workflows and `[bypass-ci]`, leak scan and test gate, the fork's version, releases, `.vsix` builds |
| [context/patches.md](context/patches.md) | own code changes as patch files: how to write and change a patch, and what each patch `0001`–`0021` does |
| [context/branding.md](context/branding.md) | Alibaba removal and the offered providers, defaults switched off, the QQ Bot channel, renamed names and env aliases, outbound identity, what is kept on purpose, artwork |
| [context/prompt-caching.md](context/prompt-caching.md) | prompt-caching findings with the local LLM server, open points, how to measure |

## Current state

- Implemented and verified: everything in the context files, except what Next steps lists as
  untested end to end; test gate, leak scans of source and both `.vsix` files, VS
  Code and Theia UI checks, CLI request capture (system prompt, headers, DNS/connections), chat against an
  OpenAI-compatible local server, and the daemon bridge in Theia (no direct browser requests to the
  daemon) with the retired patch 0003; upstream's extension-host proxy that replaces it is not checked
  there yet (Next steps).
- Known issues:
  - Upstream `main` sometimes does not compile (racing PRs); sync with `--to <last good rev>` until it does.
  - Cloud Workbench: terminal, live-browser, voice and local-files features need WebSockets the extension-host
    proxy does not carry.
  - Theia stores view-container icon classes (`plugin-view-container-icon-<n>`, numbered by load order) in
    the browser's saved layout; after plugin changes icons can swap until F1 → Reset Workbench Layout.
  - Upstream tests that fail or flake on their own (verify attributes them to upstream): `server.test`
    route 404s under load, `acp-output` EOF, `file-verdicts` temp dir, `memoryDiscovery` ANSI stripping,
    real-interpreter `standalone-update` tests under load. On pristine upstream (not after the
    rebrand) `provider-config.test` "matches a multi-baseUrl preset" fails.
  - The bundled zvec skill's `zg install --target mariadb-shell-agent` does not work: `zg` has no
    such target, and `--target qwen` would write Qwen Code's own configuration.

## Files that matter

- `mariadb/README.md` — workflow, what differs from upstream, icons, patches (for humans)
- `mariadb/sync-upstream.sh`, `mariadb/UPSTREAM`, `mariadb/rebrand.mjs`, `mariadb/rebrand/*.mjs` — the fork mechanism
- `mariadb/github/` — our workflows and the `bypass-ci` action (installed into `.github/`)
- `mariadb/patches/*.patch` — own code changes
- `mariadb/check-leaks.mjs`, `mariadb/leak-allowlist.json`, `mariadb/verify.mjs` — checks
- `mariadb/generate-notices.mjs`, `mariadb/THIRD-PARTY-NOTICES.txt`, `mariadb/licenses/npm/`, `mariadb/CONTRIBUTING.md` — notices and contribution guide
- `mariadb/build-vsix.sh`, `mariadb/assets/`, `mariadb/vscode-extension/README.md` (extension README),
  `mariadb/product-README.md` (becomes the root `README.md` and the CLI package README)
- Upstream code the rules or patches hook into: `packages/core/src/providers/all-providers.ts`,
  `packages/core/src/core/{reasoning-effort.ts,tokenLimits.ts}` (model capabilities),
  `packages/vscode-ide-companion/src/webview/{EmbeddedApp.tsx,handlers/AuthMessageHandler.ts}` (setup wizard),
  `packages/core/src/core/prompts.ts`, `packages/core/src/memory/memoryDiscovery.ts`,
  `packages/core/src/core/environmentContext.ts` (startup prelude order),
  `packages/core/src/telemetry/{config.ts,qwen-logger/qwen-logger.ts}`,
  `packages/vscode-ide-companion/src/webview/providers/WebViewProvider.ts` (daemon bootstrap),
  `scripts/prepare-package.js` (dist name, bins)

## Next steps

1. Prompt caching: open points in [context/prompt-caching.md](context/prompt-caching.md).
2. Bridge the Web Shell WebSockets (terminal etc.) if the Cloud Workbench needs them.
3. Upstream PR candidate without a patch: the extension's NOTICES.txt omits the bundled CLI's
   dependencies (`generate-notices.js` seeds from the extension's `dependencies` only).
   Patches 0001, 0002, 0004–0007, 0011–0014 and 0017 are candidates for upstream pull requests (0009/0010/0015/0016/0018–0020 are product
   choices) (QwenLM requires an approved issue
   first, small Conventional-Commits PRs, an E2E report comment; clean MariaDB wording and copyright
   headers out first); accepted ones retire the patches.
4. Sync with upstream `main` regularly: `mariadb/sync-upstream.sh --verify` (about 1.5 hours), fix what the
   gate attributes to the fork, rebuild both `.vsix`, then the user pushes.
5. Extension links (`0018`): untested end to end. Check a `vscode://mariadb.mariadb-shell/msm/openDiagram…`
   link in VS Code and in `mariadb-shell-workbench` with a MariaDB extension build that has the URI
   handler; whoever tests first tells the vscode-extension side. If VS Code's `vscode.open` also
   reaches the URL handler, the Theia detection could go.
6. MSM diagram context (`0020`): untested end to end. With a MariaDB extension build that has the
   exports (vscode-extension PR #66), check the chip, the prompt line, the selection label and
   slash commands in VS Code (sidebar and editor-panel chat) and in `mariadb-shell-workbench`.
7. Multi-user Cloud Workbench: one IDE instance per user (shared workspace, `~/.mariadb-shell-agent` and OS account
   otherwise); upstream's daemon proxy already works per extension host.
8. Daemon proxy in Theia: patch 0003 is retired in favour of upstream's extension-host proxy
   (`host-proxy` mode). In `mariadb-shell-workbench`, check that the chat works and the browser
   makes no direct requests to the daemon port.

## Gotchas / things not to repeat

- `mariadb/` is tracked: `git checkout -- .`, `git reset --hard` or `git stash` wipe uncommitted rule
  edits. Commit rule changes before resetting. When iterating, reset upstream files with
  `git read-tree <base> && git checkout -- . ':!mariadb' && git clean -fd -- . ':!mariadb'` and restore the
  index with `git reset` before committing.
- The repo's pre-commit hook (lint-staged: prettier, `eslint --max-warnings 0`) also runs on the generated
  commit: `alreadyDone` checks must tolerate reformatted output, and new code in patches must be
  lint-clean (curly braces, etc.); renamed directories need their `eslint.config.js` ignore entries renamed.
- Text rules miss these spellings unless handled: property accesses (`x?.qwen`), string escapes before a
  word (`\nqwen`, `\u2028qwen`), regex back-references (`'$1.qwen'`), URL-encoded slashes (`%2F.qwen`),
  glued shell flags (`-o.qwen`), gitignore negations, regex alternations (`(AGENTS|QWEN)\.md`), escaped
  dots, upper/lower-case variants, words glued after sanitizing. Length-capped tests break on the longer
  names (adjust anchored numbers, don't skip); tests where a sentence naming the product wraps, a
  table header fits or a dialog's row count depends on it are adjusted in `rebrand/name-length.mjs`.
- The `/review` footer rule (`review.mjs`) rewrites "Qwen<splice>Code" to "MariaDB Shell<splice>Agent";
  `submit.test` fillers are sized to the 240-character cap, so shrink them when the name grows.
- A rename must reach both writer and reader: e.g. the extension parses the daemon's
  `mariadb-shell-agent serve listening on` line with a regex literal.
- Don't remove Alibaba presets from `ALL_PROVIDERS`: internal code throws without them.
- Don't treat every QwenLM URL in tests as sample data: most assert the product's own constants.
- `.pnpmfile.mjs` must stay untouched (the lockfile pins its checksum).
- Release VS Code builds refuse Playwright's Electron mode (inspect fuse); drive an isolated instance with
  `--remote-debugging-port` + `chromium.connectOverCDP`, with a short `--user-data-dir` path (Unix socket
  limit ~103 chars).
- Theia (1.76) `env.openExternal` passes `openExternalApp: true`, so the external-app opener (priority 600)
  beats the plugin URI handler (500) and an own-scheme URI goes to the OS; it also round-trips the URI
  through `toString(true)` + `encodeURI`, decoding `%26`/`%23` in the query. `vscode.open` goes through
  the opener service to the handler with the encoding intact. Handlers are keyed by the lower-case
  plugin id; plain `onUri` activation becomes `onUri:<uriScheme>://<id>`.
- Theia webviews: open Theia on `localhost` (webviews use `<uuid>.webview.localhost`); Playwright's Firefox
  renders them blank, use Chrome (`channel: 'chrome'`). Locally the browser can reach the daemon anyway,
  so test upstream's extension-host proxy by asserting zero direct browser requests to the daemon
  port.
- Extension tests import core's built `dist/`: after changing core (or after a rebrand), run
  `npm run build` in `packages/core` first, or they test stale presets.
- Test a rule or patch change end to end in a scratch worktree: `git worktree add --detach <dir>
  <upstream base>`, copy `mariadb/` in, `node mariadb/rebrand.mjs`, run the tests; reset with
  `git reset --hard && git clean -fd` (a half-reset tree makes the patches "conflict").
- Upstream release tags (`v0.26.x`) sit on release branches, not on `main`; sync to a `main` commit,
  which carries the same fixes (check with `git log <base>..upstream/main --grep='(#<PR>)'`).
- Upstream tests can rely on auto-update or usage statistics defaulting on without saying so, e.g. a
  concurrent dynamic import that misses the test's settings mock and reads empty real settings
  (`daemon-update.test`), or a "no opt-out" case expecting no switch in the sandbox handoff
  (`llm.test`'s catalog refresh handoff test): skip them in `skipped-tests.mjs` under the default-off reasons, don't
  change the default.
- `@tencent-connect/qqbot-connector` (QQ Bot channel) declares `UNLICENSED` and ships no license file
  or repository; upstream bundles it as is. `rebrand/channels.mjs` removes the channel from the CLI
  bundle (registry entry, `packages/cli` dependency and its lockfile importer line, user guide); the
  workspace package stays so upstream's workspace lists and tests keep working. A new upstream
  dependency without a license text shows up in the notices' trailing section: check it before
  shipping.
- macOS has no `timeout` command; bound test runs inside the Node script instead.
- A new upstream workspace package that the CLI, extension or Web Shell depends on (e.g. `packages/serve`,
  `packages/settings` in the f197feea1c sync, `packages/acp-protocol` and `packages/sdk-protocol` in
  the 8f9fbec530 sync) gets no rules until it is in `SHIPPED_DIRS`
  (`rebrand/lib.mjs`), and no tests until it is in `verify.mjs`'s `PACKAGES` and `ci.yml`'s matrix.
  Symptom: tests of moved code fail because one side was rewritten (`alibaba-inc.invalid`) and the
  other not. After a sync, compare `git ls-tree upstream/main packages/` with the list.
- Node ≥ 25 (Homebrew's current `node`) ships no `corepack`: `npm install --prefix <dir> corepack`
  and put `<dir>/node_modules/.bin` on `PATH` for the sync script.
- After a sync that changes upstream's `patches/*.patch`, `node_modules` still holds the old
  patch: `patch-package` fails on install until it is reversed (`git show <old>:patches/<p> | patch -R -p1`).
- Claude plugins install from a local clone used as marketplace: `extensions install <repo>:<plugin>
  --consent` (MariaDB's `ai-plugins` repo: plugin `dev`). Hooks come from `hooks/hooks.json`, a `Bash`
  matcher matches `run_shell_command` (tool-name aliases), `${CLAUDE_PLUGIN_ROOT}` is substituted. The
  plugin's MCP/LSP launchers need `mariadb-shell` ≥ the version in `.mcp.json`; when missing they
  download it, which exceeds the 10 s MCP startup timeout: run the launcher once by hand. Check with
  `mcp list` and `--experimental-lsp -p "/lsp status"`.
- The bundled Linux arm64 ripgrep (upstream `packages/core/vendor/ripgrep`, static, jemalloc) crashes on
  16 KiB-page kernels such as the Raspberry Pi 5; the CLI falls back to a system `rg` (apt `ripgrep`),
  else to its built-in grep.
- The CLI bundle for quick tests: `npm run bundle` produces `dist/cli.js` (no `cli-entry.js`).
- Every file outside `mariadb/` and `.claude/` is generated, editor config included: a hand edit is
  reset by `sync-upstream.sh --regenerate` and fails CI's "Generated files match the rebrand"
  (`--check`) on the push to `main`. Change it through a rule or patch. A diff that touches a
  generated file is not `[bypass-ci]`: the pull request would skip the check that `main` then fails.
  Example: `rebrand/vscode-settings.mjs` adds `npm.exclude` to `.vscode/settings.json` so VS Code's
  NPM Scripts view lists only the root `package.json` (`dist/examples/*/package.json` is build output).
- `.claude/` is ignored by upstream's `.gitignore`; its files are tracked, but changes need `git add -f`.
  With a `.claude/` file staged, the pre-commit hook's lint-staged ends with "FAILED … paths are
  ignored" at "Applying modifications" (it re-adds the staged paths without `-f`); the commit is
  still made, but formatting the hook would have applied is lost, so run `npx prettier --write`
  on the `mariadb/` files first (or commit `.claude/` separately).
- `WebViewProvider`'s `webShellReady` bootstrap runs in one `try`: anything added there that throws
  is reported as "MariaDB Shell Agent could not start". Upstream's `WebViewProvider.test.ts` vscode
  mock has only the APIs upstream uses (patch 0020 adds `extensions`); a new `vscode.*` call there
  needs a mock entry in the same patch.
