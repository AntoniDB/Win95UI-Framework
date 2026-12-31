/** Marks of the axes at round values. */

export interface Ticks {
  lo: number;
  hi: number;
  at: number[];
}

function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

/** Limits of some numbers. null if there are none. */
export function extent(values: Iterable<number | null>): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v === null) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return lo > hi ? null : [lo, hi];
}

/** Start at zero unless that would flatten the data, as spreadsheets do. */
export function withZero([lo, hi]: [number, number]): [number, number] {
  if (lo > 0 && hi - lo > hi / 6) return [0, hi];
  if (hi < 0 && hi - lo > -lo / 6) return [lo, 0];
  return [lo, hi];
}

/**
 * About `count` marks. `lo` and `hi` are the marks around the data. With
 * `isWhole` there are no fractions: half an order makes no sense.
 */
export function numberTicks(lo: number, hi: number, count: number, isWhole = false): Ticks {
  if (lo === hi) {
    if (lo > 0) lo = 0;
    else if (hi < 0) hi = 0;
    else hi = 1;
  }
  // with a much smaller step, the marks would come out the same
  const smallest = Math.max(Math.abs(lo), Math.abs(hi)) * 1e-10;
  let step = niceStep(Math.max((hi - lo) / Math.max(1, count), smallest));
  if (isWhole) step = Math.max(1, step);
  const first = Math.floor(lo / step + 1e-9);
  const last = Math.max(first + 1, Math.ceil(hi / step - 1e-9));
  const at: number[] = [];
  for (let i = first; i <= last; i++) at.push(Number((i * step).toPrecision(12)) + 0);
  return { lo: at[0], hi: at[at.length - 1], at };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
type Unit = 'ms' | 'hour' | 'day' | 'month' | 'year';
const STEPS: [size: number, unit: Unit, step: number][] = [
  ...[1, 5, 10, 50, 100, 500].map((n) => [n, 'ms', n] as [number, Unit, number]),
  ...[1, 5, 15, 30].map((n) => [n * SECOND, 'ms', n * SECOND] as [number, Unit, number]),
  ...[1, 5, 15, 30].map((n) => [n * MINUTE, 'ms', n * MINUTE] as [number, Unit, number]),
  ...[1, 3, 6, 12].map((n) => [n * HOUR, 'hour', n] as [number, Unit, number]),
  ...[1, 2, 7].map((n) => [n * DAY, 'day', n] as [number, Unit, number]),
  ...[1, 3, 6].map((n) => [n * 30.4 * DAY, 'month', n] as [number, Unit, number]),
];

export interface TimeTicks {
  at: number[];
  format: (time: number) => string;
}

/** Marks at round local times: midnights, first days of a month... */
export function timeTicks(lo: number, hi: number, count: number): TimeTicks {
  const rough = (hi - lo) / Math.max(1, count);
  const years = rough / (365.25 * DAY);
  const [size, unit, step] =
    STEPS.find(([s]) => s >= rough) ?? ([Infinity, 'year', Math.max(1, niceStep(years))] as [number, Unit, number]);

  const start = new Date(lo);
  const [y, m, d, h] = [start.getFullYear(), start.getMonth(), start.getDate(), start.getHours()];
  let next: (i: number) => number;
  if (unit === 'ms') {
    const offset = start.getTimezoneOffset() * MINUTE;
    const first = Math.floor((lo - offset) / step) * step + offset;
    next = (i) => first + i * step;
  } else if (unit === 'hour') next = (i) => new Date(y, m, d, h - (h % step) + i * step).getTime();
  else if (unit === 'day') {
    // counted from a Monday, so that they do not move with the start of the data
    const days = Math.round(Date.UTC(y, m, d) / DAY) + 3;
    next = (i) => new Date(y, m, d - (days % step) + i * step).getTime();
  } else if (unit === 'month') next = (i) => new Date(y, m - (m % step) + i * step, 1).getTime();
  else {
    next = (i) => {
      const date = new Date(2000, 0, 1);
      date.setFullYear(y - (y % step) + i * step);
      return date.getTime();
    };
  }

  const at: number[] = [];
  for (let i = 0; i < 1000; i++) {
    const time = next(i);
    if (!(time <= hi)) break;
    // when the clocks change, two marks can fall together
    if (time >= lo && time !== at[at.length - 1]) at.push(time);
  }

  const date: Intl.DateTimeFormatOptions =
    unit === 'year' ? { year: 'numeric' } : unit === 'month' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' };
  const time: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...(size < MINUTE && { second: '2-digit' }),
    ...(size < SECOND && { fractionalSecondDigits: 3 as const }),
  };
  const dates = new Intl.DateTimeFormat(undefined, date);
  const times = new Intl.DateTimeFormat(undefined, time);
  const isTime = unit === 'ms' || unit === 'hour';
  return {
    at,
    // midnight tells which day it is
    format: (t) => (isTime && (new Date(t).getHours() || new Date(t).getMinutes() || t % MINUTE) ? times : dates).format(t),
  };
}

/** Position of the value closest to `target`, in an ascending list. */
export function nearest(sorted: ArrayLike<number>, target: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (sorted[middle] < target) lo = middle;
    else hi = middle;
  }
  return target - sorted[lo] <= sorted[hi] - target ? lo : hi;
}
