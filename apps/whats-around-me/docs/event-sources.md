# Fonti di eventi

Come usiamo le fonti, copertura e geocoding. La lista dei siti, con quelli che vietano l'uso, è in
[sources/README.md](sources/README.md). Regola (ADR 0005 e 0008): **prima l'API**, poi feed (JSON, XML, iCal, RSS), solo alla fine HTML. Solo fonti con eventi rilevanti e aggiornati.

Ogni fonte riporta nelle Note il suo **rate limit** (header `X-RateLimit-*`, termini d'uso, comportamento sul 429), verificato con una chiamata vera prima di integrarla. Il codice deve restare sotto il limite: cache, importatori schedulati, pause e ritentativi sul 429.

## Note sulle fonti attive

Come si svolge una ricerca (raggio di 40 km, 60 giorni, ordine della lista): [architecture.md](architecture.md),
"Il percorso di una ricerca".

Dal 2026-12-13 la Regione non viene più interrogata durante le ricerche: l'importatore (repository
`whats-around-me-data`, licenza e rate limit in `docs/sources.md` di quel repository) la legge una volta al giorno e
l'app cerca nel suo database. Ticketmaster per ora è ancora interrogato al momento (diventa un importatore in 9.5).

Come leggiamo le date di Emilia-Romagna Turismo: ogni evento ha `from`, `to` e a volte la lista dei giorni (`dates`).
Senza lista l'evento è continuo (una mostra, ogni giorno da `from` a `to`). Con la lista vale solo nei giorni elencati.
Eccezione: una lista di **soli due giorni**, uguali a `from` e `to` e distanti più di 14 giorni, è in realtà un evento
continuo scritto male ("Forlì che brilla", 8 dicembre – 6 gennaio). Regola in `ErtEventMapper.scheduledDays` (repository dati).

## Copertura attuale

Fonti attive: **Emilia-Romagna Turismo** e, dal 2026-12-18, **35 Comuni su Municipium**, le **fiere su aree pubbliche** della Regione, l'**Agenda culturale del Cantone Ticino** ed **Eventfrog**; pronte per la Lombardia **112 Comuni** e le **sagre e fiere** della Regione (Ticketmaster si accende con
la chiave). Tabella misurata il 2026-11-28, prima dei Comuni: eventi trovati entro 40 km nei prossimi 60 giorni.

| Zona | Eventi | Note |
|---|---|---|
| Emilia-Romagna, capoluoghi | Modena 37 · Reggio Emilia 38 · Parma 27 · Forlì 27 · Cesena 29 · Ravenna 26 · Bologna 24 · Piacenza 20 · Rimini 19 · Ferrara 9 | Coperta, ma solo con gli eventi scelti dalla redazione regionale del turismo: grandi fiere, sagre principali, mostre, Natale. Mancano teatro, concerti e la gran parte delle sagre di paese |
| Appena fuori regione | San Marino 22 · Pesaro 7 · Mantova 2 | Solo gli eventi emiliano-romagnoli entro 40 km |
| Resto d'Italia | Firenze 0 · Milano 0 | Non coperto |
| Ticino (2026-12-21, in locale, senza limite di giorni) | Bellinzona 233 · Lugano 227 · Locarno 219 · Chiasso 168 · Airolo 11 | Solo cultura: concerti, teatro, mostre, cinema, conferenze. Con Eventfrog si aggiungono 36 tra feste, carnevale e sport; mancano ancora sagre e mercati |
| Resto della Svizzera | 0 | Non coperto |
| Resto del mondo | 0 | Non coperto |

## Geocoding (da nome del luogo a coordinate)

| Servizio | Ruolo | Rate limit e regole | Stato |
|---|---|---|---|
| Photon (photon.komoot.io) | riserva | Uso "fair use", nessun numero dichiarato. Il 2026-11-28 ha smesso di rispondere dopo le nostre prove; dal 2026-12-13 risponde 521 a tutte le richieste dai server Cloudflare | ⚠️ inaffidabile per la produzione |
| Nominatim (nominatim.openstreetmap.org) | primo tentativo (dal 2026-12-13) | **Massimo 1 richiesta al secondo**, User-Agent identificabile, risultati da mettere in cache, attribuzione "© OpenStreetMap contributors" obbligatoria | ✅ risponde in circa 0,3 s |

Protezioni nel codice: timeout di 6 s per chiamata, cache dei luoghi per 30 giorni, circuit breaker (un servizio
che fallisce viene saltato per 5 minuti), messaggio chiaro all'utente se nessuno risponde.
Per la produzione: una tabella nostra dei comuni d'Italia e Svizzera in D1 (dati aperti), così i nomi di paese non dipendono da servizi esterni.

## Emilia-Romagna Turismo, dettagli dell'API

`GET https://stage.emiliaromagnaturismo.it/opendata/v1/events?lang=it` (indirizzo di transizione dal 2026-12-03: il vecchio `emiliaromagnaturismo.it/opendata/v1` ora rimanda al nuovo portale visitemiliaromagna.it e risponde 404; endpoint e parametri invariati; API definitiva attesa a inizio 2027).
Il 2026-11-25: 14 eventi attivi in provincia di Forlì-Cesena. Ha coordinate (`lat`/`lng`), date (`dates.from/to`, giorni della settimana), orari (`times`), estratto, link alla scheda. Il titolo riporta spesso l'edizione ("51ª Fiera del Formaggio di Fossa"), da cui si ricava l'anno della prima edizione. Limite: 120 richieste al minuto (`X-RateLimit-Limit`), oltre risponde 429: per questo la lettura è in cache e andrà in un importatore schedulato. Dal 2026-12-11 tutto il feed si legge con una richiesta sola (`limit=300`, ~630 KB, ~3 s; dai server Cloudflare a volte oltre 6 s: tempo massimo portato a 20 s per questa fonte). Il filtro `istat` sembra ignorato: si filtra per provincia e poi per distanza. Spec: [openapi-ert](https://github.com/APT-Servizi/openapi-ert). CC-BY: serve l'attribuzione nell'app.

## Fonti consultate

- [Emilia-Romagna Turismo, specifica e avvisi delle API](https://github.com/APT-Servizi/openapi-ert)
- **Traduzioni** (Emilia-Romagna Turismo): parametro `lang` (`it`, `en`, …). L'elenco italiano ha tutti gli eventi,
  quello inglese circa il 90%, con gli stessi id. L'importatore li legge entrambi e salva i testi inglesi in
  `translations.en`.
- **Foto degli eventi** (Emilia-Romagna Turismo): campo `attachments`, prendiamo quella con `is_primary` (a dicembre 2026
  ce l'hanno tutti i 137 eventi). Ogni foto ha la sua licenza, quasi sempre Creative Commons **non commerciale**
  (BY-NC-SA, BY-NC-ND, BY-NC): mostriamo sempre autore e licenza nella card aperta. Prima di qualsiasi uso commerciale
  dell'app (pubblicità, abbonamenti) queste foto vanno riverificate. Le foto sono larghe circa 1200 px (10–100 KB in WebP).
- [Ticketmaster Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2)
