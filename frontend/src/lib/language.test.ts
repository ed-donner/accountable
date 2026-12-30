import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  LANGUAGES,
  LANGUAGE_KEY,
  LanguageProvider,
  savedLanguage,
  translated,
  useLanguage,
  type LanguageCode,
} from "./language";

function storageRefuses(method: "getItem" | "setItem") {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException("The storage is off", "SecurityError");
  });
}

describe("the saved language", () => {
  it("is English when nothing has been saved", () => {
    expect(savedLanguage().code).toBe("en");
  });

  it("is English when storage can't be read", () => {
    storageRefuses("getItem");
    expect(savedLanguage().code).toBe("en");
  });

  it("is English when the saved choice names a language Accountable doesn't have", () => {
    localStorage.setItem(LANGUAGE_KEY, "fr");
    expect(savedLanguage().code).toBe("en");
  });

  it("reads back a choice", () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    expect(savedLanguage().code).toBe("de");
  });
});

describe("the languages", () => {
  it("are English and German, each named in its own words", () => {
    expect(LANGUAGES.map((language) => [language.code, language.name])).toEqual([
      ["en", "English"],
      ["de", "Deutsch"],
    ]);
  });
});

/** Shows a text, a date and an amount from the language, with a button for each language. */
function Sample() {
  const { texts, format, setLanguage } = useLanguage();
  return createElement(
    "div",
    null,
    createElement("p", null, `${texts.shell.signOut} ${format.date("2026-10-31")} ${format.money(48000)}`),
    ...LANGUAGES.map(({ code }) => createElement("button", { key: code, onClick: () => setLanguage(code) }, code)),
  );
}

function choose(code: LanguageCode) {
  fireEvent.click(screen.getByRole("button", { name: code }));
}

describe("the language provider", () => {
  it("shows English by default", () => {
    render(createElement(LanguageProvider, null, createElement(Sample)));
    expect(screen.getByText("Sign out Oct 31, 2026 $48,000")).toBeTruthy();
  });

  it("starts in the saved language", () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    render(createElement(LanguageProvider, null, createElement(Sample)));
    // Testing Library reads Intl's non-breaking space as a plain one.
    expect(screen.getByText("Abmelden 31.10.2026 48.000 $")).toBeTruthy();
  });

  it("switches at once, saves the choice and sets the page's lang", () => {
    render(createElement(LanguageProvider, null, createElement(Sample)));
    choose("de");
    expect(screen.getByText(/^Abmelden/)).toBeTruthy();
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("de");
    expect(document.documentElement.lang).toBe("de");

    choose("en");
    expect(screen.getByText(/^Sign out/)).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });

  it("still switches when storage refuses the choice", () => {
    storageRefuses("setItem");
    render(createElement(LanguageProvider, null, createElement(Sample)));
    choose("de");
    expect(screen.getByText(/^Abmelden/)).toBeTruthy();
  });

  it("rewrites a message already on screen, made before the switch (G4)", () => {
    const message = translated((texts) => texts.errors.moveFailed);
    render(createElement(LanguageProvider, null, createElement(Sample), createElement("output", null, message)));
    expect(screen.getByRole("status").textContent).toBe("Couldn't move that deal, so it's back where it was.");
    choose("de");
    expect(screen.getByRole("status").textContent).toBe(LANGUAGES[1].texts.errors.moveFailed);
  });

  it("leaves English in place without a provider", () => {
    render(createElement(Sample));
    expect(screen.getByText(/^Sign out/)).toBeTruthy();
  });
});

describe("the script at the top of index.html", () => {
  const page = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../index.html"), "utf8");
  const script = page.match(/<script>([\s\S]*?)<\/script>/)![1];

  function runScript() {
    // Indirect eval runs it as the page would: as a classic script, at the top level.
    (0, eval)(script);
  }

  it.each([
    ["nothing saved", null, "en"],
    ["German saved", "de", "de"],
    ["English saved", "en", "en"],
    ["a language Accountable doesn't have", "fr", "en"],
  ])("sets the page's lang with %s", (_case, saved, lang) => {
    document.documentElement.lang = "xx";
    if (saved) localStorage.setItem(LANGUAGE_KEY, saved);
    runScript();
    expect(document.documentElement.lang).toBe(lang);
  });

  it("leaves English when storage can't be read", () => {
    storageRefuses("getItem");
    runScript();
    expect(document.documentElement.lang).toBe("en");
  });

  it("knows every language lib/language.ts has", () => {
    for (const { code } of LANGUAGES) {
      localStorage.setItem(LANGUAGE_KEY, code);
      runScript();
      expect(document.documentElement.lang).toBe(code);
    }
  });
});
