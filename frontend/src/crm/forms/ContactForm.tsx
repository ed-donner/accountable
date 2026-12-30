import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "../../components/Field";
import { FormDialog } from "../../components/FormDialog";
import { RecordPicker } from "../../components/RecordPicker";
import { translated, useLanguage } from "../../lib/language";
import { isEmail } from "../../lib/validate";
import { useOrganizations, useSaveContact, type Contact, type ContactDetail, type Status } from "../queries";
import { link } from "./links";
import { OrganizationForm } from "./OrganizationForm";
import { errorKey, fieldError, showSaveError, type OwnErrors } from "./server-errors";
import { useCloseIfUnreadable } from "./useCloseIfUnreadable";

const STATUSES: Status[] = ["lead", "qualified", "customer"];

function contactSchema(record?: Contact) {
  return z.object({
    name: z.string().trim().min(1, errorKey("name")),
    organization_id: link(record !== undefined && record.organization_id === null, errorKey("organization")),
    email: z
      .string()
      .trim()
      .refine((value) => value === "" || isEmail(value), errorKey("email")),
    phone: z.string().trim(),
    job_title: z.string().trim(),
    status: z.enum(["lead", "qualified", "customer"]),
  });
}

type Values = z.infer<ReturnType<typeof contactSchema>>;

const OWN_ERRORS: OwnErrors = { name: "name", organization_id: "organization", email: "email", status: "status" };

type Props = {
  record?: Contact;
  defaultName?: string;
  defaultOrganizationId?: number | null;
  onClose: () => void;
  onSaved?: (saved: ContactDetail) => void;
};

function initialValues(record?: Contact, defaultName?: string, defaultOrganizationId?: number | null): Values {
  return {
    name: record?.name ?? defaultName ?? "",
    organization_id: record ? record.organization_id : (defaultOrganizationId ?? null),
    email: record?.email ?? "",
    phone: record?.phone ?? "",
    job_title: record?.job_title ?? "",
    status: record?.status ?? "lead",
  };
}

export function ContactForm({ record, defaultName, defaultOrganizationId, onClose, onSaved }: Props) {
  const organizations = useOrganizations();
  useCloseIfUnreadable([organizations], onClose);
  const save = useSaveContact(record?.id);
  const [addingOrganization, setAddingOrganization] = useState<string | null>(null);
  const { texts } = useLanguage();
  const words = texts.crm.forms;

  const {
    register,
    handleSubmit,
    control,
    setError,
    getValues,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(contactSchema(record)),
    defaultValues: initialValues(record, defaultName, defaultOrganizationId),
  });

  const organizationBlankAllowed = record !== undefined && record.organization_id === null;
  const organizationOptions = organizations.data;

  // Until the list arrives, its picker would look like an empty list.
  if (!organizationOptions) return null;

  async function submit(values: Values) {
    try {
      const saved = await save.mutateAsync({
        name: values.name,
        organization_id: values.organization_id,
        email: values.email || null,
        phone: values.phone || null,
        job_title: values.job_title || null,
        status: values.status,
      });
      toast.success(translated((texts) => texts.crm.forms.contact.saved));
      onSaved?.(saved);
      onClose();
    } catch (error) {
      showSaveError(error, { setError, getValues }, OWN_ERRORS);
    }
  }

  return (
    <FormDialog
      title={record ? words.contact.edit : words.contact.add}
      submitLabel={words.contact.save}
      pending={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit(submit)}
    >
      <Field label={words.labels.name} htmlFor="contact-name" error={fieldError(texts, errors.name)}>
        <input id="contact-name" className="input" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field
        label={words.labels.organization}
        htmlFor="contact-organization"
        error={fieldError(texts, errors.organization_id)}
      >
        <Controller
          control={control}
          name="organization_id"
          render={({ field }) => (
            <RecordPicker
              id="contact-organization"
              label={words.labels.organization}
              kind="organizations"
              value={field.value}
              options={organizationOptions}
              placeholder={organizationBlankAllowed ? texts.shell.none : words.chooseOrganization}
              invalid={!!errors.organization_id}
              onChange={(id) => {
                field.onChange(id);
                clearErrors("organization_id");
              }}
              onAdd={setAddingOrganization}
            />
          )}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label={words.labels.email} htmlFor="contact-email" error={fieldError(texts, errors.email)}>
          <input id="contact-email" className="input" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label={words.labels.phone} htmlFor="contact-phone" error={fieldError(texts, errors.phone)}>
          <input id="contact-phone" className="input" {...register("phone")} />
        </Field>
        <Field label={words.labels.jobTitle} htmlFor="contact-job-title" error={fieldError(texts, errors.job_title)}>
          <input id="contact-job-title" className="input" {...register("job_title")} />
        </Field>
        <Field label={words.labels.status} htmlFor="contact-status" error={fieldError(texts, errors.status)}>
          <select id="contact-status" className="input" {...register("status")}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {texts.crm.statuses[status]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {addingOrganization !== null && (
        <OrganizationForm
          defaultName={addingOrganization}
          onClose={() => setAddingOrganization(null)}
          onSaved={(saved) => {
            setValue("organization_id", saved.id);
            clearErrors("organization_id");
          }}
        />
      )}
    </FormDialog>
  );
}
