import { describeError, newReportId } from "../../models/error-report";
import type { ClientError } from "./client-error-input";

// Runs in the visitor's browser: tells the server about errors it would otherwise never see.

/** At most this many reports per page load, so a loop of errors cannot flood the server. */
const MAX_REPORTS_PER_PAGE = 5;
let sent = 0;

/** Sends the report in the background (sendBeacon survives the page closing) and returns its code. */
export function reportBrowserError(kind: ClientError["kind"], error: unknown): string {
  const id = newReportId();
  if (sent >= MAX_REPORTS_PER_PAGE) return id;
  sent++;
  const { message, detail } = describeError(error);
  const report: ClientError = { id, kind, message: message.slice(0, 500) || "Unknown error", path: currentPath(), detail };
  const body = JSON.stringify(report);
  if (!navigator.sendBeacon?.("/log", new Blob([body], { type: "application/json" }))) {
    void fetch("/log", { method: "POST", body, keepalive: true }).catch(() => undefined);
  }
  return id;
}

/** Errors outside React (scripts, promises nobody waited for). Call once, when the app starts in the browser. */
export function listenForBrowserErrors(): void {
  window.addEventListener("error", (event) => reportBrowserError("window-error", event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => reportBrowserError("unhandled-rejection", event.reason));
}

function currentPath(): string {
  const { pathname, search } = window.location;
  return (pathname === "/" ? `${pathname}${search}` : pathname).slice(0, 500);
}
