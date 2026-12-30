import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "../../lib/api";
import { inGerman, messages } from "../../test-utils";
import { de } from "../../texts/de";
import { en } from "../../texts/en";
import { fieldError, showSaveError, type OwnErrors } from "./server-errors";

function form() {
  const parts = { setError: vi.fn(), getValues: vi.fn(() => ({ name: "Acme", website: "" })) };
  return parts as unknown as Parameters<typeof showSaveError>[1];
}

const OWN: OwnErrors = { name: "name", website: "website", deal_id: "recordGone" };

function refused(fields: Record<string, string>, codes: Record<string, string> = {}) {
  return new ApiError("fields", "Check the form.", fields, codes);
}

describe("showSaveError", () => {
  it("puts the form's own error beside a field the form has", () => {
    const failure = vi.spyOn(toast, "error");
    const shown = form();
    showSaveError(refused({ name: "Whatever the backend says" }), shown, OWN);
    expect(shown.setError).toHaveBeenCalledWith("name", { type: "server", message: "name" });
    expect(failure).not.toHaveBeenCalled();
  });

  it("writes why the server refused a field, when that isn't the field's usual error", () => {
    const shown = form();
    showSaveError(refused({ name: "Use plain text here" }, { name: "plain_text" }), shown, OWN);
    expect(shown.setError).toHaveBeenCalledWith("name", { type: "server", message: "plainText" });
    expect(fieldError(de, { message: "plainText" })).toBe("Verwende hier nur einfachen Text");
  });

  it("writes the reason in a message for a field the form doesn't have", () => {
    inGerman();
    const failure = vi.spyOn(toast, "error");
    showSaveError(
      refused({ contact_id: "Choose a contact or a deal, not both" }, { contact_id: "contact_or_deal" }),
      form(),
      OWN,
    );
    expect(messages(failure)).toEqual(["Wähle einen Kontakt oder einen Deal, nicht beides"]);
  });

  it("falls back to the field's usual error for a code it doesn't know", () => {
    const shown = form();
    showSaveError(refused({ name: "Something new" }, { name: "something_new" }), shown, OWN);
    expect(shown.setError).toHaveBeenCalledWith("name", { type: "server", message: "name" });
  });

  it("asks to check a field that has no error of its own", () => {
    const shown = form();
    showSaveError(refused({ website: "Use plain text here" }), shown, {});
    expect(shown.setError).toHaveBeenCalledWith("website", { type: "server", message: "checkField" });
  });

  it("shows a message for a field the form doesn't have, where it would otherwise never be seen", () => {
    const failure = vi.spyOn(toast, "error");
    const shown = form();
    showSaveError(refused({ deal_id: "That record no longer exists" }), shown, OWN);
    expect(shown.setError).not.toHaveBeenCalled();
    expect(messages(failure)).toEqual(["That record no longer exists"]);
  });

  it("shows the general error for a field nothing knows, never the backend's English", () => {
    inGerman();
    const failure = vi.spyOn(toast, "error");
    showSaveError(refused({ body: "Check this field" }), form(), OWN);
    expect(messages(failure)).toEqual(["Prüfe das Formular."]);
  });

  it("handles a mix of the two", () => {
    const failure = vi.spyOn(toast, "error");
    const shown = form();
    showSaveError(refused({ website: "Enter a website", body: "Check this field" }), shown, OWN);
    expect(shown.setError).toHaveBeenCalledOnce();
    expect(messages(failure)).toEqual(["Check the form."]);
  });

  it("shows anything else by its kind, in the chosen language", () => {
    inGerman();
    const failure = vi.spyOn(toast, "error");
    showSaveError(new ApiError("server", "Something went wrong."), form(), OWN);
    expect(messages(failure)).toEqual(["Etwas ist schiefgelaufen."]);
  });

  it("copes with an error that isn't an Error", () => {
    const failure = vi.spyOn(toast, "error");
    showSaveError("odd", form(), OWN);
    expect(messages(failure)).toEqual(["Something went wrong."]);
  });
});

describe("fieldError", () => {
  it("writes a field's error key in the chosen language", () => {
    expect(fieldError(en, { message: "name" })).toBe("Enter a name");
    expect(fieldError(de, { message: "name" })).toBe("Gib einen Namen ein");
  });

  it("has nothing to say without an error", () => {
    expect(fieldError(en, undefined)).toBeUndefined();
  });

  it("asks to check the field for a key it doesn't know", () => {
    expect(fieldError(en, { message: "something else" })).toBe("Check this field");
  });
});
