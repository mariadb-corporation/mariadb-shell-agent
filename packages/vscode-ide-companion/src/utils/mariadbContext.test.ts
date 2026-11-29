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

function mariaDbExtension(context: unknown, isActive = true) {
  const listeners: Array<() => void> = [];
  const dispose = vi.fn();
  const api = {
    getContext: vi.fn(() => context),
    onDidChangeContext: vi.fn((listener: () => void) => {
      listeners.push(listener);
      return { dispose };
    }),
  };
  const extension = { isActive, exports: { version: 1, msm: api } };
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

  it('reports the visible diagram now and on every change', () => {
    const mariadb = mariaDbExtension(ORDERS);
    const onChange = vi.fn();
    const watcher = watchMariaDbDiagram(onChange);

    const { active: _active, visible: _visible, ...diagram } = ORDERS;
    expect(onChange).toHaveBeenLastCalledWith(diagram);
    mariadb.api.getContext.mockReturnValue({ ...ORDERS, visible: false });
    mariadb.fire();
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    watcher.dispose();
    expect(mariadb.dispose).toHaveBeenCalled();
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
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ diagram: 'Orders' }),
    );
    vi.advanceTimersByTime(10_000);
    expect(mariadb.api.onDidChangeContext).toHaveBeenCalledTimes(1);
  });

  it('treats a missing extension, older exports and bad data as no diagram', () => {
    const onChange = vi.fn();
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);

    vscodeMock.extensions.getExtension.mockReturnValue({
      isActive: true,
      exports: undefined,
    });
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);

    const mariadb = mariaDbExtension({ ...ORDERS, diagram: 7 });
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);

    mariadb.api.getContext.mockImplementation(() => {
      throw new Error('boom');
    });
    watchMariaDbDiagram(onChange).dispose();
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('drops malformed selection entries', () => {
    mariaDbExtension({
      ...ORDERS,
      selection: [{ kind: 7, name: 'x' }, null, ORDERS.selection[0]],
    });
    const onChange = vi.fn();
    watchMariaDbDiagram(onChange);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selection: [ORDERS.selection[0]] }),
    );
  });
});
