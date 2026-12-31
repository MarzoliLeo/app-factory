import { CONTACT_EMAIL } from "../../models/legal";
import { FEATURED_DAYS, PLACE_WINDOW_HOURS, PLAN_LIMITS, PRO_PRICE_CHF, TRIAL_DAYS, TRIAL_NOTICE_DAYS } from "../../models/plan";
import { PROMOTION_DAYS } from "../../models/promotion";
import type { Locale } from "../messages";
import type { LegalText } from "./legal-text";

const { anonymous, free, trial, pro } = PLAN_LIMITS;

const it: LegalText = {
  title: "Condizioni d'uso",
  summary: `Cerchi eventi gratis; Pro costa ${PRO_PRICE_CHF} CHF al mese e lo disdici quando vuoi. Controlla sempre data e orario con chi organizza prima di partire.`,
  sections: [
    { title: "Il servizio", paragraphs: [`What's around me? mostra eventi vicino a un luogo. È gestita da una persona privata in Svizzera; per scriverci: ${CONTACT_EMAIL}. Usando l'app accetti queste condizioni.`] },
    {
      title: "Le informazioni sugli eventi",
      paragraphs: ["Gli eventi arrivano da fonti pubbliche, da partner e da chi li organizza. Facciamo attenzione, ma possono essere incompleti, cambiati o annullati: prima di muoverti controlla con l'organizzatore. Alcune immagini sono illustrative e non mostrano l'evento. Non organizziamo gli eventi e non ne vendiamo i biglietti."],
    },
    { title: "L'account", points: ["Serve avere almeno 16 anni.", "L'email deve essere tua, e la password la tieni solo tu.", "Puoi chiedere di cancellare l'account quando vuoi, scrivendoci."] },
    {
      title: "I piani",
      points: [
        `Senza account: ${anonymous.places} luogo ogni ${PLACE_WINDOW_HOURS} ore e i primi ${anonymous.eventsPerSearch} eventi per ricerca.`,
        `Free: ${free.places} luoghi ogni ${PLACE_WINDOW_HOURS} ore, i primi ${free.eventsPerSearch} eventi per ricerca, ${free.eventsPerMonth} eventi da pubblicare al mese.`,
        `Pro: luoghi ed eventi senza limiti, ${pro.eventsPerMonth} eventi da pubblicare e ${pro.featured} da mettere in evidenza al mese, le statistiche dei propri eventi.`,
      ],
    },
    {
      title: "Prezzo, prova e rinnovo di Pro",
      points: [
        `Pro costa ${PRO_PRICE_CHF} CHF al mese, IVA inclusa. Dall'estero puoi vedere il prezzo nella tua valuta.`,
        `La prima volta hai ${TRIAL_DAYS} giorni gratis, una volta per persona, con ${trial.featured} evento in evidenza. La carta si inserisce subito, il primo pagamento parte alla fine della prova. Ti scriviamo ${TRIAL_NOTICE_DAYS} giorni prima.`,
        "L'abbonamento si rinnova da solo ogni mese finché non lo disdici.",
        "Se un pagamento non riesce, Stripe riprova per alcuni giorni; poi torni a Free.",
        "Se il prezzo cambia te lo diciamo prima, e puoi disdire.",
      ],
    },
    {
      title: "Disdetta e rimborsi",
      points: [
        "Disdici quando vuoi da Account, \"Gestisci l'abbonamento\". Pro resta attivo fino alla fine del periodo già pagato, poi non paghi altro.",
        "Se vivi nell'Unione europea hai 14 giorni dall'acquisto per recedere. Se chiedi di usare Pro da subito e poi recedi, può essere trattenuta la parte già usata.",
        `Per un rimborso scrivi a ${CONTACT_EMAIL} o a Link, usando i contatti sulla ricevuta. I diritti che la legge ti dà restano sempre validi.`,
      ],
    },
    { title: "Chi ti vende Pro", paragraphs: ["Chi vende l'abbonamento è Link, una società del gruppo Stripe: calcola l'IVA, manda la ricevuta e gestisce i pagamenti, con le sue condizioni, che vedi al momento di pagare. È il nome che trovi sull'estratto conto. Il funzionamento dell'app resta compito nostro."] },
    { title: "Codici promozionali", paragraphs: [`Un codice promozionale dà ${PROMOTION_DAYS} giorni di Pro gratis, una volta per persona. Non serve la carta e alla fine torni a Free da solo, senza pagare nulla. Non si vende e non si cambia in denaro. Possiamo limitare il numero di codici o ritirarli, senza toccare quelli già riscattati.`] },
    {
      title: "Se pubblichi un evento",
      points: [
        "L'evento deve essere vero e le informazioni corrette.",
        "Devi avere i diritti su testi e foto, e il permesso delle persone riconoscibili.",
        "Ci permetti di mostrarli nell'app e nei link condivisi, finché l'evento è online. Restano tuoi.",
        "Controlliamo ogni evento prima di pubblicarlo e possiamo rifiutarlo o toglierlo, spiegando il motivo.",
        "Gli eventi per adulti vanno segnati come tali.",
        "Non sono ammessi contenuti illegali, ingannevoli, offensivi o che discriminano.",
      ],
    },
    {
      title: "Recensioni",
      points: [
        "Racconta un evento a cui sei stato, con parole tue. Non puoi recensire i tuoi eventi, né scrivere in cambio di un compenso.",
        "Niente insulti, dati di altre persone, link o pubblicità.",
        "Solo foto fatte da te, con il permesso delle persone riconoscibili.",
        "Non verifichiamo che chi scrive sia stato all'evento.",
        "La media conta tutte le recensioni allo stesso modo. Nell'elenco mostriamo prima le positive; puoi scegliere di vedere prima le più recenti.",
        "Ognuno può segnalarne una: le sue foto si nascondono subito, poi la leggiamo e la togliamo se non rispetta queste regole, mai solo perché è negativa.",
      ],
    },
    { title: "Eventi in evidenza", paragraphs: [`Gli eventi con la stella e il bordo dorato compaiono in alto perché chi li organizza usa Pro: è una promozione a pagamento. Vale solo nelle ricerche in cui l'evento comparirebbe comunque, a rotazione con gli altri, fino alla fine dell'evento e per ${FEATURED_DAYS} giorni al massimo. Non garantiamo un numero di visite. Una volta attivata non si annulla.`] },
    { title: "Uso corretto", paragraphs: ["Non copiare gli eventi in massa con programmi automatici, non aggirare i limiti dei piani e non mettere a rischio il servizio. In questi casi possiamo sospendere l'account."] },
    { title: "Segnalare un contenuto", paragraphs: [`Se un evento è falso, illegale o usa materiale tuo senza permesso, scrivi a ${CONTACT_EMAIL} con il link dell'evento: lo controlliamo e ti rispondiamo.`] },
    { title: "Responsabilità", paragraphs: ["Facciamo il possibile perché l'app funzioni, ma non possiamo garantire che sia sempre disponibile o senza errori. Nei limiti della legge non rispondiamo di eventi annullati o diversi da come descritti, né di danni indiretti. Non limitiamo mai la responsabilità per dolo o colpa grave, né i diritti dei consumatori."] },
    { title: "Modifiche", paragraphs: ["Possiamo aggiornare queste condizioni: la data in alto dice quando. Se hai un abbonamento ti avvisiamo prima dei cambiamenti importanti, e puoi disdire."] },
    { title: "Legge applicabile", paragraphs: ["Vale il diritto svizzero. Se sei un consumatore restano valide le tutele del paese in cui vivi, e puoi rivolgerti al tribunale del tuo domicilio. Se la versione italiana e quella inglese non coincidono, vale quella italiana."] },
  ],
};

const en: LegalText = {
  title: "Terms of use",
  summary: `Searching events is free; Pro costs CHF ${PRO_PRICE_CHF} a month and you cancel whenever you like. Always check day and time with the organiser before you go.`,
  sections: [
    { title: "The service", paragraphs: [`What's around me? shows events near a place. It is run by a private person in Switzerland; to write to us: ${CONTACT_EMAIL}. By using the app you accept these terms.`] },
    {
      title: "The information about events",
      paragraphs: ["Events come from public sources, partners and the people who organise them. We take care, but they can be incomplete, changed or cancelled: check with the organiser before you go. Some pictures are illustrative and do not show the event. We do not organise the events nor sell their tickets."],
    },
    { title: "Your account", points: ["You must be at least 16.", "The email must be yours, and only you keep the password.", "You can ask us to delete the account whenever you like, by writing to us."] },
    {
      title: "The plans",
      points: [
        `Without an account: ${anonymous.places} place every ${PLACE_WINDOW_HOURS} hours and the first ${anonymous.eventsPerSearch} events of each search.`,
        `Free: ${free.places} places every ${PLACE_WINDOW_HOURS} hours, the first ${free.eventsPerSearch} events of each search, ${free.eventsPerMonth} events to publish a month.`,
        `Pro: unlimited places and events, ${pro.eventsPerMonth} events to publish and ${pro.featured} to feature a month, the figures of your own events.`,
      ],
    },
    {
      title: "Price, trial and renewal of Pro",
      points: [
        `Pro costs CHF ${PRO_PRICE_CHF} a month, VAT included. From abroad you may see the price in your currency.`,
        `The first time you have ${TRIAL_DAYS} free days, once per person, with ${trial.featured} featured event. You enter the card at the start; the first payment is taken when the trial ends. We write to you ${TRIAL_NOTICE_DAYS} days before.`,
        "The subscription renews by itself every month until you cancel it.",
        "If a payment fails, Stripe tries again for some days; then you go back to Free.",
        "If the price changes we tell you first, and you can cancel.",
      ],
    },
    {
      title: "Cancelling and refunds",
      points: [
        "Cancel whenever you like from Account, \"Manage subscription\". Pro stays active until the end of the period you paid for, then you pay nothing more.",
        "If you live in the European Union you have 14 days from the purchase to withdraw. If you ask to use Pro at once and then withdraw, the part already used may be kept.",
        `For a refund write to ${CONTACT_EMAIL}, or to Link with the contacts on the receipt. The rights the law gives you always remain.`,
      ],
    },
    { title: "Who sells you Pro", paragraphs: ["The seller of the subscription is Link, a company of the Stripe group: it works out the VAT, sends the receipt and handles the payments, under its own terms, which you see when you pay. It is the name on your bank statement. Making the app work remains our job."] },
    { title: "Promotional codes", paragraphs: [`A promotional code gives ${PROMOTION_DAYS} days of Pro for free, once per person. No card is needed, and at the end you go back to Free by yourself, without paying anything. It cannot be sold or exchanged for money. We may limit the number of codes or withdraw them, without touching those already redeemed.`] },
    {
      title: "If you publish an event",
      points: [
        "The event must be real and the information correct.",
        "You must have the rights to texts and photos, and the permission of the people who can be recognised.",
        "You allow us to show them in the app and in shared links while the event is online. They stay yours.",
        "We check every event before publishing it and may refuse or remove it, saying why.",
        "Events for adults must be marked as such.",
        "Illegal, misleading, offensive or discriminating content is not allowed.",
      ],
    },
    {
      title: "Reviews",
      points: [
        "Write about an event you went to, in your own words. You cannot review your own events, nor write in exchange for payment.",
        "No insults, other people's data, links or advertising.",
        "Only photos you took, with the permission of the people who can be recognised.",
        "We do not check that whoever writes went to the event.",
        "The average counts every review the same. In the list we show the positive ones first; you can choose to see the most recent first.",
        "Anyone can report one: its photos are hidden at once, then we read it and remove it if it breaks these rules, never just because it is negative.",
      ],
    },
    { title: "Featured events", paragraphs: [`Events with the star and the golden frame are at the top because their organiser uses Pro: it is a paid promotion. It works only in searches where the event would appear anyway, in turn with the others, until the event ends and for ${FEATURED_DAYS} days at most. We do not guarantee a number of visits. Once active it cannot be undone.`] },
    { title: "Fair use", paragraphs: ["Do not copy the events in bulk with automatic programs, do not get around the limits of the plans and do not put the service at risk. In these cases we may suspend the account."] },
    { title: "Reporting content", paragraphs: [`If an event is fake, illegal or uses your material without permission, write to ${CONTACT_EMAIL} with the link of the event: we check it and answer you.`] },
    { title: "Liability", paragraphs: ["We do our best to keep the app working, but cannot guarantee that it is always available or free of errors. Within the limits of the law we are not liable for events that are cancelled or different from their description, nor for indirect damage. We never limit liability for intent or gross negligence, nor the rights of consumers."] },
    { title: "Changes", paragraphs: ["We may update these terms: the date at the top says when. If you have a subscription we tell you before important changes, and you can cancel."] },
    { title: "Applicable law", paragraphs: ["Swiss law applies. If you are a consumer, the protections of the country you live in remain, and you can turn to the court of your home. If the Italian and English versions differ, the Italian one counts."] },
  ],
};

export const TERMS: Record<Locale, LegalText> = { it, en };
