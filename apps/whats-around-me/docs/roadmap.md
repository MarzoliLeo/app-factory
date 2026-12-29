# What's around me? — roadmap

Primo Prodotto della Fabbrica: una web app che, dato un luogo e se vuoi delle date, mostra gli eventi intorno
(concerti, fiere, sagre, teatro, mostre, feste), installabile sul telefono e pronta a diventare app vera.

Qui c'è **cosa** facciamo e **in che ordine**. Cosa è già cambiato è in [changelog.md](changelog.md);
da dove ripartire oggi è in [todo.md](todo.md).

## Come funziona (dalle parole di Leo)

- **Home**: solo la barra di ricerca al centro. Luogo scritto o posizione del telefono, date facoltative (icona calendario).
- **Card**: titolo, data, descrizione *dell'evento* (presa dalla fonte, non scritta da noi). Senza account: massimo 10, poi l'invito a registrarsi.
- **Card aperta**: quanto ci metti ad arrivare, date e orari, con chi andarci, da quante edizioni esiste, Indicazioni, Salva, link alla pagina originale.
- **3 pagine**: Eventi · Mappa · Salvati (gli eventi a cui ti iscrivi, in vista calendario).
- **Account**: email + password con verifica, oppure Google / Microsoft. Si accede una volta, la sessione dura un anno. Profilo anonimo.

## Decisioni tecniche

| Pezzo | Scelta | Stato |
|---|---|---|
| App | React Router 7 su Cloudflare Workers | ✅ online |
| Dati | Cloudflare D1: account oggi, eventi e iscrizioni dopo (ADR 0007) | ✅ |
| Accesso | Better Auth: email + password con verifica, Google, Microsoft; sessione di un anno | ✅ |
| Email | SMTP con un Gmail dedicato; Resend con un indirizzo `@app-factory.ch` più avanti | ✅ |
| Luoghi | Nominatim, con Photon di riserva (OpenStreetMap) | ✅ |
| Distanza e tempo | stima dalla distanza; percorsi veri (OpenRouteService) più avanti | ✅ stima |
| Eventi | API ufficiali per prime, poi scraper; importatori su Cloudflare (ADR 0008) | ✅ Emilia-Romagna e Ticino |
| Mappa | MapLibre + OpenFreeMap (nessuna chiave) | ✅ |

**Fonti degli eventi**, in ordine di preferenza: API ufficiali → importatori e scraper per le fonti senza API (un repository dati,
un importatore per fonte su Cloudflare, Cron Trigger + Queue, ADR 0008) → ricerca AI sul web → organizzatori che inseriscono i propri
eventi (la via per guadagnare). Solo eventi rilevanti; per ogni fonte si documenta il rate limit
([event-sources.md](event-sources.md)).

**Grafica sostituibile**: colori, font e raggi stanno solo in `app/styles/tokens.css`; i componenti non contengono
valori visivi scritti a mano. Cambiare identità = cambiare i token, non i componenti.

## Fasi

Strategia decisa il 2026-11-30: **crescere per regioni**. Prima l'Emilia-Romagna fatta benissimo (così il socio di Leo
può già usarla e mostrarla), poi lo stesso sistema in Ticino, poi le altre regioni in un ordine da decidere.
Ogni fase si prova in locale su `dev` e si pubblica da `main`.

- [x] **1. Fondamenta**: monorepo pnpm, React Router + Cloudflare Workers.
- [x] **2. Direzione visiva** "Segnaletica".
- [x] **3. Ricerca e card**: luogo o posizione, card espandibili, limite di 10 senza account, animazioni.
- [x] **4. Prima pubblicazione**: Cloudflare Workers Builds da `main`, controlli GitHub Actions.
- [x] **5. Account**: registrazione con verifica email, Google, Microsoft, sessione di un anno, pagine protette,
  pulizia notturna del database.
- [x] **7. Ricerca per data**: calendario con scorciatoie (oggi, weekend, 7 giorni) o intervallo; niente date passate.
  Durante la ricerca, messaggio e card segnaposto.
- [x] **5b. Account, rifiniture**: recupero password; verifica in due passaggi facoltativa per chi usa email e password
  (codice di un'app di autenticazione o codici di riserva).
- [x] **6. Eventi salvati**: "Salva" su una card, pagina Salvati con ricerca e filtri, "Ricordamelo"
  (iPhone, Outlook, promemoria email). Salvati e Mappa riservati a chi ha un account. Il profilo resta per dopo.
- [x] **8. Immagini degli eventi**: immagine animata su card, mappa e Salvati; senza immagine un'icona segnaposto.
- [ ] **8b. Immagini fedeli** ([event-images.md](event-images.md)): foto vere delle fonti (Eventfrog online dal 2026-12-28), poi immagini
  astratte di carta al posto delle scene realistiche; la scelta dell'immagine da parte dell'organizzatore è nella fase 15.
- [ ] **9. Emilia-Romagna coperta bene**:
  - ricerca di **tutte** le fonti utili (comuni, Pro Loco, teatri, biglietterie, siti di sagre…), ognuna con rate limit e termini d'uso;
  - database degli eventi popolato ogni giorno da importatori su Cloudflare (Cron Trigger + Queue, un importatore per
    fonte, repository separato); l'app legge solo dal database, con una cache davanti. Analisi, decisioni e passi in [event-import.md](event-import.md);
  - **Facebook Eventi**: Meta ha chiuso la ricerca pubblica degli eventi nel 2018 e i suoi termini vietano lo scraping;
    da valutare strade lecite (pagine degli organizzatori, organizzatori che inseriscono i propri eventi).
- [ ] **9b. Eventi privati ed esclusivi** (Leo, 2026-12-21): non solo eventi pubblici, ma anche serate e locali
  esclusivi che si conoscono per passaparola, es. [madamebutterfly.it](https://www.madamebutterfly.it/). L'app deve dire
  cosa c'è intorno, di qualsiasi tipo. Sono difficili da trovare: da valutare se coprirli noi (fonti da cercare, ognuna
  con permessi e rate limit verificati) o farli inserire dagli organizzatori e dagli utenti (fase 15). Leo manderà
  altri link d'esempio.
- [ ] **10. Promemoria**: ✅ email la mattina prima di un evento salvato; da fare: notifiche sul telefono.
- [x] **11. Mappa**: ogni evento un segnaposto con la sua foto, la tua posizione, pannello con la card e le indicazioni. Più avanti forse Apple MapKit.
- [ ] **12. Ticino**: stessa struttura, fonti svizzere; stato nel passo 9.7 di [event-import.md](event-import.md).
- [ ] **12b. Milano e Lombardia** (Leo, 2026-12-21): stessa struttura, fonti lombarde con permessi verificati.
  Pronti 112 Comuni e il registro delle sagre; manca la città di Milano, per cui serve un permesso
  ([sources/README.md](sources/README.md#lombardia)).
- [ ] **13. Altre regioni**, in ordine di priorità da decidere.
- [ ] **14. App sul telefono** (valutata il 2026-12-27, proposta da confermare da Leo), riusando il codice di oggi:
  - **14a. Sito installabile** (PWA): icona sulla schermata Home, apertura a tutto schermo, notifiche. Funziona su Android e su
    iPhone da iOS 16.4, senza store e senza costi. Manca tutto: manifest, icone, istruzioni per installare.
  - **14b. Google Play**: 25 $ una volta sola; un account personale nuovo deve prima fare una prova chiusa con 12 persone per 14 giorni.
  - **14c. App Store**: 99 $ l'anno. Apple non accetta un sito semplicemente impacchettato: servono funzioni da app (notifiche, posizione).
  - Per gli store **Capacitor**, che contiene la web app esistente; per iPhone serve un Mac o un servizio che compila nel cloud.
    Expo e [SwiftCrossUI](https://swiftcrossui.dev/) farebbero riscrivere tutte le schermate. SwiftCrossUI inoltre si definisce
    ancora giovane, non ha una versione web, non cita mappe né notifiche e per iPhone richiede un Mac.
- [ ] **15. Pagina organizzatori**: ✅ chi organizza inserisce il proprio evento, con la locandina o da zero, e un
  revisore lo approva; in evidenza e statistiche con il piano Pro ([payments.md](payments.md)); da fare: scelta di un'immagine illustrativa per chi non ha foto.
- [ ] **16. Programma della giornata** (più avanti, dentro Salvati): gli eventi salvati messi su una timeline, ognuno
  con il suo orario e il suo promemoria. Dettagli nelle idee di [todo.md](todo.md).

## Verso la fine del prototipo (Leo, 2026-12-21)

L'ordine dei prossimi passi:
1. **Prove di Leo** di tutte le funzioni fatte finora, dal telefono e dal computer.
2. **Ticino** coperto bene (fase 12).
3. **Milano e Lombardia** (fase 12b).
4. **Emilia-Romagna** completata (fase 9): a quel punto le fonti sono ben coperte.
5. **Monetizzazione**: brainstorming con Leo, poi le modifiche alle funzioni di oggi perché i guadagni entrino in gioco,
   e come far conoscere l'app perché chi la usa pubblichi facilmente i propri eventi (fase 15). Qui il prototipo è
   concluso.

Dopo il prototipo, una fase **agentica**: agenti che rivedono gli eventi e le segnalazioni, che aprono e gestiscono le
issue di GitHub e propongono le pull request (anche l'agente di correzione del passo 9.9 di
[event-import.md](event-import.md)).

Trasversali a tutte le fasi: test automatici, controllo grafico su telefono e computer in chiaro e scuro, documentazione aggiornata.

## Cosa si sblocca pagando

| Spesa | Costo | Cosa sblocca |
|---|---|---|
| Piano **Workers Paid** (deciso da Leo il 2026-12-12) | 5 $/mese | CPU fino a 5 minuti per richiesta (30 s di default) invece di 10 ms, quindi niente più errore 1102; limiti molto più alti per richieste, D1 e KV; Cron Trigger, Queue e Workflows per gli importatori (fase 9) |
| **Dominio** nostro ✅ `app-factory.ch` (gratis fino al 12/12/2027) | rinnovo: vedi todo | email da un indirizzo nostro con Resend (3.000/mese gratis); cache di Cloudflare attiva; indirizzo professionale |
| Browser Rendering | a consumo, solo se servirà | scraper per siti che funzionano solo in un browser vero |

