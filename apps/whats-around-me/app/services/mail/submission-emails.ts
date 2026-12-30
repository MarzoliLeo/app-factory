import type { ReviewedSubmission } from "../submissions/submission-repository";
import type { Email } from "./mailer";

// The emails about the events people publish: to the author in their language, to the reviewer in Italian.

export function approvedEmail({ email, locale, details }: ReviewedSubmission, eventUrl: string): Email {
  const { title } = details;
  const text =
    locale === "it"
      ? `Ciao,\n\nil tuo evento "${title}" è online su What's around me?:\n\n${eventUrl}`
      : `Hi,\n\nyour event "${title}" is online on What's around me?:\n\n${eventUrl}`;
  return { to: email, subject: `Online: ${title}`, text };
}

export function rejectedEmail({ email, locale, details, publishedAt }: ReviewedSubmission, reason: string, siteUrl: string): Email {
  const { title } = details;
  if (locale === "it") {
    const online = publishedAt ? "\n\nLa versione già online resta visibile." : "";
    return {
      to: email,
      subject: `Da correggere: ${title}`,
      text: `Ciao,\n\nnon abbiamo pubblicato "${title}" per questo motivo:\n\n${reason}${online}\n\nPuoi correggerlo e inviarlo di nuovo: ${siteUrl}/my-events`,
    };
  }
  const online = publishedAt ? "\n\nThe version already online stays visible." : "";
  return {
    to: email,
    subject: `Needs a change: ${title}`,
    text: `Hi,\n\nwe have not published "${title}" for this reason:\n\n${reason}${online}\n\nYou can correct it and send it again: ${siteUrl}/my-events`,
  };
}

export function takenOfflineEmail({ email, locale, details }: ReviewedSubmission, reason: string, siteUrl: string): Email {
  const { title } = details;
  if (locale === "it") {
    return {
      to: email,
      subject: `Non più online: ${title}`,
      text: `Ciao,\n\nabbiamo tolto "${title}" da What's around me? per questo motivo:\n\n${reason}\n\nPuoi correggerlo e inviarlo di nuovo: ${siteUrl}/my-events`,
    };
  }
  return {
    to: email,
    subject: `No longer online: ${title}`,
    text: `Hi,\n\nwe took "${title}" off What's around me? for this reason:\n\n${reason}\n\nYou can correct it and send it again: ${siteUrl}/my-events`,
  };
}

export function arrivedEmail(to: string, title: string, siteUrl: string): Email {
  return { to, subject: `Nuovo evento da approvare: ${title}`, text: `Ciao,\n\nè appena arrivato "${title}" da approvare su What's around me?.\n\n${siteUrl}/review` };
}

export function waitingEmail(to: string, arrived: number, siteUrl: string): Email {
  const count = arrived === 1 ? "1 nuovo evento" : `${arrived} nuovi eventi`;
  return { to, subject: `${count} da approvare`, text: `Ciao,\n\nnell'ultima ora: ${count} da approvare su What's around me?.\n\n${siteUrl}/review` };
}

export function reportedEmail(to: string, reported: number, siteUrl: string): Email {
  const count = reported === 1 ? "1 recensione segnalata" : `${reported} recensioni segnalate`;
  return { to, subject: count, text: `Ciao,\n\nnell'ultima ora: ${count} su What's around me?. Decidi se lasciarla o toglierla:\n\n${siteUrl}/review` };
}
