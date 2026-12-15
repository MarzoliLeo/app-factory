const encoder = new TextEncoder();
const HMAC = { name: "HMAC", hash: "SHA-256" } as const;

/**
 * Links to the calendar file of one saved event, signed by us. An iPhone often opens the file outside the browser
 * the person signed in with (app on the Home Screen, browser inside another app), where the session cookie does not
 * exist: so the link itself proves it comes from its owner's Saved page. It opens that one file and nothing else,
 * and stops working when the event is removed from the saved ones.
 */
export class CalendarLinks {
  private readonly key: Promise<CryptoKey>;

  constructor(secret: string) {
    this.key = crypto.subtle.importKey("raw", encoder.encode(secret), HMAC, false, ["sign", "verify"]);
  }

  /** The address to put on the page. Only for the person signed in as `userId`. */
  async create(userId: string, eventId: string): Promise<string> {
    const signature = await crypto.subtle.sign(HMAC, await this.key, message(userId, eventId));
    const query = new URLSearchParams({ user: userId, signature: toHex(signature) });
    return `/saved/${encodeURIComponent(eventId)}/calendar.ics?${query}`;
  }

  /** Whose saved event the link opens, or null when we did not sign it for this event. */
  async owner(eventId: string, query: URLSearchParams): Promise<string | null> {
    const userId = query.get("user");
    const signature = fromHex(query.get("signature") ?? "");
    if (!userId || !signature) return null;
    // verify() always takes the same time, so the signature cannot be guessed one character at a time.
    return (await crypto.subtle.verify(HMAC, await this.key, signature, message(userId, eventId))) ? userId : null;
  }
}

/** The first part keeps these signatures apart from anything else signed with the same secret. */
function message(userId: string, eventId: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(JSON.stringify(["calendar-link", userId, eventId]));
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[0-9a-f]{64}$/.test(text)) return null;
  return Uint8Array.from(text.match(/../g)!, (pair) => parseInt(pair, 16));
}
