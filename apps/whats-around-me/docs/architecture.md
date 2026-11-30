# Architettura di What's around me?

Questa guida spiega come è fatta l'app, dai file di configurazione alle classi.

## Il quadro generale

```
Browser (telefono o PC)
   │  GET /?q=Cesena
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
   poi React "idrata" la pagina e la rende interattiva (animazioni, pulsante Posizione)
```

## Il server: cos'è un Worker

Cloudflare Workers è il posto dove gira il nostro server. Non è una macchina da gestire: è una funzione che
Cloudflare esegue in centinaia di data center vicino all'utente, a ogni richiesta. [server/worker.ts](../server/worker.ts)
è il punto d'ingresso: riceve ogni richiesta HTTP, mette a disposizione l'ambiente (`env`: segreti e configurazione)
e la passa a React Router.

In locale `pnpm dev` simula lo stesso ambiente (con `workerd`, il motore di Cloudflare), quindi quello che funziona
sul PC funziona uguale online.

## Come funziona React Router

React Router (versione 7, "framework mode") è il framework dell'app. Ogni pagina è un file in `app/pages/`
che può esportare:

| Export | Dove gira | A cosa serve |
|---|---|---|
| `loader` | solo sul server | legge i dati (qui: cerca gli eventi). Può usare segreti, non arriva mai al browser |
| `default` (componente React) | server e browser | disegna la pagina con i dati del loader (`loaderData`) |
| `meta` | server e browser | titolo e descrizione della pagina |

Quali URL aprono quale pagina è scritto in [app/routes.ts](../app/routes.ts):

```
layout   pages/app-shell.tsx     cornice comune: logo in alto, barra con le 3 schede in basso
├── /        pages/events.tsx    Eventi
├── /map     pages/map.tsx       Mappa
├── /saved   pages/saved.tsx     Salvati
├── /sign-up pages/sign-up.tsx   registrazione (email e password)
├── /sign-in pages/sign-in.tsx   accesso
├── /account pages/account.tsx   profilo, solo con account; da qui si esce
├── /dev/mailbox pages/dev-mailbox.tsx  solo in locale: le email "inviate"
├── /api/auth/* pages/auth-api.ts  solo endpoint: quelli di Better Auth (accesso, verifica email…)
├── /language pages/set-language.ts  solo azione (POST): salva la lingua scelta in un cookie e torna alla pagina
└── *        pages/not-found.tsx qualsiasi altro indirizzo: pagina 404
```

La lingua è l'inglese finché il visitatore non sceglie IT con il selettore in alto a destra. La scelta sta nel cookie
`locale` (un anno), letto da [app/i18n/locale-cookie.ts](../app/i18n/locale-cookie.ts).

Il form di ricerca è un normale form HTML con `method="get"`: premendo Invio il browser va a `/?q=Cesena`,
React Router riesegue il loader e aggiorna la pagina senza ricaricarla. Per questo la ricerca funziona anche
con JavaScript disattivato e l'URL si può condividere.

## I file di configurazione nella cartella dell'app

| File | A cosa serve |
|---|---|
| `package.json` | dipendenze e comandi (`pnpm dev`, `pnpm build`…) |
| `vite.config.ts` | Vite compila e serve il codice. Qui si attivano i plugin di Cloudflare, React Router e Tailwind |
| `react-router.config.ts` | opzioni di React Router: rendering sul server, comportamenti della prossima versione già attivi |
| `wrangler.json` | configurazione del server per Cloudflare: nome, punto d'ingresso (`server/worker.ts`), in futuro database e ambienti |
| `tsconfig.json` | configurazione TypeScript principale. Rimanda alle due sotto, perché il codice gira in due posti diversi |
| `tsconfig.node.json` | per i file che girano in Node.js sul tuo PC (`vite.config.ts`, `react-router.config.ts`) |
| `tsconfig.cloudflare.json` | per il codice dell'app e del server, che gira nel browser e su Cloudflare |
| `worker-configuration.d.ts` | **generato** da `pnpm typegen`, che parte da solo dopo `pnpm install`: i tipi dell'ambiente Cloudflare. Ignorato da git |
| `.dev.vars` | non esiste finché non serve una chiave (es. Ticketmaster): segreti locali, ignorato da git |
| `.react-router/`, `.wrangler/`, `build/`, `*.tsbuildinfo` | **generati** dagli strumenti, ignorati da git |

## Le cartelle del codice

Il codice è diviso in strati: le pagine usano componenti e servizi, i servizi usano i modelli. Nessuno strato usa quelli sopra.

```
app/                   codice dell'app (React)
├── pages/             PAGINE: leggono l'URL, chiamano un servizio, passano i dati ai componenti
├── components/        INTERFACCIA: componenti React piccoli, ognuno con un compito
│   └── event-card/    la card, divisa in data, fatti, azioni
├── hooks/             logica riutilizzabile dei componenti (lingua, posizione del telefono)
├── i18n/              testi in italiano e inglese, formattazione di date e distanze
├── styles/            token di design (colori, font, raggi) e animazioni
├── models/            MODELLI DEI DATI: cos'è un evento, un luogo, un evento in lista. Solo tipi
├── services/          LOGICA E INTEGRAZIONI, girano solo sul server
│   ├── container.ts               crea e collega tutte le classi (unico punto che usa `new`)
│   ├── find-events-use-case.ts    il caso d'uso della home: da "dove sei?" alla lista
│   ├── events/
│   │   ├── event-provider.ts      interfaccia comune a tutte le fonti
│   │   ├── event-search-service.ts unisce le fonti, calcola distanze, ordina
│   │   └── providers/             una cartella per fonte
│   │       ├── emilia-romagna-tourism/   client (HTTP) · mapper (traduzione) · provider · api-types
│   │       └── ticketmaster/             stessa struttura
│   ├── geo/           distanza, tempo di viaggio, geocoder (nome luogo ↔ coordinate):
│   │                  Photon e Nominatim, ciascuno dietro un circuit breaker, combinati da FallbackGeocoder
│   ├── http/          lettura di JSON via HTTP, con cache opzionale
│   ├── auth/          account: Better Auth, utente corrente, email e password, Google e Microsoft
│   ├── database/      schema delle tabelle (Drizzle) e connessione a D1
│   ├── mail/          invio email: interfaccia, SMTP (email vere), casella di prova locale, testo dell'email di verifica
│   └── security/      piccole regole di sicurezza condivise (redirect solo verso il nostro sito)
├── routes.ts          quale URL apre quale pagina
├── root.tsx           scheletro HTML comune a tutte le pagine (<html>, <head>, font, CSS)
├── entry.server.tsx   come il server trasforma React in HTML, nella versione adatta a Cloudflare
└── env.d.ts           tipi dei segreti (es. TICKETMASTER_API_KEY)
server/                IL SERVER CLOUDFLARE
├── worker.ts          punto d'ingresso: richieste → React Router; ogni notte → pulizia del database
└── cloudflare-context.ts  chiave tipizzata con cui le pagine leggono `env`
```

### Principi e pattern usati

- **Single responsibility**: ogni classe fa una cosa. Esempio per una fonte: `ErtClient` parla con l'API,
  `ErtEventMapper` traduce i dati nel nostro modello, `EmiliaRomagnaTourismProvider` li combina.
- **Strategy**: tutte le fonti implementano `EventProvider`. `EventSearchService` le usa senza sapere quali sono.
  Aggiungere una fonte = una nuova cartella in `providers/` + una riga in `container.ts` (open/closed).
- **Dependency injection** e **composition root**: le classi ricevono le dipendenze nel costruttore;
  solo [container.ts](../app/services/container.ts) sceglie le implementazioni concrete. Nei test si possono passare dei finti.
- **Decorator**: `CachedJsonFetcher` ha la stessa interfaccia di `FetchJsonFetcher` e aggiunge la cache. Chi lo usa non se ne accorge.
- **Chain of Responsibility**: `FallbackGeocoder` prova Photon, e se fallisce Nominatim. "Luogo non trovato" è una risposta valida e non passa al successivo.
- **Circuit Breaker**: `CircuitBreakerGeocoder` mette in pausa per 5 minuti un servizio che ha appena fallito, così la riserva risponde subito invece di aspettare un altro timeout.
- **Dependency inversion**: la logica dipende da interfacce (`Geocoder`, `JsonFetcher`, `EventProvider`), non da servizi precisi.
- **Use case**: `FindEventsUseCase` contiene la regola di business della home, compreso il limite di 10 eventi senza account,
  applicato sul server così gli eventi nascosti non arrivano mai al browser.

### Il percorso di una ricerca

1. L'utente scrive "Cesena" e preme Invio → `GET /?q=Cesena`.
2. `pages/events.tsx` → `loader` legge l'URL e crea una `PlaceRequest`.
3. `FindEventsUseCase` chiede al geocoder le coordinate di Cesena (Photon, oppure Nominatim se Photon non risponde).
4. `EventSearchService` chiede gli eventi a tutte le fonti in parallelo. Se una fonte fallisce, le altre continuano.
5. Ogni evento riceve distanza, tempo di viaggio e prossimo giorno utile; la lista viene ordinata.
6. Il caso d'uso tiene i primi 10 e conta gli altri.
7. La pagina disegna la barra in alto e le card; le animazioni partono.

## Grafica e animazioni

- [app/styles/tokens.css](../app/styles/tokens.css): **unico posto** con colori, font e raggi, per tema chiaro e scuro.
  I componenti usano solo questi token (`bg-surface`, `text-ink-muted`…). Cambiare identità grafica = cambiare questo file.
- [app/styles/animations.css](../app/styles/animations.css): tutte le animazioni.
  - La barra di ricerca passa dal centro all'alto con la **View Transitions API** del browser: React Router la attiva con `viewTransition` sul form.
  - Le card entrano una dopo l'altra (ritardo crescente con l'indice).
  - L'apertura di una card si allarga gradualmente (`::details-content`).
  - Chi ha chiesto al sistema di ridurre le animazioni non le vede.

## Cosa manca ancora (vedi roadmap)

Test automatici, account e Salvati, mappa, database D1 e importatori schedulati delle fonti.

## Da dove arrivano i dati oggi (prototipo)

Non c'è ancora un database: a ogni ricerca il server interroga le fonti **al momento**, ma passando da una cache.

| Cosa | Quando viene chiesto alla fonte | Cache |
|---|---|---|
| Eventi Emilia-Romagna Turismo | tutti gli eventi della regione, non per luogo; la distanza la calcoliamo noi | 6 ore |
| Coordinate di un luogo (Photon / Nominatim) | per ogni luogo nuovo | 30 giorni |
| Ticketmaster (quando attivo) | per ogni ricerca, con coordinate e raggio | nessuna |

Le cache sono due, una dentro l'altra (`app/services/container.ts`):
1. **Memoria del server** (`MemoryCachedJsonFetcher`): funziona ovunque, anche sul dominio gratuito `*.workers.dev`.
   Dura finché Cloudflare tiene viva quell'istanza del server: è un aiuto, non un archivio.
2. **Cache di Cloudflare** (`CachedJsonFetcher`): condivisa tra richieste nello stesso data center,
   ma attiva solo su un dominio nostro, non su `*.workers.dev`.

**Dove andremo** (fase 4): importatori schedulati (CronJob) che ogni giorno scaricano gli eventi di tutte le zone
e li scrivono in un database (D1); l'app leggerà solo dal database, con una cache davanti per le ricerche ripetute
(Workers KV, o Redis gestito come Upstash se servirà). Così nessuna ricerca dell'utente toccherà le fonti esterne.

## Limiti della piattaforma (piano gratuito di Cloudflare Workers)

| Limite | Valore | Situazione oggi |
|---|---|---|
| Richieste al giorno | 100.000 | ampiamente sotto con i tester |
| CPU per richiesta | 10 ms (le attese di rete non contano) | il feed regionale pesa ~630 KB: la cache in memoria evita di rileggerlo a ogni richiesta. Se compare l'errore 1102, il piano a pagamento (5 $/mese) alza il limite |
| Sotto-richieste per richiesta | 50 | al massimo ~6 (geocoder + 2-3 pagine regionali + Ticketmaster) |
| Dimensione del server | 3 MB compressi | 170 KB |

## Account e sicurezza

Decisione e alternative: [ADR 0007](../../../docs/adr/0007-accounts-d1-better-auth.md).

**Database**: Cloudflare D1, collegato come `DB` in `wrangler.json`. Le tabelle sono in
[app/services/database/schema.ts](../app/services/database/schema.ts); ogni modifica diventa una migrazione SQL in
`migrations/` (`pnpm db:generate`) applicata con Wrangler (`pnpm db:migrate:local`). In locale il database è un file in `.wrangler/state`.

**Percorso di un account**
1. `/sign-up`: email e password (minimo 10 caratteri). Il controllo del formato avviene prima di toccare il database.
2. Better Auth salva l'utente con `email_verified = false` e la password solo come hash (scrypt), poi manda l'email con il link.
3. Il link (`/api/auth/verify-email?token=…`, valido un'ora) conferma l'email e apre la sessione: cookie per un anno, rinnovato ogni giorno d'uso.
4. Da lì l'utente vede tutti gli eventi e la pagina `/account`. "Esci" cancella la sessione.

**Protezioni**
| Rischio | Protezione |
|---|---|
| Password rubate dal database | solo hash scrypt, mai il testo |
| Tentativi a ripetizione | 5 accessi e 3 registrazioni al minuto per indirizzo IP, contati nel database |
| Scoprire chi è registrato | registrazione con un'email già usata: stessa risposta di una nuova; accesso sbagliato: "email o password non corrette" senza dire quale |
| Account con email altrui | nessun accesso finché l'email non è confermata |
| Richieste da altri siti (CSRF) | React Router rifiuta le azioni con un'origine diversa (400); Better Auth controlla di nuovo l'origine |
| Furto del cookie via script | cookie di sessione HttpOnly, SameSite=Lax, Secure in HTTPS |
| Redirect verso siti esterni | `safeRedirectTarget` accetta solo percorsi del nostro sito |
| Pagine riservate | `requireUser` nel loader: chi non ha la sessione viene mandato a `/sign-in` e poi riportato indietro |

Le form non chiamano Better Auth direttamente ma i suoi endpoint HTTP (`callAuthEndpoint`), così limiti ai tentativi e
controllo dell'origine valgono anche per loro.

**Pulizia**: ogni notte (Cron Trigger in `wrangler.json`, funzione `scheduled` in `server/worker.ts`) `DatabaseCleanup`
cancella sessioni e codici scaduti, contatori vecchi e registrazioni mai confermate dopo 7 giorni.

**Test**: tutto in `tests/e2e/`, separato dal codice dell'app. `account.spec.ts` (Playwright) fa registrazione,
conferma via casella di prova, accesso, password sbagliata e uscita in un browser vero, su un server avviato apposta
sulla porta 5175 con un **database suo** (`.wrangler/e2e`, ricreato a ogni esecuzione) e senza mai inviare email vere.
