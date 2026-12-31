import { CONTACT_EMAIL } from "../../models/legal";
import { PLACE_WINDOW_HOURS } from "../../models/plan";
import type { Locale } from "../messages";
import type { LegalText } from "./legal-text";

// Every line describes what the app really does (docs/legal.md says where each fact comes from): when the app
// changes, change the line and LEGAL_VERSION.

const it: LegalText = {
  title: "Privacy",
  summary: "Raccogliamo il meno possibile: l'email per l'account e ciò che decidi tu di salvare o pubblicare. Niente pubblicità, niente tracciamento, nessun dato venduto.",
  sections: [
    {
      title: "Chi tratta i tuoi dati",
      paragraphs: [`What's around me? è gestita da una persona privata in Svizzera, responsabile dei tuoi dati. Per qualsiasi domanda o richiesta scrivi a ${CONTACT_EMAIL}.`, "Valgono la legge svizzera sulla protezione dei dati (LPD) e, per chi si trova nell'Unione europea, il regolamento europeo (GDPR)."],
    },
    {
      title: "Se usi l'app senza account",
      points: [
        "Il luogo che cerchi: serve a trovare gli eventi. Se usi la tua posizione, il telefono ti chiede prima il permesso.",
        `I luoghi cercati nelle ultime ${PLACE_WINDOW_HOURS} ore: restano in un cookie del tuo browser, non nel nostro database.`,
        "L'evento che stai scrivendo e non hai ancora inviato, foto comprese: resta nel tuo browser finché non lo invii o ricominci da capo.",
        "Il fuso orario, ricavato dall'indirizzo di rete: serve a sapere che giorno è da te.",
        "I registri tecnici del server (pagina richiesta, compreso il luogo cercato, ora, tipo di browser, errori): servono a far funzionare e proteggere il sito, e si cancellano entro 7 giorni.",
        "Quante volte si apre un evento: solo il totale, senza sapere chi.",
      ],
    },
    {
      title: "Se crei un account",
      points: [
        "Email e password. La password è salvata in una forma che nemmeno noi possiamo leggere.",
        "Se entri con Google o Microsoft: riceviamo il tuo profilo di base e teniamo l'email e i codici che servono all'accesso, non il nome né la foto.",
        "I dispositivi da cui sei entrato, con indirizzo di rete e tipo di browser: servono alla sicurezza e si cancellano quando esci o dopo un anno senza usarli.",
        "I luoghi cercati nell'ultimo giorno, per applicare i limiti del tuo piano.",
        "Gli eventi che salvi e i promemoria che chiedi, finché non li togli.",
        "La data di nascita, solo se vuoi vedere gli eventi per adulti.",
        "Il codice della verifica in due passaggi, se la attivi, salvato cifrato.",
        "Se riscatti un codice promozionale: quando l'hai fatto e fino a quando vale.",
      ],
    },
    {
      title: "Se pubblichi un evento",
      paragraphs: ["Titolo, testo, foto, luogo e nome dell'organizzatore sono pubblici dopo la nostra approvazione. Email e telefono di contatto li vede solo chi controlla gli eventi. Cancelliamo tutto 30 giorni dopo la fine dell'evento, o subito se lo elimini tu."],
    },
    {
      title: "Se scrivi una recensione",
      paragraphs: ["Stelle, testo, foto, mese e un soprannome scelto dal sistema (per esempio Volpe curiosa 42) sono pubblici. Il soprannome è lo stesso in tutte le tue recensioni; email e nome non si vedono mai. Dalle foto togliamo i dati nascosti, come il luogo dello scatto. Puoi modificarla o eliminarla dall'evento, foto comprese, o scriverci per farla togliere. La cancelliamo dopo due anni, o con il tuo account."],
    },
    {
      title: "Se ti abboni a Pro",
      paragraphs: [
        "Il pagamento avviene sulle pagine di Stripe: noi non vediamo mai la carta. A Stripe mandiamo la tua email e un codice del tuo account. Da Stripe riceviamo lo stato dell'abbonamento, le sue date e, per ogni pagamento, rimborso o disdetta, giorno, importo e numero della ricevuta. Stripe tratta i dati di pagamento secondo la propria informativa.",
        "Teniamo anche la prova che hai accettato le condizioni: versione, lingua, giorno e ora.",
        "Il registro dei pagamenti e questa prova restano anche se cancelli l'account, collegati solo a un codice: servono per la contabilità e in caso di controlli o contestazioni. Li teniamo per il tempo richiesto dalla legge, di regola 10 anni.",
      ],
    },
    {
      title: "Perché possiamo farlo",
      points: ["Per darti il servizio che chiedi: account, eventi salvati, promemoria, pubblicazione, recensioni, abbonamento.", "Per il nostro legittimo interesse a tenere il sito sicuro e funzionante: registri tecnici, limiti ai tentativi.", "Con il tuo consenso: posizione e data di nascita.", "Per obbligo di legge, quando la legge lo richiede."],
    },
    {
      title: "Chi ci aiuta",
      paragraphs: ["Alcuni servizi trattano dati per farci funzionare:"],
      points: [
        "Cloudflare: ospita sito, database e immagini. Il database si trova in Europa.",
        "Google: spedisce le nostre email (Gmail) e, se lo scegli, l'accesso con Google.",
        "Microsoft: solo se scegli di entrare con Microsoft.",
        "Stripe: pagamenti e abbonamenti.",
        "Photon (komoot) e Nominatim (OpenStreetMap): ricevono dal nostro server il luogo cercato, senza sapere chi sei.",
        "OpenFreeMap: quando apri la mappa o controlli il luogo di un tuo evento, il tuo browser scarica da lì le immagini, quindi vede il tuo indirizzo di rete.",
        "I siti di alcune fonti: certe foto degli eventi si scaricano direttamente da lì, con lo stesso effetto.",
      ],
      after: "Alcune di queste aziende hanno sede negli Stati Uniti. Il trasferimento avviene con le garanzie previste dalla legge, come le clausole contrattuali standard o il Data Privacy Framework. Non vendiamo i tuoi dati a nessuno.",
    },
    {
      title: "Cookie",
      paragraphs: ["Usiamo solo cookie necessari, per questo non ti chiediamo il consenso: accesso (fino a un anno), lingua, tema chiaro o scuro, luoghi cercati nelle ultime ore, se hai già visto la guida iniziale. Nessun cookie di pubblicità o statistica."],
    },
    {
      title: "I tuoi diritti",
      paragraphs: [
        `Puoi chiedere una copia dei tuoi dati, correggerli, cancellarli, limitarne l'uso, opporti o riceverli in un formato riutilizzabile. Per cancellare l'account scrivi a ${CONTACT_EMAIL} dall'indirizzo con cui ti sei registrato: rispondiamo entro 30 giorni.`,
        "Se pensi che qualcosa non vada puoi rivolgerti all'Incaricato federale della protezione dei dati (IFPDT) in Svizzera o al garante del tuo paese.",
      ],
    },
    {
      title: "Minori",
      paragraphs: ["L'account è per chi ha almeno 16 anni. Gli eventi per adulti si vedono solo da maggiorenni."],
    },
    { title: "Modifiche", paragraphs: ["Se cambiamo questa pagina aggiorniamo la data in alto. Se il cambiamento è importante ti avvisiamo via email."] },
  ],
};

const en: LegalText = {
  title: "Privacy",
  summary: "We collect as little as possible: your email for the account, and what you choose to save or publish. No advertising, no tracking, no data sold.",
  sections: [
    {
      title: "Who is responsible for your data",
      paragraphs: [`What's around me? is run by a private person in Switzerland, who is responsible for your data. For any question or request write to ${CONTACT_EMAIL}.`, "The Swiss Data Protection Act (FADP) applies and, for people in the European Union, the General Data Protection Regulation (GDPR)."],
    },
    {
      title: "If you use the app without an account",
      points: [
        "The place you search: it is needed to find the events. If you use your position, your phone asks you first.",
        `The places searched in the last ${PLACE_WINDOW_HOURS} hours: they stay in a cookie of your browser, not in our database.`,
        "The event you are writing and have not sent yet, photos included: it stays in your browser until you send it or start over.",
        "Your time zone, worked out from your network address: it tells us which day it is where you are.",
        "The server's technical logs (page asked for, including the place searched, time, type of browser, errors): they keep the site working and safe, and are deleted within 7 days.",
        "How many times an event is opened: only the total, not who.",
      ],
    },
    {
      title: "If you create an account",
      points: [
        "Email and password. The password is stored in a form that not even we can read.",
        "If you sign in with Google or Microsoft: we receive your basic profile and keep the email and the codes needed to sign in, not your name or picture.",
        "The devices you signed in from, with network address and type of browser: for security, deleted when you sign out or after a year without use.",
        "The places searched in the last day, to apply the limits of your plan.",
        "The events you save and the reminders you ask for, until you remove them.",
        "Your date of birth, only if you want to see events for adults.",
        "The code of two-step verification, if you turn it on, stored encrypted.",
        "If you redeem a promotional code: when you did, and until when it lasts.",
      ],
    },
    {
      title: "If you publish an event",
      paragraphs: ["Title, text, photo, place and organiser's name are public once we approve them. The contact email and phone number are seen only by whoever checks the events. We delete everything 30 days after the event ends, or at once if you delete it."],
    },
    {
      title: "If you write a review",
      paragraphs: ["Stars, text, photos, month and a nickname chosen by the system (for example Curious Fox 42) are public. The nickname is the same in all your reviews; your email and name are never shown. We remove the hidden data of the photos, such as where they were taken. You can change or delete it from the event, photos included, or write to us to have it removed. We delete it after two years, or with your account."],
    },
    {
      title: "If you subscribe to Pro",
      paragraphs: [
        "You pay on Stripe's pages: we never see your card. We send Stripe your email and a code of your account. From Stripe we receive the state of the subscription, its dates and, for each payment, refund or cancellation, the day, the amount and the number of the receipt. Stripe handles payment data under its own privacy notice.",
        "We also keep the proof that you accepted the terms: version, language, day and time.",
        "The register of payments and this proof stay even if you delete your account, linked only to a code: they are needed for the accounts and in case of checks or disputes. We keep them for as long as the law requires, normally 10 years.",
      ],
    },
    {
      title: "Why we may do this",
      points: ["To give you the service you ask for: account, saved events, reminders, publishing, reviews, subscription.", "For our legitimate interest in keeping the site safe and working: technical logs, limits on attempts.", "With your consent: position and date of birth.", "Because the law requires it, when it does."],
    },
    {
      title: "Who helps us",
      paragraphs: ["Some services handle data to keep the app running:"],
      points: [
        "Cloudflare: hosts the site, the database and the pictures. The database is in Europe.",
        "Google: sends our emails (Gmail) and, if you choose it, signing in with Google.",
        "Microsoft: only if you choose to sign in with Microsoft.",
        "Stripe: payments and subscriptions.",
        "Photon (komoot) and Nominatim (OpenStreetMap): our server sends them the place searched, without saying who you are.",
        "OpenFreeMap: when you open the map, or check the place of your event, your browser downloads the images from there, so it sees your network address.",
        "The sites of some sources: certain event photos are downloaded straight from there, with the same effect.",
      ],
      after: "Some of these companies are based in the United States. Data goes there with the safeguards required by law, such as standard contractual clauses or the Data Privacy Framework. We sell your data to nobody.",
    },
    {
      title: "Cookies",
      paragraphs: ["We only use necessary cookies, which is why we do not ask for consent: signing in (up to a year), language, light or dark theme, places searched in the last hours, whether you have already seen the first guide. No advertising or statistics cookies."],
    },
    {
      title: "Your rights",
      paragraphs: [
        `You can ask for a copy of your data, correct it, delete it, restrict or object to its use, or receive it in a reusable format. To delete your account write to ${CONTACT_EMAIL} from the address you signed up with: we answer within 30 days.`,
        "If you think something is wrong you can turn to the Federal Data Protection and Information Commissioner (FDPIC) in Switzerland, or to the authority of your country.",
      ],
    },
    { title: "Young people", paragraphs: ["Accounts are for people aged 16 or over. Events for adults are shown only to people aged 18 or over."] },
    { title: "Changes", paragraphs: ["If we change this page we update the date at the top. If the change matters we tell you by email."] },
  ],
};

export const PRIVACY: Record<Locale, LegalText> = { it, en };
