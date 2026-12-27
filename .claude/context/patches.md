# Own code changes: the patches

Part of the project context; index: [../PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md).

## Architecture / key decisions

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
  A hand-edited `.patch` needs its `@@` line counts adjusted. After a sync every patch must apply
  with plain `git apply` on pristine upstream (in order, in a fresh worktree): CI's checkout lacks
  the old file versions `--3way` falls back on, so a patch that merges only that way passes locally
  and fails CI's `--check` (0005 and 0017 in the 8f9fbec530 sync; regenerate them from the merged
  result). In zsh pass file lists as
  arrays (`F=(a b); git diff -- "${F[@]}"`), a plain variable is not split into words.
  - `0001` context-file markers in the system prompt use `~/…` for home files (were cwd-relative).
  - `0002` one system prompt opening ("a CLI agent") for headless/interactive/ACP; the mode is named in
    the closing "Interaction mode reminder". Modes share ~99% of the prompt; a test pins it.
  - `0003` (daemon bridge for browser-based hosts) retired:
    upstream's `WebviewDaemonProxy` does the same. `resolveWebviewDaemonConnection` picks
    `host-proxy` for `uiKind === Web` (Theia, code-server, VS Code for the Web) and for a remote
    window whose `asExternalUri` is not a loopback URL; the webview then fetches the sentinel
    origin `DAEMON_PROXY_BASE_URL` and the extension host forwards over `postMessage` to the
    loopback daemon. HTTP only (`upgrade` is stripped): Web Shell features with their own
    WebSockets (terminal, live browser, voice, local files) are still not carried. Not yet checked
    in `mariadb-shell-workbench`. The number stays unused.
  - `0004` the main session's "Interaction mode reminder" is the first part of the startup prelude
    (`getMainSessionInteractionModeReminder`, option `interactionModeReminderInPrelude`) instead of
    the end of the system prompt; Arena agents keep it in the system prompt, prompt overrides get none.
  - `0005` `getFunctionDeclarations`: revealed deferred tools follow the name-sorted rest in reveal
    order (a `tool_search` reveal only appends).
  - `0006` managed-memory extraction and dream start after 10 idle seconds in interactive and ACP
    sessions (`QWEN_CODE_MEMORY_EXTRACT_IDLE_MS`); a new question restarts the wait; headless runs
    start them at once; a pending start is dropped on shutdown. The wait lives in the client
    (`scheduleManagedMemoryRun()`, called from `runManagedAutoMemoryBackgroundTasks`); since the
    8f9fbec530 sync upstream's ACP session ends its turn through that method too, so ACP needs no
    scheduling of its own. `Session.ts` only calls `clearPendingManagedMemoryRun()` on a fresh
    prompt (a retry or continuation keeps the wait); CLI turns clear it in `sendMessageStream`.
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
    without `/v1`; suggests OpenAI's current models, editable: `gpt-6.3-astra` (flagship, selected),
    `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`; the wizard shows them comma-joined without spaces; owns only `[OpenAI] …` models, so hand-made
    `OPENAI_API_KEY` models survive an install). Welcome title: 32px, the Web Shell product-name
    gradient (`TITLE_GRADIENT`, exported from `QwenOnboarding.tsx`); every wizard page starts with
    the icon and product name in that gradient, subtitled "Provider Setup Wizard" (`wizard.title`).
  - `0017` GPT-6 models (per developers.openai.com/api/docs/models): reasoning controls for
    `gpt-6.3-astra`, `gpt-6.2-sol` and `gpt-6.1-sol` (thinking mandatory: no effort `none`, like
    upstream's `gpt-6-astra`), `gpt-6.1-terra` and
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
    `mariadb.mariadb-shell`'s exports (`version === 1` required, shape then trusted; `msm.getContext()`
    → project, schema, diagram, `active`, `visible`, selection `{kind: object type | layer | rest,
    name}`; `msm.onDidChangeContext`; vscode-extension PR #66) only when `isActive` (never activates
    it; looks again every 2 s until then, also when it is not installed: no activation event exists);
    errors from the exports are caught so they never fail the bootstrap. Registered per webview
    bootstrap in `daemonListenerHandles`, posts `mariadbDiagram` (`{project, diagram, selection}` or
    undefined) only when it differs from the last post. Webview hook `hooks/useMariaDbDiagram.tsx`
    wraps `prepareSubmit` and renders the include/exclude chip (styled like the active-file chip,
    English-only labels: the `context.*` strings say "active file"). Prompt line
    `[MSM diagram "<name>" of <project>; selected: <kind> <name>, …]` (format agreed with the
    vscode-extension and ai-plugins sides; names unquoted), annotation kind `msm-diagram`; left out
    of slash commands (the line would hide the `/`) and of submissions already carrying an
    `msm-diagram` annotation (resend after a failed send). Sent only while `visible` (the tab its
    group shows, so it stays while the user types into the chat opened as an editor beside it).
  - `0021` Skill tool: `normalizeSkillParams()` drops a blank `skill`/`query` and drops `query`
    when `skill` is given (a call naming a skill invokes it); validation, `createInvocation` and
    `toAutoClassifierInput` read the normalized parameters, and upstream's "not both" error is gone.
    Models that send every schema property (GPT-6 over the Responses API: `args: ""`, `query: ""`)
    otherwise never loaded a skill.
