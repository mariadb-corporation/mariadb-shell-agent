/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Channels we do not ship. The QQ Bot channel depends on @tencent-connect/qqbot-connector, which
 * declares itself UNLICENSED and ships neither a license file nor a repository, so it cannot go
 * into a product we distribute under Apache-2.0. The CLI stops bundling it: the channel leaves the
 * built-in registry (in packages/serve) and the dependencies of packages/cli and packages/serve
 * (package.json and the lockfile importers, so `pnpm install --frozen-lockfile` still matches),
 * and its user guide goes. The workspace package
 * packages/channels/qqbot itself stays, untouched and unbundled, so upstream's workspace lists and
 * tests keep working.
 */
import { patch, patchJson, remove, skipTests } from './lib.mjs';

const RULE = 'channels';
const QQBOT = '@qwen-code/channel-qqbot';

export function apply() {
  patch(
    RULE,
    'packages/serve/src/support/commands/channel/channel-registry.ts',
    /^\s*\{ name: 'qqbot', promise: import\('@qwen-code\/channel-qqbot'\) \},\n/m,
    '',
    (s) => !s.includes(QQBOT),
  );
  for (const file of [
    'packages/cli/package.json',
    'packages/serve/package.json',
  ])
    patchJson(RULE, file, (pkg) => {
      delete pkg.dependencies[QQBOT];
    });
  patch(
    RULE,
    'pnpm-lock.yaml',
    /^      '@qwen-code\/channel-qqbot':\n        specifier: workspace:\*\n        version: link:\.\.\/channels\/qqbot\n/gm,
    '',
    (s) => !s.includes(`'${QQBOT}':`),
  );

  // The registry tests enumerate the built-in channel types.
  for (const file of [
    'packages/serve/src/support/commands/channel/channel-registry.test.ts',
    'packages/serve/src/support/commands/channel/channel-registry-builtins.test.ts',
  ])
    patch(RULE, file, /^      'qq',\n/gm, '', (s) => !s.includes("'qq',"));

  // The managed (daemon-run) channel path imports the QQ adapter directly.
  const managed = 'packages/serve/src/support/commands/channel/managed.ts';
  patch(
    RULE,
    managed,
    /^import \{\n  ManagedQqAdapter,\n  createManagedQqDeps,\n  qqSettings,\n\} from '@qwen-code\/channel-qqbot';\n/m,
    '',
    (s) => !s.includes(QQBOT),
  );
  patch(
    RULE,
    managed,
    /^const managedQqSpec: ManagedChannelCommandSpec = \{\n[\s\S]*?\n\};\n\n/m,
    '',
    (s) => !s.includes('const managedQqSpec'),
  );
  patch(
    RULE,
    managed,
    /^  managedQqSpec,\n/m,
    '',
    (s) => !s.includes('managedQqSpec'),
  );
  patch(
    RULE,
    'packages/serve/src/support/commands/channel/managed.test.ts',
    'feishu, weixin, qq, gitlab',
    'feishu, weixin, gitlab',
    (s) => s.includes('feishu, weixin, gitlab'),
  );
  skipTests(
    RULE,
    'packages/serve/src/support/commands/channel/managed.test.ts',
    [
      'dispatches qq channels with pre-resolved settings passed once to deps and adapter',
    ],
  );

  remove(RULE, 'docs/users/features/channels/qqbot.md');
  patch(
    RULE,
    'docs/users/features/channels/_meta.ts',
    /^  qqbot: 'QQ Bot',\n/m,
    '',
    (s) => !s.includes('qqbot'),
  );
  patch(
    RULE,
    'docs/users/features/channels/overview.md',
    /\[QQ Bot\]\(\.\/qqbot\), /,
    '',
    (s) => !s.includes('(./qqbot)'),
  );
  patch(
    RULE,
    'docs/users/features/channels/overview.md',
    / See \[QQ Bot\]\(\.\/qqbot#images-videos-and-files\) for details\./,
    '',
    (s) => !s.includes('(./qqbot#'),
  );
}
