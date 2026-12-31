/** Automatic positions for the tables of a diagram. */
import { defaultTheme } from '../../theme/theme';
import type { Win95Theme } from '../../theme';
import type { DiagramEdge, DiagramNode } from './DiagramCanvas.types';
import { nodeSize } from './geometry';
import { createMeasure } from '../../internal/measureText';

/** room for the lines, their signs and a label */
const GAP_X = 90;
const GAP_Y = 36;
const BLOCK_GAP = 70;
const ORIGIN = 24;
/** width / height the result aims for */
const ASPECT = 1.6;
const SWEEPS = 8;

export interface LayoutDiagramOptions {
  /** theme of the diagram, if it is not the default one: its font decides the size of the tables */
  theme?: Win95Theme;
}

interface Box {
  index: number;
  width: number;
  height: number;
  x: number;
  y: number;
}

interface Block {
  boxes: Box[];
  width: number;
  height: number;
}

/**
 * Copies of the nodes, placed so that they do not overlap: referenced tables on
 * the left, the ones that reference them on the right, and tables without
 * relationships apart. The same input always gives the same result.
 */
export function layoutDiagram(
  nodes: DiagramNode[],
  edges: DiagramEdge[],
  { theme = defaultTheme }: LayoutDiagramOptions = {}
): DiagramNode[] {
  const measure = createMeasure(theme.typography);
  const boxes: Box[] = nodes.map((node, index) => ({ index, x: 0, y: 0, ...nodeSize(node, measure) }));
  const targets = references(nodes, edges);

  const alone: Box[] = [];
  const blocks: Block[] = [];
  for (const group of connected(targets)) {
    if (group.length === 1) alone.push(boxes[group[0]]);
    else blocks.push(placeColumns(layers(group, targets), boxes));
  }
  if (alone.length) blocks.push(placeColumns([alone.map((b) => b.index)], boxes));
  packBlocks(blocks);

  return nodes.map((node, i) => ({ ...node, x: Math.round(boxes[i].x), y: Math.round(boxes[i].y) }));
}

/** For each node, the other nodes it references, without repeating them. */
function references(nodes: DiagramNode[], edges: DiagramEdge[]): number[][] {
  const indexOf = new Map(nodes.map((node, i) => [node.id, i]));
  const targets = nodes.map(() => new Set<number>());
  for (const edge of edges) {
    const from = indexOf.get(edge.from);
    const to = indexOf.get(edge.to);
    if (from !== undefined && to !== undefined && from !== to) targets[from].add(to);
  }
  return targets.map((set) => [...set]);
}

/** Opposite direction: for each node, the ones that reference it. */
function reversed(targets: number[][]): number[][] {
  const sources: number[][] = targets.map(() => []);
  targets.forEach((list, from) => list.forEach((to) => sources[to].push(from)));
  return sources;
}

/** Groups of nodes related to each other, directly or not. */
function connected(targets: number[][]): number[][] {
  const sources = reversed(targets);
  const seen = targets.map(() => false);
  const groups: number[][] = [];
  targets.forEach((_, first) => {
    if (seen[first]) return;
    seen[first] = true;
    const group = [first];
    for (let i = 0; i < group.length; i++) {
      for (const next of [...targets[group[i]], ...sources[group[i]]]) {
        if (!seen[next]) {
          seen[next] = true;
          group.push(next);
        }
      }
    }
    groups.push(group);
  });
  return groups;
}

/** Splits a group in layers, every node to the right of the ones it references, and orders each layer. */
function layers(group: number[], targets: number[][]): number[][] {
  // depth first: `finished` lists every node after the ones it references. A reference to a node
  // still being visited closes a cycle, and is left out.
  const state = new Map<number, 'visiting' | 'done'>();
  const finished: number[] = [];
  const kept: number[][] = targets.map(() => []);
  for (const first of group) {
    if (state.has(first)) continue;
    state.set(first, 'visiting');
    const stack = [{ node: first, next: 0 }];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const target = targets[top.node][top.next++];
      if (target === undefined) {
        state.set(top.node, 'done');
        finished.push(top.node);
        stack.pop();
      } else if (state.get(target) !== 'visiting') {
        kept[top.node].push(target);
        if (!state.has(target)) {
          state.set(target, 'visiting');
          stack.push({ node: target, next: 0 });
        }
      }
    }
  }

  const rank = new Map<number, number>();
  for (const node of finished) rank.set(node, Math.max(-1, ...kept[node].map((t) => rank.get(t)!)) + 1);
  // then as close as possible to the ones that reference it: shorter lines
  const sources = reversed(kept);
  for (const node of [...finished].reverse()) {
    if (sources[node].length) rank.set(node, Math.min(...sources[node].map((s) => rank.get(s)!)) - 1);
  }

  const byRank: number[][] = [];
  for (const node of group) (byRank[rank.get(node)!] ??= []).push(node);
  const result = byRank.filter((layer) => layer?.length);

  // each node at the average height of its neighbours, back and forth: fewer crossings
  const neighbours = new Map(group.map((node) => [node, [...kept[node], ...sources[node]]]));
  const height = new Map<number, number>();
  const settle = (layer: number[]) => layer.forEach((node, i) => height.set(node, i - (layer.length - 1) / 2));
  result.forEach(settle);
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    const order = sweep % 2 ? [...result].reverse() : result;
    for (const layer of order) {
      const wanted = new Map(
        layer.map((node) => {
          const list = neighbours.get(node)!;
          return [node, list.reduce((sum, n) => sum + height.get(n)!, 0) / list.length];
        })
      );
      layer.sort((a, b) => wanted.get(a)! - wanted.get(b)!);
      settle(layer);
    }
  }
  return result;
}

/** Places the layers from left to right; the ones that are too tall take several columns. */
function placeColumns(layerList: number[][], boxes: Box[]): Block {
  const all = layerList.flat().map((i) => boxes[i]);
  const area = all.reduce((sum, b) => sum + (b.width + GAP_X) * (b.height + GAP_Y), 0);
  const limit = Math.max(Math.sqrt(area / ASPECT), ...all.map((b) => b.height));

  const columns: Box[][] = [];
  for (const layer of layerList) {
    let used = Infinity;
    for (const index of layer) {
      const box = boxes[index];
      if (used + box.height > limit) {
        columns.push([]);
        used = 0;
      }
      columns[columns.length - 1].push(box);
      used += box.height + GAP_Y;
    }
  }

  const heights = columns.map((col) => col.reduce((sum, b) => sum + b.height + GAP_Y, -GAP_Y));
  const height = Math.max(...heights);
  let x = 0;
  columns.forEach((col, i) => {
    let y = layerList.length > 1 ? (height - heights[i]) / 2 : 0;
    for (const box of col) {
      box.x = x;
      box.y = y;
      y += box.height + GAP_Y;
    }
    x += Math.max(...col.map((b) => b.width)) + GAP_X;
  });
  return { boxes: all, width: x - GAP_X, height };
}

/** Puts the groups in rows, the tallest first, and moves their boxes to the final position. */
function packBlocks(blocks: Block[]): void {
  const area = blocks.reduce((sum, b) => sum + (b.width + BLOCK_GAP) * (b.height + BLOCK_GAP), 0);
  const limit = Math.max(Math.sqrt(area * ASPECT), ...blocks.map((b) => b.width));
  let [x, y, rowHeight] = [0, 0, 0];
  for (const block of [...blocks].sort((a, b) => b.height - a.height)) {
    if (x > 0 && x + block.width > limit) {
      x = 0;
      y += rowHeight + BLOCK_GAP;
      rowHeight = 0;
    }
    for (const box of block.boxes) {
      box.x += x + ORIGIN;
      box.y += y + ORIGIN;
    }
    x += block.width + BLOCK_GAP;
    rowHeight = Math.max(rowHeight, block.height);
  }
}
