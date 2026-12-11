import { afterEach, describe, expect, it, vi } from "vitest";

import { describeError, reportedPath } from "../../app/models/error-report";
import { parseClientError } from "../../app/services/logging/client-error-input";
import { ErrorLogger } from "../../app/services/logging/error-logger";

const report = { source: "server" as const, kind: "loader", message: "boom", path: "/" };

describe("ErrorLogger", () => {
  afterEach(() => vi.restoreAllMocks());

  it("writes one JSON line to the Cloudflare log and returns its code", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const id = new ErrorLogger().report(report);
    expect(id).toMatch(/^[A-Z0-9]{8}$/);
    expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toMatchObject({ errorId: id, message: "boom", path: "/" });
  });
});

describe("reportedPath", () => {
  it("keeps place and dates on the search page", () => {
    expect(reportedPath(new URL("https://x.dev/?q=Cesena&from=2026-12-11"))).toBe("/?q=Cesena&from=2026-12-11");
  });
  it("drops queries elsewhere, where they may carry tokens", () => {
    expect(reportedPath(new URL("https://x.dev/api/auth/verify-email?token=secret"))).toBe("/api/auth/verify-email");
  });
});

describe("describeError", () => {
  it("handles errors and anything else thrown", () => {
    expect(describeError(new TypeError("bad")).message).toBe("bad");
    expect(describeError("plain")).toEqual({ message: "plain", detail: null });
  });
});

describe("parseClientError", () => {
  const valid = { id: "AB12CD34", kind: "error-page", message: "x is undefined", path: "/?q=Cesena", detail: null };
  it("accepts a well-formed report", () => expect(parseClientError(JSON.stringify(valid))).toEqual(valid));
  it("refuses anything else", () => {
    expect(parseClientError("not json")).toBeNull();
    expect(parseClientError(JSON.stringify({ ...valid, kind: "other" }))).toBeNull();
    expect(parseClientError(JSON.stringify({ ...valid, path: "https://evil.example" }))).toBeNull();
    expect(parseClientError("x".repeat(9000))).toBeNull();
  });
});
