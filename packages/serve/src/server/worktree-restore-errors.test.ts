/**
 * @license
 * Copyright 2026 Qwen Team
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  formatSafeWorktreePath,
  WorktreeCheckoutMissingError,
  WorktreeRestoreIntegrityError,
  WorktreeSidecarForeignWorkspaceError,
  WorktreeSidecarMissingError,
} from './worktree-restore-errors.js';

describe('worktree restore integrity errors', () => {
  it('returns workspace-relative paths only when contained in a root', () => {
    expect(
      formatSafeWorktreePath('/work/repo/.mariadb-shell-agent/worktrees/task', [
        '/work/repo/',
        '/work/repo/.mariadb-shell-agent',
      ]),
    ).toBe('worktrees/task');
    expect(
      formatSafeWorktreePath(
        'C:\\repo\\.mariadb-shell-agent\\worktrees\\task',
        ['C:\\repo'],
      ),
    ).toBe('.mariadb-shell-agent/worktrees/task');
    expect(formatSafeWorktreePath('/etc/passwd', ['/work/repo'])).toBe(
      undefined,
    );
    expect(formatSafeWorktreePath('/work/repo/../secret', ['/work/repo'])).toBe(
      undefined,
    );
    expect(formatSafeWorktreePath('/work/repo', ['/work/repo'])).toBe(
      undefined,
    );
  });

  it('keeps absolute paths off the error and exposes session, code, and safe path', () => {
    const checkout = new WorktreeCheckoutMissingError(
      'session-1',
      '.mariadb-shell-agent/worktrees/task',
    );
    expect(checkout).toBeInstanceOf(WorktreeRestoreIntegrityError);
    expect(checkout.code).toBe('worktree_checkout_missing');
    expect(checkout.sessionId).toBe('session-1');
    expect(checkout.path).toBe('.mariadb-shell-agent/worktrees/task');
    expect(checkout.message).toContain('session-1');
    expect(checkout.message).toContain('.mariadb-shell-agent/worktrees/task');
    expect(checkout.message).toContain('Archive or delete the session');
    expect(checkout.message).not.toContain('/work/repo');

    const sidecarMissing = new WorktreeSidecarMissingError('session-2');
    expect(sidecarMissing.code).toBe('worktree_sidecar_missing');
    expect(sidecarMissing.path).toBeUndefined();
    expect(sidecarMissing.message).not.toContain('(');

    const foreign = new WorktreeSidecarForeignWorkspaceError('session-3');
    expect(foreign.code).toBe('worktree_sidecar_foreign_workspace');
    expect(foreign.message).toContain('another workspace');
  });
});
