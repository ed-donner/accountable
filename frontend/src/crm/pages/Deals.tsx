import { X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";

import { Chip } from "../../components/Chip";
import { DataTable, type TableColumn } from "../../components/DataTable";
import { PageHeader } from "../../components/PageHeader";
import { useLanguage } from "../../lib/language";
import type { AddressChange } from "../../lib/useAddress";
import { useToday } from "../../lib/useToday";
import { STAGES, isLate } from "../deals";
import { DealForm } from "../forms/DealForm";
import { DeleteDeal } from "../forms/DeleteDialogs";
import { useDeals, type Deal } from "../queries";
import { None } from "../RecordLayout";
import { StageChip } from "../StageChip";

export function Deals() {
  const deals = useDeals();
  const [params] = useSearchParams();
  const [editing, setEditing] = useState<Deal | "new" | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const today = useToday();
  const { texts, format } = useLanguage();
  const words = texts.crm.columns;

  // Only the dashboard's won links set this, so it only shows after following one.
  const stage = STAGES.find((item) => item === params.get("stage")) ?? null;

  const rows = useMemo(
    () => (stage ? deals.data?.filter((row) => row.stage === stage) : deals.data),
    [deals.data, stage],
  );

  const columns = useMemo<TableColumn<Deal>[]>(
    () => [
      { id: "name", header: words.name, value: (row) => row.name, searchable: true },
      {
        id: "organization",
        header: words.organization,
        value: (row) => row.organization_name,
        searchable: true,
        cell: (row) => row.organization_name ?? <None />,
      },
      {
        id: "main_contact",
        header: words.mainContact,
        value: (row) => row.main_contact_name,
        searchable: true,
        cell: (row) => row.main_contact_name ?? <None />,
      },
      {
        id: "stage",
        header: words.stage,
        // The label, so search finds what's on screen in the chosen language (T2).
        value: (row) => texts.crm.stages[row.stage],
        searchable: true,
        sortValue: (row) => STAGES.indexOf(row.stage),
        width: "w-[120px]",
        cell: (row) => <StageChip stage={row.stage} />,
      },
      {
        id: "value",
        header: words.value,
        value: (row) => row.value,
        numeric: true,
        width: "w-[110px]",
        cell: (row) => format.money(row.value),
      },
      {
        id: "probability",
        header: words.probability,
        value: (row) => row.probability,
        numeric: true,
        width: "w-[110px]",
        cell: (row) => format.percent(row.probability),
      },
      {
        id: "expected",
        header: words.expectedRevenue,
        value: (row) => (["won", "lost"].includes(row.stage) ? null : row.expected_revenue),
        numeric: true,
        width: "w-[150px]",
        cell: (row) => (["won", "lost"].includes(row.stage) ? "" : format.money(row.expected_revenue)),
      },
      {
        id: "close_date",
        header: words.closeDate,
        value: (row) => row.close_date,
        numeric: true,
        width: "w-[176px]",
        cell: (row) => (
          <span className="inline-flex items-center gap-2">
            {isLate(row, today) && <Chip tone="alert">{texts.crm.record.late}</Chip>}
            {format.date(row.close_date)}
          </span>
        ),
      },
    ],
    [today, texts, words, format],
  );

  const filters = (update: (change: AddressChange) => void): ReactNode =>
    stage && (
      <button
        type="button"
        className="btn btn-secondary bg-panel"
        aria-label={texts.crm.table.showEveryStage}
        onClick={() =>
          update((address) => {
            address.delete("stage");
            address.delete("page");
          })
        }
      >
        {texts.crm.table.stageOnly[stage]}
        <X size={14} aria-hidden="true" />
      </button>
    );

  return (
    <>
      <PageHeader title={texts.shell.sections.deals}>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          {texts.crm.records.deals.add}
        </button>
      </PageHeader>
      <DataTable
        kind="deals"
        rows={rows}
        error={deals.error}
        onRetry={() => deals.refetch()}
        columns={columns}
        defaultSort={{ id: "close_date", desc: false }}
        rowId={(row) => row.id}
        rowName={(row) => row.name}
        rowHref={(row) => `/deals/${row.id}`}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
        filters={filters}
        filtered={stage !== null}
        clearParams={["stage"]}
      />
      {editing && <DealForm record={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteDeal id={deleting.id} name={deleting.name} onClose={() => setDeleting(null)} />}
    </>
  );
}
