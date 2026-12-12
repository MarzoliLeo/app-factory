import { describe, expect, it } from "vitest";

import { canonicalRedirect } from "../../server/canonical-address";

const SITE = "https://whatsaroundme.app-factory.ch";
const OLD = "https://whats-around-me.marzolileo.workers.dev";

describe("canonicalRedirect", () => {
  it("sends pages on the old address to the same path on the real one", () => {
    const response = canonicalRedirect(new Request(`${OLD}/?q=Cesena&from=2026-12-12`), SITE);
    expect(response?.status).toBe(301);
    expect(response?.headers.get("location")).toBe(`${SITE}/?q=Cesena&from=2026-12-12`);
  });

  it("leaves the real address, localhost, forms and sign-in alone", () => {
    expect(canonicalRedirect(new Request(`${SITE}/saved`), SITE)).toBeNull();
    expect(canonicalRedirect(new Request("http://localhost:5173/"), SITE)).toBeNull();
    expect(canonicalRedirect(new Request(`${OLD}/saved`, { method: "POST" }), SITE)).toBeNull();
    expect(canonicalRedirect(new Request(`${OLD}/api/auth/callback/google?code=x`), SITE)).toBeNull();
  });
});
