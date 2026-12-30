// The texts of the reviews of an event. Part of messages.ts (t.reviews).

import { MAX_REVIEW_TEXT, type ReviewField, type ReviewRefusal } from "../models/event-review";

export const reviewsIt = {
  title: "Recensioni",
  count: (count: number) => (count === 1 ? "1 recensione" : `${count} recensioni`),
  /** The first of an event. */
  none: "Ci sei stato? Racconta com'è andata a chi sta decidendo se venire.",
  howLabel: "Come funzionano le recensioni",
  how: "Può scrivere chi ha un account, da quando l'evento è iniziato. Non verifichiamo che ci sia stato davvero. Media e barre contano tutte le recensioni allo stesso modo; nell'elenco le positive vengono prima. Valgono per tutte le date dello stesso evento.",
  stars: (stars: string) => `${stars} stelle su 5`,
  row: (stars: number, count: number) => `${stars === 1 ? "1 stella" : `${stars} stelle`}: ${count}`,
  order: "Ordine",
  positiveFirst: "Prima le positive",
  latestFirst: "Più recenti",
  showAll: (count: number) => `Leggi tutte (${count})`,
  yours: "La tua",
  write: "Scrivi una recensione",
  edit: "Modifica",
  change: "Modifica la recensione",
  remove: "Elimina",
  report: (name: string) => `Segnala la recensione di ${name}`,
  reported: "Segnalata: la controlliamo.",
  form: {
    title: "Com'è andata?",
    stars: "Quante stelle?",
    star: (stars: number) => (stars === 1 ? "1 stella" : `${stars} stelle`),
    words: { 5: "Bellissimo", 4: "Bello", 3: "Così così", 2: "Deludente", 1: "Da evitare" },
    text: "Racconta (facoltativo)",
    textHint: "Cosa ti è piaciuto, cosa sapere prima di andare",
    name: "Nome da mostrare",
    nameHint: "Basta il nome, o un soprannome: lo vedono tutti",
    send: "Pubblica la recensione",
  },
  errors: {
    stars: "Scegli da 1 a 5 stelle.",
    text: `Al massimo ${MAX_REVIEW_TEXT} caratteri, senza link, email o numeri di telefono.`,
    authorName: "Scrivi un nome tra 2 e 40 caratteri, senza link o contatti.",
  } satisfies Record<ReviewField, string>,
  refusals: {
    notStarted: "Si può scrivere da quando l'evento è iniziato.",
    ownEvent: "Non puoi recensire un evento che hai pubblicato tu.",
    tooMany: "Hai scritto molte recensioni oggi: riprova domani.",
  } satisfies Record<ReviewRefusal, string>,
  failed: "Non è partita. Riprova.",
  check: { title: (count: number) => `Recensioni segnalate (${count})`, keep: "Lasciala", remove: "Toglila", done: "Fatto." },
};

export type ReviewMessages = typeof reviewsIt;

export const reviewsEn: ReviewMessages = {
  title: "Reviews",
  count: (count) => (count === 1 ? "1 review" : `${count} reviews`),
  none: "Have you been? Tell those who are deciding whether to come.",
  howLabel: "How reviews work",
  how: "Anyone with an account can write one once the event has started. We don't check that they really went. The average and the bars count every review the same; in the list the positive ones come first. They cover every date of the same event.",
  stars: (stars) => `${stars} stars out of 5`,
  row: (stars, count) => `${stars === 1 ? "1 star" : `${stars} stars`}: ${count}`,
  order: "Order",
  positiveFirst: "Positive first",
  latestFirst: "Most recent",
  showAll: (count) => `Read them all (${count})`,
  yours: "Yours",
  write: "Write a review",
  edit: "Edit",
  change: "Edit your review",
  remove: "Delete",
  report: (name) => `Report the review by ${name}`,
  reported: "Reported: we'll check it.",
  form: {
    title: "How was it?",
    stars: "How many stars?",
    star: (stars) => (stars === 1 ? "1 star" : `${stars} stars`),
    words: { 5: "Wonderful", 4: "Good", 3: "So-so", 2: "Disappointing", 1: "Best avoided" },
    text: "Tell us about it (optional)",
    textHint: "What you liked, what to know before going",
    name: "Name to show",
    nameHint: "A first name or a nickname is enough: everyone sees it",
    send: "Publish the review",
  },
  errors: {
    stars: "Choose from 1 to 5 stars.",
    text: `At most ${MAX_REVIEW_TEXT} characters, without links, emails or phone numbers.`,
    authorName: "Write a name of 2 to 40 characters, without links or contacts.",
  },
  refusals: {
    notStarted: "You can write one once the event has started.",
    ownEvent: "You can't review an event you published yourself.",
    tooMany: "You have written many reviews today: try again tomorrow.",
  },
  failed: "It wasn't sent. Try again.",
  check: { title: (count) => `Reported reviews (${count})`, keep: "Keep it", remove: "Remove it", done: "Done." },
};
