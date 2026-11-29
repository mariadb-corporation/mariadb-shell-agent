/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import * as vscode from 'vscode';

/** The MSM diagram the MariaDB extension shows in its editor group. */
export interface MariaDbDiagram {
  project: string;
  diagram: string;
  /** kind: the object type (`table`, `view`, `rest`, …) or `layer`. */
  selection: ReadonlyArray<{ kind: string; name: string }>;
}

/** `msm` of the MariaDB extension's exports, version 1. */
interface MsmApi {
  getContext(): (MariaDbDiagram & { visible: boolean }) | undefined;
  onDidChangeContext: vscode.Event<void>;
}

function getMsmApi(): MsmApi | undefined {
  const extension = vscode.extensions.getExtension('mariadb.mariadb-shell');
  if (!extension?.isActive) return undefined;
  const exports = extension.exports as
    | { version?: number; msm?: MsmApi }
    | undefined;
  return exports?.version === 1 ? exports.msm : undefined;
}

function readDiagram(api: MsmApi): MariaDbDiagram | undefined {
  const context = api.getContext();
  return context?.visible
    ? {
        project: context.project,
        diagram: context.diagram,
        selection: context.selection,
      }
    : undefined;
}

/**
 * Calls `onChange` now and whenever the visible diagram changes (`visible`:
 * its tab is the one its group shows, also while the chat beside it is the
 * active editor). The MariaDB extension is never activated from here, and it
 * activates on its own schedule (at startup finished, often after this one),
 * so until it is active its API is looked up again every two seconds.
 */
export function watchMariaDbDiagram(
  onChange: (diagram: MariaDbDiagram | undefined) => void,
): vscode.Disposable {
  let subscription: vscode.Disposable | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  let last: string | undefined;
  const report = (diagram: MariaDbDiagram | undefined) => {
    const key = JSON.stringify(diagram ?? null);
    if (key === last) return;
    last = key;
    onChange(diagram);
  };
  const attach = () => {
    // Another extension's exports must not fail the chat's bootstrap.
    try {
      const api = getMsmApi();
      if (!api) return false;
      const update = () => report(readDiagram(api));
      subscription = api.onDidChangeContext(update);
      update();
    } catch {
      subscription?.dispose();
      subscription = undefined;
      return false;
    }
    clearInterval(timer);
    return true;
  };
  if (!attach()) {
    report(undefined);
    timer = setInterval(attach, 2000);
  }
  return {
    dispose: () => {
      clearInterval(timer);
      subscription?.dispose();
    },
  };
}
