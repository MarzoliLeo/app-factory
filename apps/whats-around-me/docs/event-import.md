# Import degli eventi: analisi e roadmap

Obiettivo di Leo (2026-12-12): coprire quante più zone possibile, partendo dall'Emilia-Romagna, poi Ticino, tutta
l'Italia e tutta la Svizzera. Le fonti non si interrogano più a ogni ricerca: ogni fonte ha un suo **importatore**
(un lettore di API o, solo se non c'è altro, uno scraper) eseguito **una volta al giorno**. Gli importatori riempiono il
nostro database e la ricerca fa solo una query, con una cache davanti. Ogni importatore è monitorato: quando fallisce
arriva un allarme, e in futuro un agente ne cercherà la causa e proporrà la correzione.

**Decisione del 2026-12-12: tutto su Cloudflare, piano Workers Paid** (5 $/mese), senza Kubernetes, VPS né Redis.
Sostituisce la prima proposta (GitHub Actions, poi k3s) e la scelta intermedia (Kubernetes su VPS Hetzner): stessa
idea, molta meno manutenzione. Decisione registrata nell'[ADR 0008](../../../docs/adr/0008-importers-on-cloudflare.md),
che aggiorna l'[ADR 0005](../../../docs/adr/0005-scrapers-as-kubernetes-cronjobs.md).

## Perché

Oggi ogni ricerca scarica dalla Regione l'intero elenco (circa 630 KB, più 550 KB in inglese): attese fino a 3,5 s su
un server appena avviato, 13–38 ms di CPU, e se la fonte è lenta o cambia la ricerca si rompe. Con gli importatori la
fonte riceve una richiesta al giorno e la ricerca legge solo il nostro database. La Regione ha un'API (CC BY): per lei
basta un lettore di API; lo scraping serve solo per le fonti senza API.

## L'architettura

```
 Repository dati (separato)                 Cloudflare, stesso account                      App (app-factory)
 ──────────────────────────                 ──────────────────────────                      ─────────────────
 importers/<fonte>.ts        ─deploy─▶  Worker "importatori"
 sources.ts (elenco fonti)                 │
                                           │ Cron Trigger 03:00 UTC (uno o due in tutto)
                                           ▼
                                        Queue "import": un messaggio per fonte attiva
                                           │  (nuovi tentativi automatici, poi "dead letter")
                                           ▼
                                        consumer: esegue l'importatore di quella fonte
                                           │  legge API / feed / pagine, rispetta il rate limit
                                           │
                                           └──── service binding (RPC) ────▶  EventImport.save(fonte, eventi)
                                                                                  controlla lo schema
                                                                                  scrive in D1: event, import_run
                                                                                        │
                                       visitatore ──▶ ricerca = query su D1 + Cache API ◀┘
```

### 1. Un importatore per fonte: **sì**

Ogni fonte è un modulo a sé (`importers/<fonte>.ts`) con la stessa interfaccia: scarica, trasforma nel contratto
evento, restituisce gli eventi. Si rompe, si corregge e si rilascia da solo. Le fonti che usano la stessa piattaforma
(molti Comuni hanno lo stesso tipo di sito) condividono un importatore "per piattaforma" con impostazioni diverse: meno
codice da mantenere.

Ordine di preferenza, sempre: **API o open data** → **feed** (JSON, XML, iCal, RSS) → **aggregatori** con licenza →
**scraping** solo se non c'è altro. Ogni scraper è manutenzione per sempre.

### 2. Repository separato: **sì** (decisione di Leo)

Un repository dedicato all'estrazione dei dati per What's around me?, separato dalla Fabbrica. Nome da decidere
(per esempio `whats-around-me-data`). Contiene il Worker degli importatori, l'elenco delle fonti, i test con pagine e
risposte di esempio salvate e la documentazione di ogni fonte (licenza, termini d'uso, rate limit).

### 3. Esecuzione: **Cron Trigger + Queue sul piano Workers Paid**

Non serve un cron per fonte. Uno (o due) Cron Trigger al giorno mettono in coda **un messaggio per fonte**. La coda
consegna ogni messaggio al consumer, che esegue quell'importatore da solo:
- **isolamento**: una fonte lenta o rotta non blocca le altre;
- **nuovi tentativi automatici** (per esempio 3, con attesa crescente); dopo l'ultimo il messaggio va nella coda
  "dead letter" e parte l'allarme;
- **rate limit**: la coda limita quanti importatori girano insieme; ogni importatore rispetta il limite della sua fonte;
- **lancio a mano**: un comando mette in coda una sola fonte, per provarla dopo una correzione.

Limiti del piano (luglio 2026): 250 Cron Trigger per account; consumer della coda fino a 5 minuti di CPU e 15 di durata;
1 milione di operazioni di coda al mese incluse. Centinaia di fonti al giorno sono circa 30.000 operazioni al mese.
Per una fonte enorme a molte pagine si può usare **Workflows** (passi che ripartono da dove si erano fermati).

Cosa Cloudflare **non** copre e come si gestisce se capita:
- solo JavaScript/TypeScript, niente Python: va bene, le librerie per leggere HTML ci sono;
- siti che funzionano solo in un browser vero: **Browser Rendering** di Cloudflare (a consumo, oltre il piano);
- siti che bloccano gli indirizzi di Cloudflare: una piccola VPS solo per quelle fonti, che manda gli eventi con lo
  stesso contratto. Si decide se e quando succede.

### 4. Gli importatori non scrivono direttamente nel database: **confermato**

Il Worker degli importatori chiama l'app con un **service binding** (una chiamata diretta tra Worker dello stesso
account, senza passare da internet e senza token pubblici): `EventImport.save(fonte, eventi)`. L'app controlla gli
eventi con lo schema e li scrive in D1. Così:
- l'app resta l'unica proprietaria del database e delle migrazioni;
- un importatore difettoso può solo mandare eventi che vengono controllati, mai toccare gli account;
- la regola su cosa è un evento valido sta in un posto solo.

Il **contratto evento** è il pacchetto `whats-around-me-event-contract` (`packages/event-contract`): schema zod
versionato (`CONTRACT_VERSION`), tipi TypeScript e l'interfaccia `EventImportApi` del service binding. Lo usano l'app e
gli importatori; si pubblica su npm, pubblico (deciso da Leo il 2026-12-13: contiene solo forme di dati, nessun segreto).

### 5. Database: **D1, con due tabelle nuove**

- `event`: un evento per riga, con id stabile `<fonte>:<id>`, fonte, testi, categoria, primo e ultimo giorno, giorni,
  coordinate, foto con licenza e traduzioni (`{ en: { title, description, url, openingHours } }`), più
  `content_hash`, l'impronta (SHA-256) dell'evento. A ogni import l'app confronta le impronte: scrive solo gli eventi
  nuovi o cambiati, non tocca quelli identici, cancella quelli che la fonte non ha più. La Regione cambia pochi eventi
  al giorno, quindi quasi sempre non si scrive quasi niente. Gli eventi finiti da più di un giorno li cancella anche la
  pulizia notturna, per le fonti che li lasciano pubblicati.
  Indici su date e coordinate: la ricerca legge solo gli eventi nel riquadro intorno al luogo e nelle date scelte,
  poi calcola le distanze precise.
- `import_run`: un'esecuzione per riga (fonte, inizio, fine, eventi ricevuti, nuovi, aggiornati, invariati, tolti,
  esito, messaggio d'errore). Serve agli allarmi (punto 7) e a capire, quando ne arriva uno, se il problema è nuovo o
  cresce da giorni. Una riga per fonte al giorno: le righe più vecchie di 30 giorni si cancellano. (Diversa dalla tabella di log scartata
  da Leo: senza di essa il monitoraggio che Leo vuole non è possibile.)
- `source_engagement`: quante volte si aprono, salvano o seguono gli eventi di ogni fonte ([source-benchmark.md](source-benchmark.md)).
- `area_coverage`: quanti Comuni e quanti eventi copriva l'app ogni giorno, per regione ([source-benchmark.md](source-benchmark.md#la-copertura)).
- `manual_task`: i lavori sui dati che un programma non può o non deve fare, con motivo, passi, controllo finale e
  scadenza. È scritta per essere letta da una persona oggi e da un agente domani (`pnpm manual-tasks`). Quando un lavoro
  è fatto si aggiornano `last_done_on` e `next_due_on`.
- Più avanti `venue`: luoghi già geolocalizzati, per non chiedere le coordinate a Nominatim (1 richiesta al secondo)
  per ogni evento.

Con il piano a pagamento D1 include 25 miliardi di righe lette e 50 milioni scritte al mese, 5 GB di spazio
(database fino a 10 GB): Italia e Svizzera intere ci stanno.

### 6. Cache: **Cache API di Cloudflare, niente Redis**

1. **Memoria del Worker** (c'è già).
2. **Cache del browser** (fatta il 2026-12-11).
3. **Cache API**: attiva dal 2026-12-12 grazie al dominio `app-factory.ch`. I risultati di una ricerca (luogo, date,
   lingua) si tengono qualche ora: gli eventi cambiano una volta al giorno.

Redis aggiungerebbe un servizio esterno e un salto di rete senza fare niente che D1 e Cache API non facciano già.

### 7. Monitoraggio e allarmi

1. **Esecuzione fallita**: 3 nuovi tentativi a 5 minuti, poi l'errore va in `import_run` e la fonte si riprova
   la mattina. L'allarme parte se non risponde per 3 giorni. Se il
   Worker si blocca (tempo o memoria finiti) dopo l'ultimo tentativo Cloudflare sposta il messaggio nella coda
   "dead letter" `event-import-failed`, che produce lo stesso allarme.
2. **Fallimento silenzioso**, il caso più frequente: il sito cambia e lo scraper non dà errore ma trova zero eventi.
   Un import con molti meno eventi del solito (per esempio meno della metà dell'ultima volta) **non cancella niente**:
   tiene i vecchi eventi, salva i nuovi e apre un allarme "da controllare".
3. **Fonte ferma**: ogni mattina un controllo verifica che ogni fonte si sia aggiornata nelle ultime 26 ore.

**Dove arriva l'allarme**: una **issue su GitHub** nel repository dati, con l'email a Leo. Le fonti che non rispondono stanno
tutte in una sola issue (dettagli nel README di `whats-around-me-data`, "Allarmi"). La issue è il punto di aggancio del
sistema futuro: un agente la legge, indaga, prepara la correzione in una pull request e Leo la approva dal telefono.
I log di ogni esecuzione restano in Workers Observability.

Più avanti: una pagina `/admin/sources`, riservata al revisore, con lo stato e il voto di ogni fonte: proposta in
[source-benchmark.md](source-benchmark.md).

### 8. Altri punti da non dimenticare

- **Licenze**: molte foto della Regione sono CC **non commerciale**. Prima di guadagnare con l'app (pubblicità,
  abbonamenti) vanno sostituite, con un permesso o con immagini nostre. Le descrizioni: estratto breve e link alla
  fonte, mai il testo intero di siti con tutti i diritti riservati. Termini d'uso e `robots.txt` documentati per fonte.
- **Permessi**: una fonte si collega solo se la sua licenza permette anche l'uso commerciale e il suo `robots.txt`
  lascia leggere i programmi. Per i Comuni l'importatore lo ricontrolla **a ogni import**, prima di leggere gli eventi:
  se la licenza sparisce non legge niente e apre un allarme `permission`. In dubbio la fonte resta fuori.
  Per togliere una fonte: cancellarla da `src/sources.ts` (o da `municipalities.ts`) e poi i suoi eventi con
  `DELETE FROM event WHERE source = '<fonte>'`.
- **Duplicati tra fonti**: dopo ogni import che ha cambiato qualcosa l'app confronta gli eventi delle diverse fonti nella
  stessa zona (`duplicate-finder.ts`). Sono lo stesso evento solo se titolo, date e luogo (entro 3 km) concordano: la
  regola e gli esempi veri sono in `same-event.ts` e nei suoi test. Chi organizza l'evento e lo pubblica da noi vince sempre
  (Leo, 2026-12-23); poi si mostra quello che dice di più: orario,
  luogo, indirizzo, prezzo e descrizione (una vera, da 200 caratteri, vale doppio); a pari informazioni, la descrizione più lunga. La foto della fonte
  non conta, perché l'app non la mostra; l'altro resta nel database con `duplicate_of` e torna visibile da solo se il primo sparisce. Nel dubbio
  restano due: un evento ripetuto è un errore più piccolo di un evento mancante.
- **API JSON per l'app del telefono**: la ricerca va esposta anche come API, così l'app nativa userà lo stesso backend.

### Costi

| Voce | Costo |
|---|---|
| Workers Paid (Worker, Cron, Queues, D1, Workflows) | 5 $/mese, con margine ampio per centinaia di fonti |
| Browser Rendering | solo se servirà, a consumo |
| VPS per fonti che bloccano Cloudflare | solo se servirà, ~5 €/mese |

## Roadmap (fase 9 della roadmap principale)

Ogni passo si prova in locale, si pubblica e si verifica online con `pnpm logs:live` (CPU il più bassa possibile).

- [x] **9.0 CPU di oggi** (2026-12-13): misurata (costo = avvio a freddo + dettagli delle card disegnati sul server);
  dettagli delle card solo nel browser, cache dei risultati 1 ora (memoria + Cache API).
- [x] **9.1 Contratto e database** (online 2026-12-13): pacchetto npm del contratto, migrazione `0002`, `EventImport`
  con controllo, scrittura dei soli eventi nuovi o cambiati, protezione dai crolli e `import_run`.
- [x] **9.2 Repository dati e Regione** (online 2026-12-13): `whats-around-me-data` con Cron, Queue, tentativi,
  dead letter e importatore della Regione (192 eventi in 4 s).
- [x] **9.3 La ricerca legge dal database** (online 2026-12-13): `StoredEventProvider`, cache con versione dei dati.
- [x] **9.4 Allarmi** (online 2026-12-13): issue su GitHub con email a Leo. L'agente che le analizza è il 9.9.
- [ ] **9.5 Ticketmaster** come secondo importatore (serve la chiave API gratuita, la crea Leo). Prova che il sistema
  regge una seconda fonte senza toccare l'app.
- [x] **9.6 Duplicati** (2026-12-18): un evento pubblicato da due fonti si vede una volta sola. La tabella `venue` non è
  servita: i Comuni pubblicano le coordinate.
- [ ] **9.7 Ticino**: ✅ Agenda culturale del Cantone (319 eventi il 2026-12-21) e
  Eventfrog (36). MySwitzerland scartata: la sua API non ha eventi. Poi le fonti che
  chiedono un permesso ([elenco](sources/README.md)).
- [x] **9.8a Comuni su Municipium** (2026-12-18): 35 siti, un importatore solo, una fonte per Comune.
- [x] **9.8b Fiere della Regione** (2026-12-18): elenco salvato a mano, perché il sito è chiuso ai programmi.
- [ ] **9.8 Fonti senza API** (Pro Loco, comuni, sagre): scelta delle fonti con licenza, rate limit e termini d'uso
  documentati; scraper per piattaforma; Browser Rendering solo dove serve.
- [ ] **9.9 Agente di correzione**: legge le issue degli allarmi, indaga e propone la correzione in una pull request.
