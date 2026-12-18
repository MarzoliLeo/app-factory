import { describe, expect, it } from "vitest";

import { themeCookie, themeFromCookies } from "../../app/models/theme";

describe("theme cookie", () => {
  it("reads the theme among other cookies", () => {
    expect(themeFromCookies("locale=x; theme=dark; other=1")).toBe("dark");
    expect(themeFromCookies("theme=light")).toBe("light");
  });

  it("follows the device without a choice, or with a value it does not know", () => {
    expect(themeFromCookies(null)).toBeNull();
    expect(themeFromCookies("my-theme=dark")).toBeNull();
    expect(themeFromCookies("theme=darker")).toBeNull();
  });

  it("writes a cookie it can read back", () => {
    expect(themeFromCookies(themeCookie("dark", true))).toBe("dark");
    expect(themeCookie("dark", true)).toContain("Secure");
    expect(themeCookie("dark", false)).not.toContain("Secure");
  });
});
