# Fonti di eventi

Catalogo delle fonti, zona per zona. Regola (ADR 0005): **prima l'API**, poi feed (JSON, XML, iCal, RSS), solo alla fine HTML. Solo fonti con eventi rilevanti e aggiornati.

Ogni fonte riporta nelle Note il suo **rate limit** (header `X-RateLimit-*`, termini d'uso, comportamento sul 429), verificato con una chiamata vera prima di integrarla. Il codice deve restare sotto il limite: cache, importatori schedulati, pause e ritentativi sul 429.

Stato: ✅ verificata con una chiamata vera · 🔍 da verificare · ❌ scartata

## Come funziona la ricerca

Gli eventi **non sono legati a una città**: sono legati a un punto sulla mappa.

1. Il testo scritto ("Bologna") o la posizione del telefono diventano **coordinate** (geocoding, vedi sotto).
2. Ogni fonte attiva restituisce i suoi eventi con le coordinate del luogo dove si svolgono.
3. Teniamo gli eventi che si svolgono **entro 40 km** da quel punto e **nei prossimi 60 giorni**
   (o nelle date scelte), ordinati per data e poi per distanza. Un evento di più giorni compare una volta sola,
   con il primo giorno utile; il filtro per giorno sopra la lista mostra tutti gli eventi in corso quel giorno.

Per questo Bologna e Cesena danno risultati diversi (centri diversi, cerchi da 40 km diversi), ma in parte
sovrapposti: un evento a Forlì compare sia cercando Cesena (circa 20 km) sia cercando Forlì.
Raggio e finestra sono costanti in `app/services/events/event-search-service.ts`.

La fonte Emilia-Romagna Turismo non permette di chiedere "gli eventi vicino a questo punto": scarichiamo
tutti i suoi eventi attivi della regione (poche centinaia, in cache 6 ore) e filtriamo noi per distanza.
Ticketmaster invece accetta direttamente coordinate e raggio.

Come leggiamo le date di Emilia-Romagna Turismo: ogni evento ha `from`, `to` e a volte la lista dei giorni (`dates`).
Senza lista l'evento è continuo (una mostra, ogni giorno da `from` a `to`). Con la lista vale solo nei giorni elencati.
Eccezione: una lista di **soli due giorni**, uguali a `from` e `to` e distanti più di 14 giorni, è in realtà un evento
continuo scritto male ("Forlì che brilla", 8 dicembre – 6 gennaio). Regola in `ErtEventMapper.scheduledDays`.

## Copertura attuale

Fonti attive: **solo Emilia-Romagna Turismo** (Ticketmaster si accende con la chiave).
Misurata il 2026-11-28: eventi trovati entro 40 km nei prossimi 60 giorni.

| Zona | Eventi | Note |
|---|---|---|
| Emilia-Romagna, capoluoghi | Modena 37 · Reggio Emilia 38 · Parma 27 · Forlì 27 · Cesena 29 · Ravenna 26 · Bologna 24 · Piacenza 20 · Rimini 19 · Ferrara 9 | Coperta, ma solo con gli eventi scelti dalla redazione regionale del turismo: grandi fiere, sagre principali, mostre, Natale. Mancano teatro, concerti e la gran parte delle sagre di paese |
| Appena fuori regione | San Marino 22 · Pesaro 7 · Mantova 2 | Solo gli eventi emiliano-romagnoli entro 40 km |
| Resto d'Italia | Firenze 0 · Milano 0 | Non coperto |
| Svizzera | Lugano 0 · Massagno 0 | Non coperto |
| Resto del mondo | 0 | Non coperto |

Prossimi passi per ampliarla, in ordine: chiave Ticketmaster (concerti, teatro, sport ovunque, da verificare in Italia),
fonti di Cesena senza API (teatro, sagre di paese), poi Ticino per avere una seconda zona di prova.

## Geocoding (da nome del luogo a coordinate)

| Servizio | Ruolo | Rate limit e regole | Stato |
|---|---|---|---|
| Photon (photon.komoot.io) | primo tentativo | Uso "fair use", nessun numero dichiarato. Il 2026-11-28 ha smesso di rispondere (timeout) dopo le nostre prove ripetute | ⚠️ inaffidabile per la produzione |
| Nominatim (nominatim.openstreetmap.org) | riserva automatica | **Massimo 1 richiesta al secondo**, User-Agent identificabile, risultati da mettere in cache, attribuzione "© OpenStreetMap contributors" obbligatoria | ✅ risponde in circa 0,3 s |

Protezioni nel codice: timeout di 6 s per chiamata, cache dei luoghi per 30 giorni, circuit breaker (un servizio
che fallisce viene saltato per 5 minuti), messaggio chiaro all'utente se nessuno risponde.
Per la produzione servirà un geocoder con limiti chiari (un'istanza Photon nostra, oppure un servizio con piano gratuito dichiarato).

## Tutte le zone

| Fonte | Tipo | Copertura | Stato | Note |
|---|---|---|---|---|
| Ticketmaster Discovery API | API, chiave gratuita | concerti, teatro, sport | 🔍 | La documentazione non nomina l'Italia e non include TicketOne, che vende la maggior parte dei biglietti italiani. Da provare con `countryCode=IT` appena c'è la chiave. |

## Cesena (zona di prova)

| Fonte | Tipo | Copertura | Stato | Note |
|---|---|---|---|---|
| **Emilia-Romagna Turismo open data** | API pubblica senza chiave, licenza CC-BY 4.0 | fiere, sagre, mostre, feste, Natale in tutta la regione | ✅ | `GET https://stage.emiliaromagnaturismo.it/opendata/v1/events?lang=it` (indirizzo di transizione dal 2026-12-03: il vecchio `emiliaromagnaturismo.it/opendata/v1` ora rimanda al nuovo portale visitemiliaromagna.it e risponde 404; endpoint e parametri invariati; API definitiva attesa a inizio 2027). Il 2026-11-25: 14 eventi attivi in provincia di Forlì-Cesena. Ha coordinate (`lat`/`lng`), date (`dates.from/to`, giorni della settimana), orari (`times`), estratto, link alla scheda. Il titolo riporta spesso l'edizione ("51ª Fiera del Formaggio di Fossa"), da cui si ricava l'anno della prima edizione. Limite: 120 richieste al minuto (`X-RateLimit-Limit`), oltre risponde 429: per questo la lettura è in cache e andrà in un importatore schedulato. Dal 2026-12-11 tutto il feed si legge con una richiesta sola (`limit=300`, ~630 KB, ~3 s; dai server Cloudflare a volte oltre 6 s: tempo massimo portato a 20 s per questa fonte). Il filtro `istat` sembra ignorato: si filtra per provincia e poi per distanza. Spec: [openapi-ert](https://github.com/APT-Servizi/openapi-ert). CC-BY: serve l'attribuzione nell'app. |
| TicketOne, città Cesena | HTML | teatro (Teatro Bonci), concerti | 🔍 | Nessuna API pubblica. Da valutare i termini d'uso prima di qualsiasi scraper. |
| Comune di Cesena | sito istituzionale | eventi comunali, Giornate del Patrimonio | 🔍 | Pagina agenda non ancora trovata; cercare feed RSS/iCal. |
| itinerarinelgusto.it, provincia FC | HTML | sagre e feste | 🔍 | Aggregatore aggiornato ogni giorno: da valutare termini d'uso e qualità. |
| eventiesagre.it | HTML | sagre | ❌ | Schede soprattutto 2016-2023, non affidabile per il presente. |

## Fonti consultate

- [Emilia-Romagna Turismo, specifica e avvisi delle API](https://github.com/APT-Servizi/openapi-ert)
- **Traduzioni** (Emilia-Romagna Turismo): parametro `lang` (`it`, `en`, …). L'elenco italiano ha tutti gli eventi,
  quello inglese circa il 90%, con gli stessi id. Per i visitatori in inglese chiediamo entrambi (in parallelo, ognuno
  con la sua cache di 6 ore): una richiesta in più ogni 6 ore per server, nessun limite dichiarato dalla fonte.
- **Foto degli eventi** (Emilia-Romagna Turismo): campo `attachments`, prendiamo quella con `is_primary` (a dicembre 2026
  ce l'hanno tutti i 137 eventi). Ogni foto ha la sua licenza, quasi sempre Creative Commons **non commerciale**
  (BY-NC-SA, BY-NC-ND, BY-NC): mostriamo sempre autore e licenza nella card aperta. Prima di qualsiasi uso commerciale
  dell'app (pubblicità, abbonamenti) queste foto vanno riverificate. Le foto sono larghe circa 1200 px (10–100 KB in WebP).
- [Ticketmaster Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2)
- [TicketOne, Cesena](https://www.ticketone.it/cityd/cesena-1134/)
- [itinerarinelgusto.it, Forlì-Cesena](https://www.itinerarinelgusto.it/sagre-e-feste/emilia-romagna/forli-fc)
