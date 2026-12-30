import { useEffect, useRef, useState } from "react";

export function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return { ref, size };
}

export const FUNNEL_SIDE = 196; // Room to the right for the values and percentages.
export const FUNNEL_ROUND = 6; // Rounded corners come from a stroke this wide with rounded joins.
const NARROWEST = 100; // Keeps a small stage wide enough for its name.
const NARROWEST_LAST = 60; // English names the last stage Won, which is short, so it can keep narrowing.
const SPOUT = 0.68; // The last stage tapers this much further, to end neatly.
// The last stage tapers into the spout, so a longer name, such as German's Gewonnen,
// needs its top edge wider. Roughly 8.5px a letter at 14px semibold, and room either side.
const LABEL_LETTER = 8.5;
const LABEL_ROOM = 24;

/** How wide the last stage's top edge has to be for its name to fit (G12). */
function narrowestLast(name: string) {
  return Math.max(NARROWEST_LAST, name.length * LABEL_LETTER + LABEL_ROOM);
}

/**
 * Each stage's top edge is as wide as the value that reached it, then one more for the
 * spout. The last stage's name decides how narrow it can get, but never past the stage above.
 */
export function funnelWidths(values: number[], width: number, lastName = "") {
  const room = width - FUNNEL_SIDE - FUNNEL_ROUND;
  const widest = Math.max(values[0], 1);
  const last = values.length - 1;
  const widths = values.map((value, index) => Math.max((value / widest) * room, index === last ? 0 : NARROWEST));
  if (last > 0) widths[last] = Math.max(widths[last], Math.min(narrowestLast(lastName), widths[last - 1]));
  else widths[last] = Math.max(widths[last], narrowestLast(lastName));
  widths.push(widths[last] * SPOUT);
  return widths;
}

export const REVENUE_MARGIN = { top: 30, right: 64, bottom: 28, left: 36 };

/** Each money label's baseline sits this far above its grid line, and its figures stand this tall. */
export const MONEY_LABEL = { rise: 5, height: 9 };

/** How far down the revenue chart a value sits, in pixels, given the top and bottom of its scale. */
export function revenueY(value: number, height: number, top: number, bottom: number) {
  return REVENUE_MARGIN.top + ((top - value) / (top - bottom)) * (height - REVENUE_MARGIN.top);
}

/**
 * Whether the money label on a grid line sits on the fill, and so needs Midnight in dark
 * mode. It goes by the label's middle. Both are in pixels down from the chart's top, and
 * fillTop is the fill's top at the right-hand edge, where the labels are.
 */
export function moneyLabelOnFill(gridLine: number, fillTop: number) {
  const middle = gridLine - MONEY_LABEL.rise - MONEY_LABEL.height / 2;
  return middle >= fillTop;
}

/**
 * The margins are in pixels, but the axes work in months and dollars. The fill runs
 * past the months on both sides and below zero, to the panel's edges, so this says how
 * far that is at this size. Fixed shares would only line up at one window size.
 */
export function revenueEdges(width: number, height: number, months: number, top: number) {
  const { top: above, right, bottom, left } = REVENUE_MARGIN;
  const last = months - 1;
  const perMonth = (width - left - right) / last;
  return {
    left: -left / perMonth,
    right: last + right / perMonth,
    bottom: (-top * bottom) / (height - above - bottom),
  };
}
