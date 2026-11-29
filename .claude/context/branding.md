# Branding: Alibaba removal, channels, names, identity, artwork

Part of the project context; index: [../PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md).

## Architecture / key decisions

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
