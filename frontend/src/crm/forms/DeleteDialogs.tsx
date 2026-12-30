import { toast } from "sonner";

import { ConfirmDelete } from "../../components/ConfirmDelete";
import { errorText } from "../../lib/api";
import { translated, useLanguage, type LanguageContextValue } from "../../lib/language";
import {
  useDeleteActivity,
  useDeleteImpact,
  useDeleteRecord,
  type ContactImpact,
  type DealImpact,
  type OrganizationImpact,
} from "../queries";

type Props = { id: number; name: string; onClose: () => void; onDeleted?: () => void };

type Word = "organization" | "contact" | "deal";

function useRemove(kind: "organizations" | "contacts" | "deals", word: Word, { id, onClose, onDeleted }: Props) {
  const remove = useDeleteRecord(kind, id);
  return {
    pending: remove.isPending,
    confirm: async () => {
      try {
        await remove.mutateAsync();
        toast.success(translated((texts) => texts.crm.delete.deleted[word]));
        onClose();
        onDeleted?.();
      } catch (error) {
        toast.error(translated((texts) => errorText(error, texts.errors)));
      }
    },
  };
}

export function DeleteOrganization(props: Props) {
  const impact = useDeleteImpact<OrganizationImpact>("organizations", props.id);
  const { pending, confirm } = useRemove("organizations", "organization", props);
  const words = useLanguage().texts.crm.delete;
  const message = impact.data && words.organization(impact.data.contacts, impact.data.deals);
  return (
    <ConfirmDelete
      title={words.title(props.name)}
      message={message ?? null}
      checkFailed={impact.isError}
      confirmLabel={words.confirm.organization}
      pending={pending}
      onConfirm={confirm}
      onClose={props.onClose}
    />
  );
}

export function DeleteContact(props: Props) {
  const impact = useDeleteImpact<ContactImpact>("contacts", props.id);
  const { pending, confirm } = useRemove("contacts", "contact", props);
  const words = useLanguage().texts.crm.delete;
  const message = impact.data && words.contact(impact.data.deals, impact.data.activities);
  return (
    <ConfirmDelete
      title={words.title(props.name)}
      message={message ?? null}
      checkFailed={impact.isError}
      confirmLabel={words.confirm.contact}
      pending={pending}
      onConfirm={confirm}
      onClose={props.onClose}
    />
  );
}

function dealMessage(impact: DealImpact, { texts, format }: LanguageContextValue) {
  const words = texts.crm.delete;
  return impact.won
    ? words.wonDeal(impact.activities, impact.stage_changes, format.money(impact.value))
    : words.deal(impact.activities, impact.stage_changes);
}

export function DeleteDeal(props: Props) {
  const impact = useDeleteImpact<DealImpact>("deals", props.id);
  const { pending, confirm } = useRemove("deals", "deal", props);
  const language = useLanguage();
  const words = language.texts.crm.delete;
  const message = impact.data && dealMessage(impact.data, language);
  return (
    <ConfirmDelete
      title={words.title(props.name)}
      message={message ?? null}
      checkFailed={impact.isError}
      confirmLabel={words.confirm.deal}
      pending={pending}
      onConfirm={confirm}
      onClose={props.onClose}
    />
  );
}

export function DeleteActivity({ id, description, onClose }: { id: number; description: string; onClose: () => void }) {
  const remove = useDeleteActivity();
  const { texts } = useLanguage();
  const words = texts.crm.delete;
  return (
    <ConfirmDelete
      title={words.activityTitle(description)}
      message={words.activity}
      confirmLabel={words.confirm.activity}
      pending={remove.isPending}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(id);
          toast.success(translated((texts) => texts.crm.delete.deleted.activity));
          onClose();
        } catch (error) {
          toast.error(translated((texts) => errorText(error, texts.errors)));
        }
      }}
      onClose={onClose}
    />
  );
}
