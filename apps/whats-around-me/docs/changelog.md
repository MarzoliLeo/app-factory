# Changelog

Cosa è cambiato, sessione per sessione, dalla più vecchia alla più recente.
I percorsi citati nelle voci vecchie possono non esistere più: le cartelle sono state rinominate nel tempo
(lo stato attuale è descritto in [architecture.md](architecture.md)).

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
- 2026-11-30 — Nuova strategia per regioni (prima Emilia-Romagna, poi Ticino) e nuova lista delle fasi. Lavoro su branch `dev`.
  **Fase 5, account, fatta in locale**: database D1 (Drizzle, migrazione `0000_create_accounts`), Better Auth con email e password,
  verifica dell'email (in locale nella casella `/dev/mailbox`), sessione di un anno, pagine `/sign-up` `/sign-in` `/account`,
  con l'account si vedono tutti gli eventi, icona account in alto. Sicurezza: hash scrypt, limiti ai tentativi, risposte che non
  rivelano le email registrate, CSRF, redirect sicuri. Test Playwright (4 scenari) superati. ADR 0007.
  Per pubblicarla mancano: database D1 online, segreto `BETTER_AUTH_SECRET`, dominio + Resend per le email, piano Workers Paid.
- 2026-11-30 — Revisione di Leo sugli account: niente commenti in `wrangler.json` (JSON non li ammette); invio email vero e gratuito via SMTP (Gmail con password per le app, `app/services/mail/smtp-mailer.ts`), "Continua con Google / Microsoft" (si attivano con le chiavi), nuove pagine di accesso e registrazione (scheda con intestazione a cartello, schede Accedi/Crea account, vantaggi dell'account, campi con icone, animazioni), logo che riporta alla home. Guida `docs/accounts-setup.md` (dati salvati, Gmail, Google, Microsoft). Elenco di cosa si sblocca pagando. Test Playwright 4/4.
- 2026-11-30 — Seconda revisione di Leo. Database pulito: tolti gli utenti di prova; i test ora usano un database loro (`.wrangler/e2e`) e la cartella `tests/e2e/`, separata dall'app; pulizia automatica notturna di sessioni, codici, contatori e registrazioni mai confermate; profili anonimi anche con Google/Microsoft. Barra di ricerca: pulsante freccia per avviare la ricerca, X per cancellare nei colori della palette (nascosta quella blu del browser). `docs/accounts-setup.md` spiega a cosa servono le chiavi e perché gli account non sono ancora online.
- 2026-12-01 — Leo ha creato il database D1 online (migrazione applicata) e caricato `BETTER_AUTH_SECRET`; `wrangler.json` punta al database vero, lo sviluppo locale resta su un database separato. Configurazione degli account esterni (Gmail, Google, Microsoft) **in pausa**. Nuovo `docs/todo.md`: cose da fare, in pausa e tutte le configurazioni sulle piattaforme.
- 2026-12-03 — L'API dell'Emilia-Romagna Turismo rispondeva 404: il vecchio indirizzo rimanda al nuovo portale visitemiliaromagna.it. Passati all'indirizzo di transizione indicato nella specifica ufficiale (`stage.emiliaromagnaturismo.it/opendata/v1`), stessi dati e stesso limite di 120 richieste al minuto.
- 2026-12-09 — Account esterni configurati (Gmail SMTP, Google, Microsoft) e i loro segreti caricati su Cloudflare.
  **Ricerca per data**: icona calendario nella barra, pannello con Oggi / Questo weekend / Prossimi 7 giorni o due date,
  chip con le date scelte sotto la barra; il server accetta solo date valide e non passate (massimo un anno).
  **Caricamento**: durante la ricerca compaiono un messaggio, card segnaposto e una rotellina nel pulsante.
  Componenti riordinati per argomento (`events/`, `search/`, `layout/`, `auth/`, `forms/`); unit test con Vitest
  (`tests/unit`, 12) oltre ai test end-to-end (`tests/e2e`, 6). Documentazione riorganizzata: questo changelog separato
  dalla roadmap.
- 2026-12-09 — Workers Builds collegato al Worker giusto (`whats-around-me`) con il comando di build: il push su `main` ora pubblica da solo (77 secondi). Account, date e caricamento online.
- 2026-12-11 — **Filtro per date sistemato** (segnalato da Leo il 2026-12-09: con 9–13 dicembre "mancavano" gli eventi del 13).
  Causa, verificata sui dati veri intorno a Cesena: gli eventi c'erano, ma ogni evento di più giorni mostrava solo il
  primo giorno utile (il 9), quindi quelli del 13 sembravano assenti. In più un evento spariva davvero: la fonte
  scrive alcuni eventi continui come lista di due soli giorni (inizio e fine).
  - **Eventi per giorno**, dentro un filtro: le date nel titolo ("Near Cesena · Dec 11 – 24 ⌄") sono un pulsante.
    Toccandolo si apre un pannello a calendario (lunedì per primo) con, sotto ogni giorno, il numero di eventi in
    corso quel giorno, in una piccola pillola. Si vede subito quando ce ne sono di più. Toccando un giorno il pannello si chiude e la lista
    mostra solo i suoi eventi, ordinati per distanza, con quel giorno sul cartello; il titolo diventa "Sun Dec 13".
    "Tutti i giorni" nel pannello torna alla lista completa. I giorni senza eventi sono attenuati.
    Due versioni scartate da Leo: una fila di pillole scorrevole (scorrimento orizzontale = cattivo design) e una
    griglia di giorni sempre visibile sopra la lista (appesantisce la pagina).
  - **Tolto il chip delle date** sotto la barra: le date si cambiano o tolgono dal calendario della barra
    ("Qualsiasi data"), che resta evidenziato quando ci sono date scelte.
  - Regole delle date in un modulo puro e testato (`app/models/event-schedule.ts`); `ErtEventMapper.scheduledDays`
    legge come continuo un evento con soli inizio e fine distanti più di 14 giorni.
  - Le liste di giorni mandate al browser sono tagliate alle date cercate (una mostra ne elencava 2301).
  - Test: 21 unit test, 7 end-to-end.
- 2026-12-11 — **Eventi salvati e promemoria** (fase 6 e prima parte della 10).
  - **Salva** sulle card: diventa "Salvato" col cuore pieno, senza ricaricare la ricerca. Si salva il giorno mostrato
    sul cartello (quello scelto nel filtro per giorno, o il prossimo in cui l'evento c'è). Chi non ha un account va
    all'accesso con il messaggio "Accedi per salvare gli eventi" e poi torna dov'era.
  - **Pagina Salvati**: ricerca per nome o luogo (anche senza accenti); in cima gli eventi in programma per data,
    in fondo "Passati (n)" richiuso. Card con Indicazioni, Togli dai salvati e **Aggiungi al mio calendario**:
    tre righe con icona, titolo e una frase su cosa succede (Calendario dell'iPhone, o "del telefono" sugli altri;
    Outlook; Promemoria via email con interruttore e il giorno in cui arriva).
    Prima versione con il pannello Filtri (In programma/Passati e categoria) e le diciture tecniche "file .ics":
    scartata da Leo (la categoria è lavoro di classificazione inutile ora; niente dettagli tecnici agli utenti).
  - **Salvati e Mappa riservati**: senza accesso la pagina spiega che serve un account; il controllo è sul server
    (loader, azioni e file del calendario rispondono 401 o rimandano all'accesso senza sessione).
  - Database: tabelle `saved_event` e `reminder` (migrazione `0001_saved_events`), chiavi utente + evento,
    indice sul giorno d'invio. Cron spostato alle 06:00 UTC: pulizia e promemoria (al massimo 40 email per volta).
  - Test: 32 unit test (calendario, controllo dei dati, invio promemoria), 10 end-to-end (accesso negato senza
    account, salva → cerca → calendario → avviso → togli).
- 2026-12-11 — Leo segnala due problemi online: cercando Cesena dall'11 al 25 vede solo eventi dell'11, e a un collega
  la ricerca fallisce del tutto. Cause trovate:
  - **solo l'11**: decine di eventi natalizi già in corso risultano "in corso oggi" e riempivano la lista con la data
    di oggi. Ora prima gli eventi con una data nel periodo, poi "Già in corso in questi giorni" con "fino al …";
  - **ricerca che fallisce**: non riprodotta, ma i log online mostrano che una ricerca costava 15–29 ms di CPU contro
    i 10 ms del piano gratuito, quindi rischiava l'errore 1102 di Cloudflare, soprattutto su un server appena avviato. Il costo
    veniva dai formattatori di date creati a ogni card: ora riusati. La sessione si legge una volta per richiesta.
  - **Log degli errori** nei log di Cloudflare (la tabella nel database è stata scartata da Leo): errori del server,
    ricerche andate a metà ed errori nel browser dei visitatori (`POST /log`); pagina d'errore con codice, "Riprova"
    e "Torna alla ricerca"; comando `pnpm logs:live`. Il codice dell'app ora si carica all'avvio del server e non
    dentro la prima richiesta. Dettagli in architecture.md, "Errori e log".
  - Dopo il rilascio, il log ha mostrato subito un errore nuovo: la ricerca di Bologna andava in errore 500 ("Invalid
    time value"). La Regione scrive alcune date come `2026/10/01`: ora tutte le date della fonte vengono portate a
    `2026-10-01` appena arrivano (`ert-dates.ts`), prima di confrontarle o mostrarle.
  - **Causa vera del problema del collega**, vista nei log mentre provava dall'iPhone: la fonte della Regione ci
    metteva più di 6 secondi a rispondere e il server rinunciava, quindi lista vuota e "alcune fonti non rispondono".
    A Leo funzionava perché il suo server aveva già il feed in memoria. Ora una sola richiesta per tutto il feed
    (prima due in fila) e fino a 20 secondi di attesa per questa fonte. Le pagine HTML hanno `Cache-Control: no-cache`:
    l'iPhone aveva tenuto una pagina vecchia che chiedeva file JavaScript non più esistenti (404).
- 2026-12-11 — Richieste di Leo sull'interfaccia.
  - **"i" accanto a "Già in corso in questi giorni"**: toccandola si apre una breve spiegazione, si chiude toccando
    altrove (`components/info-tip.tsx`).
  - **La ricerca resta quando si cambia scheda**: la scheda Eventi riporta all'ultima ricerca, e la lista torna subito
    perché il browser tiene le ricerche già caricate per 10 minuti (dettagli in architecture.md, "Il percorso di una ricerca").
  - **Cuore sulla card chiusa**, in alto a destra: si salva senza aprire la card. Il pulsante "Salva" grande dentro la
    card è stato tolto (due pulsanti per la stessa cosa); "Indicazioni" occupa tutta la riga.
- 2026-12-11 — **Foto degli eventi** sulle card: la copertina della fonte, piccola nella card chiusa e grande nella card
  aperta con autore e licenza (le licenze Creative Commons della Regione lo chiedono). Animate: la cornice luccica mentre
  scarica, la foto entra a fuoco, nella card aperta si avvicina piano. Senza foto: icona segnaposto.
  `pnpm dev` usa sempre la porta 5173 e si ferma con un errore se è occupata, invece di aprire un secondo server sulla 5174.
- 2026-12-11 — Altre richieste di Leo.
  - **Testi degli eventi in inglese**: la Regione pubblica già le traduzioni (circa 9 eventi su 10); chi usa l'app in
    inglese vede titolo, descrizione e pagina dell'evento in inglese. Gli eventi senza traduzione restano in italiano.
  - **Foto anche nei Salvati**; gli eventi salvati prima di oggi mostrano l'icona segnaposto finché non si salvano di nuovo.
  - **Icone dei calendari**: un foglio di calendario con il giorno salvato per il calendario del telefono, il logo di
    Outlook Calendar per Outlook.
  - **Link "Pagina dell'evento"** spostato sotto titolo e descrizione, sopra la foto.
  - Corretto: alcune foto scaricate restavano invisibili (il segnale "caricata" arrivava prima che la pagina fosse pronta).
- 2026-12-12 — "Aggiungi al mio calendario" diventa **"Ricordamelo"** (con una campanella): comprende anche il
  promemoria via email. Scritta l'analisi della proposta di Leo sugli importatori (un'immagine Docker per fonte,
  esecuzione giornaliera, database, cache, allarmi) con la roadmap della fase 9: [event-import.md](event-import.md).
- 2026-12-12 — Leo compra **`app-factory.ch`** (Swizzonic, gratis il primo anno). L'app andrà su
  `https://whatsaroundme.app-factory.ch` (la radice resta per la Fabbrica): pronti `routes` in `wrangler.json`, nuovo
  `SITE_URL` e il rimando permanente dal vecchio indirizzo `*.workers.dev` (`server/canonical-address.ts`). Si pubblica
  quando la zona è attiva su Cloudflare. Decisioni di Leo sugli importatori (repository separato, Kubernetes su VPS
  Hetzner, Redis) registrate in event-import.md e nell'ADR 0005; lavoro in pausa.
- 2026-12-12 — **Online su https://whatsaroundme.app-factory.ch** (zona Cloudflare attiva, Always Use HTTPS). Il vecchio
  indirizzo rimanda al nuovo con 301. Durante la pubblicazione il nuovo dominio ha impiegato ~4 minuti a rispondere
  (DNS e certificato) mentre il vecchio già rimandava lì: la prossima volta, collegare il dominio prima di attivare il
  rimando. Log: nessun errore; CPU delle ricerche ancora 13–38 ms (in todo).

