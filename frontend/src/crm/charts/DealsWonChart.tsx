import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";

import { useLanguage } from "../../lib/language";
import type { Dashboard } from "../queries";
import { ChartTooltip } from "./ChartTooltip";
import { useSize } from "./geometry";

const AXIS_TEXT = { fill: "var(--color-muted)", fontSize: 12, fontFamily: "var(--font-mono)" };
const MARGIN = { top: 32, right: 6, bottom: 24, left: 26 };

type Month = Dashboard["months"][number];

/** Whole-number steps, three at most, with the top one at or above the tallest bar. */
function steps(highest: number): number[] {
  const step = Math.max(1, Math.ceil(highest / 3));
  const ticks = [];
  for (let tick = step; tick < highest + step; tick += step) ticks.push(tick);
  return ticks;
}

type TipProps = { active?: boolean; payload?: { payload: Month }[]; months: Dashboard["months"] };

function Tip({ active, payload, months }: TipProps) {
  const { texts, format } = useLanguage();
  const month = payload?.[0]?.payload;
  if (!active || !month) return null;
  const current = month.month === months[months.length - 1].month;
  const name = format.monthShort(month.month);
  return (
    <ChartTooltip
      value={texts.crm.charts.deals(month.deals)}
      label={current ? texts.crm.charts.monthSoFar(name) : name}
    />
  );
}

type LabelProps = { y?: number | string; index?: number };

export function DealsWonChart({ months }: { months: Dashboard["months"] }) {
  const { ref, size } = useSize();
  const { texts, format } = useLanguage();
  const last = months.length - 1;
  const ticks = steps(Math.max(...months.map((month) => month.deals)));

  function soFar({ y = 0, index }: LabelProps) {
    if (index !== last) return null;
    return (
      <text
        x={size.width - MARGIN.right}
        y={Number(y) - 10}
        textAnchor="end"
        style={{ ...AXIS_TEXT, fill: "var(--color-ink)", fontWeight: 500 }}
      >
        {texts.crm.charts.soFar}
      </text>
    );
  }

  return (
    <div ref={ref} role="img" aria-label={texts.crm.charts.dealsWon(months[last].deals)} className="min-h-0 flex-1">
      {size.width > 0 && size.height > 0 && (
        <BarChart
          width={size.width}
          height={size.height}
          data={months}
          margin={{ top: MARGIN.top, right: MARGIN.right, bottom: 0, left: 0 }}
          barCategoryGap="20%"
        >
          <CartesianGrid vertical={false} stroke="var(--color-grid)" horizontalValues={ticks} />
          <XAxis
            dataKey="month"
            ticks={months.filter((_month, index) => (last - index) % 2 === 0).map((month) => month.month)}
            tickFormatter={(month: string) => format.monthShort(month)}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={AXIS_TEXT}
            height={MARGIN.bottom}
          />
          <YAxis
            width={MARGIN.left}
            domain={[0, ticks[ticks.length - 1]]}
            ticks={ticks}
            allowDecimals={false}
            tickFormatter={(deals: number) => format.count(deals)}
            axisLine={false}
            tickLine={false}
            tick={AXIS_TEXT}
          />
          <Tooltip content={<Tip months={months} />} cursor={{ fill: "var(--color-page)" }} />
          <Bar
            dataKey="deals"
            barSize={13}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            shape={(props: BarShapeProps) => (
              <Rectangle {...props} fill={props.index === last ? "var(--color-bar-soft)" : "var(--color-ink)"} />
            )}
          >
            <LabelList dataKey="deals" content={soFar} />
          </Bar>
        </BarChart>
      )}
    </div>
  );
}
