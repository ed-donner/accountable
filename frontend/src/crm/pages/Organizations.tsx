import { useMemo, useState } from "react";

import { DataTable, type TableColumn } from "../../components/DataTable";
import { PageHeader } from "../../components/PageHeader";
import { useLanguage } from "../../lib/language";
import { DeleteOrganization } from "../forms/DeleteDialogs";
import { OrganizationForm } from "../forms/OrganizationForm";
import { useOrganizations, type OrganizationRow } from "../queries";

export function Organizations() {
  const organizations = useOrganizations();
  const [editing, setEditing] = useState<OrganizationRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);
  const { texts, format } = useLanguage();
  const words = texts.crm.columns;

  const columns = useMemo<TableColumn<OrganizationRow>[]>(
    () => [
      { id: "name", header: words.name, value: (row) => row.name, searchable: true },
      { id: "industry", header: words.industry, value: (row) => row.industry, searchable: true },
      {
        id: "website",
        header: words.website,
        value: (row) => row.website,
        searchable: true,
        cell: (row) =>
          row.website && (
            <a
              href={row.website}
              target="_blank"
              rel="noreferrer"
              className="link"
              onClick={(event) => event.stopPropagation()}
            >
              {row.website.replace(/^https?:\/\//i, "")}
            </a>
          ),
      },
      {
        id: "contacts",
        header: words.contacts,
        value: (row) => row.contact_count,
        numeric: true,
        width: "w-[100px]",
        cell: (row) => format.count(row.contact_count),
      },
      {
        id: "open_deals",
        header: words.openDeals,
        value: (row) => row.open_deal_count,
        numeric: true,
        width: "w-[110px]",
        cell: (row) => format.count(row.open_deal_count),
      },
      {
        id: "open_value",
        header: words.openValue,
        value: (row) => row.open_value,
        numeric: true,
        width: "w-[120px]",
        cell: (row) => format.money(row.open_value),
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
    [words, format],
  );

  return (
    <>
      <PageHeader title={texts.shell.sections.organizations}>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          {texts.crm.records.organizations.add}
        </button>
      </PageHeader>
      <DataTable
        kind="organizations"
        rows={organizations.data}
        error={organizations.error}
        onRetry={() => organizations.refetch()}
        columns={columns}
        defaultSort={{ id: "name", desc: false }}
        rowId={(row) => row.id}
        rowName={(row) => row.name}
        rowHref={(row) => `/organizations/${row.id}`}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {editing && (
        <OrganizationForm record={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
      {deleting && <DeleteOrganization id={deleting.id} name={deleting.name} onClose={() => setDeleting(null)} />}
    </>
  );
}
