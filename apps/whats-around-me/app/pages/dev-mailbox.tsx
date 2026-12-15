import { data } from "react-router";

import type { Route } from "./+types/dev-mailbox";
import { useMessages } from "../hooks/use-messages";
import { DevMailbox } from "../services/mail/dev-mailbox";

/** /dev/mailbox — the emails "sent" while developing locally. Does not exist online (404). */
export function loader() {
  if (!import.meta.env.DEV) throw data(null, { status: 404 });
  return { messages: [...DevMailbox.messages()] };
}

export default function DevMailboxPage({ loaderData }: Route.ComponentProps) {
  const t = useMessages();
  return (
    <section className="grid gap-4">
      <h1 className="text-xl font-extrabold">{t.devMailboxTitle}</h1>
      {loaderData.messages.length === 0 && <p className="text-muted">{t.devMailboxEmpty}</p>}
      {loaderData.messages.map((message) => (
        <article key={message.sentAt} className="grid gap-2 rounded-card border border-border bg-surface p-4 text-sm">
          <p className="text-xs text-muted">
            {message.sentAt} · {message.to}
          </p>
          <h2 className="font-extrabold">{message.subject}</h2>
          <p className="break-all whitespace-pre-line">{withLinks(message.text)}</p>
        </article>
      ))}
    </section>
  );
}

/** Turns the URLs in a plain-text email into clickable links. */
function withLinks(text: string) {
  return text.split(/(https?:\/\/\S+)/g).map((part, index) =>
    /^https?:\/\//.test(part) ? (
      <a key={index} href={part} className="font-semibold text-accent-soft-foreground underline underline-offset-4">
        {part}
      </a>
    ) : (
      part
    ),
  );
}
