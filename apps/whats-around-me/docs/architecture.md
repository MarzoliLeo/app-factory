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
layout          pages/app-shell.tsx    cornice comune: logo, lingua, account in alto; 3 schede in basso; "Sources"
├── /             pages/events.tsx       Eventi (ricerca)
├── /map          pages/map.tsx          Mappa: la stessa ricerca di Eventi, ogni evento un punto (solo con account)
├── /saved        pages/saved.tsx        Salvati (solo con account)
├── /sign-up      pages/sign-up.tsx      registrazione
├── /sign-in      pages/sign-in.tsx      accesso
├── /forgot-password  pages/forgot-password.tsx  password dimenticata: chiede l'email e manda il link
├── /reset-password   pages/reset-password.tsx   nuova password, dal link dell'email
├── /account      pages/account.tsx      profilo, solo con account; da qui si esce
├── /dev/mailbox  pages/dev-mailbox.tsx  solo in locale: le email "inviate" quando non c'è SMTP
└── *             pages/not-found.tsx    qualsiasi altro indirizzo: pagina 404
```

La lingua è l'inglese finché il visitatore non sceglie IT con il selettore in alto a destra. La scelta sta nel cookie
`locale` (un anno), letto da [app/i18n/locale-cookie.ts](../app/i18n/locale-cookie.ts).

La ricerca è un normale form HTML con `method="get"`: luogo e date finiscono nell'URL (`/?q=Cesena&from=…&to=…`),
React Router riesegue il loader e aggiorna la pagina senza ricaricarla. Per questo la ricerca funziona anche senza
JavaScript e l'indirizzo si può condividere.

## I file di configurazione nella cartella dell'app

| File | A cosa serve |
|---|---|
| `package.json` | dipendenze e comandi (`pnpm dev`, `pnpm test`…) |
| `vite.config.ts` | Vite compila e serve il codice: plugin di Cloudflare, React Router e Tailwind; database separato per i test (`--mode e2e`) |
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
│   ├── search/             barra di ricerca, pannello delle date, scorciatoie, indirizzo della ricerca
│   ├── events/             lista dei risultati, eventi per giorno (dalle date nel titolo), stato "sto cercando", la card (data, fatti, azioni)
│   ├── saved/              pulsante Salva, pagina Salvati (ricerca, passati in fondo, card), "Ricordamelo" (calendario del telefono, Outlook, email)
│   ├── auth/               scheda di accesso/registrazione/password dimenticata, pulsanti Google e Microsoft, avviso "serve un account"
│   ├── map/                mappa (MapLibre), punti degli eventi, pannello con la card dell'evento
│   ├── forms/              campi, pulsante d'invio, messaggi di errore dei form
│   ├── layout/             link account, selettore lingua, pannello Sources
│   ├── icons.tsx           tutte le icone
│   └── spinner.tsx         rotellina di caricamento
├── hooks/                  logica riutilizzabile dei componenti (lingua, account, posizione del telefono)
├── i18n/                   testi IT/EN, formattazione di date e distanze, cookie della lingua
├── styles/                 token di design (colori, font, raggi) e animazioni
├── models/                 MODELLI DEI DATI e regole pure: evento, quando è in corso, luogo, intervallo di date, fonti dei dati, evento salvato, voce di calendario
├── services/               LOGICA E INTEGRAZIONI, girano solo sul server
│   ├── container.ts                crea e collega tutte le classi (unico punto che usa `new`)
│   ├── search-request.ts           legge dall'URL luogo e date della ricerca
│   ├── search/             solo nel browser: ultima ricerca (per la scheda Eventi) e ricerche già caricate (10 minuti)
│   ├── find-events-use-case.ts     il caso d'uso della home: da "dove e quando?" alla lista
│   ├── events/
│   │   ├── event-provider.ts       interfaccia comune a tutte le fonti
│   │   ├── event-search-service.ts unisce le fonti, tiene gli eventi nelle date scelte, calcola distanze, ordina
│   │   └── providers/              una cartella per fonte: client (HTTP) · mapper (traduzione) · provider · api-types
│   ├── geo/                distanza, tempo di viaggio, geocoder Nominatim e Photon (riserva, circuit breaker)
│   ├── http/               lettura di JSON via HTTP, con due livelli di cache
│   ├── auth/               Better Auth, utente corrente, email e password, Google e Microsoft
│   ├── saved/              eventi salvati e promemoria in D1, controllo dei dati ricevuti, invio dei promemoria
│   ├── calendar/           file .ics (iPhone, Mac, Outlook, Google Calendar)
│   ├── database/           schema delle tabelle (Drizzle), connessione a D1, pulizia giornaliera
│   ├── mail/               invio email: interfaccia, SMTP, casella di prova locale, testi delle email (conferma, nuova password, promemoria)
│   └── security/           regole condivise (redirect solo verso il nostro sito)
├── routes.ts               quale URL apre quale pagina
├── root.tsx                scheletro HTML comune a tutte le pagine
├── entry.server.tsx        come il server trasforma React in HTML, nella versione adatta a Cloudflare
└── env.d.ts                tipi dei segreti
server/                     IL SERVER CLOUDFLARE
├── worker.ts               richieste → React Router; ogni mattina → pulizia del database e promemoria via email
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
- **Use case**: `FindEventsUseCase` contiene la regola di business della home, compreso il limite di 10 eventi senza
  account, applicato sul server così gli eventi nascosti non arrivano mai al browser.

### Il percorso di una ricerca

1. L'utente scrive "Cesena", sceglie "This weekend" e cerca → `GET /?q=Cesena&from=2026-12-12&to=2026-12-13`.
   Nel frattempo la pagina mostra "Looking for events…" con card segnaposto (`SearchingState`).
2. `pages/events.tsx` → `loader` usa `readSearchRequest`: luogo, e date controllate (niente giorni passati,
   inizio non dopo la fine, al massimo un anno; senza date: oggi + 60 giorni).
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
6. Il caso d'uso tiene i primi 10 (senza account) e conta gli altri.
7. La pagina disegna la barra in alto, il titolo con luogo e date (le date aprono gli eventi per giorno) e le card; le animazioni partono.
   Il cuore per salvare sta sulla card chiusa, fuori da `<details>`. Ogni card ha la foto della fonte (`EventPhoto`,
   con autore e licenza nella card aperta, icona segnaposto se manca); le foto arrivano dal sito della fonte, non dal
   nostro server.

**Lingua dei testi degli eventi.** La lingua del visitatore arriva fino alle fonti (`EventQuery.language`). Ogni evento
in D1 ha i testi della fonte più le traduzioni che la fonte offre (`translations.en`): per chi usa l'inglese titolo,
descrizione, orari e link inglesi sostituiscono quelli italiani quando ci sono. Un evento salvato resta nella lingua in
cui è stato salvato.

**Cambiare scheda non perde la ricerca.** La scheda Eventi porta all'ultima ricerca fatta (`services/search/last-search.ts`,
tenuta per la scheda del browser anche dopo un ricaricamento). Nel browser `clientLoader` di `pages/events.tsx` tiene per
10 minuti le ricerche già caricate (`SearchResultCache`): tornando da Mappa o Salvati la lista appare subito, senza
chiedere di nuovo la ricerca al server. Non tiene le ricerche in cui una fonte non ha risposto, e si svuota a ogni form
inviato (salva, accedi, esci, lingua: `hooks/use-forget-searches-on-submit.ts`), così cuori e limiti restano giusti.

## Grafica e animazioni

- [app/styles/tokens.css](../app/styles/tokens.css): **unico posto** con colori, font e raggi, per tema chiaro e scuro.
- [app/styles/animations.css](../app/styles/animations.css): tutte le animazioni, spente per chi chiede al sistema di ridurle.
  - la barra di ricerca passa dal centro all'alto con la **View Transitions API** del browser;
  - le card entrano una dopo l'altra; aprendo una card il contenuto si allarga gradualmente;
  - il pannello delle date scende sotto la barra; la scheda di accesso cambia con una dissolvenza; il pannello Sources sale dal basso;
  - sulla mappa il pannello dell'evento sale dal basso e la mappa si sposta con un'animazione sugli eventi trovati.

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
l'ora. Senza, il 2026-12-13 una ricerca fatta prima del primo import ha mostrato "nessun evento" per un'ora.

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
4. Da lì l'utente vede tutti gli eventi e la pagina `/account`. "Sign out" cancella la sessione.

Con Google o Microsoft i passi 1-3 li fa il loro servizio: l'email arriva già confermata. Salviamo solo l'email.

**Password dimenticata** ("Forgot your password?" sotto il campo password dell'accesso)
1. `/forgot-password`: l'email. La risposta è sempre "se l'indirizzo ha un account ti abbiamo scritto", così la
   pagina non rivela chi è registrato.
2. Better Auth crea un codice casuale (valido un'ora, una volta sola) e manda il link `…/api/auth/reset-password/<codice>`.
3. Il link passa da Better Auth, che controlla il codice e porta a `/reset-password?token=…` (o `?error=INVALID_TOKEN`).
4. La nuova password (stesse regole della registrazione) sostituisce la vecchia; **tutte le sessioni aperte si chiudono**
   (chi aveva rubato la sessione resta fuori) e si torna all'accesso con "Password cambiata".

**Protezioni**

| Rischio | Protezione |
|---|---|
| Password rubate dal database | solo hash scrypt, mai il testo |
| Tentativi a ripetizione | per indirizzo IP, contati nel database: 5 accessi, 3 registrazioni, 3 richieste di nuova password e 5 cambi password al minuto |
| Scoprire chi è registrato | email già usata: stessa risposta di una nuova; accesso sbagliato: "email o password non corrette"; password dimenticata: stessa risposta per tutti |
| Account con email altrui | nessun accesso finché l'email non è confermata |
| Richieste da altri siti (CSRF) | React Router rifiuta le azioni con un'origine diversa; Better Auth controlla di nuovo l'origine |
| Furto del cookie via script | cookie di sessione HttpOnly, SameSite=Lax, Secure in HTTPS |
| Redirect verso siti esterni | `safeRedirectTarget` accetta solo percorsi del nostro sito |
| Pagine riservate | `requireUser` nel loader manda a `/sign-in` e poi riporta indietro |
| Segreti nel repository | `.dev.vars`, `certificates/` e `client_secret*.json` ignorati da git; online solo come segreti di Cloudflare |

Le form non chiamano Better Auth direttamente ma i suoi endpoint HTTP (`callAuthEndpoint`), così limiti ai tentativi e
controllo dell'origine valgono anche per loro.

**Pulizia**: ogni notte (Cron Trigger in `wrangler.json`, funzione `scheduled` in `server/worker.ts`) `DatabaseCleanup`
cancella sessioni e codici scaduti, contatori vecchi e registrazioni mai confermate dopo 7 giorni.

## Pagine riservate e eventi salvati

**Salvati** e **Mappa** sono per chi ha un account. Il controllo avviene **sul server**, nel `loader` della pagina:
senza sessione valida il server non legge né manda nessun dato, e la pagina mostra solo la spiegazione
("serve un account", con Crea un account / Accedi). Anche ogni azione (salva, togli, avviso email) e il file
del calendario controllano la sessione: senza, la risposta è 401 (o il rimando all'accesso per il file).
Nascondere un pulsante non è mai la protezione. Lo verificano i test end-to-end in `tests/e2e/saved.spec.ts`.

**Tabelle** (oltre a quelle di Better Auth):

| Tabella | Chiave | Cosa contiene |
|---|---|---|
| `saved_event` | utente + evento | il giorno in cui la persona vuole andare e una **copia** dell'evento presa al salvataggio (JSON): le fonti si leggono dal vivo e possono cambiare o togliere un evento, la lista dei salvati non dipende da loro. Quando ci sarà il database degli eventi (fase 9) la copia potrà diventare un riferimento |
| `reminder` | utente + evento (legata a `saved_event`) | giorno d'invio e lingua dell'email. La riga esiste solo finché il promemoria aspetta di partire: inviato, si cancella |

Un evento salvato è "passato" quando il giorno salvato è prima di oggi (data del server). La ricerca dei Salvati lavora nel browser: la lista di una persona è piccola, quindi è istantanea e non fa
richieste. L'evento mandato dal browser al salvataggio viene controllato campo per campo (`saved-event-input.ts`).

**Dove gira il cron**: è un *Cron Trigger* di Cloudflare, dichiarato in `wrangler.json` (`triggers.crons`). Non c'è
un server a parte: all'orario indicato Cloudflare chiama la funzione `scheduled` dello stesso Worker
(`server/worker.ts`). Si pubblica insieme al codice a ogni push su `main` e si vede nella dashboard
(Worker → Settings → Triggers). Gratis: il piano free ne permette 5 per account, ne usiamo 1. In locale non parte da solo.

**Promemoria**: ogni mattina alle 06:00 UTC (le 7 in Italia, le 8 con l'ora legale) il Cron Trigger pulisce il
database e manda le email del giorno: un'email la mattina prima dell'evento, o la mattina stessa se quella
del giorno prima è già passata. Se nessun invio cade prima della fine dell'evento (es. evento di oggi, dopo le
06:00 UTC) il promemoria non si può attivare e la pagina lo dice (`models/reminder-day.ts`). Al massimo 40 email per esecuzione: un'esecuzione schedulata sul piano gratuito apre circa 50
connessioni in uscita e il Gmail dell'app ne manda circa 500 al giorno. Quelle non partite restano in coda finché
l'evento non è passato.

**Calendario**: file `.ics` (su iPhone si apre "Aggiungi al calendario", con un avviso alle 9 del giorno prima),
link di Outlook sul web già compilato, oppure il promemoria via email. L'evento è "tutto il giorno": le fonti
raramente danno un orario preciso, gli orari vanno nelle note.

## Mappa

La pagina `/map` usa lo stesso indirizzo e la stessa ricerca di Eventi (`/map?q=Cesena&from=…`): le due schede
mostrano sempre luogo e date dell'ultima ricerca. Con un account non c'è limite: sulla mappa ci sono tutti gli eventi.

- **MapLibre GL** (libreria open source, licenza BSD) disegna la mappa con WebGL nel browser. Pesa 310 KB compressi:
  si scarica solo aprendo la Mappa e non entra nel codice del server (`import.meta.env.SSR`). Il suo *web worker*
  (decodifica delle mappe fuori dal thread principale) è un file a parte, indicato con `setWorkerUrl`.
- **OpenFreeMap** (`tiles.openfreemap.org`) fornisce le mappe: dati OpenStreetMap, gratis, senza chiave e senza
  limite dichiarato di richieste (si regge su donazioni: niente uso fuori misura, nessuna richiesta dai nostri server,
  le mappe le chiede il browser di chi guarda). Stile chiaro `positron`, scuro `dark`. Il riquadro dei crediti
  "© OpenStreetMap" è obbligatorio e resta sempre visibile.
- **Ogni evento è un punto** (un layer GeoJSON, veloce anche con migliaia di punti), senza gruppi con il numero:
  una zona piena di eventi si vede piena. Gli eventi nello stesso luogo sono sparsi su un piccolo cerchio
  (`event-points.ts`). La mappa si apre sul luogo cercato e i 12 eventi più vicini; gli altri sono a un trascinamento.
- Il pulsante con il mirino mostra **dove sei** (punto blu, segue gli spostamenti). Toccando un punto sale un
  pannello con **la stessa card della lista**, già aperta: cuore per salvare e pulsante Indicazioni.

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
