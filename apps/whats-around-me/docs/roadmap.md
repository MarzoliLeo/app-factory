# What's around me? — strategia di completamento

Primo Prodotto della Fabbrica (sostituisce la web app di configurazione AI, che slitta al secondo posto).
Obiettivo: **pubblicare il prima possibile** una web app che, dato un luogo, mostra tutti gli eventi intorno (concerti, fiere, sagre, teatro, mostre, celebrazioni, cose strane), installabile sul telefono e pronta a diventare app vera.

Questo file è il registro: ogni cambio di piano si scrive in fondo, con la data.

## Come funziona (dalle parole di Leo)

- **Home**: una sola barra minimal "Dove sei?" + pulsante "Usa la mia posizione". Nessuna mappa.
- **Card**: titolo, data, descrizione *dell'evento* (presa dalla fonte, non scritta da noi). Senza account: massimo 10 card, poi "Registrati per vederne di più".
- **Card espansa / pagina evento**: dove si trova e quanto ci metti ad arrivare dalla tua posizione, orari e durata, persone consigliate (da soli / in coppia / in gruppo), da quanti anni esiste l'evento (per capire se è grande o piccolo), link alla fonte. Due pulsanti: **Indicazioni** e **Salva** (cuore).
- **3 pagine**: Eventi (card) · Mappa (eventi intorno a te) · Salvati (gli eventi a cui hai messo il cuore, in vista calendario).
- **Account**: solo mail + password + verifica mail. Login una volta sola, sessione che non scade. Profilo anonimo. L'app si usa anche senza account (anteprima). Billing premium in futuro, predisposto ma spento.

## Decisioni tecniche

| Pezzo | Scelta | Costo |
|---|---|---|
| App | React Router v7 su Cloudflare Workers, PWA installabile | 0 |
| Dati | D1 (eventi in cache, utenti, salvati) | 0 |
| Login | Better Auth, email+password, verifica mail, sessione 1 anno rinnovata a ogni uso | 0 |
| Mail | Resend (in locale le mail vanno nel terminale) | 0 |
| Luoghi | Photon (OpenStreetMap) per cercare il luogo, geolocalizzazione del browser | 0 |
| Distanza/tempo | Stima da distanza reale (a piedi / in auto); percorsi veri con OpenRouteService in un secondo momento | 0 |
| Mappa | MapLibre + OpenFreeMap (nessuna chiave) | 0 |
| **Eventi** | Ticketmaster + scraper dedicati (ADR 0005) | 0 |

### Da dove arrivano gli eventi

All'inizio **solo eventi rilevanti**: meglio pochi e buoni che tanti e irrilevanti.

1. **API ufficiali** (prima scelta sempre): Ticketmaster Discovery API, gratuita, copre qualsiasi zona. Altre API ufficiali (enti del turismo, open data regionali) quando le troviamo.
2. **Scraper dedicati** per le fonti senza API (sagre, fiere di paese, San Martino a Mendrisio…): un repository e un'immagine Docker per fonte, eseguiti come CronJob su Kubernetes, inviano gli eventi all'endpoint di import dell'app. Estratto breve della descrizione + link alla fonte.
3. **Ricerca AI sul web**: fase successiva, come fonte aggiuntiva.
4. **Organizzatori** che inseriscono i propri eventi: la via per guadagnare (inserimenti in evidenza). Fase successiva.
5. **Dati di esempio**: solo in locale, sempre etichettati, mai in produzione.

### Grafica sostituibile

La grafica potrebbe essere ridisegnata da un modello dedicato alle immagini. Per questo colori, font, raggi e icone stanno in un solo file di token di design e i componenti non contengono valori visivi scritti a mano: cambiare identità = cambiare i token e gli asset, non i componenti.

## Fasi

- [x] **1. Fondamenta** — monorepo pnpm, app React Router + Cloudflare, D1 locale, token di design provvisori.
- [x] **2. Direzione visiva** — scelta "Segnaletica" (marrone dei cartelli turistici, carattere Overpass). Token in `app/styles/tokens.css`.
- [x] **3. Ricerca e card** — barra luogo + geolocalizzazione, lista card, limite 10 senza account, card espansa.
- [ ] **4. Fonti eventi** — Ticketmaster, contratto evento versionato, endpoint di import, cluster Kubernetes locale e primo scraper.
- [ ] **5. Account** — registrazione guidata, verifica mail, sessione lunga, Salvati.
- [ ] **6. Mappa** — pagina mappa con gli eventi intorno.
- [ ] **7. Salvati in calendario** — vista calendario degli eventi salvati.
- [ ] **8. Qualità** — test Playwright, screenshot mobile/desktop chiaro/scuro, Lighthouse ≥ 90, controllo testi.
- [ ] **9. Pubblicazione** — richiede la Fase 0 della Fabbrica (Cloudflare, Resend, dominio). PWA installabile.
- [ ] **10. App negli store** — Expo, quando la web app ha utenti.

## Registro

- 2026-11-25 — Leo cambia priorità: primo Prodotto = What's around me?. Cartella `apps/whats-around-me` (il "?" non è ammesso nei nomi di cartella su Windows; il nome completo resta nell'app). Strategia scritta.
- 2026-11-25 — Fondamenta fatte: monorepo pnpm (`pnpm-workspace.yaml`), app React Router 7 + Cloudflare in `apps/whats-around-me`, modello evento (`app/lib/events/types.ts`), distanze e ricerca luoghi con Photon (`app/lib/geo.ts`), fornitore Ticketmaster (`app/lib/events/ticketmaster.ts`, si attiva con la chiave). Pubblicate 3 direzioni visive (`docs/design-proposals/visual-directions-v1.html`).
- 2026-11-25 — Revisione di Leo. Nomi chiari in inglese per file e codice (documenti in italiano): `ROADMAP.md`, `docs/plan.md`, `scripts/setup-services.sh`, ADR rinominate, provider in `app/lib/events/providers/`. `.gitignore` esclude gli strumenti dell'agent (`.agents/`, `.claude/`) e i segreti locali (`.dev.vars`). Nuove ADR: 0005 scraper su Kubernetes, 0006 tre ambienti (local/development/production). Fonti: Ticketmaster + scraper, ricerca AI rimandata. Direzioni visive v1 respinte (A chiara ma fredda, B confusa, C inutile perché il tema scuro c'è per tutte): pubblicato il secondo giro, tutto derivato dalla A (`docs/design-proposals/visual-directions-v2.html`).
- 2026-11-25 — Risposte di Leo: documenti per umani raggiunti dai README (radice e app); VPS per Kubernetes solo al momento della produzione; linguaggio degli scraper scelto per fonte (TypeScript o Python), quindi contratto evento come schema JSON; zona di prova **Cesena**. Trovata e verificata l'API open data di Emilia-Romagna Turismo (senza chiave, CC-BY): 14 eventi attivi in provincia FC. Catalogo in `docs/event-sources.md`.
- 2026-11-28 — Leo sceglie la direzione **Segnaletica**. Fasi 2 e 3 fatte: token di design (`app/styles/tokens.css`, chiaro e scuro), testi IT/EN (`app/i18n/messages.ts`), fonte Emilia-Romagna Turismo (`app/lib/events/providers/emilia-romagna-tourism.ts`, cache 6 ore), ricerca eventi (`app/lib/events/search.ts`), pagine Eventi / Mappa / Salvati con barra in basso, barra "Dove sei?" + posizione del telefono, card espandibili (distanza e tempo, date, orari, con chi, edizione, Indicazioni, Salva, link alla pagina dell'evento, attribuzione CC BY), limite di 10 eventi senza account applicato lato server. Provato in locale su Cesena: 29 eventi entro 40 km, 10 mostrati. Da migliorare: le mostre lunghe già in corso finiscono in cima alla lista; "Salva" e "Crea un account" portano per ora a una pagina segnaposto (fase 5).
- 2026-11-28 — Revisione di Leo sul codice e sull'interfaccia.
  - **Animazioni**: la home parte con la barra "Dove sei?" al centro; all'invio la barra sale in alto (View Transitions) e le card entrano una dopo l'altra; le card si aprono gradualmente. Tutto in `app/styles/animations.css`, disattivato con "riduci movimento".
  - **Codice riscritto in classi piccole** (SOLID, Strategy, Decorator, dependency injection): `app/domain/` (modello), `app/server/` (caso d'uso, servizio di ricerca, una cartella per fonte con client/mapper/provider, geocoder, HTTP con cache), `app/server/container.ts` unico punto di assemblaggio. Card divisa in componenti.
  - **Pulizia**: rimossa `.agents/` (skill del template, non nostra), documenti spostati in `docs/` (roadmap, fonti, proposte grafiche, glossario della fabbrica), tsconfig commentati e senza opzioni obsolete, `package.json` senza residui del template, opzioni della prossima versione di React Router attivate (niente più avvisi all'avvio), impostazioni VS Code per Tailwind.
  - **Documentazione**: README con i comandi esatti per l'avvio in locale, `docs/architecture.md` (React Router, Worker, configurazioni, strati del codice), `scripts/README.md`.
- 2026-11-28 — Nomi delle cartelle decisi da Leo: `app/models` (modelli dei dati), `app/services` (logica e integrazioni), `app/pages` (pagine), `server/worker.ts` (server Cloudflare, prima `workers/app.ts`). Tolti i file di rumore: `.dev.vars.example`, `.gitignore` dell'app (ne resta uno solo alla radice), `.vscode/extensions.json`. `worker-configuration.d.ts` ora è generato da `pnpm install` e ignorato da git. Repository git creato alla radice del monorepo.
- 2026-11-28 — Pagina 404 (`app/pages/not-found.tsx`): gli indirizzi sconosciuti (sonde di Chrome DevTools, service worker di altri progetti rimasti sulla stessa porta) ricevono 404 invece di riempire il terminale di errori. Regola sui rate limit aggiunta in `docs/event-sources.md`.
- 2026-11-28 — Feedback di Leo sull'interfaccia.
  - Tolto il titolo "Dove sei?" dalla home: resta solo la barra.
  - **Inglese come lingua predefinita**, selettore EN/IT in alto a destra (cookie `locale`, rotta `/language`, redirect solo verso pagine del sito).
  - Niente più contorno blu nella barra: quando è attiva cambia solo il colore del bordo.
  - "Posizione" sostituisce il testo della barra con il luogo trovato, in forma breve ("Massagno, Ticino").
  - **Geocoding robusto**: Photon ha smesso di rispondere (ricerche da 21 s). Ora: timeout 6 s, Nominatim come riserva, circuit breaker di 5 minuti, cache dei luoghi 30 giorni, messaggio chiaro se nessun servizio risponde. Ricerca tornata a circa 100 ms. Attribuzione OpenStreetMap sotto la lista.
  - `docs/event-sources.md`: come funziona la ricerca, tabella della copertura attuale per zona, rate limit dei geocoder.
- 2026-11-29 — Crediti spostati in un pannello "Sources" in fondo alla pagina (si apre dal basso, animato); l'elenco delle fonti è in `app/models/data-source.ts`. Cache in memoria del server davanti alla cache Cloudflare (che sul dominio gratuito `*.workers.dev` non funziona). Pubblicazione con Cloudflare Workers Builds collegato al repository (push su `main` = pubblicazione, cartella `apps/whats-around-me`); GitHub Actions fa solo i controlli su `dev` e `main`, quindi nessun token Cloudflare salvato su GitHub. Documentati in `docs/architecture.md` la provenienza dei dati e i limiti del piano gratuito. Redis/database rimandati alla fase 4 (importatori schedulati), come deciso con Leo.
- 2026-11-29 — **Prima pubblicazione** riuscita con Cloudflare Workers Builds: https://whats-around-me.marzolileo.workers.dev
