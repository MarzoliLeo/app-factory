# Importatori di eventi su Cloudflare (Workers Paid), non su Kubernetes

Gli importatori di What's around me? (lettori di API e scraper, uno per fonte) girano su **Cloudflare**: un Worker
in un **repository separato** dedicato all'estrazione dei dati, avviato da uno o due **Cron Trigger** al giorno che
mettono in una **Queue** un messaggio per fonte. Ogni fonte gira da sola, con nuovi tentativi automatici e una coda
"dead letter" per i fallimenti. Gli eventi passano all'app con un **service binding**: l'app li controlla e li scrive
in D1, di cui resta l'unica proprietaria. Le ricerche leggono solo da D1, con la Cache API davanti. Gli allarmi
(esecuzione fallita, eventi crollati, fonte ferma) aprono una issue su GitHub nel repository dati e mandano un'email.

Decisione di Leo del 2026-12-12, insieme al passaggio al piano **Workers Paid** (5 $/mese): l'obiettivo è coprire
tutta l'Italia e tutta la Svizzera, quindi molte fonti, con il minimo di manutenzione e senza server da gestire.
Aggiorna l'[ADR 0005](0005-scrapers-as-kubernetes-cronjobs.md): restano le regole per ogni scraper (prima l'API,
rispetto della fonte, niente scrittura diretta nel database, estratto breve + link), cambia dove girano.
Dettagli e passi: `apps/whats-around-me/docs/event-import.md`.

## Considered Options

- **Kubernetes (k3s) su una VPS Hetzner, con Redis** (scelta intermedia di Leo, stesso giorno): qualsiasi linguaggio e
  browser veri, ma un server da amministrare (aggiornamenti, sicurezza, backup, monitoraggio da installare), un solo
  punto di guasto e scrittura in D1 solo via API REST. Redis non aggiunge niente rispetto a D1 + Cache API.
- **GitHub Actions programmate**: gratis e semplici per poche fonti, scartate da Leo perché le fonti saranno molte.
- **Un Cron Trigger per fonte**: inutile, la coda dà lo stesso isolamento con uno o due cron.

## Consequences

- Importatori solo in JavaScript/TypeScript. I siti che funzionano solo in un browser vero useranno Browser Rendering
  (a consumo); quelli che bloccano Cloudflare, se capiterà, una piccola VPS solo per loro, con lo stesso contratto.
- Serve il piano Workers Paid (5 $/mese), che toglie anche il limite di 10 ms di CPU per richiesta. La CPU resta
  comunque da tenere al minimo: è tempo d'attesa per l'utente e costo con molto traffico.
- Servono le tabelle `event` e `import_run` in D1 e un contratto evento versionato condiviso tra i due repository.
