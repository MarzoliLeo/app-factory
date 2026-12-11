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
    removeExpiredReminders: async () => undefined,
    dueReminders: async () => due,
    removeReminder: async (_userId: string, eventId: string) => void removed.push(eventId),
  } as unknown as SavedEventRepository;
  return { repository, removed };
}

describe("ReminderSender", () => {
  it("emails each due reminder in the user's language, then forgets it", async () => {
    const sent: Email[] = [];
    const mailer: Mailer = { send: async (email) => void sent.push(email) };
    const { repository, removed } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "it", event, day: "2026-12-12" }]);

    const result = await new ReminderSender(repository, mailer, "https://site.test").run("2026-12-11");

    expect(result).toEqual({ sent: 1, failed: 0 });
    expect(removed).toEqual(["ert:7"]);
    expect(sent[0].to).toBe("a@example.com");
    expect(sent[0].subject).toBe("Domani: Presepe galleggiante");
    expect(sent[0].text).toContain("https://site.test/saved");
  });

  it("keeps a reminder whose email failed, to try again next time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mailer: Mailer = { send: async () => Promise.reject(new Error("SMTP down")) };
    const { repository, removed } = fakeRepository([{ userId: "u1", email: "a@example.com", locale: "en", event, day: "2026-12-11" }]);

    const result = await new ReminderSender(repository, mailer, "https://site.test").run("2026-12-11");

    expect(result).toEqual({ sent: 0, failed: 1 });
    expect(removed).toEqual([]);
  });
});
