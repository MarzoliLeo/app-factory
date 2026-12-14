import { describe, expect, it, vi } from "vitest";

import type { Event } from "../../app/models/event";
import type { Email, Mailer } from "../../app/services/mail/mailer";
import { ReminderSender } from "../../app/services/saved/reminder-sender";
import type { DueReminder, SavedEventRepository } from "../../app/services/saved/saved-event-repository";

const event = {
  id: "ert:7",
  title: "Presepe galleggiante",
  openingHours: "9:00–19:00",
  venueName: "Porto canale",
  address: "Cesenatico",
  latitude: 44.2,
  longitude: 12.4,
  source: { provider: "ert", url: "https://example.com/presepe" },
} as Event;

function fakeRepository(due: DueReminder[]) {
  const removed: string[] = [];
  const repository = {
    dueReminders: async () => due,
    removeReminder: async (_userId: string, eventId: string) => void removed.push(eventId),
  } as unknown as SavedEventRepository;
  return { repository, removed };
}

describe("ReminderSender", () => {
  it("emails each due reminder in the user's language, then forgets it", async () => {
    const sent: Email[] = [];
    const mailer: Mailer = { send: async (email) => void sent.push(email) };
    const { repository, removed } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "it", event, day: "2026-12-12", timeZone: "Europe/Rome" }]);

    const result = await new ReminderSender(repository, mailer, "https://site.test").run(new Date("2026-12-11T06:00:00Z"));

    expect(result).toEqual({ sent: 1, failed: 0 });
    expect(removed).toEqual(["ert:7"]);
    expect(sent[0].to).toBe("a@example.com");
    expect(sent[0].subject).toBe("Domani: Presepe galleggiante");
    expect(sent[0].text).toContain("https://site.test/saved");
  });

  it("keeps a reminder whose email failed, to try again next time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mailer: Mailer = { send: async () => Promise.reject(new Error("SMTP down")) };
    const { repository, removed } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "en", event, day: "2026-12-11", timeZone: "Europe/Rome" }]);

    const result = await new ReminderSender(repository, mailer, "https://site.test").run(new Date("2026-12-11T06:00:00Z"));

    expect(result).toEqual({ sent: 0, failed: 1 });
    expect(removed).toEqual([]);
  });

  it("writes today or tomorrow by the user's own clock", async () => {
    const sent: Email[] = [];
    const mailer: Mailer = { send: async (email) => void sent.push(email) };
    // 12:00 UTC on the 11th is 07:00 in New York: the event on the 12th is tomorrow there.
    const { repository } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "en", event, day: "2026-12-12", timeZone: "America/New_York" }]);

    await new ReminderSender(repository, mailer, "https://site.test").run(new Date("2026-12-11T12:00:00Z"));

    expect(sent[0].subject).toBe("Tomorrow: Presepe galleggiante");
  });

  it("drops, without emailing, a reminder whose event has passed for the user", async () => {
    const sent: Email[] = [];
    const mailer: Mailer = { send: async (email) => void sent.push(email) };
    const { repository, removed } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "it", event, day: "2026-12-10", timeZone: "Europe/Rome" }]);

    const result = await new ReminderSender(repository, mailer, "https://site.test").run(new Date("2026-12-11T06:00:00Z"));

    expect(result).toEqual({ sent: 0, failed: 0 });
    expect(sent).toEqual([]);
    expect(removed).toEqual(["ert:7"]);
  });
});
