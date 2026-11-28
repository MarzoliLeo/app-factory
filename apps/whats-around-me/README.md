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

3. Facoltativo, solo se hai una chiave Ticketmaster: crea il file `.dev.vars` (ignorato da git) con questa riga.
   Senza, l'app funziona con le fonti libere.

```bash
echo "TICKETMASTER_API_KEY=la-tua-chiave" > .dev.vars
```

4. Avvia il server di sviluppo:

```bash
pnpm dev
```

5. Apri **http://localhost:5173** nel browser. Prova con "Cesena".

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
| `pnpm deploy` | Pubblica su Cloudflare (servirà l'account, fase 9) |

## Documentazione

- [docs/architecture.md](docs/architecture.md): **da leggere per capire il codice**. Come funziona React Router, cos'è il Worker, a cosa servono i file di configurazione, come sono organizzate le classi.
- [docs/roadmap.md](docs/roadmap.md): come funziona l'app, fasi e registro dei cambiamenti.
- [docs/event-sources.md](docs/event-sources.md): catalogo delle fonti di eventi.
- [docs/design-proposals/](docs/design-proposals/): le proposte di direzione visiva (pagine HTML da aprire nel browser).
- Decisioni comuni a tutta la fabbrica: [../../docs/adr/](../../docs/adr/).
