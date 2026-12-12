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
├── /map          pages/map.tsx          Mappa (in arrivo)
├── /saved        pages/saved.tsx        Salvati (in arrivo)
├── /sign-up      pages/sign-up.tsx      registrazione
├── /sign-in      pages/sign-in.tsx      accesso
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
│   ├── auth/               scheda di accesso/registrazione, pulsanti Google e Microsoft, avviso "serve un account"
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
│   ├── geo/                distanza, tempo di viaggio, geocoder Photon e Nominatim (riserva, circuit breaker)
│   ├── http/               lettura di JSON via HTTP, con due livelli di cache
│   ├── auth/               Better Auth, utente corrente, email e password, Google e Microsoft
│   ├── saved/              eventi salvati e promemoria in D1, controllo dei dati ricevuti, invio dei promemoria
│   ├── calendar/           file .ics (iPhone, Mac, Outlook, Google Calendar)
│   ├── database/           schema delle tabelle (Drizzle), connessione a D1, pulizia giornaliera
│   ├── mail/               invio email: interfaccia, SMTP, casella di prova locale, testi delle email (conferma, promemoria)
│   └── security/           regole condivise (redirect solo verso il nostro sito)
├── routes.ts               quale URL apre quale pagina
├── root.tsx                scheletro HTML comune a tutte le pagine
├── entry.server.tsx        come il server trasforma React in HTML, nella versione adatta a Cloudflare
└── env.d.ts                tipi dei segreti
server/                     IL SERVER CLOUDFLARE
├── worker.ts               richieste → React Router; ogni mattina → pulizia del database e promemoria via email
└── cloudflare-context.ts   chiave tipizzata con cui le pagine leggono `env`
tests/                      TEST, separati dall'app
├── unit/                   logica pura (date, traduzione dei dati), con Vitest
└── e2e/                    l'app in un browser vero, con Playwright e un database tutto loro
```

### Principi e pattern usati

- **Single responsibility**: ogni classe fa una cosa. Per una fonte: `ErtClient` parla con l'API,
  `ErtEventMapper` traduce i dati nel nostro modello, `EmiliaRomagnaTourismProvider` li combina.
- **Strategy**: tutte le fonti implementano `EventProvider`; `EventSearchService` le usa senza sapere quali sono.
  Aggiungere una fonte = una nuova cartella in `providers/` + una riga in `container.ts` (open/closed).
- **Dependency injection** e **composition root**: le classi ricevono le dipendenze nel costruttore;
  solo [container.ts](../app/services/container.ts) sceglie le implementazioni concrete.
- **Decorator**: `MemoryCachedJsonFetcher` e `CachedJsonFetcher` hanno la stessa interfaccia di `FetchJsonFetcher` e aggiungono la cache.
- **Chain of Responsibility**: `FallbackGeocoder` prova Photon, e se fallisce Nominatim.
- **Circuit Breaker**: `CircuitBreakerGeocoder` mette in pausa per 5 minuti un servizio che ha appena fallito.
- **Use case**: `FindEventsUseCase` contiene la regola di business della home, compreso il limite di 10 eventi senza
  account, applicato sul server così gli eventi nascosti non arrivano mai al browser.

### Il percorso di una ricerca

1. L'utente scrive "Cesena", sceglie "This weekend" e cerca → `GET /?q=Cesena&from=2026-12-12&to=2026-12-13`.
   Nel frattempo la pagina mostra "Looking for events…" con card segnaposto (`SearchingState`).
2. `pages/events.tsx` → `loader` usa `readSearchRequest`: luogo, e date controllate (niente giorni passati,
   inizio non dopo la fine, al massimo un anno; senza date: oggi + 60 giorni).
3. `FindEventsUseCase` chiede al geocoder le coordinate di Cesena.
4. `EventSearchService` chiede gli eventi a tutte le fonti in parallelo (se una fallisce, le altre continuano) e tiene
   solo quelli che sono in corso in quelle date: per gli eventi con giorni precisi ("ogni domenica") almeno uno dei
   giorni deve cadere nell'intervallo.
5. Ogni evento riceve distanza, tempo di viaggio e primo giorno utile nell'intervallo; la lista viene ordinata:
   prima gli eventi con una data nel periodo (per giorno, poi distanza), poi quelli **già in corso** (iniziati prima e
   aperti quasi tutti i giorni: mercatini, mostre), per distanza, sotto "Già in corso in questi giorni" e con la
   data di fine ("fino al 6 gen"). Senza questa regola le decine di eventi natalizi in corso riempivano la lista
   tutti con la data di oggi (`startedBefore` in `models/event-schedule.ts`).
6. Il caso d'uso tiene i primi 10 (senza account) e conta gli altri.
7. La pagina disegna la barra in alto, il titolo con luogo e date (le date aprono gli eventi per giorno) e le card; le animazioni partono.
   Il cuore per salvare è sull'angolo della card chiusa, fuori da `<details>`: toccarlo non apre la card.
   Ogni card ha la **foto dell'evento** presa dalla fonte (`image` nel modello `Event`): piccola a destra nella card chiusa,
   grande con autore e licenza nella card aperta (`EventPhoto`, `PhotoCredit`). Mentre scarica la cornice luccica, poi la
   foto entra a fuoco; se manca o non si carica compare un'icona segnaposto (in futuro: un'immagine generata per l'evento).
   Le foto arrivano direttamente dal sito della fonte (CDN della Regione), non passano dal nostro server.
   Nella card aperta l'ordine è: link alla pagina dell'evento, foto con crediti, informazioni, Indicazioni.
   La stessa foto compare nelle card della pagina Salvati (fa parte della copia salvata dell'evento).

**Lingua dei testi degli eventi.** La lingua del visitatore arriva fino alle fonti (`EventQuery.language`). La Regione
scrive tutto in italiano e traduce in inglese la maggior parte degli eventi (122 su 137 a dicembre 2026): per chi usa
l'inglese il server scarica i due elenchi insieme e sostituisce titolo, sottotitolo, estratto, orari e link con quelli
inglesi quando ci sono (`ert-translation.ts`); gli altri restano in italiano. Se l'elenco inglese non risponde, la
ricerca funziona lo stesso in italiano. Un evento salvato resta nella lingua in cui è stato salvato.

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
  - il pannello delle date scende sotto la barra; la scheda di accesso cambia con una dissolvenza; il pannello Sources sale dal basso.

## Da dove arrivano i dati oggi

Gli eventi non sono ancora nel nostro database: a ogni ricerca il server interroga le fonti **al momento**, passando da una cache.

| Cosa | Quando viene chiesto alla fonte | Cache |
|---|---|---|
| Eventi Emilia-Romagna Turismo | tutti gli eventi della regione, non per luogo; distanza e date le filtriamo noi | 6 ore |
| Coordinate di un luogo (Photon / Nominatim) | per ogni luogo nuovo | 30 giorni |
| Ticketmaster (quando attivo) | per ogni ricerca, con coordinate, raggio e date | nessuna |

Le cache sono due, una dentro l'altra (`app/services/container.ts`):
1. **Memoria del server** (`MemoryCachedJsonFetcher`): funziona ovunque, anche su `*.workers.dev`. È un aiuto, non un archivio.
2. **Cache di Cloudflare** (`CachedJsonFetcher`): condivisa nello stesso data center, attiva solo su un dominio nostro.
   Dal dominio `whatsaroundme.app-factory.ch` (2026-12-12) è attiva; sul vecchio indirizzo `*.workers.dev`, che ora
   rimanda al dominio, non lo era.

**Dove andremo** (fase 9): importatori schedulati che ogni giorno scaricano gli eventi di tutte le zone e li scrivono
in D1; l'app leggerà solo dal database, con una cache davanti. Così nessuna ricerca toccherà le fonti esterne.
Analisi e passi in [event-import.md](event-import.md).

## Limiti della piattaforma (piano gratuito di Cloudflare Workers)

| Limite | Valore | Situazione oggi |
|---|---|---|
| Richieste al giorno | 100.000 | ampiamente sotto con i tester |
| CPU per richiesta | 10 ms (le attese di rete non contano) | il limite più stretto. Oltre, Cloudflare può interrompere la richiesta con l'errore 1102 e mostrare una sua pagina d'errore. Misurato l'11 dicembre: una ricerca con le card disegnate dal server costava 15–29 ms, quasi tutti per creare i formattatori di date e numeri (`Intl`, ~0,15 ms l'uno): ora sono creati una volta e riusati (`i18n/format.ts`). La sessione si legge una volta per richiesta e mai senza il cookie. La CPU di ogni richiesta si vede con `pnpm logs:live` |
| Sotto-richieste per richiesta | 50 | al massimo ~6 |
| Dimensione del server | 3 MB compressi | ~200 KB |
| D1 | 5 milioni di righe lette e 100.000 scritte al giorno | molto sotto |

## Account e sicurezza

Decisione e alternative: [ADR 0007](../../../docs/adr/0007-accounts-d1-better-auth.md). Configurazione e dati salvati:
[accounts-setup.md](accounts-setup.md).

**Percorso di un account con email e password**
1. `/sign-up`: email e password (minimo 10 caratteri). Il formato si controlla prima di toccare il database.
2. Better Auth salva l'utente con `email_verified = false` e la password solo come hash (scrypt), poi manda l'email con il link.
3. Il link (valido un'ora) conferma l'email e apre la sessione: cookie per un anno, rinnovato ogni giorno d'uso.
4. Da lì l'utente vede tutti gli eventi e la pagina `/account`. "Sign out" cancella la sessione.

Con Google o Microsoft i passi 1-3 li fa il loro servizio: l'email arriva già confermata. Salviamo solo l'email.

**Protezioni**

| Rischio | Protezione |
|---|---|
| Password rubate dal database | solo hash scrypt, mai il testo |
| Tentativi a ripetizione | 5 accessi e 3 registrazioni al minuto per indirizzo IP, contati nel database |
| Scoprire chi è registrato | email già usata: stessa risposta di una nuova; accesso sbagliato: "email o password non corrette" |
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
