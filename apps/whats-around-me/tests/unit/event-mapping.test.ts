import { describe, expect, it } from "vitest";

import { ErtEventMapper } from "../../app/services/events/providers/emilia-romagna-tourism/ert-event-mapper";
import { TicketmasterEventMapper } from "../../app/services/events/providers/ticketmaster/ticketmaster-event-mapper";

describe("ErtEventMapper.parseEdition", () => {
  it("reads a leading ordinal", () => {
    expect(ErtEventMapper.parseEdition("51ª Fiera del Formaggio di Fossa")).toBe(51);
    expect(ErtEventMapper.parseEdition("3a Sagra della rana")).toBe(3);
  });

  it("ignores dates and years", () => {
    expect(ErtEventMapper.parseEdition("2 agosto in piazza")).toBeNull();
    expect(ErtEventMapper.parseEdition("Festa 2026")).toBeNull();
  });
});

describe("ErtEventMapper.scheduledDays", () => {
  it("reads a far-apart first and last day as a continuous event", () => {
    expect(ErtEventMapper.scheduledDays({ from: "2026-12-08", to: "2027-01-06", dates: ["2026-12-08", "2027-01-06"] })).toEqual([]);
  });

  it("keeps two close dates as two separate days", () => {
    const dates = ["2026-12-31", "2027-01-01"];
    expect(ErtEventMapper.scheduledDays({ from: "2026-12-31", to: "2027-01-01", dates })).toEqual(dates);
  });

  it("keeps a real list of days", () => {
    const dates = ["2026-12-06", "2026-12-13", "2026-12-20"];
    expect(ErtEventMapper.scheduledDays({ from: "2026-12-06", to: "2026-12-20", dates })).toEqual(dates);
  });
});

describe("ErtEventMapper.cover", () => {
  const picture = (id: number, primary: number) => ({
    url: `https://cdn.example.com/${id}.webp`,
    copyright: ` Archivio <b>Comune</b> ${id} `,
    width: 1200,
    height: 800,
    is_primary: primary,
    license: "CC BY-NC-SA 3.0",
    license_url: "http://creativecommons.org/licenses/by-nc-sa/3.0/it/legalcode",
  });

  it("takes the primary picture, with its credit and licence", () => {
    expect(ErtEventMapper.cover([picture(1, 0), picture(2, 1)])).toEqual({
      url: "https://cdn.example.com/2.webp",
      width: 1200,
      height: 800,
      credit: "Archivio Comune 2",
      licence: "CC BY-NC-SA 3.0",
      licenceUrl: "http://creativecommons.org/licenses/by-nc-sa/3.0/it/legalcode",
    });
  });

  it("falls back to the first picture, and to none", () => {
    expect(ErtEventMapper.cover([picture(1, 0)])?.url).toBe("https://cdn.example.com/1.webp");
    expect(ErtEventMapper.cover([{ url: "http://insecure.example.com/x.jpg" }])).toBeNull();
    expect(ErtEventMapper.cover([])).toBeNull();
  });
});

describe("TicketmasterEventMapper.cover", () => {
  it("picks the wide picture closest to 640 pixels", () => {
    const images = [
      { url: "https://tm.example.com/a.jpg", ratio: "16_9", width: 2048, height: 1152 },
      { url: "https://tm.example.com/b.jpg", ratio: "3_2", width: 640, height: 427 },
      { url: "https://tm.example.com/c.jpg", ratio: "4_3", width: 640, height: 480 },
    ];
    expect(TicketmasterEventMapper.cover(images)?.url).toBe("https://tm.example.com/b.jpg");
    expect(TicketmasterEventMapper.cover([])).toBeNull();
  });
});
