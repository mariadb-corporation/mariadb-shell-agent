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
  runs, `scripts/pre-commit.js` (lint-staged: prettier, `eslint --fix`) formats what changed, and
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
  A rule whose anchor upstream removed stops the run. The script is idempotent (a second run changes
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
  `.github/scripts` and `.github/actions` stay (upstream tests read some). Workflows: `ci.yml` (PRs:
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
- **Own code changes = patch files** in `mariadb/patches/` (explanation text above the first
  `diff --git`), written against pristine upstream, applied first with `git apply --3way`, only on a
  pristine tree (skipped when the extension manifest already has publisher `MariaDB`). A real conflict
  stops the sync; redo the patch against the new code. Write a new patch in a separate worktree, not in
  the branded tree: `git worktree add --detach <dir> <upstream base>`, apply all existing patches with
  `git apply --3way` (stages them), edit, then `git diff` against that index (new files via
  `git add -N`) above the explanation text; prettier only the touched files and check the diff has no
  unrelated reformatting. Then commit the patch in `mariadb/` and run `mariadb/sync-upstream.sh --regenerate`. For a
  quick test before that, `git apply` the plain diff to the branded tree and `git checkout -- packages`
  afterwards (hunks whose context the rebrand changed, e.g. in `strings.ts`, don't apply: `--exclude`
  them and edit by hand). To change an existing patch whose files later patches don't touch, apply the
  patches before it with `--3way` (staged), the patch itself with plain `git apply`, edit, and
  `git diff` the patch's own file list (`git add -N .` for its new files) under its explanation text.
  A hand-edited `.patch` needs its `@@` line counts adjusted. In zsh pass file lists as
  arrays (`F=(a b); git diff -- "${F[@]}"`), a plain variable is not split into words.
  - `0001` context-file markers in the system prompt use `~/…` for home files (were cwd-relative).
  - `0002` one system prompt opening ("a CLI agent") for headless/interactive/ACP; the mode is named in
    the closing "Interaction mode reminder". Modes share ~99% of the prompt; a test pins it.
  - `0003` daemon bridge for browser-based hosts (`vscode.env.uiKind === Web`: Theia, code-server, VS Code
    for the Web): `webShellBootstrap` carries `daemonBridge: true`; `src/webview/daemonFetchBridge.ts`
    (imported first in `webview/index.tsx`) wraps `fetch` and sends requests to the daemon origin as
    messages; `src/services/daemonFetchBridge.ts` forwards only to the daemon's origin and streams the
    response back. Desktop windows are unchanged. Web Shell features with their own WebSockets
    (terminal, live browser, voice, local files) are not bridged.
  - `0004` the main session's "Interaction mode reminder" is the first part of the startup prelude
    (`getMainSessionInteractionModeReminder`, option `interactionModeReminderInPrelude`) instead of
    the end of the system prompt; Arena agents keep it in the system prompt, prompt overrides get none.
  - `0005` `getFunctionDeclarations`: revealed deferred tools follow the name-sorted rest in reveal
    order (a `tool_search` reveal only appends).
  - `0006` managed-memory extraction and dream start after 10 idle seconds in interactive and ACP
    sessions (`QWEN_CODE_MEMORY_EXTRACT_IDLE_MS`); a new question restarts the wait; headless runs
    start them at once; a pending start is dropped on shutdown. ACP's default path (`Session.ts`,
    unified agent loop off) calls the client's public `scheduleManagedMemoryRun()` and, on a fresh
    prompt, `clearPendingManagedMemoryRun()`, so both paths share one pending start.
  - `0007` the transcript also records each UserQuery/Cron prompt as sent (system record
    `sent_user_content`, written in `client.ts` right before `turn.run`; parts equal to the user record
    stored as `{ recordedPart: i }`), and the history rebuild (`session-api-history.ts`) puts them back,
    so CLI `--continue`/resume replays the reminders (date, plan mode, output style, memory recall, IDE
    context) unchanged. Tool-result-turn reminders are not covered; ACP records only the prompt text
    itself, so ACP session resume is unchanged.
  - `0008` (catalog stays where it was first sent) retired 2026-10-28: upstream #15246 does the same
    (marked `memory_catalog_snapshot` parts kept in history, appended only on change, recorded and
    replayed); the number stays unused.
  - `0009` web-shell composer: no dotted aura/halo around the focused composer (`.dacAura`, `.dacHalo`
    hidden), no glow on the send button, whose arrow is the execute bolt of the MariaDB VS Code
    extension in `currentColor` (`SendIcon` in `ChatEditor.tsx`).
  - `0010` no "Open" button (`openChat`) in editor title bars.
  - `0011` Claude plugin conversion: a plugin.json `mcpServers` file path in `.mcp.json` format is
    unwrapped (servers were nested under one server named `mcpServers`); a root `.lsp.json` becomes
    `lspServers` when plugin.json declares none (Claude Code's convention).
  - `0012` extension setting `mariadb-shell-agent.experimentalLsp` (off by default) adds `--experimental-lsp`
    to the daemon (`serve`) and ACP spawns; the flag is the CLI's only LSP switch.
  - `0013` LSP discovery runs in `loadCliConfig` before `Config.initialize()` loads extensions, so
    extension LSP servers were never found at startup; `initialize()` now calls
    `refreshLspAfterExtensionsLoaded()` (background `reinitializeLsp`, not awaited: server startup can
    take minutes).
  - `0014` extension `.lsp.json` entries with `extensionToLanguage` are keyed by server name (Claude
    format); a project's own `.lsp.json` stays keyed by language.
  - `0015` no "Companion extension successfully installed." notification on first activation
    (product choice; the extension's own `showInformationMessage`, not VS Code's install notice).
  - `0016` extension provider setup: nothing starts on first load; Get Started, `/auth` or the auth
    command opens a wizard in the webview (`components/AuthWizard.tsx`, descriptors from
    `describeWizardProvider` in `handlers/AuthMessageHandler.ts`, types in `authWizardTypes.ts`) with
    the old QuickPick/InputBox steps (provider → protocol → API → base URL → key → models → thinking,
    per `shouldShowStep`). Messages `authWizard` / `authWizardSubmit` / `authWizardCancel` /
    `authWizardError` (validation, wizard stays open) / `authWizardDone` (always last); `authError`
    also keeps it open; `WebViewProvider` replays an open wizard on `webviewReady`. Adds the core
    preset `openai` ("OpenAI API Key", `OPENAI_API_KEY`, Responses API at `https://api.openai.com`
    without `/v1`, default model `gpt-6.1-sol`, editable; owns only `[OpenAI] …` models, so hand-made
    `OPENAI_API_KEY` models survive an install). Welcome title: 32px, the Web Shell product-name
    gradient (`TITLE_GRADIENT`, exported from `QwenOnboarding.tsx`); every wizard page starts with
    the icon and product name in that gradient, subtitled "Provider Setup Wizard" (`wizard.title`).
  - `0017` GPT-6 models (per developers.openai.com/api/docs/models): reasoning controls for
    `gpt-6.1-sol` (thinking mandatory, like upstream's `gpt-6-astra`), `gpt-6.1-terra` and
    `gpt-6-luna` (accept `none`, so thinking can be switched off); `/^gpt-6/` token limits 922K input,
    128K output (were the generic GPT fallback, 128K/16K).
  - `0018` links into the MariaDB extension (`MariaDB.mariadb-shell`, the vscode-extension repo):
    web-shell `Markdown.tsx` lets an href through the sanitizer when its authority is
    `mariadb.mariadb-shell` (any scheme except javascript/vbscript/data), renders it like a
    `qwen-session` link (`href="#"`, window event `EXTENSION_LINK_EVENT` =
    `mariadb:open-extension-link`, exported from web-shell's index; inert text outside interactive
    mode). `EmbeddedApp.tsx` posts `openExtensionLink`; `EditorMessageHandler` →
    `utils/extensionLink.ts` re-checks the authority, lower-cases it, swaps in `vscode.env.uriScheme`,
    keeps the rest byte for byte, and opens with `env.openExternal` (VS Code) or
    `vscode.open` (Theia, detected by its `core.about` command). No fallback by agreement with the
    extension's side: without its URI handler a click does nothing (failures are logged). Used for
    the extension's `/msm/openDiagram?project=<abs *.msm.project folder>&diagram=<name>` links
    (handler in vscode-extension#44), which an ai-plugins skill tells agents to write.
  - `0019` the extension installs/updates the bundled MariaDB `dev` plugin (`mariadb/AI_PLUGINS`
    tag, `dist/mariadb-dev-plugin`) from a copy in its global storage when the bundled version
    changes, and runs `extensions update --consent` for auto-update extensions at every start;
    daemon and ACP wait for it (`mariaDbPluginSettled`). Setting `installMariaDbPlugin`.
  - `0020` MSM diagram context: `utils/mariadbContext.ts` (`watchMariaDbDiagram`) reads
    `mariadb.mariadb-shell`'s exports v1 (`msm.getContext()` → project, schema, diagram, `active`, `visible`,
    selection `{kind: object type | layer | rest, name}`; `msm.onDidChangeContext`) only when
    `isActive` (never activates it; retries every 2 s until then), registered per webview bootstrap
    in `daemonListenerHandles`, posts `mariadbDiagram`. Webview hook `hooks/useMariaDbDiagram.tsx`
    wraps `prepareSubmit` (prompt line `[MSM diagram "<name>" of <project>; selected: <kind> <name>, …]`,
    format agreed with the vscode-extension and ai-plugins sides, annotation kind `msm-diagram`)
    and renders the include/exclude chip. Sent only while `visible` (the tab its group shows, so it
    stays while the user types into the chat opened as an editor beside it; vscode-extension PR #66).
- **Alibaba removal (`alibaba.mjs`)**:
  - Alibaba-run hosts (aliyuncs, aliyun, alibabacloud, alibaba-inc, qwen.ai/.com, qwencloud(api),
    modelscope, …) get TLD `.invalid` in shipped code, tests and docs (also escaped regex spellings,
    case-preserving). QwenLM GitHub/docs/ghcr URLs likewise, except `/review` test sample data and the
    managed-runtime contract `$id`s; the CSI driver name `diskplugin.csi.alibabacloud.com` stays.
  - Alibaba presets stay registered (reasoning overrides, the extension's plan definitions and web search
    look them up) but are filtered out of the picker groups, the ACP provider list, the Web Shell
    catalog and the CLI dialogs' main menus; the extension's Coding Plan settings are removed from its
    manifest. Offered everywhere (CLI, Web Shell, ACP, extension wizard), in this order:
    OpenRouter, Requesty, OpenAI, Grok, custom — `OFFERED_PROVIDER_IDS` in `alibaba.mjs` (ordered
    allow-list) and `AUTH_WIZARD_PROVIDER_IDS` in patch 0016. DeepSeek, MiniMax, Z.AI and Kimi stay
    registered (existing settings keep working) but are not offered; their upstream tests that walk
    to them are in `skipped-tests.mjs`.
  - Usage statistics and auto-update default off — two default paths each (`?? true` in config and in
    `resolveUsageStatisticsEnabled`; `enableAutoUpdate !== false` checks) plus schema defaults and the settings reference
    (`docs/users/configuration/settings.md`, checked by `settings-docs-sync.test`); the
    analytics endpoint is `usage-statistics.invalid` with an empty app id; dist npm name
    `@mariadb/mariadb-shell-agent` (npm self-update finds nothing); no OpenRouter/Requesty attribution headers.
    Upstream's background models.dev catalog refresh (#16066, operator settings switch, env-var off switch
    wins) runs only with usage statistics on, so it is off by default here too; the CLI's sandbox handoff
    always carries the refresh switch "off".
- **Channels (`channels.mjs`)**: the QQ Bot channel leaves the CLI bundle (its connector is
  `UNLICENSED`, see gotchas): registry entry in `channel-registry.ts`, `@qwen-code/channel-qqbot` in
  `packages/cli/package.json` and the matching lines of the `packages/cli` importer in
  `pnpm-lock.yaml` (so `--frozen-lockfile` still matches), `docs/users/features/channels/qqbot.md`
  with its `_meta.ts` entry and overview links. `packages/channels/qqbot` stays in the workspace.
- **Names**: `~/.mariadb-shell-agent` and `<project>/.mariadb-shell-agent` (the repo's own project dir is renamed too),
  `MARIADB-SHELL-AGENT.md`, `.mariadb-shell-agentignore`, commands `mariadb-shell-agent`/`msa` (also in help text and logs),
  extension ids `mariadb-shell-agent.*`, terminal title "MariaDB Shell Agent - <folder>", `/review` footer.
  `MARIADB_SHELL_AGENT_<X>` overrides `QWEN_<X>`/`QWEN_CODE_<X>` via a generated
  `packages/cli/src/mariadb-env-aliases.ts`, imported first by `packages/cli/src/cli.ts` (not `index.ts`:
  `index.test.ts` loads `index.ts` with fixture modules).
- **Outbound identity (`outbound.mjs`)**: User-Agent `MariaDBShellAgent/<version>` (model providers,
  preconnect), `mariadb-shell-agent` for downloads, MCP client name `mariadb-shell-agent-mcp-client-<server>`, ACP agent
  name `mariadb-shell-agent`, system settings paths (`/etc/mariadb-shell-agent`, `ProgramData\mariadb-shell-agent`,
  `Application Support/MariaDBShellAgent`).
- **Kept on purpose**: `QWEN_*` variable names, internal file names inside the config dir,
  `qwen-extension.json`, Qwen model names, `<!-- qwen-review -->` markers, the `Qwen-Code-CI-Bot` login,
  license headers and NOTICE files (Apache-2.0 requires them, so the code's origin stays traceable).
- **Artwork**: app icon = `mariadb/assets/app-icon.svg` + PNGs (Web Shell favicon from the SVG, sidebar
  mark `IconQwenLogo` from `icon-192.png` as a PNG data URI: the artwork has gradients and embedded
  images; the brand tests tell it from an operator logo by the data URI type); Affinity exports
  are fine as they are (`svgParts` in `artwork.mjs` strips prolog, editor ids/namespaces, turns
  styles into attributes; `seal-mono.svg` must be plain shapes, else the run stops); activity
  bar = `mariadb/assets/activityBar-agent.svg`, shipped as `assets/activity-bar-<sha8>.svg` because VS Code
  caches icons by URL and a same-version reinstall would keep the old one; MARIADB ASCII banner in
  `mariadb/assets/ascii-logo.txt`. Web Shell welcome screen (artwork rule): `WelcomeSeal.tsx` is
  generated from `mariadb/assets/seal-mono.svg` and shown above the title (text color), the wrapped
  title has no row gap, its subtitle (`welcome.prompt`) reads "What would you like to work on?"
  (`product-name.mjs`, anchored to the key); the product name uses the gradient the MariaDB VS Code
  extension's Overview draws its "Workbench" title in (`--agent-logo-gradient` in `App.module.css`:
  `.themeDark` #3dd3ee → #8ce783 → #ffd401, `.themeLight` #8f3bfc → #3dd3ee → #26d044; patch 0016's
  `TITLE_GRADIENT` carries the same two).
- **Checks**: `mariadb/check-leaks.mjs [paths|.vsix]` scans source or build output for old names (also the
  former MariaDB Code names), Alibaba and QwenLM hosts, outbound identifiers; exceptions with reasons in `mariadb/leak-allowlist.json`.
  `mariadb/verify.mjs [--quick] [--package <dir>]… [--shard i/n]` runs vitest in vscode-ide-companion, web-shell, acp-bridge,
  sdk-typescript, core, cli, reruns failing files one by one twice, reruns the rest on the upstream base
  sources (`mariadb/UPSTREAM`) and reports only failures the fork causes (needs a clean tree and checks out upstream files
  mid-run, so don't edit the tree while it runs (~1 h); it `reset --hard`s at the end). The same goes
  for `sync-upstream.sh`, which checks out whole trees.
  `mariadb/rebrand/skipped-tests.mjs` lists upstream tests of removed behaviour, grouped with reasons.
- **Version**: the fork's own version is `mariadb/VERSION` (year.month.n, started at 26.10.1 on
  2026-10-28), applied only to the built packages: `build-vsix.sh` sets the extension manifest for
  the build and exports `MARIADB_FORK_VERSION`, which `rebrand/version.mjs` makes `esbuild.config.js`
  (CLI_VERSION) and `scripts/prepare-package.js` (dist package version) prefer. Sources, lockfile
  and tests keep upstream's version; native optional deps (audio-capture) keep their pins.
- **Builds**: only the universal `.vsix` ships (GitHub Release of a `v<VERSION>` tag, built by
  `build.yml`), for the MariaDB Cloud Workbench (Linux arm64, Raspberry Pi) and every other platform.
  `mariadb/build-vsix.sh universal` builds it locally, `mariadb/build-vsix.sh` a host-only package with
  node-pty → `mariadb/dist/`; it deletes the extension's `dist/` first (esbuild leaves stale
  hashed chunks that would be packaged) and leak-scans the `.vsix`. The universal build installs the
  bundled CLI's dependencies with `--omit=optional` (upstream's `prepackage.js`): no node-pty (shell
  commands run through `child_process`, without a terminal) and no audio capture (voice); ripgrep and
  OpenTUI assets for all platforms stay. In `mariadb-shell-workbench`,
  `npm run plugin:mariadb-shell-agent` unpacks the newest universal build into `plugins/`.

## Current state

- Implemented and verified: everything above; test gate, leak scans of source and both `.vsix` files, VS
  Code and Theia UI checks, CLI request capture (system prompt, headers, DNS/connections), chat against an
  OpenAI-compatible local server, and the daemon bridge in Theia (no direct browser requests to the
  daemon).
- Known issues:
  - Upstream `main` sometimes does not compile (racing PRs); sync with `--to <last good rev>` until it does.
  - Cloud Workbench: terminal, live-browser, voice and local-files features need WebSockets the bridge does not
    carry.
  - Theia stores view-container icon classes (`plugin-view-container-icon-<n>`, numbered by load order) in
    the browser's saved layout; after plugin changes icons can swap until F1 → Reset Workbench Layout.
  - Upstream tests that fail or flake on their own (verify attributes them to upstream): `server.test`
    route 404s under load, `acp-output` EOF, `file-verdicts` temp dir, `memoryDiscovery` ANSI stripping,
    real-interpreter `standalone-update` tests under load. On pristine upstream (not after the
    rebrand) `provider-config.test` "matches a multi-baseUrl preset" fails.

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

1. Prompt caching, open points (with the local LLM server side):
   - cross-mode reuse needs an identical tool list in every mode; headless mode leaves out tools that
     need approval (6 vs 13 in ACP, 16 in the extension) and the system prompt gates guidance on the
     declared tools. Declaring all tools and refusing at call time would change headless behaviour; not
     done;
   - prelude order: upstream deliberately puts the deferred-tools reminder last (pinned by an upstream
     test); decide from server captures whether the environment block (date + full folder structure)
     or the deferred-tools list changes more often before changing it;
   - possibly move the per-project memory directory path out of the middle of the auto-memory section;
   - Server findings: this model resumes only from saved states (end of system prompt + tools, start
     of the last message and of its final parts; a hint within 128 tokens after the restore point is
     skipped), so reuse snaps to those checkpoints; tool definitions are rendered before the system
     prompt text. The state cache holds only ~14 states, so the server will not add checkpoints (e.g.
     at part boundaries inside the first user message); separate prefixes no longer evict each other.
   - Requests must extend the previous request unchanged to reach ~99%: anything that moves or
     disappears between turns (as the catalog and the unrecorded reminders did before 0007/0008)
     drops reuse to an earlier checkpoint. Still by design: another directory of the same project
     differs at the cwd in the environment block (~75%); the first message after switching between
     headless and ACP is cold (different tool lists).
2. Bridge the Web Shell WebSockets (terminal etc.) if the Cloud Workbench needs them.
3. Upstream PR candidate without a patch: the extension's NOTICES.txt omits the bundled CLI's
   dependencies (`generate-notices.js` seeds from the extension's `dependencies` only).
   Patches 0001–0007, 0011–0014 and 0017 are candidates for upstream pull requests (0009/0010/0015/0016/0018–0020 are product
   choices) (QwenLM requires an approved issue
   first, small Conventional-Commits PRs, an E2E report comment; clean MariaDB wording and copyright
   headers out first); accepted ones retire the patches.
4. Sync with upstream `main` regularly: `mariadb/sync-upstream.sh --verify` (about an hour), fix what the
   gate attributes to the fork, rebuild both `.vsix`, then the user pushes.
5. Extension links (`0018`): untested end to end. Check a `vscode://mariadb.mariadb-shell/msm/openDiagram…`
   link in VS Code and in `mariadb-shell-workbench` with a MariaDB extension build that has the URI
   handler; whoever tests first tells the vscode-extension side. If VS Code's `vscode.open` also
   reaches the URL handler, the Theia detection could go.
6. Multi-user Cloud Workbench: one IDE instance per user (shared workspace, `~/.mariadb-shell-agent` and OS account
   otherwise); the bridge already works per extension host.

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
  so test the bridge by asserting zero direct browser requests to the daemon port.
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
- Measuring prompt caching: point a provider's `baseUrl` (in a temporary HOME's
  `.mariadb-shell-agent/settings.json`) at a recording stub, run the CLI (`-p`, `--continue`, or `--acp` with a
  small JSON-RPC client) to capture real requests, then replay them against the server with
  `max_tokens: 1` and read `usage.prompt_tokens_details.cached_tokens`. Network behaviour: a Node
  `--import` hook wrapping `dns.lookup` and `net.Socket.prototype.connect` logs every lookup and
  connection.
