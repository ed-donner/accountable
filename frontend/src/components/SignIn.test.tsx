import { AuthApiError } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../lib/api";
import { LANGUAGE_KEY, LanguageProvider } from "../lib/language";
import { signOut } from "../lib/session";
import { mockApi, startSignedIn, user } from "../test-utils";
import { SignedIn as LocalSignedIn } from "./SignIn";

const supabase = await vi.hoisted(async () => (await import("../test-supabase")).fakeSupabase());

vi.mock("@supabase/supabase-js", async (original) => ({
  ...(await original<typeof import("@supabase/supabase-js")>()),
  createClient: () => supabase.client,
}));

const TEAMMATES = [
  { id: "u-alex", name: "Alex Rivera", email: "alex.rivera@accountable.example", initials: "AR" },
  { id: "u-dana", name: "Dana Whitfield", email: "dana.whitfield@accountable.example", initials: "DW" },
  { id: "u-theo", name: "Theo Brandt", email: "theo.brandt@accountable.example", initials: "TB" },
  { id: "u-robin", name: "robin@accountable.example", email: "robin@accountable.example", initials: "R" },
];

type Screen = { SignedIn: typeof LocalSignedIn; Language: typeof LanguageProvider };

const LOCAL_COPY: Screen = { SignedIn: LocalSignedIn, Language: LanguageProvider };

/** A fresh copy of the screen, as a page load of the shared app would give, with its own copy of the language. */
async function loadSharedApp(): Promise<Screen> {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_URL", "https://team.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  return {
    SignedIn: (await import("./SignIn")).SignedIn,
    Language: (await import("../lib/language")).LanguageProvider,
  };
}

function renderSignedIn({ SignedIn, Language }: Screen, children: ReactNode = <p>The app</p>) {
  render(
    <Language>
      <SignedIn>{children}</SignedIn>
    </Language>,
  );
}

beforeEach(() => {
  supabase.reset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  window.history.replaceState({}, "", "/");
});

describe("the shared app's sign-in", () => {
  async function openSignIn() {
    renderSignedIn(await loadSharedApp());
    act(() => supabase.load(null));
    return vi.spyOn(supabase.auth, "signInWithPassword");
  }

  async function fillIn(email: string, password: string) {
    await user().type(screen.getByLabelText("Email"), email);
    await user().type(screen.getByLabelText("Password"), password);
  }

  it("shows nothing while it checks for a saved session", async () => {
    renderSignedIn(await loadSharedApp());
    expect(document.body.textContent).toBe("");
  });

  it("asks for an email and password, under the wordmark", async () => {
    await openSignIn();
    expect(screen.getByText("Accountable")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
    expect(screen.getByLabelText("Email").getAttribute("type")).toBe("email");
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });

  it("says which field is missing", async () => {
    const signIn = await openSignIn();
    await user().click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter your email")).toBeTruthy();
    expect(screen.getByText("Enter your password")).toBeTruthy();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("signs in on Enter, and opens the app", async () => {
    const signIn = await openSignIn();
    await fillIn("alex@team.example", "right{Enter}");
    expect(await screen.findByText("The app")).toBeTruthy();
    expect(signIn).toHaveBeenCalledWith({ email: "alex@team.example", password: "right" });
  });

  it("signs in once, however quickly the button is pressed", async () => {
    const signIn = await openSignIn();
    signIn.mockReturnValue(new Promise(() => undefined));
    await fillIn("alex@team.example", "right");
    const button = screen.getByRole("button", { name: "Sign in" });

    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(true));
    expect(signIn).toHaveBeenCalledOnce();
  });

  it("keeps the email after a wrong password, and says so", async () => {
    const signIn = await openSignIn();
    signIn.mockResolvedValue({ error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials") });
    await fillIn("alex@team.example", "wrong{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe("That email and password don't match.");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("alex@team.example");
    expect(screen.queryByText("The app")).toBeNull();
  });

  it("says the session has ended when Supabase ends it", async () => {
    renderSignedIn(await loadSharedApp());
    act(() => supabase.load({ access_token: "supabase-token" }));
    expect(screen.getByText("The app")).toBeTruthy();

    act(() => supabase.end());

    expect(screen.getByRole("alert").textContent).toBe("Your session has ended. Sign in again.");
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });
});

describe("the sign-in screen in German", () => {
  async function openSignIn() {
    renderSignedIn(await loadSharedApp());
    act(() => supabase.load(null));
    return vi.spyOn(supabase.auth, "signInWithPassword");
  }

  async function chooseGerman() {
    await user().click(screen.getByRole("button", { name: "Language" }));
    await user().click(screen.getByRole("menuitemradio", { name: "Deutsch" }));
  }

  it("switches with the picker, and keeps what's typed (G3)", async () => {
    await openSignIn();
    await user().type(screen.getByLabelText("Email"), "alex@team.example");

    await chooseGerman();

    expect(screen.getByRole("heading", { level: 1, name: "Anmelden" })).toBeTruthy();
    expect((screen.getByLabelText("E-Mail") as HTMLInputElement).value).toBe("alex@team.example");
    expect(screen.getByLabelText("Passwort")).toBeTruthy();
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("de");
  });

  it("starts in the language saved in this browser", async () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    await openSignIn();
    expect(screen.getByRole("button", { name: "Sprache" }).textContent).toBe("Deutsch");
    expect(screen.getByRole("button", { name: "Anmelden" })).toBeTruthy();
  });

  it("says which field is missing in German", async () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    await openSignIn();
    await user().click(screen.getByRole("button", { name: "Anmelden" }));
    expect(await screen.findByText("Gib deine E-Mail-Adresse ein")).toBeTruthy();
    expect(screen.getByText("Gib dein Passwort ein")).toBeTruthy();
  });

  it("gives U2's message in German", async () => {
    const signIn = await openSignIn();
    signIn.mockResolvedValue({ error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials") });
    await chooseGerman();
    await user().type(screen.getByLabelText("E-Mail"), "alex@team.example");
    await user().type(screen.getByLabelText("Passwort"), "wrong{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe("E-Mail-Adresse und Passwort passen nicht zusammen.");
  });

  it("gives U6's message in German, and switches it with the language", async () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    renderSignedIn(await loadSharedApp());
    act(() => supabase.load({ access_token: "supabase-token" }));
    act(() => supabase.end());

    expect(screen.getByRole("alert").textContent).toBe("Deine Sitzung ist abgelaufen. Melde dich erneut an.");

    await user().click(screen.getByRole("button", { name: "Sprache" }));
    await user().click(screen.getByRole("menuitemradio", { name: "English" }));
    expect(screen.getByRole("alert").textContent).toBe("Your session has ended. Sign in again.");
  });

  it("writes the local copy's line in German", async () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    mockApi({ "GET /local/teammates": TEAMMATES });
    renderSignedIn(LOCAL_COPY);
    expect(
      await screen.findByText("Das ist eine lokale Kopie mit erfundenen Daten. Wähle, als wer du dich anmeldest."),
    ).toBeTruthy();
  });
});

describe("the local copy's sign-in", () => {
  it("lists the four made-up teammates, with their initials, names and emails", async () => {
    mockApi({ "GET /local/teammates": TEAMMATES });
    renderSignedIn(LOCAL_COPY);

    expect(await screen.findByText("Alex Rivera")).toBeTruthy();
    expect(screen.getByText("This is a local copy with made-up data. Choose who to sign in as.")).toBeTruthy();
    // The teammates are listed below the language picker.
    const buttons = within(screen.getByRole("list")).getAllByRole("button");
    expect(buttons).toHaveLength(4);
    expect(buttons.map((button) => button.querySelector("[aria-hidden]")?.textContent)).toEqual([
      "AR",
      "DW",
      "TB",
      "R",
    ]);
    expect(screen.getByRole("button", { name: "Alex Rivera alex.rivera@accountable.example" })).toBe(buttons[0]);
    expect(screen.getByRole("button", { name: "Dana Whitfield dana.whitfield@accountable.example" })).toBe(buttons[1]);
    expect(screen.getByRole("button", { name: "Theo Brandt theo.brandt@accountable.example" })).toBe(buttons[2]);
  });

  it("shows the email once in place of a name for someone with no display name", async () => {
    mockApi({ "GET /local/teammates": [TEAMMATES[3]] });
    renderSignedIn(LOCAL_COPY);
    expect(await screen.findByRole("button", { name: "robin@accountable.example" })).toBeTruthy();
    expect(screen.getAllByText("robin@accountable.example")).toHaveLength(1);
  });

  it("signs in as the teammate chosen, once, at the address it was opened at", async () => {
    window.history.replaceState({}, "", "/deals/7");
    const calls = mockApi({
      "GET /local/teammates": TEAMMATES,
      "POST /local/sign-in": { token: "token-for-dana" },
    });
    renderSignedIn(LOCAL_COPY, <p>Signed in at {window.location.pathname}</p>);
    const dana = await screen.findByRole("button", { name: /Dana Whitfield/ });

    fireEvent.click(dana);
    fireEvent.click(dana);

    expect(await screen.findByText("Signed in at /deals/7")).toBeTruthy();
    expect(calls.filter((call) => call.path === "/local/sign-in")).toEqual([
      { method: "POST", path: "/local/sign-in", body: { user_id: "u-dana" } },
    ]);
    expect(localStorage.getItem("accountable-session")).toBe("token-for-dana");
  });

  it("says why when signing in fails", async () => {
    mockApi({
      "GET /local/teammates": TEAMMATES,
      "POST /local/sign-in": () => ({ status: 401, body: { detail: "Sign in to use Accountable." } }),
    });
    renderSignedIn(LOCAL_COPY);
    await user().click(await screen.findByRole("button", { name: /Theo Brandt/ }));
    // The backend's own words are for the API, so the screen says it in the chosen language (G8).
    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't sign in. Try again.");
  });

  it("says when Accountable can't be reached, and lists the teammates once it's back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });
    renderSignedIn(LOCAL_COPY);
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Can't reach Accountable. Check that it's still running.",
    );

    mockApi({ "GET /local/teammates": TEAMMATES });
    await act(() => vi.advanceTimersByTimeAsync(3000));

    expect(await screen.findByText("Alex Rivera")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says when the teammates can't be read for another reason", async () => {
    mockApi({ "GET /local/teammates": () => ({ status: 500, body: { detail: "Something went wrong." } }) });
    renderSignedIn(LOCAL_COPY);
    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't load this.");
  });
});

describe("SignedIn", () => {
  function Deals() {
    const deals = useQuery({ queryKey: ["deals"], queryFn: () => api<{ name: string }[]>("/deals") });
    return <p>{deals.data ? deals.data.map((deal) => deal.name).join(", ") : "Loading the deals"}</p>;
  }

  it("shows the app straight away with a saved session", async () => {
    startSignedIn();
    renderSignedIn(LOCAL_COPY);
    expect(screen.getByText("The app")).toBeTruthy();
  });

  it("shows the sign-in screen with U6's message when the backend refuses the token", async () => {
    startSignedIn("expired");
    mockApi({
      "GET /deals": () => ({ status: 401, body: { detail: "Sign in to use Accountable." } }),
      "GET /local/teammates": TEAMMATES,
    });
    renderSignedIn(LOCAL_COPY, <Deals />);

    expect((await screen.findByRole("alert")).textContent).toBe("Your session has ended. Sign in again.");
    expect(within(screen.getByRole("main")).getByRole("heading", { name: "Sign in" })).toBeTruthy();
    expect(await screen.findByText("Alex Rivera")).toBeTruthy();
  });

  it("shows nothing read in one session to whoever signs in next", async () => {
    startSignedIn("alex-token");
    mockApi({ "GET /deals": [{ name: "Alex's deal" }], "GET /local/teammates": TEAMMATES });
    renderSignedIn(LOCAL_COPY, <Deals />);
    expect(await screen.findByText("Alex's deal")).toBeTruthy();

    await act(() => signOut());
    expect(await screen.findByText("Alex Rivera")).toBeTruthy();
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    act(() => startSignedIn("dana-token"));

    expect(screen.getByText("Loading the deals")).toBeTruthy();
    expect(screen.queryByText("Alex's deal")).toBeNull();
  });
});
