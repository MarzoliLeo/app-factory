# Import degli eventi: analisi e roadmap

Proposta di Leo del 2026-12-12: smettere di interrogare le fonti a ogni ricerca. Ogni fonte ha un suo **importatore**
(uno scraper, oppure un lettore di API) in un'immagine Docker, eseguito ogni giorno. Gli importatori scrivono nel nostro
database e la ricerca legge solo da lì, con una cache davanti. Ogni importatore è monitorato e manda un allarme quando
fallisce.

Questo documento contiene l'analisi della proposta, i punti da decidere e le fasi di lavoro. Riprende e aggiorna
l'[ADR 0005](../../../docs/adr/0005-scrapers-as-kubernetes-cronjobs.md).

## Com'è oggi e perché va cambiato

Oggi a ogni ricerca il Worker scarica dalla Regione l'elenco di tutti gli eventi: circa 630 KB in italiano, più altri
550 KB in inglese per chi usa l'inglese. Poi lo legge e calcola le distanze. Una cache in memoria aiuta, ma ogni server
appena avviato ricomincia da capo. Le conseguenze:

- **Attesa**: la prima ricerca su un server nuovo aspetta la fonte, circa 3,5 secondi, a volte di più. Il 2026-12-11,
  quando la fonte ha superato i 6 secondi, il collega di Leo ha visto la lista vuota.
- **CPU**: leggere 600 KB di JSON supera da solo i 10 ms di CPU per richiesta del piano gratuito.
- **Fragilità**: se la fonte cambia indirizzo o è giù, la nostra ricerca si rompe nello stesso momento.
- **Rispetto della fonte**: la fonte riceve una richiesta per ogni server avviato. Un importatore ne fa una al giorno.

Una precisazione: la Regione (Emilia-Romagna Turismo) **ha** un'API pubblica di open data, con licenza CC BY. Per lei
non serve scraping: l'importatore legge l'API. Lo scraping (leggere l'HTML delle pagine) servirà per le fonti che
un'API non l'hanno, come Pro Loco, comuni e siti di sagre. Per il resto dell'architettura la differenza non conta:
è comunque un importatore.

## L'architettura proposta, pezzo per pezzo

```
 GitHub (monorepo)                 Dove girano                 Cloudflare
 ─────────────────                 ───────────                 ──────────
 importers/<fonte>/   ──build──▶   immagine Docker   ──ogni──▶  POST /api/import/<fonte>
   Dockerfile                      (GHCR)             giorno     (Worker, token per fonte)
   src/                              │                              │
 packages/event-contract/            ▼                              ▼
   schema JSON condiviso          esecutore:                     D1: tabella event
                                  1) GitHub Actions (subito)        tabella import_run
                                  2) Kubernetes k3s (più avanti)    │
                                                                    ▼
                                                              ricerca = query su D1
                                                              + cache (memoria, poi Cache API)
```

### 1. Un importatore per fonte, ognuno con la sua immagine Docker: **sì**

È la parte più solida della proposta. Ogni fonte è isolata: si rompe, si corregge e si rilascia da sola, e può essere
scritta nel linguaggio più comodo (TypeScript, oppure Python per lo scraping). La stessa immagine gira identica sul PC,
su GitHub Actions e su Kubernetes. È questo che rende l'esecutore sostituibile senza riscrivere niente.

### 2. Un solo repository per tutti gli importatori: **sì, dentro il monorepo**

Leo propone un repository strutturato per contenere tutti gli importatori; l'ADR 0005 ne prevedeva uno per fonte.
Consiglio una cartella `importers/` nel monorepo esistente (ADR 0001):
- il **contratto evento** (`packages/event-contract/`, uno schema JSON) è usato sia dagli importatori sia dall'app;
  nello stesso repository una modifica al contratto e il suo uso cambiano insieme, in una sola pull request;
- GitHub Actions costruisce solo l'immagine dell'importatore cambiato (filtro sui percorsi), quindi ogni importatore
  resta indipendente come se avesse un repository suo;
- ci sono un solo posto per segreti, controlli e documentazione.

### 3. Gli importatori non scrivono direttamente nel database: **confermato**

Come già deciso nell'ADR 0005, ogni importatore manda gli eventi all'app con `POST /api/import/<fonte>`, autenticato
con un token diverso per ogni fonte. L'app controlla i dati con lo stesso schema e li scrive in D1. Motivi:
- D1 si raggiunge comodamente solo da un Worker. Da fuori servirebbe l'API REST di Cloudflare con un token che dà
  accesso all'**intero** database;
- un importatore difettoso o compromesso può solo mandare eventi che l'app controlla, mai cancellare account;
- la regola su cosa è un evento valido sta in un posto solo.

### 4. Dove far girare gli importatori: **prima GitHub Actions, poi Kubernetes quando serve davvero**

Qui la proposta va calibrata. Un importatore fa **una richiesta al giorno** e lavora per pochi secondi. Un cluster
Kubernetes acceso 24 ore su 24 per qualche minuto di lavoro al giorno è molto più del necessario, e ha un costo di
manutenzione reale: aggiornamenti di sicurezza del server, certificati, disco, accessi. Le opzioni:

| Esecutore | Costo | Pro | Contro |
|---|---|---|---|
| **Cron Trigger di Cloudflare** | gratis | già usato | 5 per account e **10 ms di CPU** ciascuno sul gratuito: non bastano per leggere il feed della Regione; niente Docker, niente Python |
| **GitHub Actions programmate** | gratis (2.000 minuti/mese sui repository privati; un importatore usa circa 1 minuto al giorno) | Docker e qualsiasi linguaggio, log di ogni esecuzione, **email automatica se fallisce**, zero server da gestire | orario non preciso (qualche minuto di ritardo nelle ore di punta); con decine di importatori pesanti i minuti finiscono |
| **k3s su Oracle Cloud "Always Free"** | gratis (fino a 4 core ARM e 24 GB) | vero Kubernetes, CronJob, nessun limite di minuti | serve una carta di credito per registrarsi; capacità ARM spesso esaurita in certe regioni; Oracle può recuperare le istanze inattive; il server lo gestiamo noi |
| **k3s su una VPS** (es. Hetzner, ~4–5 €/mese) | a pagamento | affidabile, prevedibile | server da gestire |
| **Cloudflare Containers** | solo con il piano a pagamento (5 $/mese) | stessa piattaforma dell'app | non c'è sul gratuito |

Cloudflare non offre Kubernetes. La risposta alla domanda "dove ospitare il cluster" è quindi: Oracle Cloud Always Free
se vogliamo restare gratis, una piccola VPS se vogliamo affidabilità.

**Proposta**: si parte con le immagini Docker eseguite da GitHub Actions programmate. Si passa a k3s, con le **stesse**
immagini e un CronJob per fonte, quando si verifica almeno una di queste condizioni:
- gli importatori sono più di 15–20, oppure i minuti di GitHub non bastano più;
- servono scraper con browser vero (Playwright), lenti e pesanti;
- serve un orario preciso o esecuzioni più frequenti di una al giorno.

Il passaggio costa poco perché l'importatore non sa chi lo esegue: riceve l'indirizzo dell'app e il token come
variabili d'ambiente in entrambi i casi.

### 5. Database: **D1, con due tabelle nuove**

- `event`: un evento per riga, con id stabile `<fonte>:<id>`, fonte, testi, categoria, primo e ultimo giorno, giorni,
  coordinate, foto e traduzioni (`{ en: { title, description, url, openingHours } }`).
  Indici su date e coordinate: la ricerca legge solo gli eventi nel riquadro intorno al luogo e nelle date scelte,
  poi calcola le distanze precise come oggi.
- `import_run`: un'esecuzione per riga (fonte, inizio, fine, eventi ricevuti, nuovi, aggiornati, tolti, esito,
  messaggio d'errore). Serve a tre cose: dire quando una fonte è stata aggiornata l'ultima volta, accorgersi di una
  fonte ferma, togliere gli eventi spariti dalla fonte. Ogni import completo segna gli eventi visti; quelli non più
  presenti si tolgono. Le righe più vecchie di 90 giorni si cancellano.

  Leo aveva scartato una tabella per i log degli errori. Questa è diversa: senza di essa l'app non sa se una fonte è
  ferma né quali eventi sono spariti. Va comunque decisa da Leo (vedi sotto).

Limiti del piano gratuito di D1: 100.000 righe scritte e 5 milioni di righe lette al giorno. Dal 1° settembre 2026,
oltre questi limiti le query falliscono. La Regione sono circa 140 righe al giorno, quindi siamo lontanissimi dal
limite. Una ricerca legge qualche centinaio di righe: il limite di lettura vale circa 10.000 ricerche al giorno senza
cache, molte di più con la cache.

### 6. Cache: **Redis non serve, per ora**

Con i dati in D1 e gli indici giusti una query richiede pochi millisecondi. Le cache vanno in ordine di costo:
1. **Memoria del Worker** (c'è già): stesse ricerche nello stesso server.
2. **Cache del browser** (fatta il 2026-12-11): tornare alla scheda Eventi non richiede niente al server.
3. **Cache API di Cloudflare**: condivisa da tutti i visitatori dello stesso data center. Funziona solo con un
   **dominio nostro**: su `*.workers.dev` non fa niente. È un motivo concreto in più per comprare un dominio.
4. **Workers KV**: gratis 100.000 letture e 1.000 scritture al giorno. Utile per risultati precalcolati per città.

Redis va bene su un server tradizionale. Da un Worker si usa via HTTP (Upstash ha un piano gratuito), ma aggiunge un
servizio esterno e un salto di rete. D1 con la cache di Cloudflare fa già lo stesso lavoro. Lo rivaluteremo solo se le
misure lo chiedono.

### 7. Monitoraggio e allarmi: **sì, a tre livelli**

1. **Esecuzione**: se un importatore termina con errore, GitHub manda subito un'email (su k3s: il CronJob fallito,
   visibile e allarmabile).
2. **Fonte ferma**: il cron di Cloudflare delle 06:00, che già esiste, controlla in `import_run` che ogni fonte si
   sia aggiornata nelle ultime 26 ore. Se no, manda un'email a Leo con la fonte e l'ultimo errore, usando l'SMTP che
   abbiamo già. Copre anche il caso "il lavoro non è proprio partito", che il punto 1 non vede.
3. **Dati sospetti**: un import che riceve molti meno eventi del solito, per esempio il 70% in meno, non cancella
   niente. Salva gli eventi ricevuti, tiene i vecchi e segna l'esecuzione come "da controllare". È il caso del sito
   che cambia struttura: lo scraper non dà errore ma trova zero eventi. Senza questa regola la ricerca si svuoterebbe.

Più avanti: una pagina `/admin/sources`, riservata a Leo, con lo stato di ogni fonte.

## Decisioni di Leo (2026-12-12)

Questa parte è **in pausa**: prima si configura il dominio `app-factory.ch`. Quando si riprende, le scelte sono queste
e prevalgono sulle proposte delle sezioni sopra:

1. **Repository separato** da app-factory, dedicato all'estrazione dei dati per What's around me?. Il nome è da
   decidere. Dentro, un importatore per cartella, ognuno con la sua immagine Docker. Il contratto evento (schema JSON)
   va pubblicato in modo che lo usino sia quel repository sia l'app.
2. **Kubernetes su una VPS Hetzner** (~4–5 €/mese), non GitHub Actions: Leo prevede molti scraper. Un CronJob per
   fonte.
3. **Redis** come cache nel setup del cluster. Da verificare al momento: come lo raggiunge il Worker (via HTTP o TCP,
   con autenticazione e cifratura), oppure se usarlo solo lato importatori, con le cache di Cloudflare davanti alle
   ricerche.
4. **Tabella `import_run`**: ancora da confermare.

Con la scelta del repository separato, i passi 9.1–9.2 qui sotto valgono uguali, ma in quel repository invece che in
`importers/`. I passi 9.2 (GitHub Actions) e 9.8 (k3s) si fondono: si va direttamente su Kubernetes.

## Roadmap (fase 9 della roadmap principale)

Ogni passo si prova in locale, si pubblica e si verifica online con `pnpm logs:live`.

- [ ] **9.1 Contratto e database**
  - `packages/event-contract/`: schema JSON dell'evento (versione 1) e tipi TypeScript generati dallo schema.
  - Migrazione D1 con le tabelle `event` e `import_run`, con gli indici.
  - `POST /api/import/<fonte>`: token per fonte (segreti del Worker), controllo con lo schema, salvataggio a blocchi,
    pulizia degli eventi spariti con la protezione del punto 7.3, riga in `import_run`. Rate limit: un import alla
    volta per fonte.
  - Test: schema, endpoint (token sbagliato, dati non validi, import parziale), pulizia.
- [ ] **9.2 Primo importatore: Emilia-Romagna Turismo**
  - `importers/emilia-romagna-tourism/`: TypeScript, Dockerfile. Legge l'API in italiano e in inglese, trasforma gli
    eventi con il codice di oggi (mapper, date, foto, traduzioni), li manda all'endpoint.
  - Prova in locale: `docker run` verso `localhost:5173`.
  - GitHub Actions: costruisce l'immagine (su GHCR) quando cambia la cartella; la esegue ogni giorno alle 04:30 UTC
    e si può lanciare a mano.
- [ ] **9.3 La ricerca legge dal database**
  - Nuovo `EventRepository` su D1 al posto del fornitore che interroga la Regione a ogni ricerca.
  - Si toglie il fornitore "live" e il codice che legge il feed passa all'importatore. Il Worker non scarica più niente
    durante le ricerche.
  - Misure prima e dopo: tempo della prima ricerca su un server nuovo (da circa 3,5 s a meno di 0,3 s attesi) e CPU
    (sotto i 10 ms).
- [ ] **9.4 Allarmi**
  - Controllo "fonte ferma" nel cron delle 06:00 ed email a Leo.
  - Stato "da controllare" per gli import sospetti.
  - Documentazione: cosa fare quando arriva un allarme (`docs/` dell'app).
- [ ] **9.5 Cache condivisa**: con un dominio nostro, Cache API davanti alle ricerche, per città e date, per un'ora.
  Senza dominio: KV, se le misure lo chiedono.
- [ ] **9.6 Ticketmaster** come secondo importatore (serve la chiave API gratuita, la crea Leo). Prova che il
  sistema regge una seconda fonte senza toccare l'app.
- [ ] **9.7 Fonti senza API** (Pro Loco, comuni, sagre): ricerca e scelta delle fonti, con rate limit e termini d'uso
  documentati; scraper in TypeScript o Python.
- [ ] **9.8 Kubernetes (k3s)**, quando si verifica una delle condizioni del punto 4: cluster, CronJob per fonte con le
  stesse immagini, segreti nel cluster, allarmi sui CronJob falliti.

Prima di 9.1 conviene aver verificato online le modifiche di questa settimana.
