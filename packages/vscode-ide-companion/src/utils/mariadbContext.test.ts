/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const vscodeMock = vi.hoisted(() => ({
  extensions: { getExtension: vi.fn() },
}));

vi.mock('vscode', () => vscodeMock);

import { watchMariaDbDiagram } from './mariadbContext.js';

const ORDERS = {
  project: '/w/shop.msm.project',
  schema: 'shop',
  diagram: 'Orders',
  active: false,
  visible: true,
  selection: [
    { kind: 'table', name: 'orders' },
    { kind: 'layer', name: 'Sales' },
  ],
};

const DIAGRAM = {
  project: ORDERS.project,
  diagram: ORDERS.diagram,
  selection: ORDERS.selection,
};

function mariaDbExtension(context: unknown, isActive = true, version = 1) {
  const listeners: Array<() => void> = [];
  const dispose = vi.fn();
  const api = {
    getContext: vi.fn(() => context),
    onDidChangeContext: vi.fn((listener: () => void) => {
      listeners.push(listener);
      return { dispose };
    }),
  };
  const extension = { isActive, exports: { version, msm: api } };
  vscodeMock.extensions.getExtension.mockImplementation((id: string) =>
    id === 'mariadb.mariadb-shell' ? extension : undefined,
  );
  return {
    extension,
    api,
    dispose,
    fire: () => listeners.forEach((listener) => listener()),
  };
}

describe('watchMariaDbDiagram', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vscodeMock.extensions.getExtension.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('reports the visible diagram now and when it changes', () => {
    const mariadb = mariaDbExtension(ORDERS);
    const onChange = vi.fn();
    const watcher = watchMariaDbDiagram(onChange);

    expect(onChange).toHaveBeenLastCalledWith(DIAGRAM);
    mariadb.api.getContext.mockReturnValue({ ...ORDERS, visible: false });
    mariadb.fire();
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    watcher.dispose();
    expect(mariadb.dispose).toHaveBeenCalled();
  });

  it('skips changes that leave the reported diagram as it was', () => {
    const mariadb = mariaDbExtension(ORDERS);
    const onChange = vi.fn();
    watchMariaDbDiagram(onChange);

    mariadb.api.getContext.mockReturnValue({ ...ORDERS, active: true });
    mariadb.fire();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('waits for the extension to activate without activating it', () => {
    const mariadb = mariaDbExtension(ORDERS, false);
    const onChange = vi.fn();
    watchMariaDbDiagram(onChange);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(mariadb.api.onDidChangeContext).not.toHaveBeenCalled();

    mariadb.extension.isActive = true;
    vi.advanceTimersByTime(2000);
    expect(mariadb.api.onDidChangeContext).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(DIAGRAM);
    vi.advanceTimersByTime(10_000);
    expect(mariadb.api.onDidChangeContext).toHaveBeenCalledTimes(1);
  });

  it('reports no diagram without the extension or its version 1 exports', () => {
    const onChange = vi.fn();
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);

    const mariadb = mariaDbExtension(ORDERS, true, 2);
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(mariadb.api.getContext).not.toHaveBeenCalled();
  });
});
