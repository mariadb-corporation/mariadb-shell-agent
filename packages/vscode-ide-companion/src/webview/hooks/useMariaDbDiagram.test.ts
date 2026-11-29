/**
 * @license
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  addMariaDbDiagram,
  formatMariaDbDiagram,
} from './useMariaDbDiagram.js';

const DIAGRAM = {
  project: '/w/shop.msm.project',
  schema: 'shop',
  diagram: 'Orders',
  selection: [
    { kind: 'figure' as const, name: 'orders' },
    { kind: 'figure' as const, name: 'customers' },
    { kind: 'layer' as const, name: 'Sales' },
  ],
};

describe('formatMariaDbDiagram', () => {
  it('names the diagram, schema, project and selection', () => {
    expect(formatMariaDbDiagram(DIAGRAM)).toBe(
      '[MSM diagram "Orders" of schema shop in /w/shop.msm.project; selected figures: orders, customers; selected layers: Sales]',
    );
    expect(formatMariaDbDiagram({ ...DIAGRAM, selection: [] })).toBe(
      '[MSM diagram "Orders" of schema shop in /w/shop.msm.project]',
    );
  });
});

describe('addMariaDbDiagram', () => {
  it('puts the diagram line above the prompt and shifts its annotations', () => {
    const fileRef = {
      type: 'reference' as const,
      start: 0,
      end: 9,
      text: '@src/a.ts',
      reference: { id: 'file', kind: 'file' },
    };
    const line = formatMariaDbDiagram(DIAGRAM);
    const prepared = addMariaDbDiagram(
      { prompt: '@src/a.ts move it left', inputAnnotations: [fileRef] },
      DIAGRAM,
    );

    expect(prepared.prompt).toBe(`${line}\n@src/a.ts move it left`);
    const [diagramRef, shifted] = prepared.inputAnnotations ?? [];
    expect(diagramRef).toMatchObject({
      start: 0,
      end: line.length,
      text: line,
      reference: { kind: 'msm-diagram', label: 'Orders' },
    });
    expect(prepared.prompt.slice(diagramRef!.start, diagramRef!.end)).toBe(
      diagramRef!.text,
    );
    expect(prepared.prompt.slice(shifted!.start, shifted!.end)).toBe(
      '@src/a.ts',
    );
  });
});
