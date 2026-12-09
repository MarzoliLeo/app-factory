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
