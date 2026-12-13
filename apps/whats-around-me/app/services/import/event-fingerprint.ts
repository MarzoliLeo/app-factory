import type { ImportedEvent } from "whats-around-me-event-contract";

/**
 * A short code that changes whenever anything in the event changes: SHA-256 of its JSON, in hexadecimal.
 * Comparing it with the stored one tells whether the row must be rewritten, without comparing field by field.
 * The JSON is stable because the event comes out of the contract's schema, which always lists the fields in the
 * same order.
 */
export async function fingerprint(imported: ImportedEvent): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(imported));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
