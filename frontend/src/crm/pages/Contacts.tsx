import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";

import { DataTable, type TableColumn } from "../../components/DataTable";
import { PageHeader } from "../../components/PageHeader";
import { useLanguage } from "../../lib/language";
import type { AddressChange } from "../../lib/useAddress";
import { ContactForm } from "../forms/ContactForm";
import { DeleteContact } from "../forms/DeleteDialogs";
import { useContacts, type ContactRow, type Status } from "../queries";
import { None } from "../RecordLayout";
import { StatusChip } from "../StageChip";

const STATUS_ORDER: Status[] = ["lead", "qualified", "customer"];

export function Contacts() {
  const contacts = useContacts();
  const [params] = useSearchParams();
  const [editing, setEditing] = useState<ContactRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<ContactRow | null>(null);
  const { texts, format } = useLanguage();
  const words = texts.crm.columns;

  const status = STATUS_ORDER.find((item) => item === params.get("status")) ?? null;

  const rows = useMemo(
    () => (status ? contacts.data?.filter((row) => row.status === status) : contacts.data),
    [contacts.data, status],
  );

  const columns = useMemo<TableColumn<ContactRow>[]>(
    () => [
      { id: "name", header: words.name, value: (row) => row.name, searchable: true },
      {
        id: "organization",
        header: words.organization,
        value: (row) => row.organization_name,
        searchable: true,
        cell: (row) => row.organization_name ?? <None />,
      },
      { id: "job_title", header: words.jobTitle, value: (row) => row.job_title, searchable: true },
      { id: "email", header: words.email, value: (row) => row.email, searchable: true },
      {
        id: "phone",
        header: words.phone,
        value: (row) => row.phone,
        searchable: true,
        width: "w-[150px]",
        cell: (row) => <span className="num text-[13px]">{row.phone}</span>,
      },
      {
        id: "status",
        header: words.status,
        // The label, so search finds what's on screen in the chosen language (T2).
        value: (row) => texts.crm.statuses[row.status],
        searchable: true,
        sortValue: (row) => STATUS_ORDER.indexOf(row.status),
        width: "w-[110px]",
        cell: (row) => <StatusChip status={row.status} />,
      },
      {
        id: "last_activity",
        header: words.lastActivity,
        value: (row) => row.last_activity,
        numeric: true,
        width: "w-[130px]",
        cell: (row) => (row.last_activity ? format.date(row.last_activity) : ""),
      },
    ],
    [texts, words, format],
  );

  const count = (wanted: Status | null) =>
    wanted === null
      ? (contacts.data?.length ?? 0)
      : (contacts.data ?? []).filter((row) => row.status === wanted).length;

  const options: (Status | null)[] = [null, ...STATUS_ORDER];

  const filters = (update: (change: AddressChange) => void): ReactNode => (
    <div role="group" aria-label={texts.crm.table.filterByStatus} className="flex gap-1 rounded-control bg-panel p-1">
      {options.map((option) => {
        const on = option === status;
        return (
          <button
            key={option ?? "all"}
            type="button"
            aria-pressed={on}
            onClick={() =>
              update((address) => {
                if (option) address.set("status", option);
                else address.delete("status");
                address.delete("page");
              })
            }
            className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold ${on ? "bg-sea-green text-midnight" : "hover:bg-page"}`}
          >
            {option ? texts.crm.statuses[option] : texts.crm.table.all}
            {contacts.data && <span className="num font-normal">{format.count(count(option))}</span>}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <PageHeader title={texts.shell.sections.contacts}>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          {texts.crm.records.contacts.add}
        </button>
      </PageHeader>
      <DataTable
        kind="contacts"
        rows={rows}
        error={contacts.error}
        onRetry={() => contacts.refetch()}
        columns={columns}
        defaultSort={{ id: "name", desc: false }}
        rowId={(row) => row.id}
        rowName={(row) => row.name}
        rowHref={(row) => `/contacts/${row.id}`}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
        filters={filters}
        filtered={status !== null}
        clearParams={["status"]}
      />
      {editing && <ContactForm record={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteContact id={deleting.id} name={deleting.name} onClose={() => setDeleting(null)} />}
    </>
  );
}
