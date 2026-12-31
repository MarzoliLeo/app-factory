# Architettura di What's around me?

Come è fatta l'app, dai file di configurazione alle classi. Per avviarla e testarla: [README](../README.md).

## Il quadro generale

```
Browser (telefono o PC)
   │  GET /?q=Cesena&from=2026-12-12&to=2026-12-13
   ▼
Server Cloudflare  ── server/worker.ts
   │  passa la richiesta a React Router
   ▼
React Router
   │  1. trova la pagina che corrisponde all'URL (app/routes.ts)  →  app/pages/events.tsx
   │  2. esegue il suo loader SUL SERVER  →  chiama FindEventsUseCase
   │  3. disegna la pagina in HTML con i dati del loader e la manda al browser
   ▼
Browser
   riceve HTML già pronto (veloce, leggibile anche senza JavaScript),
   poi React "idrata" la pagina e la rende interattiva (animazioni, calendario, pulsante Posizione)
```

## Il server: cos'è un Worker

Cloudflare Workers è il posto dove gira il nostro server. Non è una macchina da gestire: è una funzione che
Cloudflare esegue in centinaia di data center vicino all'utente, a ogni richiesta. [server/worker.ts](../server/worker.ts)
è il punto d'ingresso: riceve ogni richiesta HTTP, mette a disposizione l'ambiente (`env`: segreti e collegamenti
come il database) e la passa a React Router. Ogni notte esegue anche la pulizia del database.

In locale `pnpm dev` simula lo stesso ambiente (con `workerd`, il motore di Cloudflare), quindi quello che funziona
sul PC funziona uguale online.

## Come funziona React Router

React Router (versione 7, "framework mode") è il framework dell'app. Ogni pagina è un file in `app/pages/`
che può esportare:

| Export | Dove gira | A cosa serve |
|---|---|---|
| `loader` | solo sul server | legge i dati (es. cerca gli eventi). Può usare segreti, non arriva mai al browser |
| `action` | solo sul server | riceve i form inviati (registrazione, accesso, lingua) |
| `default` (componente React) | server e browser | disegna la pagina con i dati del loader (`loaderData`) |
| `meta` | server e browser | titolo e descrizione della pagina |

Quali URL aprono quale pagina è scritto in [app/routes.ts](../app/routes.ts):

```
/api/auth/*     pages/auth-api.ts      solo endpoint: quelli di Better Auth (accesso, verifica email, Google, Microsoft)
/language       pages/set-language.ts  solo azione (POST): salva la lingua in un cookie e torna alla pagina
/event-reviews  pages/event-reviews.ts  solo dati: le recensioni di un evento; scrivere, eliminare e segnalare (solo con account)
/review-photos  pages/review-photo.ts  le foto delle recensioni
/event-contents pages/event-contents.ts solo dati: testi e dettagli di alcuni eventi di una ricerca, per id (solo con account)
/find-address   pages/find-address.ts  solo dati: i luoghi con quel nome o indirizzo, per il modulo degli eventi (solo con account)
/event-pictures/… pages/event-picture.ts  solo file: la locandina di un evento pubblicato da una persona
/source-pictures/… pages/source-picture.ts  solo file: la nostra copia della foto di una fonte, dal bucket R2
/illustrations/… pages/illustration.ts   solo file: le immagini astratte, dal bucket R2 ([event-images.md](event-images.md))
layout          pages/app-shell.tsx    cornice comune: logo e menu account (con lingua e tema) in alto; le 5 schede (Eventi, Mappa, I miei eventi, Salvati, Prezzi) in basso sul telefono, in alto sul computer; "Sources"
├── /             pages/events.tsx       Eventi (ricerca)
├── /admin/sources pages/source-monitor.tsx  Monitoraggio delle fonti: solo per il revisore ([source-benchmark.md](source-benchmark.md))
├── /map          pages/map.tsx          Mappa: la stessa ricerca di Eventi, ogni evento un punto (solo con account)
├── /saved        pages/saved.tsx        Salvati (solo con account)
├── /sign-up      pages/sign-up.tsx      registrazione
├── /sign-in      pages/sign-in.tsx      accesso
├── /two-factor   pages/two-factor.tsx   accesso, secondo passaggio: il codice dell'app o un codice di riserva
├── /forgot-password  pages/forgot-password.tsx  password dimenticata: chiede l'email e manda il link
├── /reset-password   pages/reset-password.tsx   nuova password, dal link dell'email
├── /account      pages/account.tsx      profilo, solo con account: verifica in due passaggi; da qui si esce
├── /my-events    pages/my-events.tsx    I miei eventi (scheda): stato di ognuno, modifica, elimina (solo con account)
├── /my-events/new  pages/new-event.tsx  modulo per pubblicare un evento
├── /my-events/:id  pages/edit-event.tsx lo stesso modulo, per modificarlo (solo chi lo ha creato)
├── /review       pages/review.tsx       eventi da approvare (solo i revisori: senza accesso porta a `/sign-in`, con un altro account è un 404)
├── /dev/mailbox  pages/dev-mailbox.tsx  solo in locale: le email "inviate" quando non c'è SMTP
└── *             pages/not-found.tsx    qualsiasi altro indirizzo: pagina 404
```

La lingua è l'inglese finché il visitatore non sceglie IT con il selettore nel menu account, in alto a destra. La scelta sta nel cookie
`locale` (un anno), letto da [app/i18n/locale-cookie.ts](../app/i18n/locale-cookie.ts).

La ricerca è un normale form HTML con `method="get"`: luogo e date finiscono nell'URL (`/?q=Cesena&from=…&to=…`),
React Router riesegue il loader e aggiorna la pagina senza ricaricarla. Per questo la ricerca funziona anche senza
JavaScript e l'indirizzo si può condividere.

## I file di configurazione nella cartella dell'app

| File | A cosa serve |
|---|---|
| `package.json` | dipendenze e comandi (`pnpm dev`, `pnpm test`…) |
| `vite.config.ts` | Vite compila e serve il codice: plugin di Cloudflare, React Router e Tailwind; database separato per i test (`--mode e2e`; con la variabile `E2E_STATE_DIR` in un'altra cartella, per lanciare i test mentre quel server è aperto) e per le prove a mano (`--mode try-out`, `scripts/try-out/`); che cosa cambia in questi modi: `app/services/run-mode.ts` |
| `react-router.config.ts` | opzioni di React Router: rendering sul server, comportamenti della prossima versione già attivi |
| `wrangler.json` | configurazione per Cloudflare: nome, punto d'ingresso, database D1 `DB`, pulizia notturna (`triggers`) |
| `drizzle.config.ts` | da dove Drizzle legge lo schema e dove scrive le migrazioni |
| `migrations/` | le migrazioni SQL del database, **generate** da `pnpm db:generate`; `meta/` è la fotografia dello schema che Drizzle usa per calcolare la successiva |
| `tsconfig.json` | configurazione TypeScript principale; rimanda alle due sotto, perché il codice gira in due posti diversi |
| `tsconfig.node.json` | file che girano in Node.js sul tuo PC: configurazioni e test end-to-end |
| `tsconfig.cloudflare.json` | codice dell'app e del server (browser e Cloudflare) e i suoi unit test |
| `.dev.vars` | segreti locali (chiavi, password per le app), ignorato da git; vedi [accounts-setup.md](accounts-setup.md) |
| `worker-configuration.d.ts`, `.react-router/`, `.wrangler/`, `build/`, `*.tsbuildinfo`, `test-results/` | **generati** dagli strumenti, ignorati da git |

## Le cartelle del codice

Il codice è diviso in strati: le pagine usano componenti e servizi, i servizi usano i modelli. Nessuno strato usa quelli sopra.

```
app/                        codice dell'app (React)
├── pages/                  PAGINE: leggono l'URL, chiamano un servizio, passano i dati ai componenti
├── components/             INTERFACCIA, raggruppata per argomento
│   ├── search/             barra di ricerca, scelte rapide delle date, calendario, indirizzo della ricerca
│   ├── events/             lista dei risultati, eventi per giorno (dalle date nel titolo), stato "sto cercando", la card (`event-card/`), l'evento aperto (`event-details/`)
│   ├── saved/              pulsante Salva, pagina Salvati (ricerca, passati in fondo, card), "Ricordamelo" (calendario del telefono, Outlook, email)
│   ├── organiser/          pubblicare un evento: modulo a passi (foto e titolo, quando, dove, dettagli), bozza, "I miei eventi", revisione
│   ├── auth/               scheda di accesso/registrazione/password dimenticata, pulsanti Google e Microsoft, avviso "serve un account"
│   ├── map/                mappa (MapLibre), segnaposto con la foto, gruppi di eventi vicini, pannello dell'evento toccato
│   ├── forms/              campi di testo, scelta tra pillole, email e password, pulsante d'invio
│   ├── layout/             menu account, selettore lingua, pulsante del tema, pannello Fonti
│   ├── ui/                 piccoli aiuti sopra HeroUI: link con l'aspetto di un pulsante, avvisi, scelte rapide, griglia delle card, selettore a segmenti
│   └── icons.tsx           tutte le icone
├── hooks/                  logica riutilizzabile dei componenti (lingua, account, oggi del visitatore, posizione del telefono)
├── i18n/                   testi IT/EN, formattazione di date e distanze, cookie della lingua
├── styles/                 token di design (colori, font, raggi), animazioni, CSS dei componenti HeroUI usati
├── models/                 MODELLI DEI DATI e regole pure: evento, quando è in corso, luogo, intervallo di date, fuso orario, fonti dei dati, evento salvato, voce di calendario
├── services/               LOGICA E INTEGRAZIONI, girano solo sul server
│   ├── container.ts                crea e collega tutte le classi (unico punto che usa `new`)
│   ├── search-request.ts           legge dall'URL luogo e date della ricerca
│   ├── search/             solo nel browser: ultima ricerca (per la scheda Eventi) e ricerche già caricate (10 minuti)
│   ├── find-events-use-case.ts     il caso d'uso della home: da "dove e quando?" alla lista
│   ├── events/
│   │   ├── event-provider.ts       interfaccia comune a tutte le fonti
│   │   ├── event-search-service.ts unisce le fonti, tiene gli eventi nelle date scelte, calcola distanze, ordina
│   │   └── providers/              una cartella per fonte: client (HTTP) · mapper (traduzione) · provider · api-types
│   ├── geo/                distanza, tempo di viaggio, geocoder Nominatim e Photon (riserva, circuit breaker), ricerca di un indirizzo esatto
│   ├── http/               lettura di JSON via HTTP, con due livelli di cache
│   ├── auth/               Better Auth, utente corrente, email e password, Google e Microsoft
│   ├── saved/              eventi salvati e promemoria in D1, controllo dei dati ricevuti, invio dei promemoria
│   ├── submissions/        eventi pubblicati dalle persone: regole di chi invia, regole di chi approva, locandine, passaggio alla ricerca
│   ├── calendar/           file .ics (iPhone, Mac, Outlook, Google Calendar) e i suoi link firmati
│   ├── database/           schema delle tabelle (Drizzle), connessione a D1, pulizia giornaliera
│   ├── mail/               invio email: interfaccia, SMTP, casella di prova locale, testi delle email (conferma, nuova password, promemoria, eventi pubblicati)
│   └── security/           regole condivise (redirect solo verso il nostro sito)
├── routes.ts               quale URL apre quale pagina
├── root.tsx                scheletro HTML comune a tutte le pagine
├── entry.client.tsx        come il browser avvia React; tiene il testo scritto prima che sia pronto (`services/early-typing.ts`)
├── entry.server.tsx        come il server trasforma React in HTML, nella versione adatta a Cloudflare
└── env.d.ts                tipi dei segreti
server/                     IL SERVER CLOUDFLARE
├── worker.ts               richieste → React Router; ogni ora → promemoria e riassunto ai revisori; ogni mattina → pulizia del database
├── event-import-entrypoint.ts  EventImport: gli importatori salvano gli eventi qui (service binding)
└── cloudflare-context.ts   chiave tipizzata con cui le pagine leggono `env`
tests/                      TEST, separati dall'app
├── unit/                   logica pura (date, traduzione dei dati), con Vitest
└── e2e/                    l'app in un browser vero, con Playwright e un database tutto loro
```

### Principi e pattern usati

- **Single responsibility**: ogni classe fa una cosa. Per Ticketmaster: `TicketmasterClient` parla con l'API,
  `TicketmasterEventMapper` traduce i dati nel nostro modello, il provider li combina.
- **Strategy**: tutte le fonti implementano `EventProvider` (`StoredEventProvider` = il nostro database, Ticketmaster);
  `EventSearchService` le usa senza sapere quali sono.
- **Dependency injection** e **composition root**: le classi ricevono le dipendenze nel costruttore;
  solo [container.ts](../app/services/container.ts) sceglie le implementazioni concrete.
- **Decorator**: `CachedEventFinder` ha la stessa interfaccia di `EventSearchService` e aggiunge la cache dei risultati;
  `MemoryCachedJsonFetcher` e `CachedJsonFetcher` fanno lo stesso per le chiamate HTTP (geocoder).
- **Chain of Responsibility**: `FallbackGeocoder` prova Nominatim, e se fallisce Photon.
- **Circuit Breaker**: `CircuitBreakerGeocoder` mette in pausa per 5 minuti un servizio che ha appena fallito.
- **Use case**: `FindEventsUseCase` contiene la regola di business della home, compreso il limite del piano: luoghi ed eventi, anche senza
  account, applicato sul server così gli eventi nascosti non arrivano mai al browser. Con un account si vedono tutti.

### Il percorso di una ricerca

1. L'utente scrive "Cesena", sceglie "This weekend" e cerca → `GET /?q=Cesena&from=2026-12-12&to=2026-12-13`.
   Nel frattempo la pagina mostra "Looking for events…" con card segnaposto (`SearchingState`).
2. `pages/events.tsx` → `loader` usa `readSearchRequest`: luogo, e date controllate (niente giorni passati,
   inizio non dopo la fine, al massimo un anno; senza date: oggi + 60 giorni). "Oggi" è quello del visitatore:
   vedi [Fuso orario](#fuso-orario).
3. `FindEventsUseCase` chiede al geocoder le coordinate di Cesena.
4. `CachedEventFinder` risponde dalla cache se la stessa ricerca (coordinate arrotondate a ~100 m, date, lingua) è
   stata fatta nell'ultima ora. Altrimenti `EventSearchService` chiede gli eventi a tutte le fonti in parallelo: il
   nostro database (`StoredEventProvider`: riquadro intorno al luogo sull'indice delle coordinate, poi distanza esatta;
   di un evento in più luoghi resta il più vicino) e Ticketmaster se attivo. Se una fonte fallisce le altre continuano; tiene
   solo quelli che sono in corso in quelle date: per gli eventi con giorni precisi ("ogni domenica") almeno uno dei
   giorni deve cadere nell'intervallo.
5. Ogni evento riceve distanza, tempo di viaggio e primo giorno utile nell'intervallo; la lista viene ordinata:
   prima gli eventi con una data nel periodo (per giorno, poi distanza), poi quelli **già in corso** (iniziati prima e
   aperti quasi tutti i giorni: mercatini, mostre), per distanza, sotto "Già in corso in questi giorni" e con la
   data di fine ("fino al 6 gen"). Senza questa regola le decine di eventi natalizi in corso riempivano la lista
   tutti con la data di oggi (`startedBefore` in `models/event-schedule.ts`).
6. Il caso d'uso mette in cima gli eventi in evidenza, tiene quelli del piano (`models/plan.ts`) e conta gli altri.
7. La pagina disegna la barra in alto, il titolo con quanti eventi e dove (con più giorni scelti, le date accanto
   aprono gli eventi per giorno) e le card; le animazioni partono. Ogni card ha la foto della fonte (`EventPhoto`,
   con l'autore dietro una "i" nell'evento aperto, icona segnaposto se manca) e il cuore per salvare; le foto sono copie nostre su R2 ([event-images.md](event-images.md)).

**Lingua dei testi degli eventi.** La lingua del visitatore arriva fino alle fonti (`EventQuery.language`). Ogni evento
in D1 ha i testi della fonte più le traduzioni che la fonte offre (`translations.en`): per chi usa l'inglese titolo,
descrizione, orari e link inglesi sostituiscono quelli italiani quando ci sono. Un evento salvato resta nella lingua in
cui è stato salvato.

**Un evento si apre sopra la lista, senza chiedere nulla al server.** La card è un link a `#event/<id>`: cambia solo
l'ultima parte dell'indirizzo, quella che il browser non manda mai al server (`hooks/use-open-event.ts`). Così il tasto
Indietro chiude l'evento, un ricaricamento lo riapre, e `shouldRevalidate` evita di rifare la ricerca. La finestra
(`EventDetails`) occupa tutto lo schermo sul telefono ed è la stessa per lista e mappa.

**Cambiare scheda non perde la ricerca.** La scheda Eventi porta all'ultima ricerca fatta (`services/search/last-search.ts`,
tenuta per la scheda del browser anche dopo un ricaricamento). Nel browser `clientLoader` di `pages/events.tsx` tiene per
10 minuti le ricerche già caricate, senza chiedere di nuovo al server. Non tiene quelle in cui una fonte non ha risposto.

**Cambiare scheda è immediato.** Tre cose lo permettono:

- **I dati**: `PageDataCache` (`services/page-data-cache.ts`) tiene nella memoria della scheda ciò che le pagine hanno già
  caricato. Eventi e Mappa hanno la stessa risposta (`answerSearch`), quindi dall'una all'altra non parte nessuna
  richiesta; Salvati dura 10 minuti, I miei eventi 1. Ogni form inviato la svuota (`hooks/use-forget-pages-on-submit.ts`);
  il cuore invece cambia solo quell'evento nelle ricerche tenute.
- **Il codice**: quello delle schede si scarica in anticipo (`prefetch="render"`), tranne Piani, che chiede al server e si carica solo quando la si sta per aprire; quello della mappa mentre si
  guarda la lista, solo con account e non con il risparmio dati (`hooks/use-preloaded-map.ts`).
- **Il disegno**: la mappa si crea una volta per scheda del browser e si riappende alla pagina (`map/live-map.ts`); di una
  lista lunga si disegnano prima 12 card, subito dopo le altre.

**Tutti gli eventi, un po' alla volta.** Attorno a Zurigo ce ne sono circa 2400: interi pesano quasi 5 MB. La ricerca
(`search-answer.ts`) manda interi i primi 60 (`EVENTS_AT_A_TIME`) e degli altri solo il **profilo** (`EventOutline` in
`models/event-listing.ts`: titolo, giorni, posizione, immagine). Così numeri, scelta del giorno e gruppi della mappa sono sempre
giusti. Il resto (`EventContent`: testo, indirizzo, orari, fonte) si chiede a `/event-contents`, al massimo 60 eventi per
volta, prima che serva; `EventContents` lo tiene nella memoria della scheda e non lo chiede due volte.

- **Lista** (`useGrowingList`): il pezzo successivo parte quando mancano 6000 px alla fine, circa venti card.
- **Mappa**: si chiedono i dettagli degli eventi che si possono toccare nella zona in vista (`openableEvents`), a ogni
  spostamento o zoom.
- **Misure** (2026-12-22, in locale, eventi veri di Zurigo): pagina di 305 KB compressi; scorrendo a 3000 px al secondo, con
  processore rallentato 4 volte e rete da 10 Mbit/s, mai uno spazio vuoto.
- Gli eventi per adulti passano dalla stessa chiusura anche in `/event-contents` (`closedContent`).

## Fuso orario

Il server gira in UTC, chi guarda no: alle 00:30 in Italia è già domani, in UTC è ancora oggi. Per questo "oggi"
(giorni passati, finestra di default, scorciatoie del calendario, eventi passati nei Salvati, promemoria) si calcola
sempre **nel fuso del visitatore**. Scelta di Leo (2026-12-14): una sola fonte, nessun ripiego.

- **Da dove arriva**: Cloudflare, per ogni richiesta, ricava dall'indirizzo IP il fuso probabile del visitatore e lo
  mette in `request.cf.timezone` (es. `Europe/Rome`). C'è già alla prima visita, senza cookie e senza richieste in
  più. Con una VPN è il fuso della VPN: è una scelta di chi la usa.
- **Se manca**: la pagina si ferma con un errore chiaro ("Non riusciamo a capire il tuo fuso orario") e il server lo
  scrive nel log (`time-zone-unknown`). Mai un fuso indovinato: un giorno sbagliato mostrerebbe eventi e promemoria
  sbagliati.
- **Il percorso**: `server/worker.ts` legge `request.cf.timezone` e lo mette nel contesto della richiesta;
  `services/visitor-time-zone.ts` lo controlla (o ferma la pagina); `models/time-zone.ts` converte un istante nel
  giorno di quel fuso (`dayIn`) e un'ora locale nell'istante UTC (`momentAt`), ora legale compresa, con
  `Intl.DateTimeFormat`. Il browser non calcola mai il suo "oggi": lo riceve dal server (loader di `root.tsx`,
  hook `useToday`), così pagina e server sono sempre d'accordo.
- **In locale**: davanti al server di sviluppo non c'è Cloudflare, ma Miniflare (dentro il server di sviluppo)
  passa a ogni richiesta i dati `cf` della connessione di questo computer, salvati in `node_modules/.mf/cf.json`.
  I test end-to-end calcolano i giorni nello stesso fuso (`tests/e2e/local-day.mjs`).
- **Cosa non cambia**: i giorni degli eventi sono quelli del luogo dell'evento e non si convertono mai.

## Grafica e animazioni

- **HeroUI v3** (`@heroui/react` + `@heroui/styles`, gratuito, licenza MIT) dà i componenti: pulsanti, campi, card,
  avvisi, chip, interruttori, calendario a intervallo, finestre (*Modal*), pannelli dal basso (*Sheet*), popover, scheletri di caricamento.
  - È costruito su **React Aria** (Adobe): tastiera, lettori di schermo e focus sono già gestiti; per questo i pulsanti
    usano `onPress` invece di `onClick`. Il calendario prende la lingua da `I18nProvider` in `root.tsx`.
  - Lo stile arriva da file CSS divisi in *layer* (livelli): le nostre regole stanno fuori dai layer e quindi vincono.
    [app/styles/heroui.css](../app/styles/heroui.css) importa solo il CSS dei componenti usati: **usando un
    componente nuovo, va aggiunto lì**, altrimenti appare senza stile.
  - I link di React Router con l'aspetto di un pulsante usano `buttonVariants` (`components/ui/button-link.tsx`).
  - Il calendario è un *popover*: un pannello ancorato al pulsante che lo apre (`date-range-popover.tsx`). "Oggi" e "Weekend" sono solo accanto alla barra (`date-choices.tsx`).
  - Nell'interruttore (`Switch`) reagisce ai tocchi solo `Switch.Content`: il disegno del bottone va messo lì dentro.
  - Il pannello dell'evento sulla mappa **non** è uno Sheet: lo Sheet copre la pagina, e la mappa deve restare usabile.
  - La grafica di prima ("Segnaletica", senza HeroUI) è salvata nel tag git `whats-around-me/ui-segnaletica-v1`:
    `git checkout whats-around-me/ui-segnaletica-v1 -- apps/whats-around-me` la riporta identica.
- [app/styles/tokens.css](../app/styles/tokens.css): **unico posto** con colori, font e raggi, per tema chiaro e scuro.
- [app/styles/font.css](../app/styles/font.css): il carattere Overpass, servito dal nostro sito (niente richieste a Google), con le
  misure corrette perché le scritte stiano a metà di pulsanti e icone. Nessun componente le sposta a mano.
  Direzione "Vetrina": pagina bianca, foto grandi, e il cartello marrone con la data come unico segno forte; il marrone
  resta per le azioni principali e la scheda attiva.
  Usa i nomi delle variabili di HeroUI (`--background`, `--surface`, `--accent`, `--muted`, `--border`…), così i
  componenti prendono i nostri colori. Il tema segue il sistema finché il visitatore non lo sceglie dal menu account
  (`hooks/use-theme.ts`). La scelta sta nel cookie `theme` (un anno): la scrive il browser, senza richieste, e il server
  la mette in `data-theme` su `<html>`, così la pagina non lampeggia nell'altro tema. HeroUI userebbe la classe `.dark`:
  i valori scuri sono quindi ripetuti sotto `prefers-color-scheme: dark` e sotto `data-theme="dark"`.
- [app/styles/animations.css](../app/styles/animations.css): tutte le animazioni, spente per chi chiede al sistema di ridurle.
  - la barra di ricerca passa dal centro all'alto con la **View Transitions API** del browser;
  - le card entrano una dopo l'altra; passandoci sopra col mouse la foto si avvicina appena; l'evento aperto usa
    l'animazione della finestra di HeroUI, con la foto che si muove lentamente;
  - **guida della prima ricerca** (`models/search-guide.ts`, tempi compresi): il suggerimento si scrive da solo, la barra si illumina d'oro
    mentre appare la sua domanda. Vale per Eventi e Mappa fino alla prima ricerca riuscita, che scrive il cookie `guide`; il server lo
    legge, così la pagina arriva già giusta. È solo CSS: parte prima di React. La **lente che brilla** quando c'è un luogo scritto vale
    invece per tutti, sempre, finché la pagina non mostra eventi;
  - la scheda di accesso cambia con una dissolvenza; date, Fonti, popover e interruttori usano le animazioni di HeroUI;
  - i pulsanti della ricerca in Eventi e "Nuovo evento" hanno un piccolo tremito quando arriva il mouse (`.nudge`, `.nudge-buttons`); non sulla mappa né sulle schede, e mai sul touch;
  - sulla mappa i segnaposto cadono al loro posto, il pannello dell'evento sale dal basso (l'evento dentro compare solo in dissolvenza: uno scorrimento lo farebbe uscire per un attimo dall'area che scorre, con una barra di scorrimento che lampeggia) e la mappa scivola sugli eventi trovati e sull'evento scelto.

## Da dove arrivano i dati

Gli eventi stanno nella tabella `event` di D1, riempita ogni giorno dagli importatori (repository separato) attraverso
l'entrypoint `EventImport` (`server/event-import-entrypoint.ts`, service binding): regole e motivi in
[event-import.md](event-import.md). Durante una ricerca il server non scarica eventi da nessuna parte.

| Cosa | Da dove | Cache |
|---|---|---|
| Eventi | D1 (`StoredEventProvider`) | risultati della ricerca 1 ora |
| Coordinate di un luogo (Nominatim / Photon) | al momento, per ogni luogo nuovo | 30 giorni |
| Ticketmaster (quando attivo) | al momento, con coordinate, raggio e date | risultati della ricerca 1 ora |

Ogni cache ha due livelli, uno dentro l'altro (`app/services/container.ts`): la **memoria del server** (veloce, ma
ogni server ha la sua e la perde quando si spegne) e la **Cache di Cloudflare** (condivisa nello stesso data center,
attiva solo sul nostro dominio). Una ricerca in cui una fonte non ha risposto non viene mai tenuta. La chiave dei
risultati contiene la **versione dei dati** (`EventDataVersion`: ora dell'ultimo import che ha cambiato qualcosa,
letta al massimo una volta al minuto): dopo un import le ricerche leggono subito gli eventi nuovi, senza aspettare
l'ora. La memoria del server tiene al massimo 10.000 eventi in tutto (circa 20 MB su 128) e lascia andare
le ricerche più vecchie. Senza la versione, il 2026-12-13 una ricerca fatta prima del primo import ha mostrato "nessun evento" per un'ora.

## Limiti della piattaforma

Dal 2026-12-12 si passa al piano **Workers Paid** (deciso da Leo). I limiti che contano:

| Limite | Gratuito | Workers Paid |
|---|---|---|
| CPU per richiesta (le attese di rete non contano) | 10 ms, oltre c'è l'errore 1102 | 30 s di default, fino a 5 minuti |
| Richieste | 100.000 al giorno | 10 milioni al mese incluse |
| D1 | 5 milioni di righe lette e 100.000 scritte al giorno | 25 miliardi lette e 50 milioni scritte al mese |
| Cron Trigger | 5 per account | 250 per account |

**La CPU resta da tenere al minimo** anche sul piano a pagamento: è tempo d'attesa per il visitatore e, con molto
traffico, costo. Si controlla dopo ogni rilascio con `pnpm logs:live`. Misure: l'11 dicembre una ricerca costava
15–29 ms, quasi tutti per creare i formattatori di date (`Intl`): ora sono riusati (`i18n/format.ts`). Il 12 dicembre
13–38 ms, da ridurre (passo 9.0 di [event-import.md](event-import.md)).

## Account e sicurezza

Decisione e alternative: [ADR 0007](../../../docs/adr/0007-accounts-d1-better-auth.md). Configurazione e dati salvati:
[accounts-setup.md](accounts-setup.md).

**Percorso di un account con email e password**
1. `/sign-up`: email e password (minimo 10 caratteri). Il formato si controlla prima di toccare il database.
2. Better Auth salva l'utente con `email_verified = false` e la password solo come hash (scrypt), poi manda l'email con il link.
3. Il link (valido un'ora) conferma l'email e apre la sessione: cookie per un anno, rinnovato ogni giorno d'uso.
4. Da lì l'utente ha i limiti del piano Free e la pagina `/account`. "Sign out" cancella la sessione.

Con Google o Microsoft i passi 1-3 li fa il loro servizio: l'email arriva già confermata. Salviamo solo l'email.

**Password dimenticata** ("Forgot your password?" sotto il campo password dell'accesso)
1. `/forgot-password`: l'email. La risposta è sempre "se l'indirizzo ha un account ti abbiamo scritto", così la
   pagina non rivela chi è registrato.
2. Better Auth crea un codice casuale (valido un'ora, una volta sola) e manda il link `…/api/auth/reset-password/<codice>`.
3. Il link passa da Better Auth, che controlla il codice e porta a `/reset-password?token=…` (o `?error=INVALID_TOKEN`).
4. La nuova password (stesse regole della registrazione) sostituisce la vecchia; **tutte le sessioni aperte si chiudono**
   (chi aveva rubato la sessione resta fuori) e si torna all'accesso con "Password cambiata".

**Verifica in due passaggi** (facoltativa, plugin `twoFactor` di Better Auth; solo per chi ha una password: Google e
Microsoft hanno la loro)
1. In `/account`: la password, poi un codice QR da inquadrare con un'app di autenticazione e 10 codici di riserva,
   mostrati una volta sola. Si attiva solo quando la persona scrive il primo codice dell'app: così non resta chiusa
   fuori per un QR inquadrato male. La chiave e i codici di riserva sono salvati cifrati con `BETTER_AUTH_SECRET`
   (tabella `two_factor`).
2. All'accesso, dopo la password giusta, Better Auth non apre la sessione ma mette un cookie valido 10 minuti e la
   pagina va a `/two-factor`: il codice dell'app (con "non chiederlo per 30 giorni su questo dispositivo") o un codice
   di riserva, che poi non vale più.
3. Disattivarla chiede di nuovo la password.

**Protezioni**

| Rischio | Protezione |
|---|---|
| Password rubate dal database | solo hash scrypt, mai il testo |
| Tentativi a ripetizione | per indirizzo IP, contati nel database: 5 accessi, 3 registrazioni, 3 richieste di nuova password e 5 cambi password al minuto |
| Scoprire chi è registrato | email già usata: stessa risposta di una nuova; accesso sbagliato: "email o password non corrette"; password dimenticata: stessa risposta per tutti |
| Password scoperta | verifica in due passaggi facoltativa; dopo 10 codici sbagliati di fila l'account aspetta 15 minuti; al massimo 3 tentativi ogni 10 secondi per indirizzo |
| Account con email altrui | nessun accesso finché l'email non è confermata |
| Richieste da altri siti (CSRF) | React Router rifiuta le azioni con un'origine diversa; Better Auth controlla di nuovo l'origine |
| Furto del cookie via script | cookie di sessione HttpOnly, SameSite=Lax, Secure in HTTPS |
| Redirect verso siti esterni | `safeRedirectTarget` accetta solo percorsi del nostro sito |
| Pagine riservate | `requireUser` nel loader manda a `/sign-in` e poi riporta indietro |
| Segreti nel repository | `.dev.vars`, `certificates/` e `client_secret*.json` ignorati da git; online solo come segreti di Cloudflare |

Le form non chiamano Better Auth direttamente ma i suoi endpoint HTTP (`callAuthEndpoint`), così limiti ai tentativi e
controllo dell'origine valgono anche per loro.

**Pulizia**: una volta al giorno, all'esecuzione delle 06:00 UTC del Cron Trigger (`wrangler.json`, funzione
`scheduled` in `server/worker.ts`), `DatabaseCleanup`
cancella sessioni e codici scaduti, contatori vecchi e registrazioni mai confermate dopo 7 giorni. Alla stessa ora `CoverageRecorder` salva la copertura del
giorno ([source-benchmark.md](source-benchmark.md#la-copertura)).

## Pagine riservate e eventi salvati

**Salvati** e **Mappa** sono per chi ha un account. Il controllo avviene **sul server**, nel `loader` della pagina:
senza sessione valida il server non legge né manda nessun dato, e la pagina mostra solo la spiegazione
("serve un account", con Crea un account / Accedi). Anche ogni azione (salva, togli, avviso email)
controlla la sessione: senza, la risposta è 401. Il file del calendario si apre invece con un link firmato (sotto).
Nascondere un pulsante non è mai la protezione. Lo verificano i test end-to-end in `tests/e2e/saved.spec.ts`.

**Tabelle** (oltre a quelle di Better Auth):

| Tabella | Chiave | Cosa contiene |
|---|---|---|
| `saved_event` | utente + evento | il giorno in cui la persona vuole andare e una **copia** dell'evento presa al salvataggio (JSON): le fonti si leggono dal vivo e possono cambiare o togliere un evento, la lista dei salvati non dipende da loro. Quando ci sarà il database degli eventi (fase 9) la copia potrà diventare un riferimento |
| `reminder` | utente + evento (legata a `saved_event`) | istante d'invio (giorno e ora scelti dalla persona, nel suo fuso), fuso e lingua dell'email. La riga esiste solo finché il promemoria aspetta di partire: inviato, si cancella |

Un evento salvato è "passato" quando il giorno salvato è prima dell'oggi del visitatore ([Fuso orario](#fuso-orario)). La ricerca dei Salvati lavora nel browser: la lista di una persona è piccola, quindi è istantanea e non fa
richieste. L'evento mandato dal browser al salvataggio viene controllato campo per campo (`saved-event-input.ts`).

**Dove gira il cron**: è un *Cron Trigger* di Cloudflare, dichiarato in `wrangler.json` (`triggers.crons`). Non c'è
un server a parte: all'orario indicato Cloudflare chiama la funzione `scheduled` dello stesso Worker
(`server/worker.ts`). Si pubblica insieme al codice a ogni push su `main` e si vede nella dashboard
(Worker → Settings → Triggers). Ne usiamo 1, `0 * * * *`: ogni ora allo scoccare. Ogni esecuzione è una sola query
sull'indice di `send_at` quando non c'è niente da mandare: 24 al giorno costano pochissima CPU. In locale non parte da
solo: con il server di sviluppo acceso si lancia aprendo `/cdn-cgi/handler/scheduled`.

**Promemoria**: la persona sceglie quando, il giorno prima o il giorno stesso, a un'ora intera (il Cron parte ogni ora).
La finestra propone le 18:00 del giorno prima e nasconde le ore già passate. Il server calcola l'istante d'invio nel suo
fuso ([Fuso orario](#fuso-orario)) e lo salva con il fuso stesso; giorno e ora si ricavano da lì, senza altre colonne
(`models/reminder-time.ts`). Ogni ora il Cron Trigger manda le email il cui istante è arrivato, scrivendo "Oggi" o
"Domani" secondo l'orologio della persona. Se non resta nessuna ora prima della fine del giorno dell'evento, il promemoria
non si può attivare e la pagina lo dice. Al massimo 20 email per esecuzione (20 × 24 = 480): il Gmail dell'app ne manda
circa 500 al giorno. Quelle non partite riprovano all'ora dopo; quando l'evento è passato si cancellano senza email.

**Calendario**: file `.ics` con l'avviso all'ora scelta (su iPhone si apre "Aggiungi al calendario"), oppure il link di
Outlook sul web già compilato: Outlook non accetta l'ora dell'avviso dal link, si sceglie lì. L'evento è "tutto il
giorno": le fonti raramente danno un orario preciso, gli orari vanno nelle note.

**Link firmato del file `.ics`**: un iPhone può aprire il file fuori dal browser in cui la persona ha fatto l'accesso
(app sulla schermata Home, browser dentro un'altra app), dove il cookie di sessione non esiste. Per questo il permesso
sta nel link: la pagina Salvati ci mette una firma HMAC-SHA256 di utente + evento, fatta con `BETTER_AUTH_SECRET`
(`services/calendar/calendar-links.ts`). Chi ha il link apre solo quel file; una firma diversa, o un evento tolto dai
Salvati, dà 404.

## Eventi pubblicati dalle persone

Chi ha un account pubblica un evento dalla scheda **I miei eventi**, tra Mappa e Salvati.
Il modulo fa **una domanda alla volta** (proposta B, scelta da Leo il 2026-12-30): foto e titolo, quando, dove, dettagli.
È un solo modulo: le domande non a schermo sono solo nascoste, quindi il server riceve tutto insieme e "Avanti" controlla
con le sue stesse regole (`submission-input.ts`, passi in `models/submission-steps.ts`). Ogni domanda ha il suo indirizzo
(`#when`), così "indietro" del telefono torna alla precedente. Lo stesso modulo serve a modificare un evento.

**Bozza**: mentre si scrive, testi e foto restano nel browser (`draft-store.ts`, IndexedDB), legati all'account; si
riprende da "I miei eventi". Se ne tiene una; sparisce con l'invio, con "Ricomincia da capo" o alla prima apertura dopo 30 giorni.
Le foto si conservano come contenuto, non come file: Safari non riesce a inviare un file riletto da lì. Se l'invio non riesce (`send-event.ts`) il
modulo resta com'è, con il codice dell'errore.
La dichiarazione sui diritti non si conserva: si fa al momento dell'invio. Le modifiche a un evento già inviato non hanno bozza.

Titolo, tipo, quando, dove e descrizione sono obbligatori (Leo, 2026-12-22); foto o locandina è facoltativa (Leo, 2026-12-27). Senza foto l'evento ha un'immagine astratta del suo tipo, scelta
dall'identificativo (`ownIllustration`): chi pubblica e il revisore vedono già quella che vedranno tutti (`SubmissionCovers`);
ingresso, link, punto di ritrovo e telefono no. Un'immagine verticale vale come locandina e l'evento aperto la mostra
intera; una orizzontale è una foto. Titolo, descrizione e punto di ritrovo cominciano sempre con la maiuscola (`capitalised.ts`, sul server). **Quando**: un calendario aperto con gli orari sotto; un tocco è un giorno, due sono il primo
e l'ultimo. Nessuna AI legge la locandina (decisione di Leo, 2026-12-21).

```
modulo ──► event_submission (pending) ──► /review ──► approvato: copia in event ("organiser:<id>") ──► ricerca, mappa, Salvati
                                             └──► rimandato indietro con il motivo, via email
```

- **La ricerca legge solo `event`**: finché non è approvato, un evento non può comparire. Una volta copiato è un evento
  come gli altri; la colonna `event.organiser` (nome, link, "è una locandina") serve a mostrare "Pubblicato da" e la
  locandina intera. Se la stessa serata arriva anche da una fonte, si vede quella dell'organizzatore.
- **La pagina di revisione** (`ReviewDesk`): da approvare a sinistra, online a destra, l'evento scelto al centro; sul telefono due sezioni
  che si aprono. La ricerca filtra nel browser per titolo, luogo, chi organizza e account.
- **Si approva quello che si è letto**: la pagina manda il momento d'invio della versione a schermo; se nel frattempo
  è cambiata, non succede niente e si vede quella nuova.
- **Modificare un evento online** lo rimanda in revisione; intanto resta online la versione approvata, con la sua immagine.
- **Tempi**: approvazioni ed eliminazioni si vedono nella ricerca entro un minuto (`EventDataVersion`).
- **Revisori**: gli account elencati nel segreto `REVIEWER_EMAILS` (separati da virgole). Senza segreto, nessuno.
  Oggi solo l'account dell'app (whatsaroundme.app, dal 2026-12-22). Ci si arriva dal menu del profilo, "Eventi da approvare", che vedono solo i revisori, e dall'email d'avviso (`/review`). Il controllo è
  sul server, sia per la pagina sia per ogni azione (`pages/review.tsx`), e lo verifica `tests/e2e/publish-event.spec.ts`.
- **Email**: a chi pubblica quando l'evento è online, da correggere o tolto. Ai revisori **subito** quando arriva un evento,
  se è l'unico dell'ultima mezz'ora; gli altri di una mezz'ora affollata finiscono nel riassunto dell'ora. Così nessuno
  può esaurire le circa 500 email al giorno dell'app inviando eventi (al massimo circa 70 al giorno per revisore).
- **Dove sono le revisioni**: nella tabella `event_submission` (stato, motivo del rifiuto, quando è stato inviato e
  approvato). Non c'è ancora uno storico di chi ha deciso e quando: servirà per un agente revisore.
- **Limiti**: 10 eventi in attesa per persona; dopo 30 giorni dalla fine dell'evento si cancella tutto (`EventSubmissions`).
- **Immagini**: fino a 5 (`MAX_PICTURES`), la prima è la copertina; le altre si vedono solo aprendo l'evento, quindi non pesano sulle ricerche. Il browser le riduce a 1800 px e le converte in JPEG prima di mandarle (`prepare-picture.ts`); così
  sparisce anche la posizione GPS della foto. Il server accetta solo veri JPEG fino a 4 MB (`jpeg.ts`) e li tiene nel
  bucket R2 `EVENT_PICTURES`, separato da quello delle fonti. Prima dell'approvazione le vedono solo l'autore e i revisori.
- **Luogo**: Nominatim, cercato da solo quando si lascia il campo o si preme Invio, mai mentre si scrive (le sue regole
  vietano i suggerimenti); con una sola risposta la sceglie da solo. Le risposte restano in cache 30 giorni. Il nome di un paese da solo non basta: il centro non è il luogo dell'evento.
  Trovato il luogo, una piccola mappa ferma lo mostra (`still-map.ts`): MapLibre si scarica solo in quel momento.
- **Diritti**: per inviare bisogna dichiarare di avere i diritti su testi e immagini, di risponderne e di autorizzarne l'uso,
  anche a fini commerciali; senza la spunta il server rifiuta l'invio. `submitted_at` è
  anche il momento di questa conferma.
- **Immagini pornografiche**: mai, neanche per un evento per adulti (decisione di Leo, 2026-12-21): il revisore le rimanda
  indietro. Il modulo non lo scrive (2026-12-22).
- **Pagamento**: non c'è ancora (decisione di Leo). Il suo posto sarà tra l'invio e la revisione, con i dati di
  fatturazione chiesti solo lì.

| Tabella | Chiave | Cosa contiene |
|---|---|---|
| `event_submission` | id | chi l'ha inviato, stato (`pending`, `approved`, `rejected`), dati del modulo (JSON), immagini inviate e immagini online, motivo del rifiuto, lingua delle email |

### Recensioni

Chieste solo quando un evento si apre (`EventReviewService`, regole in `models/event-review.ts`). Le stelle accanto alla categoria
(`RatingButton`) aprono l'elenco, che scorre sopra l'evento nella stessa finestra (`ReviewsPanel`): la misura non cambia mai.

- **Si scorre senza barra** (`ui/scroll-area.tsx`, anche nell'evento): finché sotto c'è altro il testo sfuma e una freccia lo dice e fa scorrere; se c'è tutto, non compare niente.
- **Nessuna recensione**: cinque stelle vuote e (0); l'elenco lo dice e invita a scrivere la prima, o spiega perché non si può ancora.
- **Chi e quando**: con un account, da quando l'evento è iniziato; una per persona, che si può cambiare. Non sui propri eventi.
  Un evento finito lascia la ricerca: si recensisce da Salvati, "Passati".
- **Di che cosa parla** (`reviewSubject`): stesso titolo nello stesso posto (circa 1 km), senza anno e numero d'edizione. Così
  una recensione vale per le altre date e per l'edizione dopo. Un titolo di una parola sola vale solo per quell'evento.
- **Firma** (`authorNumber`, `i18n/nicknames.ts`): gli account non hanno un nome e l'elenco è pubblico, quindi ognuno ha un soprannome
  ("Volpe curiosa 42") con iniziali e colore, calcolati dall'id dell'account: sempre gli stessi, e non salvati da nessuna parte.
- **Media e barre**: dalla prima recensione, contano tutte allo stesso modo; le cinque stelle si riempiono quanto la media (4,3 = quattro e
  un pezzo). Toccando una barra restano solo le recensioni con quelle stelle.
- **Foto**: fino a 4 (`MAX_REVIEW_PHOTOS`), ridotte dal browser come quelle degli eventi. Compaiono tutte insieme in alto e sotto la loro
  recensione; si aprono grandi con le parole accanto (`ReviewPhotoViewer`). Le serve `/review-photos`. Sugli eventi per adulti non si possono mettere.
  Spariscono dal bucket con la recensione, o quando si tolgono (`ReviewRemoval`).
- **Ordine** (`positiveFirst`, Leo, 2026-12-30): prima le positive (4 e 5 stelle), una delle altre ogni tre, partendo dalle meno
  severe. Nessuna è nascosta e la pagina lo dice: nasconderle o non dichiararlo sarebbe ingannevole per i consumatori.
- **Controllo**: si pubblicano subito; link, email e telefoni sono rifiutati (`review-input.ts`). Una segnalata resta visibile finché
  il revisore decide in `/review`, ma le sue foto si nascondono subito; un'email all'ora avvisa. Dopo due anni si cancellano (`ReviewRemoval`).

| Tabella | Chiave | Cosa contiene |
|---|---|---|
| `event_review` | id; una per argomento e persona | stelle, testo, foto (JSON), evento su cui è stata scritta, quando è stata segnalata |

### Filtro e eventi privati

Un pulsante nella barra di ricerca, accanto alla lente, apre una finestra: una griglia con "Tutti" e gli undici tipi di
evento ("Privati" è uno di loro) e sotto l'interruttore "Solo eventi 18+". All'inizio vale "Tutti"; ogni scelta aggiorna subito la lista e resta nell'indirizzo (`?kind=music,private`).
Le regole sono in `models/event-filter.ts`: i tipi si sommano (Musica + Privati = tutta la musica e tutti gli eventi privati), "18+" restringe. Si filtra sul server prima
del limite per chi non ha un account, quindi si cerca sempre su tutti.

**Evento privato** = pubblicato da una persona con il suo account (`event.organiser` non vuoto). Non è una colonna in più: il
tipo scelto da chi pubblica resta, e la scheda dice "Evento privato, Musica" (`i18n/event-kind.ts`).

### Eventi per adulti

Chi pubblica spunta "Solo per adulti (18+)"; l'ultima parola è del revisore, che può cambiare la spunta
(`event.adults_only`). Solo chi ha almeno 18 anni vede l'evento.

- **Per tutti gli altri** la card c'è ma è sfocata, con "18+". Il server non manda titolo, testo, foto, indirizzo,
  organizzatore e link, e arrotonda la posizione a circa 1 km (`closedListing`): non basta guardare il codice della
  pagina per scoprirli. Anche la foto si scarica solo se si è maggiorenni, autore o revisore.
- **Aprendolo**: chi non ha fatto l'accesso è invitato a farlo; chi non ha detto l'età dà la data di nascita, una volta
  sola (`user.birth_date`, `POST /birth-date`); chi è minorenne legge che non può vederlo. La prima data data resta:
  cambiarla permetterebbe di riprovare.
- **La cache delle ricerche è uguale per tutti**: la chiusura si fa dopo, persona per persona (`search-answer.ts`).
- L'età è quella dichiarata dalla persona, non verificata con un documento.

## Piani, limiti ed eventi in evidenza

Numeri dei piani: `models/plan.ts`. Abbonamento e pagamenti: [payments.md](payments.md). Il server applica i limiti, la pagina li spiega.

- **Luoghi** (`services/search/allowance/`): contano solo i luoghi nuovi delle ultime 5 ore. Date, filtri, un luogo entro 5 km
  da uno già aperto e un luogo senza eventi non costano nulla. Con un account sono in D1; senza, in un cookie firmato: chi
  cancella i cookie ricomincia, ed è accettato perché l'alternativa sarebbe schedare gli indirizzi di rete.
- **Finiti i luoghi** (`components/plans/no-places-left.tsx`): una finestra con il conto alla rovescia sopra l'ultima ricerca, che
  resta sotto. Chiuderla riporta a quella ricerca; a zero la nuova ricerca parte da sola. Il server manda i secondi che
  mancano, non l'ora: così un orologio sbagliato non cambia il conto.
- **Verso Pro senza account** (`PRO_FROM_SIGN_UP`): dal conto alla rovescia, da fine elenco e dalla pagina Piani si passa dalla registrazione
  (`/sign-up?redirectTo=/plans`), che poi porta ai piani. Le condizioni si accettano lì e di nuovo prima di pagare.
- **Evento condiviso** oltre il limite: si apre lo stesso, da solo.
- **In evidenza** (`services/featured/`): solo eventi propri, non finiti e non per adulti. Si sceglie nel modulo di un evento
  nuovo o da I miei eventi, anche mentre è in revisione: i 30 giorni al massimo partono quando va online. Se non ci va mai,
  non conta tra quelli del mese. Il pannello "Fonti" dice che sono a pagamento. Al massimo due per ricerca, a rotazione, e solo se quella ricerca li avrebbe trovati.
  Sulla mappa il segnaposto è più grande, con cornice d'oro e stella, anche quando rappresenta un gruppo.
- **Statistiche** dell'organizzatore: solo totali, senza le visite dell'autore.

## Pagine per Google

`/it/lugano`, `/it/lugano/weekend`, `/en/lugano/music`: un solo modello (`pages/town.tsx`) per i paesi di `models/towns.ts`
e gli argomenti di `models/town-page.ts`. Mostrano a tutti, Google compreso, i primi 10 eventi entro 10 km e non consumano ricerche.

- La lingua è nell'indirizzo e vince sul cookie; ogni pagina dice a Google qual è la sua versione nell'altra lingua.
- Con meno di 5 eventi (quelli di Eventfrog non contano: sono già sul loro sito) la pagina si apre ma chiede a Google di non mostrarla, e
  resta fuori da `/sitemap.xml`, riscritta una volta al giorno.
- `public/robots.txt` chiude ricerche, mappa e pagine personali.

## Mappa

La pagina `/map` usa lo stesso indirizzo e la stessa ricerca di Eventi (`/map?q=Cesena&from=…`): le due schede
mostrano sempre luogo e date dell'ultima ricerca. La mappa conosce subito tutti gli eventi, e ne carica i
dettagli zona per zona ("Tutti gli eventi, un po' alla volta").

- **MapLibre GL** (libreria open source, licenza BSD) disegna la mappa con WebGL nel browser. Pesa 310 KB compressi:
  si scarica a parte e non entra nel codice del server (`import.meta.env.SSR`). Il suo *web worker*
  (decodifica delle mappe fuori dal thread principale) è un file a parte, indicato con `setWorkerUrl`.
- **OpenFreeMap** (`tiles.openfreemap.org`) fornisce le mappe: dati OpenStreetMap, gratis, senza chiave e senza
  limite dichiarato di richieste (si regge su donazioni: niente uso fuori misura, nessuna richiesta dai nostri server,
  le mappe le chiede il browser di chi guarda). Stile chiaro `bright`, scuro `dark`. La mappa riempie lo schermo, con
  ricerca e distanze appoggiate sopra. Il riquadro dei crediti
  "© OpenStreetMap" è obbligatorio e resta sempre sulla mappa: parte chiuso, come pulsante (i), e si apre toccandolo.
- **Ogni evento è un segnaposto con la sua foto** (o l'icona segnaposto se non ne ha). Tecnicamente è un *Marker*
  di MapLibre (un elemento HTML che la mappa tiene sulle coordinate) in cui React disegna `EventPin` con un *portal*;
  la foto è lo stesso file della lista, quindi di solito il browser ce l'ha già.
- **I segnaposto non si coprono mai.** Gli eventi che a quello zoom finirebbero a meno di 64 px l'uno dall'altro
  (la foto è larga 44 px) diventano **un gruppo**: la foto dell'evento più vicino, il bordo di una pila dietro e il
  numero di eventi (`EventGroupPin`). Toccando il gruppo la mappa si avvicina fino al livello in cui si divide;
  avvicinando o allontanando a mano, i gruppi si dividono e si riformano da soli (a ogni fine zoom). Il calcolo lo fa
  **Supercluster** (`map-groups.ts`), la stessa libreria che MapLibre usa al suo interno: indicizza gli eventi una
  volta e risponde in pochi millisecondi quali gruppi esistono a ogni zoom, nel browser, senza richieste al server.
  Si disegnano solo i segnaposto in vista e poco oltre i bordi, quanti che siano gli eventi (`event-map.tsx`).
  Un segnaposto che resta uguale tiene il suo elemento (nessuno sfarfallio); solo i nuovi cadono al loro posto.
- **Eventi nello stesso posto** (un teatro, più spettacoli) hanno le stesse coordinate: nessuno zoom li separa. Il
  loro gruppo dice "N eventi nello stesso posto" e, toccato, apre un pannello con l'elenco (`EventGroupSheet`);
  toccando una riga si apre quell'evento, e chiudendolo si torna all'elenco dov'era. L'elenco si apre subito, anche se i
  dettagli stanno ancora arrivando; un evento aperto prima non deve mai tenerlo nascosto (test "events at one spot always open").
- La mappa si apre sul luogo cercato e i 12 eventi più vicini (`event-points.ts`), con più spazio in alto perché lì
  ci sono i comandi e il segnaposto sta sopra il suo punto: con più eventi la vista si allargherebbe e quasi tutto diventerebbe gruppi.
- **Filtro della distanza** (solo sulla mappa; la lista Eventi mostra sempre tutta la ricerca): "Entro 5 / 10 / 20 /
  40 km". Scelta una distanza, restano solo gli eventi entro quella distanza dal luogo cercato (la stessa distanza in
  linea d'aria delle card), la zona compare come un cerchio tratteggiato e la mappa si sposta per inquadrarla tutta.
  Lavora nel browser sugli eventi già trovati: nessuna richiesta in più al server. Il massimo è il raggio della
  ricerca, `SEARCH_RADIUS_KM` in `models/search-area.ts` (40 km), così la mappa non promette più di quanto la ricerca
  abbia trovato. Toccando di nuovo la distanza scelta il filtro si toglie e la mappa torna alla vista iniziale.
  La distanza scelta resta anche cambiando ricerca (`map-distance.ts`, `map-distance-filter.tsx`).
- Il pulsante con il mirino mostra **dove sei** (punto blu, segue gli spostamenti). Toccando un segnaposto questo si
  ingrandisce, la mappa scivola per tenerlo nella parte libera e compare il **pannello dell'evento** (`EventSheet`, in
  basso sul telefono, a sinistra sul computer): foto, titolo, giorno, distanza, Indicazioni e cuore. Toccandolo si apre
  l'evento intero, la stessa finestra della lista.

## Errori e log

Un errore online non deve mai passare inosservato. Ogni problema diventa una riga JSON nel **log di Cloudflare**
(`console.error`, `services/logging/error-logger.ts`): dashboard Cloudflare → Workers → whats-around-me →
Observability, tenuti 3 giorni (gratis, `observability` in `wrangler.json`). In tempo reale: `pnpm logs:live`.
Lì si vedono anche le richieste interrotte da Cloudflare (errore 1102 di CPU), che il nostro codice non può registrare.
Niente dati personali: né IP né email né id utente. Una tabella degli errori nel database è stata valutata e
scartata da Leo (2026-12-11): per ora bastano i log di Cloudflare.

Chi registra cosa:

| Dove | Cosa | File |
|---|---|---|
| Server | ogni eccezione in un loader o in un'action (non i 404/401 voluti) | `handleError` in `app/entry.server.tsx` |
| Server | ricerche andate a metà: nessun servizio di luoghi risponde, o una fonte di eventi fallisce | `pages/events.tsx` |
| Browser | la pagina d'errore (anche quando i dati non arrivano, es. 1102 durante una navigazione), errori JavaScript, promesse rifiutate | `services/logging/browser-error-reporter.ts` → `POST /log` |

La pagina d'errore mostra un **codice** (es. `A1B2C3D4`) e i pulsanti "Riprova" e "Torna alla ricerca": se un tester
manda il codice, lo si cerca nei log di Cloudflare (campo `errorId`). Il browser manda al massimo 5 segnalazioni per pagina.
