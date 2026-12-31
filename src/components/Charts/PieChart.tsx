import { forwardRef, useMemo } from 'react';
import type { ForwardedRef, ReactElement, Ref } from 'react';
import { useTheme } from '../../theme';
import type { ChartHandle, PieChartProps, PieSlice } from './Charts.types';
import { ChartFrame, LABELS } from './ChartFrame';
import type { Drawing } from './ChartFrame';
import { textStyle } from './layout';
import type { Kit } from './layout';
import { chartColors, slicePath, wallPath } from './shapes';
import type { Box } from './shapes';
import { field, formatCategory, formatNumber, formatShare, toNumber } from './values';

const HOLE = 0.55;
/** a slice under this share has no room for its percentage */
const MIN_LABEL = 0.045;

function PieChartInner<Row extends object>(
  {
    data,
    name: nameKey,
    value: valueKey,
    donut = false,
    effect3d = false,
    maxSlices = 8,
    showPercent = true,
    formatValue = formatNumber,
    colors = chartColors,
    legend = true,
    labels,
    onPointClick,
    ...rest
  }: PieChartProps<Row>,
  ref: ForwardedRef<ChartHandle>
) {
  const { colors: theme } = useTheme();
  const others = labels?.others ?? LABELS.others;

  const slices = useMemo(() => {
    // zero, NULL and negative values have no slice
    const all = data.flatMap((row) => {
      const value = toNumber(field(row, valueKey));
      return value && value > 0 ? [{ name: formatCategory(field(row, nameKey)), value, rows: [row] }] : [];
    });
    let kept = all;
    if (all.length > Math.max(1, maxSlices)) {
      // the largest ones, where they were
      const largest = new Set([...all].sort((a, b) => b.value - a.value).slice(0, Math.max(1, maxSlices) - 1));
      const joined = all.filter((s) => !largest.has(s));
      kept = [
        ...all.filter((s) => largest.has(s)),
        { name: others, value: joined.reduce((sum, s) => sum + s.value, 0), rows: joined.flatMap((s) => s.rows) },
      ];
    }
    const total = kept.reduce((sum, s) => sum + s.value, 0);
    let angle = -Math.PI / 2;
    return kept.map((s, i) => {
      const share = s.value / total;
      const from = angle;
      angle += share * Math.PI * 2;
      const color = kept !== all && i === kept.length - 1 ? theme.gray : colors[i % colors.length];
      return { ...s, share, from, to: angle, color };
    });
  }, [data, nameKey, valueKey, maxSlices, others, colors, theme.gray]);

  const draw = useMemo(() => {
    if (!slices.length) return null;
    return (area: Box, kit: Kit): Drawing<PieSlice<Row>> => {
      const is3d = effect3d && !donut;
      const [aroundX, aroundY] = showPercent ? [40, 18] : [2, 2];
      const [flat, thick] = is3d ? [0.5, 0.2] : [1, 0]; // height and thickness, for a width of 1
      const rx = Math.max(0, Math.min(area.width / 2 - aroundX, (area.height - aroundY * 2) / (flat * 2 + thick)));
      const depth = rx * thick;
      const pie = { x: area.x + area.width / 2, y: area.y + (area.height - depth) / 2, rx, ry: rx * flat };
      const hole = donut ? HOLE : 0;
      const top = (i: number) => slicePath(pie, slices[i].from, slices[i].to, hole);
      const border = { stroke: slices.length > 1 ? theme.white : 'none', strokeWidth: 1.5, strokeLinejoin: 'round' } as const;

      const sliceAt = (px: number, py: number) => {
        const dx = (px - pie.x) / pie.rx;
        const dy = (py - pie.y) / pie.ry;
        const distance = Math.hypot(dx, dy);
        if (!(distance <= 1) || distance < hole) return -1;
        let angle = Math.atan2(dy, dx);
        if (angle < -Math.PI / 2) angle += Math.PI * 2;
        const index = slices.findIndex((s) => angle < s.to);
        return index < 0 ? slices.length - 1 : index;
      };

      return {
        series: 1,
        count: () => slices.length,
        marks: (
          <>
            {is3d && slices.map((s, i) => {
              const wall = wallPath(pie, s.from, s.to, depth);
              return wall && (
                <g key={i} {...border}>
                  <path d={wall} fill={s.color} />
                  <path d={wall} fill={theme.black} fillOpacity={0.4} />
                </g>
              );
            })}
            {slices.map((s, i) => <path key={i} d={top(i)} fill={s.color} {...border} />)}
            {showPercent && (
              <g fill={theme.black}>
                {slices.map((s, i) => {
                  if (s.share < MIN_LABEL) return null;
                  const middle = (s.from + s.to) / 2;
                  const [cos, sin] = [Math.cos(middle), Math.sin(middle)];
                  return (
                    <text
                      key={i}
                      style={textStyle(kit.theme)}
                      x={pie.x + (pie.rx + 7) * cos}
                      y={pie.y + (pie.ry + 9) * sin + 4 + (sin > 0 ? depth * sin : 0)}
                      textAnchor={Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'}
                    >
                      {formatShare(s.share)}
                    </text>
                  );
                })}
              </g>
            )}
          </>
        ),
        pick: (px, py) => {
          let index = sliceAt(px, py);
          // on the side of the pie: the slice over it
          for (let up = 2; index < 0 && py > pie.y && up <= depth + 1; up += 2) index = sliceAt(px, py - up);
          return index < 0 ? null : { index, series: 0 };
        },
        tip: ({ index }) => {
          const s = slices[index];
          const middle = (s.from + s.to) / 2;
          return {
            x: pie.x + pie.rx * 0.7 * Math.cos(middle),
            y: pie.y + pie.ry * 0.7 * Math.sin(middle),
            active: 0,
            rows: [{ label: s.name, color: s.color, value: `${formatValue(s.value)} (${formatShare(s.share)})` }],
          };
        },
        highlight: ({ index }) => <path d={top(index)} fill="none" stroke={theme.black} strokeWidth={1.5} strokeLinejoin="round" />,
        target: ({ index }) => {
          const { name, value, share, rows } = slices[index];
          return { name, value, share, rows };
        },
      };
    };
  }, [slices, donut, effect3d, showPercent, formatValue, theme]);

  const items = useMemo(() => (legend ? slices.map((s) => ({ label: s.name, color: s.color })) : []), [legend, slices]);
  return (
    <ChartFrame {...rest} ref={ref} draw={draw} items={items} legendSide="right" noData={labels?.noData ?? LABELS.noData} onPress={onPointClick} />
  );
}

/** Parts of a whole, with a few slices. */
export const PieChart = forwardRef(PieChartInner) as <Row extends object>(
  props: PieChartProps<Row> & { ref?: Ref<ChartHandle> }
) => ReactElement;
