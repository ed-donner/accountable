import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "../../components/Field";
import { FormDialog } from "../../components/FormDialog";
import { translated, useLanguage } from "../../lib/language";
import {
  useAddActivity,
  useEditActivity,
  type ActivityType,
  type ActivityValues,
  type TimelineEntry,
} from "../queries";
import { errorKey, fieldError, showSaveError, type OwnErrors } from "./server-errors";

const TYPES: ActivityType[] = ["note", "call", "email"];

const schema = z.object({
  type: z.enum(["note", "call", "email"]),
  description: z.string().trim().min(1, errorKey("description")),
  occurred_at: z.string().min(1, errorKey("when")),
  follow_up_date: z.string(),
  follow_up_done: z.boolean(),
});

type Values = z.infer<typeof schema>;

/** The record it's logged against has no field here, so its error shows as a message. */
const OWN_ERRORS: OwnErrors = {
  type: "type",
  description: "description",
  occurred_at: "when",
  follow_up_date: "followUpDate",
  contact_id: "recordGone",
  deal_id: "recordGone",
};

const LOCAL_TIME = "yyyy-MM-dd'T'HH:mm";

function initialValues(entry?: TimelineEntry): Values {
  return {
    type: entry?.type ?? "note",
    description: entry?.description ?? "",
    occurred_at: format(entry ? parseISO(entry.at) : new Date(), LOCAL_TIME),
    follow_up_date: entry?.follow_up_date ?? "",
    follow_up_done: entry?.follow_up_done ?? false,
  };
}

type FieldsProps = {
  entry?: TimelineEntry;
  save: (values: ActivityValues) => Promise<unknown>;
  pending: boolean;
  onClose: () => void;
};

function ActivityFields({ entry, save, pending, onClose }: FieldsProps) {
  const [start] = useState(() => initialValues(entry));
  const {
    register,
    handleSubmit,
    control,
    setError,
    getValues,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: start });
  const followUpDate = useWatch({ control, name: "follow_up_date" });
  const { texts } = useLanguage();
  const words = texts.crm.forms;

  /**
   * The box only holds minutes, so reading an untouched one back would drop the
   * seconds. An activity logged just now would then sort below something that
   * happened moments earlier, and any edit would quietly move it.
   */
  function when(shown: string) {
    if (shown !== start.occurred_at) return new Date(shown).toISOString();
    return entry ? entry.at : new Date().toISOString();
  }

  async function submit(values: Values) {
    try {
      await save({
        type: values.type,
        description: values.description,
        occurred_at: when(values.occurred_at),
        follow_up_date: values.follow_up_date || null,
        follow_up_done: values.follow_up_date ? values.follow_up_done : false,
      });
      toast.success(translated((texts) => texts.crm.forms.activity.saved));
      onClose();
    } catch (error) {
      showSaveError(error, { setError, getValues }, OWN_ERRORS);
    }
  }

  return (
    <FormDialog
      title={entry ? words.activity.edit : words.activity.add}
      submitLabel={words.activity.save}
      pending={pending}
      onClose={onClose}
      onSubmit={handleSubmit(submit)}
    >
      <div className="grid grid-cols-2 gap-3.5">
        <Field label={words.labels.type} htmlFor="activity-type" error={fieldError(texts, errors.type)}>
          <select id="activity-type" className="input" {...register("type")}>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {texts.crm.activityTypes[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={words.labels.when} htmlFor="activity-when" error={fieldError(texts, errors.occurred_at)}>
          <input
            id="activity-when"
            type="datetime-local"
            className="input num"
            aria-invalid={!!errors.occurred_at}
            {...register("occurred_at")}
          />
        </Field>
      </div>
      <Field
        label={words.labels.description}
        htmlFor="activity-description"
        error={fieldError(texts, errors.description)}
      >
        <textarea
          id="activity-description"
          rows={3}
          className="input"
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </Field>
      <div className="grid grid-cols-2 items-end gap-3.5">
        <Field
          label={words.labels.followUpDate}
          htmlFor="activity-follow-up"
          error={fieldError(texts, errors.follow_up_date)}
        >
          <input id="activity-follow-up" type="date" className="input num" {...register("follow_up_date")} />
        </Field>
        {followUpDate && (
          <label className="flex h-[38px] items-center gap-2 font-medium">
            <input type="checkbox" className="tick" {...register("follow_up_done")} />
            {words.labels.done}
          </label>
        )}
      </div>
    </FormDialog>
  );
}

export function LogActivity({
  link,
  onClose,
}: {
  link: { contact_id: number } | { deal_id: number };
  onClose: () => void;
}) {
  const add = useAddActivity(link);
  return <ActivityFields save={add.mutateAsync} pending={add.isPending} onClose={onClose} />;
}

export function EditActivity({ entry, onClose }: { entry: TimelineEntry; onClose: () => void }) {
  const edit = useEditActivity(entry.id);
  return <ActivityFields entry={entry} save={edit.mutateAsync} pending={edit.isPending} onClose={onClose} />;
}
