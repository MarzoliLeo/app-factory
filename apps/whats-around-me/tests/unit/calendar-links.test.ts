import { describe, expect, it } from "vitest";

import { CalendarLinks } from "../../app/services/calendar/calendar-links";

const links = new CalendarLinks("a-secret-only-for-tests");

function query(link: string): URLSearchParams {
  return new URL(link, "https://example.com").searchParams;
}

describe("calendar links", () => {
  it("open the file of the event they were made for", async () => {
    const link = await links.create("user-1", "ert:42");
    expect(link).toMatch(/^\/saved\/ert%3A42\/calendar\.ics\?/);
    expect(await links.owner("ert:42", query(link))).toBe("user-1");
  });

  it("do not open another event, or another person's", async () => {
    const signed = query(await links.create("user-1", "ert:42"));
    expect(await links.owner("ert:43", signed)).toBeNull();
    signed.set("user", "user-2");
    expect(await links.owner("ert:42", signed)).toBeNull();
  });

  it("are refused when signed with another secret, broken or unsigned", async () => {
    const foreign = await new CalendarLinks("another-secret").create("user-1", "ert:42");
    expect(await links.owner("ert:42", query(foreign))).toBeNull();
    expect(await links.owner("ert:42", new URLSearchParams({ user: "user-1", signature: "xyz" }))).toBeNull();
    expect(await links.owner("ert:42", new URLSearchParams())).toBeNull();
  });
});
