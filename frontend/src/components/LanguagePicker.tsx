import { Check, Languages } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { LANGUAGES, useLanguage, type LanguageCode } from "../lib/language";

export const MENU_ITEM =
  "flex h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 outline-none data-highlighted:bg-page";

function isLanguage(value: string): value is LanguageCode {
  return LANGUAGES.some((language) => language.code === value);
}

/** Every language in its own name, with a check mark beside the chosen one (G1). For inside a dropdown menu. */
export function LanguageChoices({ labelledBy }: { labelledBy?: string }) {
  const { language, setLanguage } = useLanguage();
  return (
    <DropdownMenu.RadioGroup
      aria-labelledby={labelledBy}
      value={language.code}
      onValueChange={(value) => isLanguage(value) && setLanguage(value)}
    >
      {LANGUAGES.map((choice) => (
        <DropdownMenu.RadioItem key={choice.code} value={choice.code} lang={choice.code} className={MENU_ITEM}>
          {choice.name}
          <DropdownMenu.ItemIndicator className="ml-auto inline-flex">
            <Check size={15} aria-hidden="true" />
          </DropdownMenu.ItemIndicator>
        </DropdownMenu.RadioItem>
      ))}
    </DropdownMenu.RadioGroup>
  );
}

/** The sign-in screen's language dropdown, so the language can be changed before signing in. */
export function LanguagePicker() {
  const { language, texts } = useLanguage();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={texts.shell.language}
        className="btn btn-secondary h-8 gap-1.5 bg-page px-2.5 text-[13px] leading-[18px]"
      >
        <Languages size={15} aria-hidden="true" />
        {language.name}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-44 rounded-card bg-raised p-1.5 shadow-(--shadow-popover)"
        >
          <LanguageChoices />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
