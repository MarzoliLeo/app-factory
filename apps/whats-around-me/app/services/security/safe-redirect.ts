/** Only paths on this site: "/account" yes, "//evil.com" or "https://…" no (prevents open redirects). */
export function safeRedirectTarget(value: FormDataEntryValue | string | null, fallback = "/"): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
