import { describe, expect, it, vi } from "vitest";

import type { CloudflareRequestContext } from "../../server/cloudflare-context";
import { TIME_ZONE_UNKNOWN } from "../../app/models/time-zone";
import { visitorTimeZone } from "../../app/services/visitor-time-zone";

const request = new Request("https://site.test/?q=Cesena");
const withZone = (timeZone: string | null) => ({ timeZone }) as CloudflareRequestContext;

describe("visitorTimeZone", () => {
  it("is the zone Cloudflare found for the IP address", () => {
    expect(visitorTimeZone(withZone("Europe/Rome"), request)).toBe("Europe/Rome");
  });

  it("stops the page with an error, never a guess, when the zone is missing or unknown", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const zone of [null, "Mars/Base"]) {
      let thrown: unknown;
      try {
        visitorTimeZone(withZone(zone), request);
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toMatchObject({ init: { status: 500 }, data: { reason: TIME_ZONE_UNKNOWN } });
    }
    expect(log).toHaveBeenCalledTimes(2);
  });
});
