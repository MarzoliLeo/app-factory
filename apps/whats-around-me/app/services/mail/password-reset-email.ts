import type { Locale } from "../../i18n/messages";
import type { Email } from "./mailer";

/** The email with the link to choose a new password. Plain text, like the verification email. */
export function passwordResetEmail(to: string, link: string, locale: Locale): Email {
  if (locale === "it") {
    return {
      to,
      subject: "Scegli una nuova password",
      text: `Ciao,\n\nper scegliere una nuova password del tuo account di What's around me? apri questo link:\n\n${link}\n\nIl link vale un'ora e si usa una volta sola. Se non l'hai chiesto tu, ignora questa email: la password resta quella di prima.`,
    };
  }
  return {
    to,
    subject: "Choose a new password",
    text: `Hi,\n\nto choose a new password for your What's around me? account, open this link:\n\n${link}\n\nThe link is valid for one hour and works once. If you didn't ask for it, ignore this email: your password stays the same.`,
  };
}
