import type { Locale } from "../../i18n/messages";
import type { Email } from "./mailer";

/** The email with the link that confirms the address. Plain text: reads well everywhere and never looks like spam art. */
export function verificationEmail(to: string, link: string, locale: Locale): Email {
  if (locale === "it") {
    return {
      to,
      subject: "Conferma il tuo indirizzo email",
      text: `Ciao,\n\nper attivare il tuo account di What's around me? apri questo link:\n\n${link}\n\nIl link vale un'ora. Se non hai creato tu l'account, ignora questa email.`,
    };
  }
  return {
    to,
    subject: "Confirm your email address",
    text: `Hi,\n\nto activate your What's around me? account, open this link:\n\n${link}\n\nThe link is valid for one hour. If you didn't create the account, ignore this email.`,
  };
}
