import { de as germanDates } from "date-fns/locale";
import { createContext, createElement, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { de } from "../texts/de";
import { en, type Texts } from "../texts/en";
import {
  ENGLISH_DATES,
  formatDate,
  formatDateTime,
  formatMonth,
  formatMonthShort,
  formatShortDate,
  type DateFormats,
} from "./dates";
import { ENGLISH_LOCALE, count, money, percent, shortMoney } from "./money";

export type LanguageCode = "en" | "de";

export type Language = {
  code: LanguageCode;
  /** The language's name in its own words, as the dropdowns list it (G1). */
  name: string;
  texts: Texts;
  /** For Intl: amounts, counts, percentages and sorting. */
  locale: string;
  dates: DateFormats;
};

/** Adding a language means adding its texts file and a line here (G9). */
export const LANGUAGES: Language[] = [
  { code: "en", name: "English", texts: en, locale: ENGLISH_LOCALE, dates: ENGLISH_DATES },
  {
    code: "de",
    name: "Deutsch",
    texts: de,
    locale: "de-DE",
    dates: { locale: germanDates, date: "dd.MM.yyyy", shortDate: "dd.MM.", dateTime: "dd.MM., HH:mm" },
  },
];

const ENGLISH = LANGUAGES[0];

/** The script at the top of index.html reads this key too, so keep the two in step. */
export const LANGUAGE_KEY = "accountable-language";

export function languageFor(code: string | null): Language {
  return LANGUAGES.find((language) => language.code === code) ?? ENGLISH;
}

/** The choice saved in this browser. English if there isn't one, it can't be read, or it's unknown (G2). */
export function savedLanguage(): Language {
  try {
    return languageFor(localStorage.getItem(LANGUAGE_KEY));
  } catch {
    return ENGLISH;
  }
}

/** Puts the language on the page, for screen readers, and saves the choice if the browser lets it. */
export function keepLanguage(language: Language) {
  document.documentElement.lang = language.code;
  try {
    localStorage.setItem(LANGUAGE_KEY, language.code);
  } catch {
    // Storage can be off or full. The language still shows until the page is reloaded.
  }
}

/** Amounts, counts, percentages and dates, written the way a language writes them (G6). */
export type Formats = ReturnType<typeof formatsFor>;

function formatsFor({ locale, dates }: Language) {
  return {
    money: (value: number) => money(value, locale),
    shortMoney: (value: number) => shortMoney(value, locale),
    count: (value: number) => count(value, locale),
    percent: (value: number) => percent(value, locale),
    date: (value: string) => formatDate(value, dates),
    shortDate: (value: string) => formatShortDate(value, dates),
    dateTime: (value: string) => formatDateTime(value, dates),
    month: (value: string) => formatMonth(value, dates),
    monthShort: (value: string) => formatMonthShort(value, dates),
  };
}

export type LanguageContextValue = {
  language: Language;
  texts: Texts;
  format: Formats;
  setLanguage: (code: LanguageCode) => void;
};

function contextFor(language: Language, setLanguage: (code: LanguageCode) => void): LanguageContextValue {
  return { language, texts: language.texts, format: formatsFor(language), setLanguage };
}

// Without the provider, as in most unit tests, everything shows in English.
const LanguageContext = createContext<LanguageContextValue>(contextFor(ENGLISH, () => undefined));

/** Holds the chosen language. Switching only changes the context, so nothing is read again and nothing typed is lost (G3). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setShown] = useState(savedLanguage);

  const setLanguage = useCallback((code: LanguageCode) => {
    const chosen = languageFor(code);
    keepLanguage(chosen);
    setShown(chosen);
  }, []);

  const value = useMemo(() => contextFor(language, setLanguage), [language, setLanguage]);
  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

type Pick = (texts: Texts) => string;

function Translated({ pick }: { pick: Pick }) {
  return pick(useLanguage().texts);
}

/**
 * A message's text, written in the language chosen while it shows rather than the one
 * when it was sent. A message can outlast a switch, and the screen that sent it (G4).
 */
export function translated(pick: Pick): ReactNode {
  return createElement(Translated, { pick });
}
