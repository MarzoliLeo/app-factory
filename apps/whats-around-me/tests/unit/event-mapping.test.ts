import { describe, expect, it } from "vitest";

import { TicketmasterEventMapper } from "../../app/services/events/providers/ticketmaster/ticketmaster-event-mapper";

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
