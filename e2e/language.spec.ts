import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { SIGNED_IN, addLinkedDeal, chooseTeammate, dropAtEnd, isoDay, resetToSampleData, savedMove } from "./helpers";

test.beforeAll(resetToSampleData);

const FOCUS = "rgb(17, 138, 178)";

/** A date as German writes it: 30.12.2026. */
function germanDate(iso: string) {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
}

/** Named for the person once the backend says who's signed in, in either language. */
function menuButton(page: Page) {
  return page.getByRole("banner").getByRole("button", { name: /^(Menu|Menü)( (for|für) .+)?$/ });
}

/** Chooses a language from the menu, which closes once it's chosen. */
async function chooseInMenu(page: Page, language: "English" | "Deutsch") {
  await menuButton(page).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: language }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

test.describe("on the sign-in screen", () => {
  test.use({ signedIn: false });

  test("starts in English, switches to German with the picker, and keeps it after a reload", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("button", { name: "Language" }).click();
    await page.getByRole("menuitemradio", { name: "Deutsch" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Anmelden" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Anmelden" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sprache" })).toHaveText("Deutsch");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
  });

  test("reaches the language button by Tab, with a focus ring, and its languages by the arrow keys", async ({
    page,
  }) => {
    await page.goto("/");
    const picker = page.getByRole("button", { name: "Language" });
    await expect(picker).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(picker).toBeFocused();
    await expect(picker).toHaveCSS("outline-color", FOCUS);

    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitemradio", { name: "English" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitemradio", { name: "Deutsch" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Anmelden" })).toBeVisible();
  });
});

test("the menu switches to German, which shows on every page and is kept after a reload and signing in again", async ({
  page,
  request,
}) => {
  const closes = isoDay(30);
  const { deal } = await addLinkedDeal(request, "Sprachtest deal", {
    stage: "proposal",
    value: 1234,
    close_date: closes,
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await chooseInMenu(page, "Deutsch");

  await expect(page.getByTestId("summary")).toContainText("überfällig");
  await expect(page.getByRole("navigation", { name: "Bereiche" })).toContainText("Organisationen");
  await expect(page.getByRole("banner").getByText(germanDate(isoDay(0)))).toBeVisible();
  await expect(page.getByRole("region", { name: "Offene Pipeline" })).toContainText(/\d{1,3}(\.\d{3})+\s\$/);

  await page.getByRole("navigation", { name: "Bereiche" }).getByRole("link", { name: "Deals" }).click();
  await expect(page.getByRole("columnheader", { name: "Abschlussdatum" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Deals durchsuchen" }).fill("Sprachtest");
  const row = page.getByRole("row", { name: /Sprachtest deal/ });
  await expect(row).toContainText("1.234 $");
  await expect(row).toContainText(germanDate(closes));
  await expect(row).toContainText("Angebot");

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("button", { name: "Bearbeiten" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Details" })).toContainText("Abschlussdatum");
  await expect(page.getByRole("region", { name: "Verlauf" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Bearbeiten" })).toBeVisible();

  await menuButton(page).click();
  await page.getByRole("menuitem", { name: "Abmelden" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Anmelden" })).toBeVisible();
  await chooseTeammate(page, SIGNED_IN.name);
  // Signing out goes back to the Dashboard (U5), which is still in German.
  await expect(page.getByRole("navigation", { name: "Bereiche" })).toContainText("Organisationen");
  await expect(page.getByTestId("summary")).toContainText("überfällig");
});

test("a move on the board shows in German on the deal's timeline and in recent activity", async ({ page, request }) => {
  const { deal } = await addLinkedDeal(request, "Umzug deal", { stage: "proposal" });
  await page.goto("/pipeline");
  await chooseInMenu(page, "Deutsch");
  await expect(page.getByRole("region", { name: "Verhandlung" })).toBeVisible();

  await savedMove(page, "Umzug deal", () => dropAtEnd(page, "Umzug deal", "negotiation"));

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("region", { name: "Verlauf" })).toContainText("Verschoben von Angebot nach Verhandlung");

  await page.goto("/");
  const recent = page.getByRole("region", { name: "Letzte Aktivitäten" });
  await expect(recent.getByTestId("recent-entry").filter({ hasText: "Umzug deal" })).toContainText(
    "Verschoben von Angebot nach Verhandlung",
  );
});

test("switching back to English shows exactly the English texts and formats again", async ({ page, request }) => {
  const closes = isoDay(30);
  const { deal } = await addLinkedDeal(request, "Back again deal", {
    stage: "proposal",
    value: 1234,
    close_date: closes,
  });

  await page.goto(`/deals/${deal.id}`);
  await chooseInMenu(page, "Deutsch");
  await expect(page.getByRole("region", { name: "Details" })).toContainText("1.234 $");

  await chooseInMenu(page, "English");
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("$1,234");
  await expect(details).toContainText("Close date");
  await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const [year, month, day] = closes.split("-").map(Number);
  const english = new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  await expect(details).toContainText(english);
});
