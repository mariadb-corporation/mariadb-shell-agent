/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Upstream tests of behaviour MariaDB Shell Agent deliberately does not have. Each entry names the
 * reason; a title upstream renames or deletes stops the rebrand, so the list cannot go stale.
 * Keep it short: a test that fails because a rule renamed something inconsistently is a rule bug,
 * not an entry here.
 */
import { skipTests } from './lib.mjs';

const SKIPPED = [
  {
    reason: 'Usage statistics are off by default (alibaba.mjs).',
    tests: {
      // Its "no opt-out" case expects no refresh switch in the sandbox handoff; with statistics
      // off by default the handoff always carries "off" (the catalog refresh needs statistics on).
      'packages/cli/src/llm.test.tsx': [
        'carries the operator catalog refresh opt-out into the sandbox handoff (%s)',
      ],
      'packages/core/src/config/config.test.ts': [
        'defaults usage statistics to enabled if not specified',
      ],
      'packages/core/src/extension/extensionManager.test.ts': [
        'keeps usage statistics enabled by default when the option is omitted',
      ],
      'packages/core/src/telemetry/config.test.ts': [
        'defaults to true when neither env nor settings are set',
      ],
    },
  },
  {
    reason:
      'Self-update is off by default and has no download sources (alibaba.mjs): no update check on startup, /update reports that updates are off.',
    tests: {
      'packages/cli/src/startup/startup-prefetch.test.ts': [
        'records completed profiler lifecycle events for successful deferred tasks',
        'waits UPDATE_CHECK_DELAY_MS before checking for updates',
        'installs npm updates in the background after first render',
        'keeps manual guidance for npm installs without an update command',
        'prompts non-npm installs when no parent supervisor is available',
        'defers standalone updates until the session exits',
        'keeps a container running until the user updates the host',
        'keeps a container running when the host requires manual updates',
        'starts post-render tasks without awaiting completion',
        'surfaces update check errors as a warning through the update event emitter',
        'reports a timeout-specific reason when the update check times out',
        'reports an offline-specific reason when the registry is unreachable',
        'swallows deferred task failures',
        'starts post-render prefetch only once per config',
      ],
      'packages/cli/src/ui/commands/update-command.test.ts': [
        'hands an interactive update off to the parent process',
        'hands standalone updates off to the parent process',
        'does not mutate enableAutoUpdate when relaunching throws',
        'uses the host update capability inside a container',
        'updates standalone installs in non-interactive mode',
        'returns deferred message when standalone update is not yet active',
        'returns an error when standalone update fails in non-interactive mode',
      ],
      'packages/cli/src/ui/standalone-update.test.ts': [
        'preserves default fallback when unset (%s)',
      ],
      // Two concurrent prepares: one settings read can miss the test's mock and see no
      // enableAutoUpdate, which upstream treats as on.
      'packages/serve/src/routes/daemon-update.test.ts': [
        'stages one download without activation and retains readiness across app replacement',
      ],
      // The managed gateway and the managed daemon start leave enableAutoUpdate unset.
      'packages/serve/src/managed-local-gateway.update.test.ts': [
        'exposes /daemon/update*, enforces auth and body validation, preserves HMAC proxy, and triggers restartForUpdate',
        'keeps a staged update owned by an in-flight restart when the gateway closes',
        'cleans up a staged unactivated update and releases version lease on ordinary close',
        'surfaces manualOnlyInstructions when configured (e.g. colocated bundle)',
      ],
      'packages/serve/src/routes/daemon-update.managed-local.test.ts': [
        'returns manualOnlyInstructions without staging standalone or npm overwrites',
        'isolates gateway-scoped controllers so closing one does not poison the next',
      ],
      'packages/serve/src/support/commands/daemon-managed-update-env.test.ts': [
        'keeps one-click updates available for --managed-only daemon start',
        'keeps one-click updates available for dual-track --managed daemon start',
      ],
      // Follows the next page only on QwenLM's GitHub API host.
      'packages/cli/src/ui/utils/update-check-aot-feed.test.ts': [
        'selects the highest revision across eligible pages',
      ],
    },
  },
  {
    reason:
      'The managed runtime has no QwenLM download mirror (alibaba.mjs): the second mirror is not on github.com.',
    tests: {
      'packages/serve/src/managed-local-download.test.ts': [
        'classifies mid-body HTTP disconnects as network errors (both unpinned and pinned) and tries the second mirror',
      ],
    },
  },
  {
    reason:
      'No Alibaba providers in the pickers (alibaba.mjs): no QwenCloud / Alibaba ModelStudio groups or menu entries.',
    tests: {
      // Navigate the CLI auth menus by position through the subscription, QwenCloud and ModelStudio
      // entries.
      'packages/cli/src/ui/auth/AuthDialog.test.tsx': '*',
      'packages/cli/src/ui/opentui/dialogs-auth.test.tsx': '*',
      'packages/serve/src/server/auth-provider-helpers.test.ts': [
        'lists QwenCloud first and pins every group membership',
      ],
      // The provider menu they pin starts with QwenCloud.
      'packages/cli/src/ui/components/DialogManager.test.tsx': [
        'keeps the full provider menu at %i rows',
      ],
      'packages/core/src/providers/__tests__/presets/qwencloud-standard.test.ts':
        ['is registered, and the qwencloud group excludes Coding Plan'],
      'packages/core/src/providers/__tests__/presets/qwencloud-token-plan.test.ts':
        ['is registered in the qwencloud access-method group'],
    },
  },
  {
    reason:
      'Only OpenRouter, Requesty, OpenAI, Grok and Custom are offered (OFFERED_PROVIDER_IDS in alibaba.mjs): DeepSeek and Kimi are not in the pickers or provider lists.',
    tests: {
      // Walks the third-party sub-menu to DeepSeek, which upstream lists first.
      'packages/cli/src/ui/opentui/dialogs-auth.test.tsx': [
        'applies every tick of a held Space to the same checkbox',
        'charges the Shell title the rows it wraps into at a narrow width',
        'clips a model label to the one physical row its charge pays',
        'filters the recommended list from the search field one Tab away',
        'lands the Space on the row the arrows of the same read reached',
        'refuses the recommended rows a short region cannot paint',
        'refuses the sub-menu keys when the region pays zero provider rows',
        'submits the tick made in the same read as Enter',
        'toggles the row an arrow of the same read moved to',
        'windows the provider sub-menu from the region, so Enter only opens a painted provider',
      ],
      // Its core mock registers only DeepSeek.
      'packages/cli/src/acp-integration/acp-agent-providers.test.ts': [
        'qwen/providers extension methods list and connect model providers',
        'qwen/providers/list exposes API prefill for %s',
        'qwen/providers/list includes existing provider settings',
      ],
      'packages/core/src/providers/__tests__/presets/moonshot.test.ts': [
        'is registered and discoverable in the provider registry',
      ],
    },
  },
  {
    reason:
      'No app-attribution headers for OpenRouter and Requesty (alibaba.mjs).',
    tests: {
      'packages/core/src/providers/__tests__/presets/openrouter.test.ts': [
        'declares customHeaders for attribution',
      ],
      'packages/core/src/providers/__tests__/presets/requesty.test.ts': [
        'declares customHeaders for attribution',
      ],
    },
  },
  {
    reason:
      'No QwenLM endpoints (alibaba.mjs): web fetch does not pre-approve QwenLM GitHub.',
    tests: {
      'packages/core/src/tools/web-fetch-preapproved.test.ts': [
        'matches path-scoped entries only within the path prefix',
        'matches path prefixes case-insensitively',
      ],
    },
  },
  {
    reason:
      "Upstream's GitHub workflows are removed (github.mjs): these tests read the autofix and PR review workflows.",
    tests: {
      'packages/cli/src/commands/review/lib/review-footer.test.ts': [
        'agrees with the autofix census filter, which is a second spelling of the same shape',
      ],
      'packages/cli/src/commands/review/lib/deadline.test.ts': [
        'the workflow exports the exact env names the gate reads',
      ],
    },
  },
  {
    reason:
      "The Web Shell sidebar shows the MariaDB Shell Agent icon in both themes (artwork.mjs): these tests pin upstream's dark and light Qwen marks.",
    tests: {
      'packages/web-shell/client/components/sidebar/WebShellSidebar.brand.test.tsx':
        [
          'uses the compact dark-theme artwork with theme-aware color',
          'keeps the original blue mark in the light theme',
          'falls back after a logo decode failure in $theme',
        ],
    },
  },
  {
    reason:
      'The daemon reports the Qwen subscription as disabled (alibaba.mjs): its hosts (qwen.ai) do not resolve here.',
    tests: {
      'packages/serve/src/routes/subscription-auth.test.ts': [
        'reports account login independently of the subscription capability',
        'enables login when DEV=%s',
        'enables login without OAuth environment configuration',
        'returns production links for %s and never exposes the device secret',
      ],
    },
  },
  {
    reason:
      'No Qwen subscription sign-in (alibaba.mjs, patch 0016): the extension opens the setup wizard without asking the daemon for the subscription, and never shows the subscription panel.',
    tests: {
      'packages/vscode-ide-companion/src/webview/EmbeddedApp.test.tsx': [
        'shows selected Qwen in the sidebar with VS Code theme tokens and host-owned activation',
        'opens the native provider picker from %s even when subscription OAuth is enabled',
        'waits for capability before opening auth and never falls back to a preview',
        'shows the existing error on capability failure and allows another attempt',
      ],
    },
  },
];

export function apply() {
  for (const { tests } of SKIPPED) {
    for (const [file, titles] of Object.entries(tests)) {
      skipTests('skipped tests', file, titles);
    }
  }
}
