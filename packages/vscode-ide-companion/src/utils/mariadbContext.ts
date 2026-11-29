/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import * as vscode from 'vscode';

/** The MSM diagram the MariaDB extension shows in its editor group. */
export interface MariaDbDiagram {
  project: string;
  schema: string;
  diagram: string;
  /** kind: the object type (`table`, `view`, `rest`, …) or `layer`. */
  selection: Array<{ kind: string; name: string }>;
}

interface MsmApi {
  getContext(): unknown;
  onDidChangeContext: vscode.Event<void>;
}

const MARIADB_EXTENSION_ID = 'mariadb.mariadb-shell';
const ATTACH_RETRY_MS = 2000;

/**
 * The MariaDB extension's `msm` API (exports version 1), only once the
 * extension is active: it is never activated from here. Missing, older or
 * other-shaped exports read as no API.
 */
function getMsmApi(): MsmApi | undefined {
  const extension = vscode.extensions.getExtension(MARIADB_EXTENSION_ID);
  if (!extension?.isActive) return undefined;
  const msm = (extension.exports as { msm?: Partial<MsmApi> } | undefined)?.msm;
  return typeof msm?.getContext === 'function' &&
    typeof msm.onDidChangeContext === 'function'
    ? (msm as MsmApi)
    : undefined;
}

function readDiagram(api: MsmApi): MariaDbDiagram | undefined {
  let context: unknown;
  try {
    context = api.getContext();
  } catch {
    return undefined;
  }
  const c = context as Partial<
    MariaDbDiagram & { visible: unknown; selection: unknown }
  >;
  if (
    !c ||
    c.visible !== true ||
    typeof c.project !== 'string' ||
    typeof c.schema !== 'string' ||
    typeof c.diagram !== 'string'
  ) {
    return undefined;
  }
  const selection = Array.isArray(c.selection)
    ? c.selection.filter(
        (item): item is MariaDbDiagram['selection'][number] =>
          typeof item?.kind === 'string' && typeof item.name === 'string',
      )
    : [];
  return {
    project: c.project,
    schema: c.schema,
    diagram: c.diagram,
    selection: selection.map(({ kind, name }) => ({ kind, name })),
  };
}

/**
 * Calls `onChange` now and whenever the visible diagram changes (`visible`:
 * its tab is the one its group shows, also while the chat beside it is the
 * active editor).
 * The MariaDB extension activates on its own schedule (at startup finished,
 * often after this one), so until it is active the API is looked up again
 * every two seconds.
 */
export function watchMariaDbDiagram(
  onChange: (diagram: MariaDbDiagram | undefined) => void,
): vscode.Disposable {
  let subscription: vscode.Disposable | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  const attach = () => {
    const api = getMsmApi();
    if (!api) return false;
    clearInterval(timer);
    subscription = api.onDidChangeContext(() => onChange(readDiagram(api)));
    onChange(readDiagram(api));
    return true;
  };
  if (!attach()) {
    onChange(undefined);
    timer = setInterval(attach, ATTACH_RETRY_MS);
  }
  return {
    dispose: () => {
      clearInterval(timer);
      subscription?.dispose();
    },
  };
}
