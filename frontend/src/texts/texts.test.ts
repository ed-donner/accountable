import { describe, expect, it } from "vitest";

import { de } from "./de";
import { en } from "./en";

type Tree = { [key: string]: unknown };

/** Every text as path and value, with each function called on sample values. */
function leaves(tree: Tree, path = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] => {
    const at = path ? `${path}.${key}` : key;
    if (typeof value === "string") return [[at, value]];
    if (typeof value === "function") return [[at, String(value(2, 3, 4))]];
    return leaves(value as Tree, at);
  });
}

/** Texts German writes the same way, because German CRMs keep these words (G11) or they hold no words at all. */
const MEANT_TO_MATCH = new Set([
  "shell.sections.dashboard",
  "shell.sections.deals",
  "shell.sections.pipeline",
  "shell.themes.system",
  "crm.statuses.lead",
  "crm.columns.name",
  "crm.columns.website",
  "crm.columns.status",
  "crm.record.details",
  "crm.record.deals",
  "crm.forms.labels.name",
  "crm.forms.labels.website",
  "crm.forms.labels.status",
  "crm.search.headings.deals",
  "crm.pipeline.card",
  "crm.dashboard.followUps",
  "crm.dashboard.lastMonth",
  "crm.charts.funnelStage",
]);

describe("the German texts", () => {
  const english = new Map(leaves(en));
  const german = leaves(de);

  it("have every English text and no other", () => {
    expect(german.map(([path]) => path)).toEqual([...english.keys()]);
  });

  it.each(german.filter(([path]) => !MEANT_TO_MATCH.has(path)))("%s is translated", (path, text) => {
    expect(text).not.toBe(english.get(path));
  });

  it("use du, never Sie", () => {
    for (const [path, text] of german) expect(text, path).not.toMatch(/\b(Sie|Ihr|Ihre|Ihnen)\b/);
  });

  it("have no exclamation marks, in either language", () => {
    for (const [path, text] of [...german, ...english]) expect(text, path).not.toContain("!");
  });
});

describe("texts that count", () => {
  it.each([
    [0, "0 open deals", "0 offene Deals"],
    [1, "1 open deal", "1 offener Deal"],
    [2, "2 open deals", "2 offene Deals"],
  ])("say %i open deals in each language", (count, english, german) => {
    expect(en.crm.dashboard.openDeals(count)).toBe(english);
    expect(de.crm.dashboard.openDeals(count)).toBe(german);
  });

  it.each([
    [0, "0 deals", "0 Deals"],
    [1, "1 deal", "1 Deal"],
    [2, "2 deals", "2 Deals"],
  ])("say %i deals in each language", (count, english, german) => {
    expect(en.crm.charts.deals(count)).toBe(english);
    expect(de.crm.charts.deals(count)).toBe(german);
  });

  it("write German counts with its separators", () => {
    expect(de.crm.charts.deals(1000)).toBe("1.000 Deals");
  });

  it("write the dashboard's summary for none, one and many", () => {
    expect(en.crm.dashboard.summary(0, 0)).toBe("No follow-ups overdue and no deals running late.");
    expect(en.crm.dashboard.summary(1, 2)).toBe("1 follow-up overdue and 2 deals running late.");
    expect(de.crm.dashboard.summary(0, 0)).toBe("Keine Follow-ups überfällig und kein Deal verspätet.");
    expect(de.crm.dashboard.summary(1, 2)).toBe("1 Follow-up überfällig und 2 Deals verspätet.");
    expect(de.crm.dashboard.summary(2, 1)).toBe("2 Follow-ups überfällig und 1 Deal verspätet.");
  });

  it("write a contact's delete message for one and many", () => {
    expect(en.crm.delete.contact(1, 2)).toBe(
      "Their 1 deal will stay, with no main contact. 2 activities logged on this contact will be deleted. This can't be undone.",
    );
    expect(de.crm.delete.contact(1, 1)).toBe(
      "1 Deal bleibt erhalten, ohne Hauptkontakt. 1 Aktivität zu diesem Kontakt wird gelöscht. Das lässt sich nicht rückgängig machen.",
    );
    expect(de.crm.delete.contact(2, 0)).toBe(
      "2 Deals bleiben erhalten, ohne Hauptkontakt. 0 Aktivitäten zu diesem Kontakt werden gelöscht. Das lässt sich nicht rückgängig machen.",
    );
  });
});
