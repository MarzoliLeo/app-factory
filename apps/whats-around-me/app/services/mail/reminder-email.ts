import { formatDay } from "../../i18n/format";
import type { Locale } from "../../i18n/messages";
import type { DueReminder } from "../saved/saved-event-repository";
import type { Email } from "./mailer";

/** The reminder sent before a saved event. Plain text, like the verification email. */
export function reminderEmail({ email, locale, event, day }: DueReminder, today: string, siteUrl: string): Email {
  const date = formatDay(day, locale);
  const place = [event.venueName, event.address].filter(Boolean).join(", ");
  const hours = event.openingHours ? `\n${event.openingHours}` : "";
  const where = place ? `\n${place}` : "";
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;

  if (locale === "it") {
    return {
      to: email,
      subject: `${day === today ? "Oggi" : "Domani"}: ${event.title}`,
      text: `Ciao,\n\nti ricordiamo l'evento che hai salvato:\n\n${event.title}\n${date}${hours}${where}\n\nIndicazioni: ${directions}\nPagina dell'evento: ${event.source.url}\n\nI tuoi eventi salvati: ${siteUrl}/saved\nPer non ricevere più questo avviso, disattivalo dall'evento nei Salvati.`,
    };
  }
  return {
    to: email,
    subject: `${day === today ? "Today" : "Tomorrow"}: ${event.title}`,
    text: `Hi,\n\na reminder for the event you saved:\n\n${event.title}\n${date}${hours}${where}\n\nDirections: ${directions}\nEvent page: ${event.source.url}\n\nYour saved events: ${siteUrl}/saved\nTo stop this reminder, turn it off on the event in Saved.`,
  };
}
