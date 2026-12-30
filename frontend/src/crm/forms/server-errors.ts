import type { FieldValues, Path, UseFormGetValues, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

import { ApiError, errorText } from "../../lib/api";
import { translated } from "../../lib/language";
import type { Texts } from "../../texts/en";

export type FieldErrorKey = keyof Texts["crm"]["forms"]["errors"];

/**
 * A field's error, as a key into the forms' error texts. The schemas and the server
 * both give keys, and the form writes them in the chosen language when shown.
 */
export function errorKey(key: FieldErrorKey): FieldErrorKey {
  return key;
}

function isErrorKey(errors: Texts["crm"]["forms"]["errors"], key: string): key is FieldErrorKey {
  return key in errors;
}

/** The text for a field's error, if it has one. */
export function fieldError(texts: Texts, error?: { message?: string }): string | undefined {
  const key = error?.message;
  if (!key) return undefined;
  const errors = texts.crm.forms.errors;
  return isErrorKey(errors, key) ? errors[key] : errors.checkField;
}

type Form<T extends FieldValues> = { setError: UseFormSetError<T>; getValues: UseFormGetValues<T> };

/** The form's own error for each field the backend may refuse, by the backend's name for it. */
export type OwnErrors = Partial<Record<string, FieldErrorKey>>;

/** The backend's codes for a refusal other than a field's usual one, and the text for each. */
const REASONS: Partial<Record<string, FieldErrorKey>> = {
  plain_text: "plainText",
  future_close: "futureClose",
  contact_or_deal: "contactOrDeal",
  record_gone: "recordGone",
};

/** The reason's own text if the backend gave one, else the form's usual text for the field. */
function refusalKey(error: ApiError, field: string, own: OwnErrors): FieldErrorKey | undefined {
  const reason = error.codes[field];
  return (reason === undefined ? undefined : REASONS[reason]) ?? own[field];
}

/**
 * Puts the form's own text beside each field the server refused, chosen by why it was
 * refused, never the server's English (G8), and anything else in a message. An error on a field this form doesn't
 * have would otherwise never be seen.
 */
export function showSaveError<T extends FieldValues>(error: unknown, { setError, getValues }: Form<T>, own: OwnErrors) {
  if (error instanceof ApiError && error.kind === "fields") {
    const fields = getValues();
    for (const field of Object.keys(error.fields)) {
      const key = refusalKey(error, field, own);
      if (field in fields) setError(field as Path<T>, { type: "server", message: key ?? "checkField" });
      else toast.error(translated((texts) => (key ? texts.crm.forms.errors[key] : texts.errors.fields)));
    }
    return;
  }
  toast.error(translated((texts) => errorText(error, texts.errors)));
}
