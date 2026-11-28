# Fonti di eventi

Catalogo delle fonti, zona per zona. Regola (ADR 0005): **prima l'API**, poi feed (JSON, XML, iCal, RSS), solo alla fine HTML. Solo fonti con eventi rilevanti e aggiornati.

Stato: ✅ verificata con una chiamata vera · 🔍 da verificare · ❌ scartata

## Tutte le zone

| Fonte | Tipo | Copertura | Stato | Note |
|---|---|---|---|---|
| Ticketmaster Discovery API | API, chiave gratuita | concerti, teatro, sport | 🔍 | La documentazione non nomina l'Italia e non include TicketOne, che vende la maggior parte dei biglietti italiani. Da provare con `countryCode=IT` appena c'è la chiave. |

## Cesena (zona di prova)

| Fonte | Tipo | Copertura | Stato | Note |
|---|---|---|---|---|
| **Emilia-Romagna Turismo open data** | API pubblica senza chiave, licenza CC-BY 4.0 | fiere, sagre, mostre, feste, Natale in tutta la regione | ✅ | `GET https://emiliaromagnaturismo.it/opendata/v1/events?lang=it&prov=FC`. Il 2026-11-25: 14 eventi attivi in provincia di Forlì-Cesena. Ha coordinate (`lat`/`lng`), date (`dates.from/to`, giorni della settimana), orari (`times`), estratto, link alla scheda. Il titolo riporta spesso l'edizione ("51ª Fiera del Formaggio di Fossa"), da cui si ricava l'anno della prima edizione. Limite: 120 richieste al minuto (`X-RateLimit-Limit`), oltre risponde 429: per questo la lettura è in cache e andrà in un importatore schedulato. Il filtro `istat` sembra ignorato: si filtra per provincia e poi per distanza. Spec: [openapi-ert](https://github.com/APT-Servizi/openapi-ert). CC-BY: serve l'attribuzione nell'app. |
| TicketOne, città Cesena | HTML | teatro (Teatro Bonci), concerti | 🔍 | Nessuna API pubblica. Da valutare i termini d'uso prima di qualsiasi scraper. |
| Comune di Cesena | sito istituzionale | eventi comunali, Giornate del Patrimonio | 🔍 | Pagina agenda non ancora trovata; cercare feed RSS/iCal. |
| itinerarinelgusto.it, provincia FC | HTML | sagre e feste | 🔍 | Aggregatore aggiornato ogni giorno: da valutare termini d'uso e qualità. |
| eventiesagre.it | HTML | sagre | ❌ | Schede soprattutto 2016-2023, non affidabile per il presente. |

## Fonti consultate

- [Emilia-Romagna Turismo, open data](https://emiliaromagnaturismo.it/en/open-data)
- [Ticketmaster Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2)
- [TicketOne, Cesena](https://www.ticketone.it/cityd/cesena-1134/)
- [itinerarinelgusto.it, Forlì-Cesena](https://www.itinerarinelgusto.it/sagre-e-feste/emilia-romagna/forli-fc)
