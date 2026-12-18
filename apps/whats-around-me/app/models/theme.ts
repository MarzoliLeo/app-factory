/** The colours of the app. Until the visitor picks one in the account menu, the app follows the device. */
export type Theme = "light" | "dark";

/** The browser's own bar takes the page's background (--background in styles/tokens.css). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = { light: "#ffffff", dark: "#121010" };

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** The theme picked by the visitor, read from a Cookie header; null when they never picked one. */
export function themeFromCookies(cookies: string | null): Theme | null {
  const stored = cookies?.match(/(?:^|;\s*)theme=(light|dark)(?:;|$)/)?.[1];
  return (stored as Theme | undefined) ?? null;
}

/** The cookie that remembers the choice for a year. It is written in the browser and read on the server. */
export function themeCookie(theme: Theme, secure: boolean): string {
  return `theme=${theme}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}
