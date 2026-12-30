import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "../../components/Field";
import { FormDialog } from "../../components/FormDialog";
import { translated, useLanguage } from "../../lib/language";
import { isWebsite } from "../../lib/validate";
import { useSaveOrganization, type Organization, type OrganizationDetail } from "../queries";
import { errorKey, fieldError, showSaveError, type OwnErrors } from "./server-errors";

const schema = z.object({
  name: z.string().trim().min(1, errorKey("name")),
  website: z
    .string()
    .trim()
    .refine((value) => value === "" || isWebsite(value), errorKey("website")),
  industry: z.string().trim(),
  notes: z.string().trim(),
});

type Values = z.infer<typeof schema>;

const OWN_ERRORS: OwnErrors = { name: "name", website: "website" };

type Props = {
  record?: Organization;
  defaultName?: string;
  onClose: () => void;
  onSaved?: (saved: OrganizationDetail) => void;
};

function initialValues(record?: Organization, defaultName?: string): Values {
  return {
    name: record?.name ?? defaultName ?? "",
    website: record?.website ?? "",
    industry: record?.industry ?? "",
    notes: record?.notes ?? "",
  };
}

export function OrganizationForm({ record, defaultName, onClose, onSaved }: Props) {
  const save = useSaveOrganization(record?.id);
  const { texts } = useLanguage();
  const words = texts.crm.forms;
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initialValues(record, defaultName) });

  async function submit(values: Values) {
    try {
      const saved = await save.mutateAsync({
        name: values.name,
        website: values.website || null,
        industry: values.industry || null,
        notes: values.notes || null,
      });
      toast.success(translated((texts) => texts.crm.forms.organization.saved));
      onSaved?.(saved);
      onClose();
    } catch (error) {
      showSaveError(error, { setError, getValues }, OWN_ERRORS);
    }
  }

  return (
    <FormDialog
      title={record ? words.organization.edit : words.organization.add}
      submitLabel={words.organization.save}
      pending={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit(submit)}
    >
      <Field label={words.labels.name} htmlFor="organization-name" error={fieldError(texts, errors.name)}>
        <input id="organization-name" className="input" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field label={words.labels.website} htmlFor="organization-website" error={fieldError(texts, errors.website)}>
        <input id="organization-website" className="input" aria-invalid={!!errors.website} {...register("website")} />
      </Field>
      <Field label={words.labels.industry} htmlFor="organization-industry" error={fieldError(texts, errors.industry)}>
        <input id="organization-industry" className="input" {...register("industry")} />
      </Field>
      <Field label={words.labels.notes} htmlFor="organization-notes" error={fieldError(texts, errors.notes)}>
        <textarea id="organization-notes" rows={3} className="input" {...register("notes")} />
      </Field>
    </FormDialog>
  );
}
