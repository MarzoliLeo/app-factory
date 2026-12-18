import { useSyncExternalStore } from "react";

import { BROWSER_BAR_COLORS, themeCookie, type Theme } from "../models/theme";

const DEVICE_IS_DARK = "(prefers-color-scheme: dark)";

/** The theme on screen now: the visitor's choice (data-theme on <html>), or the device's. Follows both live. */
export function useTheme(): Theme {
  return useSyncExternalStore(onThemeChange, shownTheme, () => "light");
}

export function shownTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia(DEVICE_IS_DARK).matches ? "dark" : "light";
}

/**
 * Changes the colours at once, without asking the server, and remembers the choice in a cookie: from the next page load
 * the server writes it in the HTML, so the page never flashes in the other theme. The two looks cross-fade.
 */
export function chooseTheme(theme: Theme) {
  document.cookie = themeCookie(theme, window.location.protocol === "https:");
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    for (const bar of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) bar.content = BROWSER_BAR_COLORS[theme];
  };
  if (document.startViewTransition) document.startViewTransition(apply);
  else apply();
}

function onThemeChange(notify: () => void) {
  const device = window.matchMedia(DEVICE_IS_DARK);
  const choice = new MutationObserver(notify);
  choice.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", notify);
  return () => {
    choice.disconnect();
    device.removeEventListener("change", notify);
  };
}
