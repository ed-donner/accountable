import { afterEach, describe, expect, it, vi } from "vitest";

import { formatDate, formatDateTime, formatMonth, formatMonthShort, formatShortDate, todayIso } from "./dates";
import { languageFor } from "./language";

const GERMAN = languageFor("de").dates;

afterEach(() => {
  vi.unstubAllEnvs();
});

const ZONES = ["America/Los_Angeles", "America/New_York", "UTC", "Asia/Tokyo", "Asia/Kolkata", "Pacific/Auckland"];

describe("plain dates", () => {
  it("read as written", () => {
    expect(formatDate("2026-10-31")).toBe("Oct 31, 2026");
    expect(formatShortDate("2026-10-31")).toBe("Oct 31");
  });

  it.each(ZONES)("don't shift near midnight in %s", (zone) => {
    vi.stubEnv("TZ", zone);
    expect(formatDate("2026-01-01")).toBe("Jan 1, 2026");
    expect(formatDate("2026-12-31")).toBe("Dec 31, 2026");
  });
});

describe("times", () => {
  it("show as local time", () => {
    vi.stubEnv("TZ", "America/New_York");
    expect(formatDateTime("2026-10-31T19:20:00Z")).toBe("Oct 31, 3:20 PM");
  });

  it("show as local time on the other side of the world", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    expect(formatDateTime("2026-10-31T19:20:00Z")).toBe("Nov 1, 4:20 AM");
  });
});

describe("months", () => {
  it("are named in English by default", () => {
    expect(formatMonthShort("2026-10")).toBe("Oct");
    expect(formatMonth("2026-10")).toBe("October");
    expect(formatMonth("2026-10-31")).toBe("October");
  });
});

describe("in German", () => {
  it("write plain dates with dots", () => {
    expect(formatDate("2026-10-31", GERMAN)).toBe("31.10.2026");
    expect(formatShortDate("2026-10-12", GERMAN)).toBe("12.10.");
  });

  it.each(ZONES)("don't shift near midnight in %s", (zone) => {
    vi.stubEnv("TZ", zone);
    expect(formatDate("2026-01-01", GERMAN)).toBe("01.01.2026");
    expect(formatDate("2026-12-31", GERMAN)).toBe("31.12.2026");
  });

  it("write times on a 24-hour clock", () => {
    vi.stubEnv("TZ", "America/New_York");
    expect(formatDateTime("2026-10-31T19:20:00Z", GERMAN)).toBe("31.10., 15:20");
  });

  it("name the months in German", () => {
    expect(formatMonthShort("2026-10", GERMAN)).toBe("Okt.");
    expect(formatMonth("2026-10", GERMAN)).toBe("Oktober");
  });
});

describe("todayIso", () => {
  it("uses the local date, not the UTC one", () => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    expect(todayIso(new Date("2026-11-01T03:00:00Z"))).toBe("2026-10-31");
  });
});
