/**
 * @license
 * Copyright 2026 Qwen Team
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

// Kept apart from the commands so that the CLI can register them without
// loading them.
export const serveCommandMetadata = {
  channel: {
    command: 'channel',
    describe: 'Manage messaging channels (Telegram, Discord, etc.)',
  },
  serve: {
    command: 'serve',
    describe:
      'Run MariaDB Shell Agent as a local HTTP daemon (Stage 1 experimental: --http-bridge)',
  },
  daemon: {
    command: 'daemon',
    describe: 'Inspect and control local mariadb-shell-agent serve daemons',
  },
  attach: {
    command: 'attach',
    describe: 'Attach a terminal to a running daemon session',
  },
} as const;
