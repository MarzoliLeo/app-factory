# Fonti eventi: scraper separati, in container, schedulati come CronJob Kubernetes

> **Superata in parte dall'[ADR 0008](0008-importers-on-cloudflare.md)** (2026-12-12): gli importatori girano su
> Cloudflare (Cron Trigger + Queue, piano Workers Paid), non su Kubernetes. Le regole per ogni scraper qui sotto restano valide.

Gli eventi che nessuna API copre (sagre, fiere di paese, feste patronali) arrivano da **scraper indipendenti**: uno per fonte, ognuno nel suo repository, impacchettato come immagine Docker ed eseguito come `CronJob` su un cluster Kubernetes (in locale per ora). Decisione di Leo: una fonte, una volta fatta, cambia di rado, quindi tenerla isolata costa poco e ne rende semplici il rilascio e la sostituzione.

Regole per ogni scraper:
- **Prima l'API.** Si legge HTML solo quando la fonte non ha API, feed JSON/XML, iCal o RSS.
- **Rispetta la fonte**: `robots.txt`, termini d'uso, poche richieste, User-Agent riconoscibile.
- **Non scrive nel database.** Normalizza nel contratto evento versionato e lo invia all'**endpoint di import** dell'app, autenticato con un token per scraper. Così gli scraper non conoscono D1 e l'app resta l'unica proprietaria dei dati.
- **Solo eventi rilevanti** nella prima fase: fonti curate, non "tutto quello che si trova".
- **Descrizione: un estratto breve + link alla fonte**, mai il testo intero copiato (diritto d'autore).

**Linguaggio**: si sceglie per fonte quello che rende più semplice ottenere i dati (TypeScript o Python). Per questo il contratto evento è uno **schema JSON** e non un tipo TypeScript: vale per entrambi.

## Aggiornamento 2026-12-12

Leo conferma la direzione: gli scraper stanno in **un repository dedicato all'estrazione dei dati** (separato dalla
Fabbrica, uno per tutti gli scraper di What's around me?), uno per cartella con la sua immagine, e girano come CronJob
su **Kubernetes in una VPS Hetzner**, con **Redis** come cache. Lavoro in pausa finché non è configurato il dominio.
Analisi e passi: `apps/whats-around-me/docs/event-import.md`.

## Considered Options

- Fornitori dentro l'app (fetch a ogni ricerca): semplice, ma lento e fragile per le fonti HTML.
- Ricerca AI sul web: copertura ampia, costo a consumo. Rimandata a una fase successiva come fonte aggiuntiva.

## Consequences

Serve un contratto evento condiviso tra repository diversi (schema JSON versionato, pubblicato dalla Fabbrica). In sviluppo il cluster gira in locale; in produzione su una VPS da acquistare al momento del rilascio, con la distribuzione Kubernetes da scegliere allora.
