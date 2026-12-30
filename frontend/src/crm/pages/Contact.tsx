import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { LoadFailed } from "../../components/LoadFailed";
import { MissingRecord } from "../../components/MissingRecord";
import { ApiError } from "../../lib/api";
import { useLanguage } from "../../lib/language";
import { recordId } from "../../lib/validate";
import { ContactForm } from "../forms/ContactForm";
import { DealForm } from "../forms/DealForm";
import { DeleteContact } from "../forms/DeleteDialogs";
import { useContact } from "../queries";
import { StageChip, StatusChip } from "../StageChip";
import { Timeline } from "../Timeline";
import { AddedAndChanged, Detail, LinkedList, None, RecordColumns, RecordHeader, SidePanel } from "../RecordLayout";

export function Contact() {
  const id = recordId(useParams().id);
  if (id === null) return <MissingRecord kind="contact" to="/contacts" />;
  return <ContactRecord id={id} />;
}

function ContactRecord({ id }: { id: number }) {
  const navigate = useNavigate();
  const contact = useContact(id);
  const [dialog, setDialog] = useState<"edit" | "delete" | "deal" | null>(null);
  const close = () => setDialog(null);
  const { texts, format } = useLanguage();
  const words = texts.crm.record;
  const labels = texts.crm.columns;

  if (contact.error instanceof ApiError && contact.error.kind === "missing") {
    return <MissingRecord kind="contact" to="/contacts" />;
  }
  if (!contact.data) return <LoadFailed onPage error={contact.error} onRetry={() => contact.refetch()} />;
  const record = contact.data;

  return (
    <>
      <RecordHeader
        title={record.name}
        chips={<StatusChip status={record.status} />}
        onEdit={() => setDialog("edit")}
        onDelete={() => setDialog("delete")}
      />
      <LoadFailed onPage keeping error={contact.error} onRetry={() => contact.refetch()} />
      <RecordColumns
        side={
          <>
            <SidePanel title={words.details}>
              <dl>
                <Detail label={labels.organization}>
                  {record.organization_id ? (
                    <Link to={`/organizations/${record.organization_id}`} className="link">
                      {record.organization_name}
                    </Link>
                  ) : (
                    <None />
                  )}
                </Detail>
                <Detail label={labels.jobTitle}>{record.job_title ?? <None />}</Detail>
                <Detail label={labels.email}>
                  {record.email ? (
                    <a href={`mailto:${record.email}`} className="link">
                      {record.email}
                    </a>
                  ) : (
                    <None />
                  )}
                </Detail>
                <Detail label={labels.phone}>
                  {record.phone ? <span className="num text-[13px]">{record.phone}</span> : <None />}
                </Detail>
              </dl>
              <AddedAndChanged record={record} />
            </SidePanel>
            <SidePanel
              title={words.deals}
              action={
                <button type="button" className="btn btn-secondary" onClick={() => setDialog("deal")}>
                  {words.addDeal}
                </button>
              }
            >
              <LinkedList
                empty={words.noDeals}
                items={record.deals.map((deal) => ({
                  key: deal.id,
                  to: `/deals/${deal.id}`,
                  name: deal.name,
                  hint: <span className="num text-[12px]">{format.money(deal.value)}</span>,
                  end: <StageChip stage={deal.stage} />,
                }))}
              />
            </SidePanel>
          </>
        }
      >
        <Timeline key={id} kind="contacts" id={id} logTo={{ contact_id: id }} empty={words.nothingLogged} />
      </RecordColumns>
      {dialog === "edit" && <ContactForm record={record} onClose={close} />}
      {dialog === "delete" && (
        <DeleteContact id={id} name={record.name} onClose={close} onDeleted={() => navigate("/contacts")} />
      )}
      {dialog === "deal" && (
        <DealForm defaultContactId={id} defaultOrganizationId={record.organization_id ?? undefined} onClose={close} />
      )}
    </>
  );
}
