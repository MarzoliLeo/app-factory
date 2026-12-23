import { describe, expect, it } from "vitest";

import { calendarEntry, outlookLink } from "../../app/models/calendar-entry";
import type { Event } from "../../app/models/event";
import { icsFile } from "../../app/services/calendar/ics-file";
import { isStillToCome, readReminderTime, reminderMoment, reminderTimeAt, suggestedTime, writeReminderTime } from "../../app/models/reminder-time";
import { parseSaveRequest } from "../../app/services/saved/saved-event-input";

const event: Event = {
  id: "ert:42",
  title: "Sagra della piadina, edizione speciale con musica dal vivo e mercatini fino a tarda sera",
  description: null,
  category: "food-festival",
  firstDay: "2026-12-12",
  lastDay: "2026-12-14",
  days: [],
  openingHours: "dalle 18:00",
  venueName: "Piazza del Popolo",
  address: "Cesena",
  edition: 12,
  suggestedCompany: ["friends"],
  image: {
    url: "https://example.com/sagra.webp",
    width: 1200,
    height: 800,
    credit: "Archivio Comune di Cesena",
    licence: "CC BY-NC-SA 3.0",
    licenceUrl: "http://creativecommons.org/licenses/by-nc-sa/3.0/it/legalcode",
  },
  source: { provider: "ert", url: "https://example.com/sagra" },
  latitude: 44.14,
  longitude: 12.24,
};

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("reminders", () => {
  const evening = { daysBefore: 1, hour: 18 } as const;

  it("go out at the chosen hour of the person's clock, winter and summer", () => {
    expect(reminderMoment("2026-12-13", evening, "Europe/Rome").toISOString()).toBe("2026-12-12T17:00:00.000Z");
    expect(reminderMoment("2026-07-13", evening, "Europe/Rome").toISOString()).toBe("2026-07-12T16:00:00.000Z");
    expect(reminderMoment("2026-12-13", { daysBefore: 0, hour: 0 }, "America/New_York").toISOString()).toBe("2026-12-13T05:00:00.000Z");
  });

  it("read back from the moment kept as they were chosen", () => {
    for (const time of [evening, { daysBefore: 0, hour: 23 }, { daysBefore: 0, hour: 0 }] as const) {
      expect(reminderTimeAt(reminderMoment("2026-12-13", time, "Europe/Rome"), "2026-12-13", "Europe/Rome")).toEqual(time);
    }
  });

  it("only at hours still to come", () => {
    expect(isStillToCome("2026-12-13", evening, { day: "2026-12-12", hour: 17 })).toBe(true);
    expect(isStillToCome("2026-12-13", evening, { day: "2026-12-12", hour: 18 })).toBe(false);
  });

  it("start from the evening before, then that morning, then the next hour, then nothing", () => {
    expect(suggestedTime("2026-12-13", { day: "2026-12-01", hour: 20 })).toEqual(evening);
    expect(suggestedTime("2026-12-13", { day: "2026-12-12", hour: 20 })).toEqual({ daysBefore: 0, hour: 8 });
    expect(suggestedTime("2026-12-13", { day: "2026-12-13", hour: 15 })).toEqual({ daysBefore: 0, hour: 16 });
    expect(suggestedTime("2026-12-13", { day: "2026-12-13", hour: 23 })).toBeNull();
  });

  it("refuse a time that makes no sense", () => {
    expect(readReminderTime(new URLSearchParams(writeReminderTime(evening)))).toEqual(evening);
    for (const query of ["", "daysBefore=1", "daysBefore=2&hour=8", "daysBefore=1&hour=24", "daysBefore=1&hour=8.5"]) {
      expect(readReminderTime(new URLSearchParams(query))).toBeNull();
    }
  });
});

describe("parseSaveRequest", () => {
  it("refuses a picture that is not served over https", () => {
    const image = { ...event.image!, url: "http://example.com/sagra.webp" };
    expect(parseSaveRequest(form({ event: JSON.stringify({ ...event, image }), day: "2026-12-13" }))).toBeNull();
  });

  it("accepts an event without a picture", () => {
    const noPicture = { ...event, image: null };
    expect(parseSaveRequest(form({ event: JSON.stringify(noPicture), day: "2026-12-13" }))?.event.image).toBeNull();
  });

  it("accepts a real event and a day it is on", () => {
    expect(parseSaveRequest(form({ event: JSON.stringify(event), day: "2026-12-13" }))).toEqual({ event, day: "2026-12-13" });
  });

  it("refuses a day outside the event", () => {
    expect(parseSaveRequest(form({ event: JSON.stringify(event), day: "2026-12-20" }))).toBeNull();
  });

  it("refuses links that are not web pages", () => {
    const evil = { ...event, source: { provider: "ert", url: "javascript:alert(1)" } };
    expect(parseSaveRequest(form({ event: JSON.stringify(evil), day: "2026-12-13" }))).toBeNull();
  });

  it("refuses broken or oversized input", () => {
    expect(parseSaveRequest(form({ event: "{not json", day: "2026-12-13" }))).toBeNull();
    expect(parseSaveRequest(form({ event: JSON.stringify({ ...event, title: "x".repeat(301) }), day: "2026-12-13" }))).toBeNull();
  });
});

describe("calendar", () => {
  const entry = calendarEntry({ event, day: "2026-12-13", reminder: null });

  it("writes an all-day iCalendar event with the alert at the chosen time", () => {
    const ics = icsFile(entry, { daysBefore: 1, hour: 18 }, new Date("2026-12-11T10:00:00Z"));
    expect(ics).toContain("DTSTART;VALUE=DATE:20261213\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20261214\r\n");
    expect(ics).toContain("UID:ert:42@whats-around-me\r\n");
    expect(ics).toContain("TRIGGER:-PT6H\r\n");
    expect(icsFile(entry, { daysBefore: 0, hour: 8 })).toContain("TRIGGER:PT8H\r\n");
    expect(icsFile(entry, null)).not.toContain("VALARM");
    expect(ics).toContain("LOCATION:Piazza del Popolo\\, Cesena\r\n");
  });

  it("keeps every line within 75 bytes", () => {
    const ics = icsFile(entry, { daysBefore: 1, hour: 18 }, new Date("2026-12-11T10:00:00Z"));
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it("fills in a new Outlook event for that day", () => {
    const url = new URL(outlookLink(entry));
    expect(url.hostname).toBe("outlook.live.com");
    expect(url.searchParams.get("startdt")).toBe("2026-12-13");
    expect(url.searchParams.get("enddt")).toBe("2026-12-14");
    expect(url.searchParams.get("allday")).toBe("true");
  });
});
