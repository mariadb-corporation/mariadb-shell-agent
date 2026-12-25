/**
 * @license
 * Copyright 2026 Qwen Team
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { serveCommandMetadata } from '@qwen-code/serve/support/commands/serve-command-metadata.js';

export const commandMetadata = {
  mcp: {
    command: 'mcp',
    describe: 'Manage MCP servers',
  },
  memory: {
    command: 'memory',
    describe: 'Preview and import external memories',
  },
  extensions: {
    command: 'extensions <command>',
    describe: 'Manage MariaDB Shell Agent extensions.',
  },
  auth: {
    command: 'auth',
    describe: 'Configure authentication (removed)',
  },
  hooks: {
    command: 'hooks <command>',
    aliases: ['hook'],
    describe: 'List, diagnose, disable, enable and remove hooks.',
  },
  channel: serveCommandMetadata.channel,
  board: {
    command: 'board',
    describe: 'Share work with other agents through a board',
  },
  serve: serveCommandMetadata.serve,
  daemon: serveCommandMetadata.daemon,
  attach: serveCommandMetadata.attach,
  sessions: {
    command: 'sessions',
    describe: 'Manage MariaDB Shell Agent sessions',
  },
  agents: {
    command: 'agents',
    describe: 'Session agents: join a coordinator as a runtime',
  },
  batch: {
    command: 'batch',
    describe: 'Run many independent requests through the DashScope Batch API',
  },
  update: {
    command: 'update',
    describe: 'Check for MariaDB Shell Agent updates and install if available',
  },
  sandbox: {
    command: 'sandbox [cmd...]',
    describe:
      'Inspect tool confinement, verify it, or run one confined command',
  },
  worker: {
    command: 'worker <command>',
    describe: 'Connect this machine as a Personal NAT Worker',
  },
} as const;
