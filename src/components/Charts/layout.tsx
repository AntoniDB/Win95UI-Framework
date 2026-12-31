/** Texts, axes and legend. Colors and fonts go inline so that toSvg() copies them. */
import type { CSSProperties, ReactNode } from 'react';
import type { Win95Theme } from '../../theme';
import type { Measure } from '../../internal/measureText';
import { boxPath, markPath } from './shapes';
import type { Box } from './shapes';

export interface Kit {
  theme: Win95Theme;
  measure: Measure;
}

const LINE = 16;

/** For each <text>: the base CSS gives a size to all the elements, so they do not inherit it. */
export const textStyle = ({ typography }: Win95Theme, isTitle = false): CSSProperties => ({
  fontFamily: typography.fontFamily,
  fontSize: isTitle ? typography.fontSize.md : typography.fontSize.sm,
  fontWeight: isTitle ? typography.fontWeight.bold : typography.fontWeight.normal,
});

/** Cuts a text that does not fit. */
export function fitText(text: string, width: number, measure: Measure): string {
  if (measure(text) <= width) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (measure(`${text.slice(0, middle)}...`) <= width) lo = middle;
    else hi = middle - 1;
  }
  return lo ? `${text.slice(0, lo)}...` : '';
}

const widest = (labels: string[], measure: Measure) => labels.reduce((max, label) => Math.max(max, measure(label)), 0);

/* ---------- axes ---------- */

export interface Plot extends Box {
  labels: { left: number; bottom: number; isRotated: boolean };
  /** one label of each so many is drawn */
  every: { left: number; bottom: number };
}

/** What is left for the data once the labels of the axes have their room. */
export function layoutPlot(area: Box, { measure }: Kit, left: string[], bottom: string[], bands: 'left' | 'bottom' | null): Plot {
  const leftWidth = Math.min(widest(left, measure), area.width * 0.4);
  let x = area.x + leftWidth + 8;
  const right = area.x + area.width - 8;

  // names that do not fit side by side are turned, if that is enough to see them all
  const gaps = Math.max(1, bands === 'bottom' ? bottom.length : bottom.length - 1);
  const natural = widest(bottom, measure);
  const slot = (right - x) / gaps;
  const isRotated = bands === 'bottom' && slot >= LINE && natural + 6 > slot;
  const bottomWidth = isRotated ? Math.min(natural, 110, (area.height * 0.4) / 0.71) : Math.min(natural, bands ? Math.max(60, (right - x) / 3) : 140);
  if (isRotated) x = Math.max(x, area.x + bottomWidth * 0.71 - slot / 2);

  const y = area.y + 7;
  const height = Math.max(0, area.y + area.height - y - (isRotated ? bottomWidth * 0.71 + 14 : 20));
  return {
    x,
    y,
    width: Math.max(0, right - x),
    height,
    labels: { left: leftWidth, bottom: bottomWidth, isRotated },
    every: {
      left: bands === 'left' ? Math.max(1, Math.ceil((LINE - 2) / (height / Math.max(1, left.length)))) : 1,
      bottom: isRotated ? 1 : Math.max(1, Math.ceil((bottomWidth + 7) / slot)),
    },
  };
}

export interface AxisLabel {
  at: number;
  text: string;
}

export function Axes({
  plot,
  kit,
  left,
  bottom,
  grid,
  zero,
}: {
  plot: Plot;
  kit: Kit;
  left: AxisLabel[];
  bottom: AxisLabel[];
  grid: ('left' | 'bottom')[];
  /** line where the values start, drawn over the grid */
  zero?: { x: number } | { y: number };
}) {
  const { colors } = kit.theme;
  const style = textStyle(kit.theme);
  const { x, y, width, height } = plot;
  const px = (v: number) => Math.round(v) + 0.5;
  const across = (at: number) => `M${px(x)} ${px(at)}H${px(x + width)}`;
  const down = (at: number) => `M${px(at)} ${px(y)}V${px(y + height)}`;
  const end = x + width + 8;
  return (
    <>
      <path
        d={(grid.includes('left') ? left.map((l) => across(l.at)).join('') : '') + (grid.includes('bottom') ? bottom.map((l) => down(l.at)).join('') : '')}
        stroke={colors.buttonFace}
        fill="none"
      />
      <path d={down(x) + across(y + height)} stroke={colors.gray} fill="none" />
      {zero && <path d={'x' in zero ? down(zero.x) : across(zero.y)} stroke={colors.gray} fill="none" />}
      <g fill={colors.black} textAnchor="end">
        {left.map((l, i) =>
          i % plot.every.left ? null : (
            <text key={i} style={style} x={x - 6} y={l.at + 4}>{fitText(l.text, plot.labels.left, kit.measure)}</text>
          )
        )}
      </g>
      <g fill={colors.black} textAnchor={plot.labels.isRotated ? 'end' : 'middle'}>
        {bottom.map((l, i) => {
          if (i % plot.every.bottom) return null;
          const text = fitText(l.text, plot.labels.bottom, kit.measure);
          if (plot.labels.isRotated) {
            const [tx, ty] = [l.at + 4, y + height + 12];
            return <text key={i} style={style} x={tx} y={ty} transform={`rotate(-45 ${tx} ${ty})`}>{text}</text>;
          }
          return <text key={i} style={style} x={Math.max(kit.measure(text) / 2 + 2, Math.min(l.at, end - kit.measure(text) / 2))} y={y + height + 15}>{text}</text>;
        })}
      </g>
    </>
  );
}

/* ---------- legend ---------- */

export interface LegendItem {
  label: string;
  color: string;
  /** shape of its mark; without it, a box */
  mark?: number;
  /** the mark goes on a line */
  isLine?: boolean;
}

const KEY = 16;

/** Splits an area between the chart and its legend. */
export function layoutLegend(items: LegendItem[], side: 'right' | 'bottom', area: Box, { theme, measure }: Kit): { rest: Box; legend: ReactNode } {
  const longest = Math.min(140, area.width * 0.4);
  const texts = items.map((item) => fitText(item.label, longest, measure));
  const places: { x: number; y: number }[] = [];
  let rest: Box;
  let extra = 0;

  if (side === 'right' && area.width >= 300 && items.length * LINE <= area.height) {
    const width = KEY + widest(texts, measure);
    const top = area.y + (area.height - items.length * LINE) / 2;
    items.forEach((_, i) => places.push({ x: area.x + area.width - width, y: top + i * LINE }));
    rest = { ...area, width: area.width - width - 12 };
  } else {
    const rows: { items: number[]; width: number }[] = [];
    texts.forEach((text, i) => {
      const width = KEY + measure(text) + 12;
      const row = rows[rows.length - 1];
      if (row && row.width + width <= area.width) {
        row.items.push(i);
        row.width += width;
      } else rows.push({ items: [i], width });
    });
    // the data comes first: with too many series, the legend is cut
    const shown = rows.slice(0, Math.max(1, Math.floor((area.height * 0.35) / LINE)));
    extra = items.length - shown.reduce((sum, row) => sum + row.items.length, 0);
    const top = area.y + area.height - shown.length * LINE;
    shown.forEach((row, r) => {
      let x = area.x + (area.width - row.width + 12) / 2;
      for (const i of row.items) {
        places[i] = { x, y: top + r * LINE };
        x += KEY + measure(texts[i]) + 12;
      }
    });
    rest = { ...area, height: area.height - shown.length * LINE - 6 };
  }

  const style = textStyle(theme);
  const legend = (
    <g fill={theme.colors.black}>
      {places.map(({ x, y }, i) => {
        const { color, mark, isLine } = items[i];
        return (
          <g key={i}>
            {isLine && <path d={`M${x - 2} ${y + 8}h14`} stroke={color} strokeWidth={2} />}
            <path d={mark === undefined ? boxPath({ x, y: y + 3, width: 10, height: 10 }) : markPath(mark, x + 5, y + 8, 4)} fill={color} />
            <text style={style} x={x + KEY} y={y + 12}>{texts[i]}</text>
          </g>
        );
      })}
      {extra > 0 && <text style={style} x={area.x + area.width} y={area.y + area.height - 4} textAnchor="end">{`+${extra}`}</text>}
    </g>
  );
  return { rest, legend };
}
