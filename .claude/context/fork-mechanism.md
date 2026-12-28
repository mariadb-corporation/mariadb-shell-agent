# Fork mechanism: sync, rebrand, CI, checks, builds

Part of the project context; index: [../PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md).

## Architecture / key decisions

- **Upstream files are never edited by hand; `main` is never rewritten.** Only `mariadb/` and `.claude/`
  (force-added because upstream's `.gitignore` ignores it) are written by people; every other file is
  generated: upstream's files at the commit in `mariadb/UPSTREAM`, run through the rules. A sync is a
  merge commit (parents: the branch and the new upstream commit) whose tree is computed, never merged,
  so it has no conflicts and main keeps upstream's history (`git log --first-parent` = ours). A change
  to `mariadb/` is followed by a "Regenerate the branding" commit on the same branch, so a PR shows
  the rule change and its effect.
- **`mariadb/sync-upstream.sh`** builds the tree: a throwaway commit of upstream's tree plus the
  branch's `mariadb/` and `.claude/` (and `mariadb/UPSTREAM`) is checked out detached, `rebrand.mjs`
  runs, `pnpm install --ignore-scripts` brings the new tree's tools (upstream added oxlint),
  `scripts/pre-commit.js` (lint-staged: prettier, oxlint, `eslint --fix`) formats what changed, and
  `git commit-tree` commits the index. Modes: default sync (`git fetch upstream`; on main it creates
  `sync/upstream-<sha>`; target `upstream/main` or `--to <rev>` when upstream `main` does not build;
  merge commit unless the upstream commit is already an ancestor), `--regenerate` (same upstream,
  one parent), `--check` (CI: fails when HEAD's tree differs). Then `corepack pnpm install
  --frozen-lockfile`, leak scan, `--verify` test gate, `--pr` pushes the sync branch and opens the PR.
  On any failure it returns to the starting branch (`trap restore`); fix the rule on the (sync)
  branch, commit, run again. macOS bash 3.2 runs it: no heredoc inside `$( … )`.
- **Sync PRs are merged with the merge button's "Create a merge commit"**, never squash or rebase
  (that drops the upstream parent; CI on main checks `mariadb/UPSTREAM` is an ancestor). If main moved
  meanwhile, rerun the sync on the branch instead of "Update branch".
- **`mariadb/rebrand.mjs`** runs rule modules from `mariadb/rebrand/` in order: `patches`, `identity`,
  `version`, `product-name`, `name-length`, `artwork`, `alibaba`, `channels`, `paths`, `cli-name`, `extension-ids`, `review`,
  `outbound`, `skipped-tests`, `github`, `vscode-settings`, `notices`, `copyright`. Helpers in `lib.mjs`: `patch()` must find its anchor (skips when `alreadyDone`),
  `replaceInTracked()` (string or RegExp pairs, never touches lines containing "copyright"), `rename()`
  (moves files and maps git-listed paths; `renamedFiles()` lists the targets), `remove()`, `skipTests()`.
  A rule whose anchor upstream removed stops the run. When upstream moves code, rules can miss it
  silently instead: a `patch()` whose `alreadyDone` test passes on the re-export stub left at the
  old path, and directory-scoped rules and scans (`replaceInTracked` dirs, the env alias scan in
  `cli-name.mjs`) that no longer cover the new place. In the 8f9fbec530 sync the daemon moved from
  `packages/cli/src/serve` to `packages/serve/src` (CLI commands such as `channel` and `review`
  to `packages/serve/src/support/commands`) and the settings schema to `packages/settings`; only
  the build (regenerated `settings.schema.json` with the defaults on), the leak scan and a
  comparison of the generated env alias list with `main` showed it. Skip lists go stale the same
  way: `SAMPLE_DATA` in `alibaba.mjs` still named the old paths, so the QwenLM URL rule rewrote the
  sample PR URLs of the moved tests (56 gate failures). After such a move, grep the rules and
  `mariadb/leak-allowlist.json` for the old paths and compare those outputs. The script is idempotent (a second run changes
  0 files): a rule must not rewrite a file another rule then changes back (a generated file carries its
  copyright header itself).
- **Third-party notices (`notices.mjs`)**: `mariadb/THIRD-PARTY-NOTICES.txt` (committed; written by
  `node mariadb/generate-notices.mjs` from the installed tree, so the rebrand cannot generate it) is
  copied to the root `THIRD-PARTY-NOTICES.txt` and to `packages/vscode-ide-companion/NOTICES.txt`
  (the name the `.vsix` ships and the Workbench's notices look for). The generator walks the
  extension's and `packages/cli`'s dependencies with upstream's exported helpers (upstream seeds
  from the extension only and misses ~180 CLI-bundle packages, an upstream bug) and prints the
  Workbench format (header, package list, one section per distinct license text, packages
  without a license file last; project texts supplied in `mariadb/licenses/npm/<name>@<version>`).
  The extension's `generate:notices` script (run by `prepackage.js` before vsce packs) becomes
  `generate-notices.mjs --check`; the same check runs in CI's branding job and after the install
  in `sync-upstream.sh` (regenerates and stops: commit, `--regenerate`). `CONTRIBUTING.md` is
  `mariadb/CONTRIBUTING.md` (identity rule; Jira project MSH).
- **Copyright (`copyright.mjs`, last rule)**: `Copyright (c) 2026, MariaDB plc.` below the last
  copyright line of the root and the extension's LICENSE (both ship), followed by a pointer to
  the third-party notices (`THIRD-PARTY-NOTICES.txt` / the extension's `NOTICES.txt`); in every `.ts/.tsx/.js/.mjs/.cjs/.css`
  file the run changed (from `git status` against the pristine HEAD; renamed files count as changed),
  below the copyright lines of the first leading comment block that has them (pragma comments may come
  first; headers below the imports are left alone); files the fork added carry only our notice (or get
  an `@license` header). `mariadb/` and `.claude/` are never touched; the fork's own scripts carry the
  notice in their source.
- **GitHub (`github.mjs`)**: upstream's `.github/workflows/`, `dependabot.yml` and `CODEOWNERS` are removed
  (QwenLM's runners, secrets, reviewers); `mariadb/github/**` is installed into `.github/`. Upstream's
  `.github/scripts` and `.github/actions` stay (upstream tests read some). Upstream's pre-push
  file-size hook (`.husky/pre-push`, `scripts/pre-push.mjs` and its test, added upstream 2026-12-14)
  is removed: it measures against the merge base, the upstream commit on a sync branch, so it blocked
  the 8f9fbec530 sync push over our patches and longer names. Workflows: `ci.yml` (PRs:
  `sync-upstream.sh --check`, ancestry check, leak scan, `verify.mjs` per package/shard; pushes to main:
  everything but the tests) and `build.yml` (universal `.vsix` as artifact; tag `v<mariadb/VERSION>` →
  GitHub Release). `[bypass-ci]` in a PR title or newest commit message skips their jobs via the
  `bypass-ci` composite action (job-level `if`, so required checks count as passed; GitHub's `[skip ci]`
  would leave them pending); only for branches of this repository, not fork PRs.
  Branch protection requires `Branding and leak scan` and `Tests` only: `Tests` is a summary job over
  the matrix (a skipped matrix reports under its unexpanded name, so required shard names would hang).
  Every job installs through the `pnpm-install` composite action (setup-node without its own
  cache, `corepack enable`, `actions/cache` of `pnpm store path` keyed by `pnpm-lock.yaml`). The
  install's root `prepare` builds the whole monorepo (~9 min); `build: 'false'` sets `QWEN_SKIP_PREPARE`
  (branding job only; tests and the VSIX keep the build, as upstream's test job does).
- **Checks**: `mariadb/check-leaks.mjs [paths|.vsix]` scans source or build output for old names (also the
  former MariaDB Code names), Alibaba and QwenLM hosts, outbound identifiers; exceptions with reasons in `mariadb/leak-allowlist.json`.
  `mariadb/verify.mjs [--quick] [--package <dir>]… [--shard i/n]` runs vitest in vscode-ide-companion, web-shell, acp-bridge,
  acp-protocol, sdk-typescript, settings, serve, core, cli, reruns failing files one by one twice, reruns the rest on the upstream base
  sources (`mariadb/UPSTREAM`) and reports only failures the fork causes (needs a clean tree and checks out upstream files
  mid-run, so don't edit the tree while it runs (~1 h); it `reset --hard`s at the end). The same goes
  for `sync-upstream.sh`, which checks out whole trees.
  `mariadb/rebrand/skipped-tests.mjs` lists upstream tests of removed behaviour, grouped with reasons.
- **Version**: the fork's own version is `mariadb/VERSION` (year.month.n, started at 26.10.1 on
  2026-10-28), applied only to the built packages: `build-vsix.sh` sets the extension manifest for
  the build and exports `MARIADB_FORK_VERSION`, which `rebrand/version.mjs` makes `esbuild.config.js`
  (CLI_VERSION) and `scripts/prepare-package.js` (dist package version) prefer. Sources, lockfile
  and tests keep upstream's version; native optional deps (audio-capture) keep their pins.
- **Release**: a PR titled `Version <x>` bumps `mariadb/VERSION` (next n in the month, else
  `<yy>.<mm>.0`) and, in a second commit, pins `mariadb/AI_PLUGINS` to the newest
  `mariadb-corporation/ai-plugins` release (`gh release list -R mariadb-corporation/ai-plugins`;
  they are marked pre-release; its notes name the `mariadb-shell` floor it needs). The body lists
  the PRs since the last tag. After the devtools team merges it, an admin tags the merge commit
  `v<VERSION>` and pushes the tag; `build.yml` then publishes the GitHub Release with
  `mariadb-shell-agent-<VERSION>-universal.vsix` (the run takes more than 10 minutes).
- **Builds**: only the universal `.vsix` ships (GitHub Release of a `v<VERSION>` tag, built by
  `build.yml`), for the MariaDB Cloud Workbench (Linux arm64, Raspberry Pi) and every other platform.
  `mariadb/build-vsix.sh universal` builds it locally, `mariadb/build-vsix.sh` a host-only package with
  node-pty → `mariadb/dist/`; it deletes the extension's `dist/` first (esbuild leaves stale
  hashed chunks that would be packaged) and leak-scans the `.vsix`. The universal build installs the
  bundled CLI's dependencies with `--omit=optional` (upstream's `prepackage.js`): no node-pty (shell
  commands run through `child_process`, without a terminal) and no audio capture (voice); ripgrep and
  OpenTUI assets for all platforms stay. In `mariadb-shell-workbench`,
  `npm run plugin:mariadb-shell-agent` unpacks the newest universal build into `plugins/`.
