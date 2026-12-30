import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Chip } from "../../components/Chip";
import { LoadFailed } from "../../components/LoadFailed";
import { MissingRecord } from "../../components/MissingRecord";
import { ApiError } from "../../lib/api";
import { useLanguage } from "../../lib/language";
import { useToday } from "../../lib/useToday";
import { recordId } from "../../lib/validate";
import { isLate, isOpen } from "../deals";
import { DealForm } from "../forms/DealForm";
import { DeleteDeal } from "../forms/DeleteDialogs";
import { useDeal } from "../queries";
import { StageChip } from "../StageChip";
import { Timeline } from "../Timeline";
import { AddedAndChanged, Detail, None, RecordColumns, RecordHeader, SidePanel } from "../RecordLayout";

export function Deal() {
  const id = recordId(useParams().id);
  if (id === null) return <MissingRecord kind="deal" to="/deals" />;
  return <DealRecord id={id} />;
}

function DealRecord({ id }: { id: number }) {
  const navigate = useNavigate();
  const deal = useDeal(id);
  const today = useToday();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);
  const { texts, format } = useLanguage();
  const words = texts.crm.record;
  const labels = texts.crm.columns;

  if (deal.error instanceof ApiError && deal.error.kind === "missing") {
    return <MissingRecord kind="deal" to="/deals" />;
  }
  if (!deal.data) return <LoadFailed onPage error={deal.error} onRetry={() => deal.refetch()} />;
  const record = deal.data;
  const late = isLate(record, today);

  return (
    <>
      <RecordHeader
        title={record.name}
        chips={
          <>
            <StageChip stage={record.stage} />
            {late && <Chip tone="alert">{words.late}</Chip>}
          </>
        }
        onEdit={() => setDialog("edit")}
        onDelete={() => setDialog("delete")}
      />
      <LoadFailed onPage keeping error={deal.error} onRetry={() => deal.refetch()} />
      <RecordColumns
        side={
          <SidePanel title={words.details}>
            <dl>
              <Detail label={labels.value}>
                <span className="num text-[13px]">{format.money(record.value)}</span>
              </Detail>
              <Detail label={labels.probability}>
                <span className="num text-[13px]">{format.percent(record.probability)}</span>
              </Detail>
              {isOpen(record.stage) && (
                <Detail label={labels.expectedRevenue}>
                  <span className="num text-[13px]">{format.money(record.expected_revenue)}</span>
                </Detail>
              )}
              <Detail label={labels.closeDate}>
                <span className="num text-[13px]">{format.date(record.close_date)}</span>
              </Detail>
              <Detail label={labels.organization}>
                {record.organization_id ? (
                  <Link to={`/organizations/${record.organization_id}`} className="link">
                    {record.organization_name}
                  </Link>
                ) : (
                  <None />
                )}
              </Detail>
              <Detail label={labels.mainContact}>
                {record.main_contact_id ? (
                  <Link to={`/contacts/${record.main_contact_id}`} className="link">
                    {record.main_contact_name}
                  </Link>
                ) : (
                  <None />
                )}
              </Detail>
            </dl>
            <AddedAndChanged record={record} />
          </SidePanel>
        }
      >
        <Timeline key={id} kind="deals" id={id} logTo={{ deal_id: id }} empty={words.nothingLogged} />
      </RecordColumns>
      {dialog === "edit" && <DealForm record={record} onClose={close} />}
      {dialog === "delete" && (
        <DeleteDeal id={id} name={record.name} onClose={close} onDeleted={() => navigate("/deals")} />
      )}
    </>
  );
}
