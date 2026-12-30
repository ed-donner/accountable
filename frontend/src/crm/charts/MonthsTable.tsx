import { useLanguage } from "../../lib/language";
import type { Dashboard } from "../queries";

/** The figures behind both monthly charts, for anyone who can't see them. */
export function MonthsTable({ months }: { months: Dashboard["months"] }) {
  const { texts, format } = useLanguage();
  const words = texts.crm.charts;
  return (
    <table className="sr-only">
      <caption>{words.tableCaption}</caption>
      <thead>
        <tr>
          <th scope="col">{words.month}</th>
          <th scope="col">{words.revenueWon}</th>
          <th scope="col">{words.dealsWonColumn}</th>
        </tr>
      </thead>
      <tbody>
        {months.map((month) => (
          <tr key={month.month}>
            <th scope="row">{format.monthShort(month.month)}</th>
            <td>{format.money(month.revenue)}</td>
            <td>{format.count(month.deals)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
