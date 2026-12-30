import { Area, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from "recharts";

import { useLanguage } from "../../lib/language";
import type { Dashboard } from "../queries";
import { ChartTooltip } from "./ChartTooltip";
import {
  MONEY_LABEL,
  REVENUE_MARGIN,
  moneyLabelOnFill,
  revenueEdges,
  revenueRight,
  revenueY,
  useSize,
} from "./geometry";
import { MonthsTable } from "./MonthsTable";

const AXIS_TEXT = { fontSize: 12, fontFamily: "var(--font-mono)", fontWeight: 500 };
// Text on the Sea Green fill is Midnight in both modes, because Sea Mist can't be read on it.
const ON_FILL = "var(--color-midnight)";
const MONTH_TEXT = { ...AXIS_TEXT, fill: ON_FILL };

function niceTop(value: number) {
  const power = 10 ** Math.floor(Math.log10(value));
  const scaled = value / power;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10;
  return step * power;
}

type Row = {
  x: number;
  fill: number;
  solid?: number;
  dashed?: number;
  label?: string;
  revenue?: number;
  current?: boolean;
};

type TipProps = { active?: boolean; payload?: { payload: Row }[] };

function Tip({ active, payload }: TipProps) {
  const { texts, format } = useLanguage();
  const row = payload?.[0]?.payload;
  if (!active || row?.revenue === undefined || row.label === undefined) return null;
  const label = row.current ? texts.crm.charts.monthSoFar(row.label) : row.label;
  return <ChartTooltip value={format.money(row.revenue)} label={label} />;
}

type TickProps = { x?: number; y?: number; payload?: { value: number }; fillTop: number };

function MoneyTick({ x = 0, y = 0, payload, fillTop }: TickProps) {
  const { format } = useLanguage();
  const fill = moneyLabelOnFill(y, fillTop) ? ON_FILL : "var(--color-ink)";
  return (
    <text x={x + 6} y={y - MONEY_LABEL.rise} textAnchor="end" style={{ ...AXIS_TEXT, fill }}>
      {format.shortMoney(payload?.value ?? 0)}
    </text>
  );
}

type DotProps = { cx?: number; cy?: number; payload?: Row };

function EndDot({ cx, cy, payload }: DotProps) {
  if (!payload?.current || cx === undefined || cy === undefined) return null;
  return <circle cx={cx} cy={cy} r={5} fill="var(--color-ink)" stroke="var(--color-panel)" strokeWidth={2} />;
}

export function RevenueChart({ months }: { months: Dashboard["months"] }) {
  const { ref, size } = useSize();
  const { texts, format } = useLanguage();
  const top = niceTop(Math.max(...months.map((month) => month.revenue)));
  const last = months.length - 1;
  const shown =
    size.width > REVENUE_MARGIN.left + REVENUE_MARGIN.right && size.height > REVENUE_MARGIN.top + REVENUE_MARGIN.bottom;
  const ticks = [0.25, 0.5, 0.75, 1].map((share) => top * share);
  const right = revenueRight(ticks.map((tick) => format.shortMoney(tick)));
  const edges = revenueEdges(size.width, size.height, months.length, top, right);
  const fillTop = revenueY(months[last].revenue, size.height, top, edges.bottom);

  const rows: Row[] = [
    { x: edges.left, fill: months[0].revenue },
    ...months.map((month, index) => ({
      x: index,
      fill: month.revenue,
      // The current month isn't finished, so its segment is dashed and can't read as a fall.
      solid: index < last ? month.revenue : undefined,
      dashed: index >= last - 1 ? month.revenue : undefined,
      label: format.monthShort(month.month),
      revenue: month.revenue,
      current: index === last,
    })),
    { x: edges.right, fill: months[last].revenue },
  ];

  return (
    <>
      <div
        ref={ref}
        role="img"
        aria-label={texts.crm.charts.revenue(format.money(months[last].revenue))}
        className="absolute inset-0"
      >
        {shown && (
          <ComposedChart
            width={size.width}
            height={size.height}
            data={rows}
            margin={{ top: REVENUE_MARGIN.top, right: 0, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              x={REVENUE_MARGIN.left}
              width={size.width - REVENUE_MARGIN.left}
              vertical={false}
              stroke="var(--color-grid)"
              horizontalValues={ticks}
            />
            <XAxis
              type="number"
              dataKey="x"
              domain={[edges.left, edges.right]}
              ticks={months.map((_month, index) => index)}
              tickFormatter={(index: number) => (months[index] ? format.monthShort(months[index].month) : "")}
              mirror
              axisLine={false}
              tickLine={false}
              tick={MONTH_TEXT}
              interval={0}
            />
            <YAxis
              orientation="right"
              domain={[edges.bottom, top]}
              ticks={ticks}
              mirror
              axisLine={false}
              tickLine={false}
              tick={<MoneyTick fillTop={fillTop} />}
              tickMargin={12}
              allowDataOverflow
            />
            <Tooltip content={<Tip />} cursor={{ stroke: "var(--color-ink)", strokeWidth: 1 }} />
            <Area
              type="linear"
              dataKey="fill"
              fill="var(--color-sea-green)"
              fillOpacity={1}
              stroke="none"
              baseValue={edges.bottom}
              activeDot={false}
            />
            <Line
              type="linear"
              dataKey="solid"
              stroke="var(--color-ink)"
              strokeWidth={2}
              dot={false}
              activeDot={false}
              connectNulls={false}
            />
            <Line
              type="linear"
              dataKey="dashed"
              stroke="var(--color-ink)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={<EndDot />}
              activeDot={false}
              connectNulls={false}
            />
          </ComposedChart>
        )}
      </div>
      <MonthsTable months={months} />
    </>
  );
}
