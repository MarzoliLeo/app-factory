import { describe, expect, it } from "vitest";

import { ErtEventMapper } from "../../app/services/events/providers/emilia-romagna-tourism/ert-event-mapper";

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
