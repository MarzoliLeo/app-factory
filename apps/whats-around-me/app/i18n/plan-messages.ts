// The texts about plans, limits, featured events and statistics. Part of messages.ts (t.plans).

import { FEATURED_DAYS, PLACE_WINDOW_HOURS, PLAN_LIMITS, PRO_PRICE_CHF, TRIAL_DAYS, TRIAL_NOTICE_DAYS } from "../models/plan";

const { free, pro, anonymous } = PLAN_LIMITS;

export const plansIt = {
  title: "Scegli il tuo piano",
  intro: "Puoi cambiare o disdire quando vuoi, da Account.",
  yours: "Il tuo piano",
  goPro: "Diventa Pro",
  free: {
    name: "Free",
    price: "0 CHF",
    note: "Con un account gratuito",
    gives: [`${free.places} luoghi ogni ${PLACE_WINDOW_HOURS} ore`, `I primi ${free.eventsPerSearch} eventi per ogni ricerca`, "Mappa, eventi salvati e promemoria", `${free.eventsPerMonth} eventi da pubblicare al mese`],
    start: "Crea un account",
  },
  pro: {
    name: "Pro",
    price: `${PRO_PRICE_CHF} CHF`,
    perMonth: "al mese",
    noteTrial: `IVA inclusa. I primi ${TRIAL_DAYS} giorni sono gratis`,
    note: "IVA inclusa",
    /** The same in every language (Leo). */
    bestDeal: "Best deal",
    above: "Tutto quello di Free, e in più:",
    gives: ["Luoghi ed eventi senza limiti", `${pro.featured} eventi in evidenza ogni mese, con il riquadro dorato`, `${pro.eventsPerMonth} eventi da pubblicare al mese`, "Quante volte i tuoi eventi vengono aperti e salvati"],
    startTrial: `Prova gratis per ${TRIAL_DAYS} giorni`,
    start: "Passa a Pro",
    termsTrial: `Gratis per ${TRIAL_DAYS} giorni, poi ${PRO_PRICE_CHF} CHF al mese. Si rinnova da solo finché non disdici da Account, e ti scriviamo ${TRIAL_NOTICE_DAYS} giorni prima del primo pagamento. La prova include 1 evento in evidenza.`,
    terms: `${PRO_PRICE_CHF} CHF al mese. Si rinnova da solo finché non disdici da Account.`,
    notYet: "Gli abbonamenti non sono ancora attivi.",
    testing: "Pagamenti in prova: non si spendono soldi veri e le carte vere vengono rifiutate.",
  },
  business: {
    name: "Business",
    price: "Su misura",
    note: "Per teatri, enti, festival e catene",
    gives: ["Più eventi in evidenza", "Preventivo e fattura", "Un contatto diretto"],
    write: "Scrivici",
  },
  account: {
    group: "Piano",
    trialUntil: (day: string) => `Prova gratuita fino al ${day}, poi ${PRO_PRICE_CHF} CHF al mese.`,
    renews: (day: string) => `Si rinnova il ${day}, ${PRO_PRICE_CHF} CHF.`,
    ends: (day: string) => `Disdetto: resta attivo fino al ${day}, poi torni a Free. Non paghi altro.`,
    paymentFailed: "L'ultimo pagamento non è riuscito. Controlla la carta: riproviamo nei prossimi giorni, poi torni a Free.",
    toSettle: "L'abbonamento è fermo: c'è un pagamento da sistemare.",
    manage: "Gestisci l'abbonamento",
    manageHint: "Carta, fatture, dati di fatturazione e disdetta",
    promoUntil: (day: string) => `Gratis fino al ${day}, poi torni a Free. Non paghi nulla.`,
    compare: "Vedi i piani",
    started: "Pro è attivo",
    startedBody: "Cerca in tutti i luoghi che vuoi e metti in evidenza i tuoi eventi.",
  },

  promo: {
    title: "Riscatta un codice promozionale",
    label: "Codice",
    submit: "Riscatta",
    cancel: "Annulla",
    redeemed: "Codice riscattato: Pro è attivo",
    errors: {
      wrong: "Questo codice non è valido. Controlla di averlo scritto bene.",
      used: "Hai già usato un codice promozionale: ne vale uno per persona.",
      hasPro: "Hai già Pro: il codice non ti serve adesso.",
      wait: "Troppi tentativi. Riprova tra un quarto d'ora.",
      finished: "Questo codice è esaurito.",
    },
  },

  noPlaces: {
    title: "Potrai cercare un altro luogo tra",
    units: { hours: "ore", minutes: "minuti", seconds: "secondi" },
    withAccount: `Non vuoi aspettare? Con un account gratuito cerchi ${free.places} luoghi ogni ${PLACE_WINDOW_HOURS} ore, con Pro tutti quelli che vuoi.`,
    signUp: "Crea un account gratuito",
    withPro: "Non vuoi aspettare? Con Pro cerchi tutti i luoghi che vuoi.",
    goPro: "Scopri Pro",
    backTo: (place: string) => `Torna a ${place}`,
  },
  moreTitle: (hidden: number) => (hidden === 1 ? "C'è un altro evento qui intorno" : `Ci sono altri ${hidden} eventi qui intorno`),
  moreBody: `Il piano Free mostra i primi ${free.eventsPerSearch}. Con Pro li vedi tutti, in tutti i luoghi che vuoi.`,
  moreCta: "Vedili tutti con Pro",
  moreOnMap: (hidden: number) => `Altri ${hidden} con Pro`,
  signUpBody: `Senza account vedi i primi ${anonymous.eventsPerSearch}. Con un account gratuito ne vedi ${free.eventsPerSearch} e salvi quelli che ti interessano.`,

  featured: {
    label: "In evidenza",
    action: "Metti in evidenza",
    withPro: "In evidenza con Pro",
    confirmTitle: (title: string) => `Mettere in evidenza "${title}"?`,
    confirmBody: (left: number) =>
      `Da quando è online compare in cima alle ricerche della sua zona e spicca sulla mappa, fino all'ultimo giorno dell'evento e per ${FEATURED_DAYS} giorni al massimo. ${leftIt(left)} Una volta confermato non si può annullare.`,
    offer: "Mettilo in evidenza",
    offerBody: (left: number) => `In cima alle ricerche della zona, con l'oro e la stella. ${leftIt(left)}`,
    offerPro: "In cima alle ricerche della zona, con l'oro e la stella. Serve Pro.",
    offerNeedsPro: "Con il tuo piano l'evento sarà pubblicato normalmente. Per metterlo in evidenza passa a Pro prima di inviarlo: quello che hai scritto resta qui.",
    noneLeft: "Hai già usato tutti gli eventi in evidenza. Il conto riparte il primo del mese.",
    noneLeftTrial: "Nella prova gratuita puoi mettere in evidenza un evento. Gli altri arrivano con il primo mese.",
    done: "Fatto: ora è in cima alle ricerche della sua zona.",
    waiting: "Fatto: sarà in evidenza appena è online.",
    sentToo: "Ricevuto. Lo controlliamo e ti scriviamo appena è online: da quel momento sarà in evidenza.",
    soon: "In evidenza appena è online",
    notForAdults: "Gli eventi 18+ non si possono mettere in evidenza.",
    paid: "Gli eventi con la stella sono in evidenza a pagamento: li promuove chi li organizza.",
  },
  statistics: (opened: number, saved: number) => `Aperto ${times(opened)}, salvato ${times(saved)}`,
  monthlyLimit: `Hai già mandato tutti gli eventi di questo mese: ${free.eventsPerMonth} con Free, ${pro.eventsPerMonth} con Pro. Il conto riparte il primo del mese.`,
};

export type PlanMessages = typeof plansIt;

export const plansEn: PlanMessages = {
  title: "Choose your plan",
  intro: "Change or cancel whenever you like, from Account.",
  yours: "Your plan",
  goPro: "Go Pro",
  free: {
    name: "Free",
    price: "CHF 0",
    note: "With a free account",
    gives: [`${free.places} places every ${PLACE_WINDOW_HOURS} hours`, `The first ${free.eventsPerSearch} events of each search`, "Map, saved events and reminders", `${free.eventsPerMonth} events to publish a month`],
    start: "Create an account",
  },
  pro: {
    name: "Pro",
    price: `CHF ${PRO_PRICE_CHF}`,
    perMonth: "a month",
    noteTrial: `VAT included. The first ${TRIAL_DAYS} days are free`,
    note: "VAT included",
    bestDeal: "Best deal",
    above: "Everything in Free, plus:",
    gives: ["Unlimited places and events", `${pro.featured} featured events a month, with the golden frame`, `${pro.eventsPerMonth} events to publish a month`, "How often your events are opened and saved"],
    startTrial: `Try it free for ${TRIAL_DAYS} days`,
    start: "Go Pro",
    termsTrial: `Free for ${TRIAL_DAYS} days, then CHF ${PRO_PRICE_CHF} a month. It renews by itself until you cancel from Account, and we write to you ${TRIAL_NOTICE_DAYS} days before the first payment. The trial includes 1 featured event.`,
    terms: `CHF ${PRO_PRICE_CHF} a month. It renews by itself until you cancel from Account.`,
    notYet: "Subscriptions are not open yet.",
    testing: "Payments are being tested: no real money is spent and real cards are refused.",
  },
  business: {
    name: "Business",
    price: "Tailored",
    note: "For theatres, institutions, festivals and chains",
    gives: ["More featured events", "Quote and invoice", "Someone to talk to"],
    write: "Write to us",
  },
  account: {
    group: "Plan",
    trialUntil: (day) => `Free trial until ${day}, then CHF ${PRO_PRICE_CHF} a month.`,
    renews: (day) => `Renews on ${day}, CHF ${PRO_PRICE_CHF}.`,
    ends: (day) => `Cancelled: it stays active until ${day}, then you go back to Free. Nothing more to pay.`,
    paymentFailed: "The last payment did not go through. Check your card: we try again in the next days, then you go back to Free.",
    toSettle: "The subscription is on hold: there is a payment to settle.",
    manage: "Manage subscription",
    manageHint: "Card, invoices, billing details and cancelling",
    promoUntil: (day) => `Free until ${day}, then you go back to Free. You pay nothing.`,
    compare: "See the plans",
    started: "Pro is active",
    startedBody: "Search as many places as you like and feature your own events.",
  },

  promo: {
    title: "Redeem a promotional code",
    label: "Code",
    submit: "Redeem",
    cancel: "Cancel",
    redeemed: "Code redeemed: Pro is active",
    errors: {
      wrong: "This code is not valid. Check that you typed it correctly.",
      used: "You have already used a promotional code: one per person.",
      hasPro: "You already have Pro: you don't need the code now.",
      wait: "Too many attempts. Try again in a quarter of an hour.",
      finished: "This code has run out.",
    },
  },

  noPlaces: {
    title: "You can search another place in",
    units: { hours: "hours", minutes: "minutes", seconds: "seconds" },
    withAccount: `Don't want to wait? With a free account you search ${free.places} places every ${PLACE_WINDOW_HOURS} hours, with Pro as many as you like.`,
    signUp: "Create a free account",
    withPro: "Don't want to wait? With Pro you search as many places as you like.",
    goPro: "Discover Pro",
    backTo: (place) => `Back to ${place}`,
  },
  moreTitle: (hidden) => (hidden === 1 ? "One more event around here" : `${hidden} more events around here`),
  moreBody: `The Free plan shows the first ${free.eventsPerSearch}. With Pro you see them all, in every place you like.`,
  moreCta: "See them all with Pro",
  moreOnMap: (hidden) => `${hidden} more with Pro`,
  signUpBody: `Without an account you see the first ${anonymous.eventsPerSearch}. With a free one you see ${free.eventsPerSearch} and save the ones you like.`,

  featured: {
    label: "Featured",
    action: "Feature it",
    withPro: "Feature it with Pro",
    confirmTitle: (title) => `Feature "${title}"?`,
    confirmBody: (left) => `Once online it goes on top of the searches around it and stands out on the map, until the event's last day and for ${FEATURED_DAYS} days at most. You have ${left} left. Once confirmed, it cannot be undone.`,
    offer: "Feature this event",
    offerBody: (left) => `On top of the searches around it, with the gold and the star. You have ${left} left.`,
    offerPro: "On top of the searches around it, with the gold and the star. Needs Pro.",
    offerNeedsPro: "With your plan the event will be published as usual. To feature it, move to Pro before sending it: what you wrote stays here.",
    noneLeft: "You have used all your featured events. The count starts again on the first of the month.",
    noneLeftTrial: "The free trial includes one featured event. The others come with the first month.",
    done: "Done: it is now on top of the searches around it.",
    waiting: "Done: it will be featured as soon as it is online.",
    sentToo: "Got it. We'll check it and email you as soon as it's online: from then on it will be featured.",
    soon: "Featured as soon as it is online",
    notForAdults: "18+ events can't be featured.",
    paid: "Events with the star are paid promotions, chosen by their organisers.",
  },
  statistics: (opened, saved) => `Opened ${opened === 1 ? "once" : `${opened} times`}, saved ${saved === 1 ? "once" : `${saved} times`}`,
  monthlyLimit: `You have sent all of this month's events: ${free.eventsPerMonth} with Free, ${pro.eventsPerMonth} with Pro. The count starts again on the first of the month.`,
};

function leftIt(left: number): string {
  return left === 1 ? "Te ne resta 1." : `Te ne restano ${left}.`;
}

function times(count: number): string {
  return count === 1 ? "1 volta" : `${count} volte`;
}
