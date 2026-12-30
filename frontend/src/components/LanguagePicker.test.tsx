import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LANGUAGE_KEY, LanguageProvider, useLanguage } from "../lib/language";
import { user } from "../test-utils";
import { LanguagePicker } from "./LanguagePicker";

function SignOutText() {
  return <p>{useLanguage().texts.shell.signOut}</p>;
}

function showPicker() {
  render(
    <LanguageProvider>
      <LanguagePicker />
      <SignOutText />
    </LanguageProvider>,
  );
}

function picker() {
  return screen.getByRole("button", { name: "Language" });
}

function languages() {
  return within(screen.getByRole("menu"))
    .getAllByRole("menuitemradio")
    .map((item) => `${item.textContent}${item.getAttribute("aria-checked") === "true" ? " (checked)" : ""}`);
}

describe("the language picker", () => {
  it("shows the current language, and is labeled Language for screen readers", () => {
    showPicker();
    expect(picker().textContent).toBe("English");
  });

  it("lists each language in its own name, with a check by the current one", async () => {
    showPicker();
    await user().click(picker());
    expect(languages()).toEqual(["English (checked)", "Deutsch"]);
  });

  it("switches at once, saves the choice and closes", async () => {
    showPicker();
    await user().click(picker());
    await user().click(screen.getByRole("menuitemradio", { name: "Deutsch" }));

    expect(screen.getByText("Abmelden")).toBeTruthy();
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("de");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Sprache" }).textContent).toBe("Deutsch");
  });

  it("is reached by Tab, and its languages by the arrow keys", async () => {
    showPicker();
    const keys = user();
    await keys.tab();
    expect(document.activeElement).toBe(picker());
    await keys.keyboard("{Enter}");
    await keys.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toBe("Deutsch");
    await keys.keyboard("{Enter}");
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("de");
  });
});
