import { forwardRef, useMemo } from 'react';
import type { ForwardedRef, ReactElement, Ref } from 'react';
import type { ChartHandle, ChartPoint, ScatterChartProps } from './Charts.types';
import { ChartFrame, LABELS } from './ChartFrame';
import type { Drawing } from './ChartFrame';
import { Axes, layoutPlot } from './layout';
import type { Kit } from './layout';
import { extent, nearest, numberTicks, timeTicks, withZero } from './scale';
import { chartColors, markPath } from './shapes';
import type { Box } from './shapes';
import { axisFormat, field, formatNumber, formatPlain, formatTime, toNumber, toTime } from './values';

/** px around a mark that count as pointing at it */
const REACH = 14;

function ScatterChartInner<Row extends object>(
  {
    data,
    x: xKey,
    series,
    xType,
    formatX,
    formatValue,
    colors = chartColors,
    legend = series.length > 1,
    labels,
    onPointClick,
    ...rest
  }: ScatterChartProps<Row>,
  ref: ForwardedRef<ChartHandle>
) {
  const names = useMemo(
    () => series.map((s, i) => ({ label: s.label ?? s.key, color: s.color ?? colors[i % colors.length], mark: i })),
    [series, colors]
  );

  const draw = useMemo(() => {
    const raw = data.map((row) => field(row, xKey));
    const isDate = xType ? xType === 'date' : raw.some((v) => v instanceof Date);
    const xs = raw.map(isDate ? toTime : toNumber);
    // the points of each series, from left to right
    const points = series.map((s) =>
      data
        .flatMap((row, index) => {
          const y = toNumber(field(row, s.key));
          const x = xs[index];
          return x === null || y === null ? [] : [{ x, y, index }];
        })
        .sort((a, b) => a.x - b.x)
    );
    const all = points.flat();
    if (!all.length) return null;
    const [x0, x1] = extent(all.map((p) => p.x))!;
    const [y0, y1] = withZero(extent(all.map((p) => p.y))!);
    const nameOf = (x: number): string => (formatX ? formatX(isDate ? new Date(x) : x) : isDate ? formatTime(x) : formatPlain(x));

    return (area: Box, kit: Kit): Drawing<ChartPoint<Row>> => {
      const yTicks = numberTicks(y0, y1, area.height / 45, all.every((p) => Number.isInteger(p.y)));
      const yTexts = yTicks.at.map(formatValue ? (v) => formatValue(v) : axisFormat(yTicks.at));
      // dates start and end with the data: a round year can be far from it
      let [left, right] = [x0, x1];
      let xAt: number[];
      let xTexts: string[];
      if (isDate) {
        const time = timeTicks(x0, x1, Math.max(3, area.width / 85));
        xAt = time.at.length ? time.at : [x0];
        xTexts = xAt.map((t) => (formatX ? formatX(new Date(t)) : time.at.length ? time.format(t) : formatTime(t)));
      } else {
        const ticks = numberTicks(...withZero([x0, x1]), Math.max(3, area.width / 80), all.every((p) => Number.isInteger(p.x)));
        [left, right, xAt] = [ticks.lo, ticks.hi, ticks.at];
        xTexts = xAt.map(formatX ? (v) => formatX(v) : axisFormat(xAt, formatPlain));
      }
      const plot = layoutPlot(area, kit, yTexts, xTexts, null);
      const inset = isDate ? 6 : 0;
      const xOf = (v: number) => (right > left ? plot.x + inset + ((v - left) / (right - left)) * (plot.width - inset * 2) : plot.x + plot.width / 2);
      const yOf = (v: number) => plot.y + ((yTicks.hi - v) / (yTicks.hi - yTicks.lo)) * plot.height;
      // with many, smaller ones hide less
      const radius = all.length > 2000 ? 2 : all.length > 300 ? 3 : 4;
      const { colors: theme } = kit.theme;

      return {
        series: series.length,
        count: (s) => points[s]?.length ?? 0,
        marks: (
          <>
            <Axes
              plot={plot}
              kit={kit}
              left={yTicks.at.map((v, i) => ({ at: yOf(v), text: yTexts[i] }))}
              bottom={xAt.map((v, i) => ({ at: xOf(v), text: xTexts[i] }))}
              grid={['left', 'bottom']}
              zero={yTicks.lo < 0 && yTicks.hi > 0 ? { y: yOf(0) } : undefined}
            />
            {points.map((list, s) => (
              <g key={series[s].key} fill={names[s].color}>
                {radius === 4 ? (
                  // each one with its edge, to tell apart those that overlap
                  list.map((p) => <path key={p.index} d={markPath(s, xOf(p.x), yOf(p.y), radius)} stroke={theme.white} />)
                ) : (
                  <path d={list.map((p) => markPath(s, xOf(p.x), yOf(p.y), radius)).join('')} fillOpacity={0.7} />
                )}
              </g>
            ))}
          </>
        ),
        pick: (px, py) => {
          let best = null;
          let distance = REACH ** 2;
          for (let s = 0; s < points.length; s++) {
            const list = points[s];
            for (let index = 0; index < list.length; index++) {
              const d = (xOf(list[index].x) - px) ** 2 + (yOf(list[index].y) - py) ** 2;
              // on a tie, the one drawn on top
              if (d <= distance) [best, distance] = [{ index, series: s }, d];
            }
          }
          return best;
        },
        tip: ({ index, series: s }) => {
          const p = points[s][index];
          return {
            x: xOf(p.x),
            y: yOf(p.y),
            title: nameOf(p.x),
            active: 0,
            rows: [{ label: names[s].label, color: names[s].color, value: (formatValue ?? formatNumber)(p.y) }],
          };
        },
        highlight: ({ index, series: s }) => {
          const p = points[s][index];
          return <path d={markPath(s, xOf(p.x), yOf(p.y), 5.5)} fill={names[s].color} stroke={theme.black} />;
        },
        target: ({ index, series: s }) => {
          const p = points[s][index];
          return { row: data[p.index], index: p.index, key: series[s].key, value: p.y };
        },
        jump: ({ index, series: from }, to) => nearest(points[to].map((p) => p.x), points[from][index].x),
      };
    };
  }, [data, xKey, series, names, xType, formatX, formatValue]);

  const items = useMemo(() => (legend ? names : []), [legend, names]);
  return <ChartFrame {...rest} ref={ref} draw={draw} items={items} noData={labels?.noData ?? LABELS.noData} onPress={onPointClick} />;
}

/** A mark per row, where two of its values cross. */
export const ScatterChart = forwardRef(ScatterChartInner) as <Row extends object>(
  props: ScatterChartProps<Row> & { ref?: Ref<ChartHandle> }
) => ReactElement;
