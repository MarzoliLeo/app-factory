import { formatWeekdayDay } from "../../i18n/format";
import { PRO_PRICE_CHF } from "../../models/plan";
import { dayIn } from "../../models/time-zone";
import type { EndingTrial } from "../billing/subscription-repository";
import type { Email } from "./mailer";

/** Before the first payment: when, how much, and how to avoid it. */
export function trialEndingEmail({ email, locale, timeZone, periodEndsAt }: EndingTrial, siteUrl: string): Email {
  const day = formatWeekdayDay(dayIn(periodEndsAt, timeZone), locale);
  const account = `${siteUrl}/account`;
  if (locale === "it") {
    return {
      to: email,
      subject: `La prova di Pro finisce ${day}`,
      text: `Ciao,\n\nla tua prova gratuita di Pro finisce ${day}. Quel giorno parte l'abbonamento: ${PRO_PRICE_CHF} CHF al mese, IVA inclusa, finché non lo disdici.\n\nSe vuoi continuare non devi fare niente.\n\nSe non vuoi, disdici prima di quel giorno e non paghi nulla: apri il tuo account, tocca "Gestisci l'abbonamento" e poi "Annulla".\n${account}`,
    };
  }
  return {
    to: email,
    subject: `Your Pro trial ends on ${day}`,
    text: `Hi,\n\nyour free Pro trial ends on ${day}. That day the subscription starts: CHF ${PRO_PRICE_CHF} a month, VAT included, until you cancel.\n\nTo go on, there is nothing to do.\n\nIf you do not want it, cancel before that day and you pay nothing: open your account, tap "Manage subscription" and then "Cancel".\n${account}`,
  };
}
