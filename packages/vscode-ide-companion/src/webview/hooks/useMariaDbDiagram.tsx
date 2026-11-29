/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Workflow } from 'lucide-react';
import type {
  WebShellPreparedSubmit,
  WebShellSubmitSnapshot,
} from '@qwen-code/web-shell';
import type { MariaDbDiagram } from '../../utils/mariadbContext.js';
import type { ChromeStrings } from '../strings.js';

type PrepareSubmit = (
  submission: WebShellSubmitSnapshot,
) => Promise<void | WebShellPreparedSubmit>;

/** `[MSM diagram "Orders" of schema shop in /p/shop.msm.project; …]` */
export function formatMariaDbDiagram(diagram: MariaDbDiagram): string {
  const names = (kind: 'figure' | 'layer') =>
    diagram.selection
      .filter((item) => item.kind === kind)
      .map((item) => item.name)
      .join(', ');
  const figures = names('figure');
  const layers = names('layer');
  return `[MSM diagram ${JSON.stringify(diagram.diagram)} of schema ${diagram.schema} in ${diagram.project}${figures ? `; selected figures: ${figures}` : ''}${layers ? `; selected layers: ${layers}` : ''}]`;
}

/** Puts the diagram line, as a reference annotation, above the prompt. */
export function addMariaDbDiagram(
  prepared: WebShellPreparedSubmit,
  diagram: MariaDbDiagram,
): WebShellPreparedSubmit {
  const line = formatMariaDbDiagram(diagram);
  const offset = line.length + 1;
  return {
    prompt: `${line}\n${prepared.prompt}`,
    inputAnnotations: [
      {
        type: 'reference',
        start: 0,
        end: line.length,
        text: line,
        reference: {
          id: `mariadb-msm-diagram:${diagram.project}:${diagram.diagram}`,
          kind: 'msm-diagram',
          label: diagram.diagram,
          value: diagram.project,
          metadata: diagram,
          serialized: line,
        },
      },
      ...(prepared.inputAnnotations ?? []).map((annotation) => ({
        ...annotation,
        start: annotation.start + offset,
        end: annotation.end + offset,
      })),
    ],
  };
}

/**
 * The MSM diagram in the MariaDB extension's active tab (host message
 * `mariadbDiagram`): a toolbar chip that includes or excludes it, and a
 * `prepareSubmit` wrapper that adds it to each prompt while included.
 */
export function useMariaDbDiagram(t: ChromeStrings) {
  const [diagram, setDiagram] = useState<MariaDbDiagram>();
  const [included, setIncluded] = useState(true);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = event.data as { type?: unknown; data?: unknown } | null;
      if (message?.type === 'mariadbDiagram') {
        setDiagram((message.data as MariaDbDiagram | null) ?? undefined);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const withDiagram =
    (prepare: PrepareSubmit): PrepareSubmit =>
    async (submission) => {
      const prepared = await prepare(submission);
      if (!diagram || !included || submission.source === 'mcp-app') {
        return prepared;
      }
      return addMariaDbDiagram(prepared ?? submission, diagram);
    };

  const chip = diagram ? (
    <button
      type="button"
      className="qwen-vscode-toolbar-button qwen-vscode-active-file"
      title={`${included ? t('context.included') : t('context.excluded')}: ${diagram.diagram} (${diagram.project})`}
      aria-label={
        included ? 'Exclude diagram context' : 'Include diagram context'
      }
      onClick={() => setIncluded((current) => !current)}
      style={{
        display: 'inline-flex',
        minWidth: 28,
        maxWidth: 'min(150px, 38vw)',
        height: 28,
        alignItems: 'center',
        gap: 4,
        overflow: 'hidden',
        padding: '0 7px',
        border: 0,
        borderRadius: 6,
        color: 'var(--agent-gray-500)',
        background: 'transparent',
        opacity: included ? 1 : 0.5,
        cursor: 'pointer',
      }}
    >
      <Workflow
        size={15}
        strokeWidth={1.75}
        aria-hidden="true"
        style={{ flex: '0 0 auto' }}
      />
      <span className="qwen-vscode-active-file-label">
        {diagram.selection.length > 0
          ? `${diagram.selection.length} selected`
          : diagram.diagram}
      </span>
    </button>
  ) : null;

  return { withDiagram, chip };
}
