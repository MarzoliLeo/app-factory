# What's around me?

Web app (poi app per telefono) che, dato un luogo, mostra gli eventi intorno: concerti, fiere, sagre, teatro,
mostre, feste. Zona di prova: **Cesena**.

## Avvio in locale

Prerequisiti: Node.js 22 e pnpm 10 (vedi il [README del monorepo](../../README.md)).

1. Vai nella cartella dell'app:

```bash
cd C:/Users/Admin/dev/app-factory/apps/whats-around-me
```

2. Installa le dipendenze (solo la prima volta o dopo un `git pull` che cambia `package.json`):

```bash
pnpm install
```

3. Solo la prima volta: crea il file dei segreti locali `.dev.vars` (ignorato da git) con una chiave casuale
   per le sessioni degli account:

```bash
node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64url'))" > .dev.vars
```

   Facoltativo: se hai una chiave Ticketmaster, aggiungila come seconda riga `TICKETMASTER_API_KEY=...`.

4. Prepara il database locale (la prima volta e ogni volta che arriva una nuova migrazione in `migrations/`):

```bash
pnpm db:migrate:local
```

5. Avvia il server di sviluppo:

```bash
pnpm dev
```

6. Apri **http://localhost:5173** nel browser. Prova con "Cesena".

### Provare gli account in locale

Senza configurazione le email non partono: finiscono in **http://localhost:5173/dev/mailbox** (e nel terminale).
Per ricevere email vere, e per "Continua con Google / Microsoft", segui [docs/accounts-setup.md](docs/accounts-setup.md).
Crea un account da *Sign in → Create an account*, apri la casella di prova e clicca il link di conferma.
Il database locale sta in `.wrangler/state` (ignorato da git): cancellando quella cartella si riparte da zero.

Il server si ricarica da solo quando salvi un file. Per fermarlo: `Ctrl+C` nel terminale.
Se dice `Port 5173 is already in use`, è rimasto acceso un server precedente: chiudi quel terminale, oppure
avvialo su un'altra porta con `pnpm dev --port 5174`.

### Vederla dal telefono sulla stessa rete Wi-Fi

```bash
pnpm dev --host
```

Il terminale stampa un indirizzo `Network: http://192.168.x.x:5173`: aprilo dal telefono.
La posizione del telefono funziona solo in HTTPS, quindi da qui usa la ricerca per nome.

## Altri comandi

| Comando | Cosa fa |
|---|---|
| `pnpm typecheck` | Rigenera i tipi e controlla che tutto il codice TypeScript sia corretto |
| `pnpm build` | Crea la versione ottimizzata per la pubblicazione in `build/` |
| `pnpm preview` | Avvia in locale la versione ottimizzata, per provarla com'è in produzione |
| `pnpm typegen` | Rigenera solo i tipi (`worker-configuration.d.ts`, `.react-router/types`) |
| `pnpm test:e2e` | Test automatici in un browser vero (in `tests/e2e/`, con un database tutto loro). La prima volta: `pnpm exec playwright install chromium` |
| `pnpm db:generate` | Dopo una modifica a `app/services/database/schema.ts`: crea la migrazione SQL in `migrations/` |
| `pnpm db:migrate:local` | Applica le migrazioni al database locale |
| `pnpm db:migrate:remote` | Applica le migrazioni al database **online** (solo dopo averle provate in locale) |
| `pnpm deploy` | Pubblica a mano su Cloudflare (di norma non serve: lo fa Cloudflare a ogni push su `main`) |

## Branch e pubblicazione

| Branch | A cosa serve | Cosa succede al push |
|---|---|---|
| `dev` | lavoro quotidiano, provato in locale | GitHub Actions controlla tipi e build. **Non viene pubblicato** |
| `main` | la versione online | GitHub Actions controlla; **Cloudflare Workers Builds pubblica** |

Chi fa cosa:
- **GitHub Actions** ([`.github/workflows/whats-around-me.yml`](../../.github/workflows/whats-around-me.yml)): solo controlli. Esito nella scheda **Actions** del repository.
- **Cloudflare Workers Builds** (collegato al repository dalla dashboard di Cloudflare): a ogni push su `main` scarica il codice, esegue `pnpm run build` e `pnpm exec wrangler deploy` nella cartella `apps/whats-around-me`. Esito in *Workers & Pages → whats-around-me → Deployments*.

Il flusso: si lavora su `dev`, si prova in locale con `pnpm dev`; quando va bene si porta su `main`:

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

L'app online è su **https://whats-around-me.marzolileo.workers.dev**. Il sottodominio dell'account è in
*Workers & Pages*, colonna a destra (si può cambiare da lì).

### Impostazioni di Cloudflare Workers Builds

Da *Workers & Pages → whats-around-me → Settings → Build*:

| Campo | Valore |
|---|---|
| Git repository | `app-factory` |
| Production branch | `main` |
| Builds for non-production branches | disattivato |
| Root directory | `apps/whats-around-me` |
| Build command | `pnpm run build` |
| Deploy command | `pnpm exec wrangler deploy` |

Il nome del Worker su Cloudflare deve essere uguale a `name` in `wrangler.json` (`whats-around-me`).

## Documentazione

- [docs/todo.md](docs/todo.md): **da dove ripartire**: cose da fare, cose in pausa e tutte le configurazioni fatte sulle piattaforme.

- [docs/architecture.md](docs/architecture.md): **da leggere per capire il codice**. Come funziona React Router, cos'è il Worker, a cosa servono i file di configurazione, come sono organizzate le classi.
- [docs/roadmap.md](docs/roadmap.md): come funziona l'app, fasi e registro dei cambiamenti.
- [docs/event-sources.md](docs/event-sources.md): catalogo delle fonti di eventi.
- [docs/accounts-setup.md](docs/accounts-setup.md): dove sono salvati gli account, email vere, Google e Microsoft.
- [docs/design-proposals/](docs/design-proposals/): le proposte di direzione visiva (pagine HTML da aprire nel browser).
- Decisioni comuni a tutta la fabbrica: [../../docs/adr/](../../docs/adr/).
