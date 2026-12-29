# What's around me?

Web app (poi app per telefono) che, dato un luogo e se vuoi delle date, mostra gli eventi intorno: concerti, fiere,
sagre, teatro, mostre, feste. Copertura attuale: Emilia-Romagna. Online: **https://whatsaroundme.app-factory.ch**
(il vecchio indirizzo `whats-around-me.marzolileo.workers.dev` rimanda lì)

## Documentazione

| File | Quando leggerlo |
|---|---|
| [docs/todo.md](docs/todo.md) | **da dove ripartire**: cose da fare e tutte le configurazioni fatte sulle piattaforme |
| [docs/architecture.md](docs/architecture.md) | per capire il codice: React Router, il Worker, cartelle, classi, percorso di una ricerca, limiti della piattaforma, sicurezza |
| [docs/payments.md](docs/payments.md) | piani, abbonamento con Stripe: come prepararlo, casi previsti, cosa manca prima dei soldi veri |
| [docs/legal.md](docs/legal.md) | condizioni d'uso e privacy: dove sono, come si aggiornano, prova dell'accettazione |
| [docs/roadmap.md](docs/roadmap.md) | cosa fa l'app, decisioni tecniche, fasi in ordine |
| [docs/changelog.md](docs/changelog.md) | cosa è cambiato, una riga per cambiamento |
| [docs/sources/README.md](docs/sources/README.md) | le sorgenti: lista dei siti di eventi, con permessi e stato |
| [docs/where-data-is.md](docs/where-data-is.md) | **dove è salvata ogni cosa**: tabelle D1, cartelle R2, file |
| [docs/source-benchmark.md](docs/source-benchmark.md) | copertura per regione e voto di ogni fonte |
| [docs/event-sources.md](docs/event-sources.md) | come usiamo le fonti: copertura, geocoding, rate limit |
| [docs/event-import.md](docs/event-import.md) | importatori degli eventi (fase 9): architettura su Cloudflare, database, allarmi, passi |
| [docs/event-images.md](docs/event-images.md) | immagini degli eventi: foto vere delle fonti, immagini astratte, che cosa si vede e quando |
| [docs/accounts-setup.md](docs/accounts-setup.md) | dove sono salvati gli account; Gmail, Google, Microsoft; segreti online |
| [docs/design-proposals/](docs/design-proposals/) | le proposte di direzione visiva (pagine HTML da aprire nel browser) |
| [../../docs/adr/](../../docs/adr/) | decisioni comuni a tutta la fabbrica |

## Avvio in locale

Prerequisiti: Node.js 22 e pnpm 10 (vedi il [README del monorepo](../../README.md)).

1. Vai nella cartella dell'app:

```bash
cd C:/Users/Admin/dev/app-factory/apps/whats-around-me
```

2. Installa le dipendenze (la prima volta, o dopo un `git pull` che cambia `package.json`):

```bash
pnpm install
```

3. Solo la prima volta: crea il file dei segreti locali `.dev.vars` (ignorato da git) con una chiave casuale per le sessioni:

```bash
node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64url'))" > .dev.vars
```

   Le altre chiavi (email vere, Google, Microsoft) sono facoltative: [docs/accounts-setup.md](docs/accounts-setup.md).

4. Prepara il database locale (la prima volta e ogni volta che arriva una nuova migrazione in `migrations/`):

```bash
pnpm db:migrate:local
```

5. Avvia il server di sviluppo:

```bash
pnpm dev
```

6. Apri **http://localhost:5173**. Il server si ricarica da solo quando salvi un file; `.dev.vars` invece si legge solo
   all'avvio, quindi dopo averlo cambiato riavvia (`Ctrl+C`, poi `pnpm dev`).
   Se dice `Port 5173 is already in use`, un server è già acceso: usa quello, oppure chiudi il suo terminale e riprova.
   Non si apre mai un secondo server su un'altra porta (`strictPort` in `vite.config.ts`).

Dal telefono sulla stessa rete Wi-Fi: `pnpm dev --host` e apri l'indirizzo `Network: http://192.168.x.x:5173` che compare.
La posizione del telefono lì non funziona (serve HTTPS): usa la ricerca per nome.

## Test

### Automatici

| Comando | Cosa prova | Note |
|---|---|---|
| `pnpm test:unit` | logica pura: date e giorni degli eventi, regole dell'import (contratto, crolli, pulizia), ricerca nel database, ordine della lista, eventi salvati, promemoria, cache delle ricerche, rimando dal vecchio indirizzo | Vitest, `tests/unit/`, in pochi secondi, senza rete |
| `pnpm test:e2e` | l'app in un browser vero, a misura di telefono: account, ricerca con date, foto, evento aperto, salvati e "Remind me", ricerca tenuta cambiando scheda | Playwright, `tests/e2e/`; server sulla porta 5175 con **un database tutto suo** ricreato a ogni volta; le email vanno nella casella di prova, mai a indirizzi veri; il database parte con eventi di prova intorno a Cesena (`tests/e2e/seed-events.mjs`); serve internet solo per il geocoder. La prima volta: `pnpm exec playwright install chromium` |
| `pnpm test` | entrambi | |
| `pnpm typecheck` | che tutto il TypeScript sia corretto | lo fa anche GitHub a ogni push |

### A mano, con tutto già pronto

`pnpm try-out` avvia l'app su http://localhost:5173 con gli eventi veri copiati dal sito online (solo letti), 150 foto intorno a
Lugano e un account per ogni piano (`scripts/try-out/accounts.mjs`). Le email restano in `/dev/mailbox`; i pagamenti vanno
nella Sandbox di Stripe, o sono simulati se manca la chiave ([docs/payments.md](docs/payments.md)). Ha un database suo.

| Comando | Cosa fa |
|---|---|
| `pnpm try-out` | riprende da dove eri rimasto |
| `pnpm try-out --fresh` | ricomincia con dati nuovi |
| `pnpm try-out --prepare` | prepara solo i dati |

Quello che online parte ogni ora (promemoria, avviso di fine prova) qui si fa partire aprendo http://localhost:5173/cdn-cgi/handler/scheduled.

### A mano, in locale

Con `pnpm dev` avviato, su http://localhost:5173:

- [ ] **Ricerca**: scrivi "Cesena" e premi Invio (o la lente, a destra nella barra) → messaggio "Looking for events…", poi la barra sale e compaiono le card.
- [ ] **Posizione**: la freccia di navigazione a sinistra nella barra chiede la posizione e scrive il luogo nella barra.
- [ ] **Date**: "Weekend" sotto la barra restringe la lista; dall'icona calendario si scelgono altri giorni, che compaiono sul pulsante; "Any date" toglie tutto.
- [ ] **Card**: foto grande (o l'icona segnaposto) con la data; toccala per aprire l'evento: informazioni, autore e licenza della
  foto, link alla fonte, condivisione, "Directions" (apre Google Maps). Indietro lo chiude.
- [ ] **"Already on during these days"**: la piccola "i" accanto al titolo spiega cosa vuol dire.
- [ ] **Lingua**: EN / IT nel menu account, in alto a destra; in inglese anche titoli e descrizioni degli eventi, quando la fonte li traduce.
- [ ] **Cambio scheda**: cerca, vai su Saved e torna su Events → la ricerca è ancora lì, senza ricaricare.
- [ ] **Registrazione**: menu account → *Create an account*. L'email di conferma arriva dal Gmail dell'app se l'SMTP è configurato,
  altrimenti è in http://localhost:5173/dev/mailbox. Dopo la conferma: nel menu c'è "Account" e compaiono tutte le card, non solo 10.
- [ ] **Pubblica un evento**: menu account → "I tuoi eventi" → "Nuovo evento"; poi approvalo da `/review` (serve il tuo
  account in `REVIEWER_EMAILS=…` dentro `.dev.vars`) e cercalo in quella città.
- [ ] **Google / Microsoft**: "Continue with…" nella pagina di accesso (compaiono solo se le chiavi sono in `.dev.vars`).
- [ ] **Salvati**: con un account, il cuore sull'angolo della card salva l'evento; nella pagina Saved c'è con la foto, e
  "Remind me" offre calendario del telefono, Outlook e promemoria email.
- [ ] **Tema**: all'inizio segue il sistema operativo; la luna (o il sole) nel menu account lo cambia subito, mappa compresa, e la scelta resta ricaricando.

Per vedere chi è registrato nel database locale:

```bash
pnpm exec wrangler d1 execute DB --local --command "SELECT email, email_verified, created_at FROM user"
```

### Online, dopo una pubblicazione

- [ ] Su https://whatsaroundme.app-factory.ch ripeti la lista qui sopra (al posto di `/dev/mailbox` l'email arriva davvero).
- [ ] **Errori registrati** (server e browser dei visitatori, ultimi 3 giorni): dashboard Cloudflare → Workers →
  whats-around-me → Observability; cerca il codice mostrato sulla pagina d'errore.
- [ ] **Log in tempo reale** del server mentre provi (errori e CPU usata da ogni richiesta, da tenere più bassa possibile):

```bash
pnpm logs:live
```

- [ ] **Utenti nel database online** (solo lettura):

```bash
pnpm exec wrangler d1 execute DB --remote --command "SELECT email, email_verified, created_at FROM user"
```

## Branch e pubblicazione

| Branch | A cosa serve | Cosa succede al push |
|---|---|---|
| `dev` | lavoro quotidiano, provato in locale | GitHub Actions controlla tipi e build. **Non viene pubblicato** |
| `main` | la versione online | GitHub Actions controlla; **Cloudflare Workers Builds pubblica** |

- **GitHub Actions** ([`.github/workflows/whats-around-me.yml`](../../.github/workflows/whats-around-me.yml)): solo controlli. Esito nella scheda **Actions** del repository.
- **Cloudflare Workers Builds**: a ogni push su `main` esegue `pnpm run build` e `pnpm exec wrangler deploy` nella cartella
  `apps/whats-around-me`. Esito in *Workers & Pages → whats-around-me → Deployments*. Le sue impostazioni sono in
  [docs/todo.md](docs/todo.md), tabella delle configurazioni.

Portare `dev` online, quando è pronto:

```bash
git checkout main
```

```bash
git merge dev
```

```bash
git push
```

```bash
git checkout dev
```

Se il rilascio aggiunge una migrazione del database, prima del push va applicata online con `pnpm db:migrate:remote`.
Per qualche minuto il database nuovo convive con il codice vecchio, ancora online finché Workers Builds non finisce.
Quindi ogni migrazione deve andare bene **anche al codice vecchio**: si aggiunge soltanto (tabelle, colonne che possono
restare vuote, indici). Togliere o rinominare richiede due rilasci:
1. Migrazione che aggiunge il nuovo e codice che usa il nuovo.
2. Nel rilascio successivo, quando nessun codice online usa più il vecchio, migrazione che toglie il vecchio.

## Tutti i comandi

| Comando | Cosa fa |
|---|---|
| `pnpm dev` | server di sviluppo su http://localhost:5173 |
| `pnpm build` | versione ottimizzata per la pubblicazione, in `build/` |
| `pnpm preview` | avvia in locale la versione ottimizzata |
| `pnpm typecheck` | rigenera i tipi e controlla tutto il TypeScript |
| `pnpm typegen` | rigenera solo i tipi (`worker-configuration.d.ts`, `.react-router/types`); parte da solo dopo `pnpm install` |
| `pnpm test`, `pnpm test:unit`, `pnpm test:e2e` | test (vedi sopra) |
| `pnpm try-out` | l'app pronta da provare a mano (vedi sopra) |
| `pnpm stripe:setup` | prepara Stripe in prova: prodotto, prezzo, pagina di gestione ([docs/payments.md](docs/payments.md)) |
| `pnpm db:generate` | dopo una modifica a `app/services/database/schema.ts`: crea la migrazione SQL in `migrations/` |
| `pnpm db:migrate:local` | applica le migrazioni al database locale |
| `pnpm db:migrate:remote` | applica le migrazioni al database **online** (solo dopo averle provate in locale) |
| `pnpm logs:live` | log del server online in tempo reale, finché non premi `Ctrl+C` |
| `pnpm deploy` | pubblica a mano (di norma non serve: lo fa Cloudflare a ogni push su `main`) |
