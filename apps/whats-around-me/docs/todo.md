# Cose da fare

Il punto da cui ripartire: solo cose **ancora da fare** e le configurazioni fuori dal codice. Quando una voce è fatta
si cancella da qui e si scrive nel [changelog](changelog.md). Le fasi sono nella [roadmap](roadmap.md).

## Prossima sessione

- **Ordine deciso da Leo (2026-12-28)**: 1 immagini, 2 pagine per Google e piani (costruiti il 2026-12-29), 3 prove, 4 più fonti, tedesco e francese, 5 email alle fonti.
- [ ] **Immagini fedeli all'evento: priorità assoluta** ([event-images.md](event-images.md)). Immagini di carta online dal 2026-12-30; altre se si ripetono troppo (meno: cinema, famiglie, mostre). Mancano: foto dei Comuni OpenCity con licenza aperta; più foto per evento dalle fonti: le fonti ne danno una sola, tranne circa 180 eventi di Eventfrog con foto diverse tra una data e l'altra (serve il contratto `1.2.0` su npm, poi gli importatori).
- [ ] **Recensioni, nuova grafica**: posizione nella scheda e finestra per scriverle con stelle d'oro. Proposte da approvare da Leo prima di pubblicare.
- [ ] **Modulo "Pubblica un evento"**: Leo ha scelto la proposta B, una domanda alla volta (2026-12-30). Si costruisce dopo le recensioni.
- [ ] **Prove di Leo** ancora da finire (online dal 2026-12-29, pagamenti in prova): disdetta, codice promozionale, limiti del piano Free, pagine per Google, telefono.
- [ ] **Tester**: finite le prove, Leo dà app e codice promozionale a chi vuole e raccoglie i pareri.
- [ ] **Logo** (la W con due persone, scelto da Leo il 2026-12-30): controllare che non esistano marchi simili prima di usarlo a pagamento.
- [ ] **Avvocato e fiduciario**: Leo porta loro il foglio di domande; poi si correggono i testi ([legal.md](legal.md)).
- [ ] **Pagamenti**: online collegati alla Sandbox, soldi finti; poi l'elenco "Prima dei soldi veri" di [payments.md](payments.md). Analisi su R2 (`strategy/monetisation/`,
  vedi [where-data-is.md](where-data-is.md)).
- [ ] **Permessi delle fonti**: strategia con Gmail e attività programmata su R2 (`strategy/source-contacts/`). Casella dell'app collegata; 6 bozze in Gmail dal 2026-12-28: prima di inviarle controllare i link, che risultano avvolti in `google.com/url`; poi le rilegge e le invia Leo (Varese: modulo sul loro sito).
- [ ] **Ultimo passo, insieme alle email alle fonti**: email a Eventfrog per la conferma scritta sull'app a pagamento (bozza da preparare, la invia Leo).
- [ ] **Zone ancora vuote**: Milano città (il sito rifiuta i programmi), Svizzera francese; Piemonte e Liguria restano deboli
  senza i permessi dei siti turistici ([sources/README.md](sources/README.md#resto-del-nord-italia)). Il primo a cui scrivere è Piemonte Italia.
- [ ] **Altri prodotti di siti comunali** (ePublic, Drupal, MyCity): circa 60 Comuni con eventi, manca il lettore.
- [ ] **Lavori manuali sui dati** (pagine da salvare a mano, note legali da rileggere, doppioni dubbi): stanno nella
  tabella `manual_task`, con motivo, passi e scadenza. Si leggono con `pnpm manual-tasks`; un giorno li farà un agente.
- [ ] **Grafica del modulo "Pubblica un evento"** (Leo, 2026-12-22): tre proposte con la skill `proposte-design`, sceglie
  Leo. Le modifiche ai campi sono già online.
- [ ] **Bologna Agenda Cultura**: importatore pronto nello `git stash` di `whats-around-me-data`, fermo finché il Comune
  non dà il permesso.
- [ ] **Storico delle revisioni** (da proporre a Leo): una tabella con chi ha deciso, che cosa e quando, per ogni evento;
  servirà a un agente revisore. Oggi c'è solo lo stato attuale in `event_submission`.
- [ ] **App sul telefono** (Leo, 2026-12-27; dopo la monetizzazione): analisi e passi nella fase 14 della [roadmap](roadmap.md).
- [ ] **App a prova di bomba** (Leo, 2026-12-28): intestazioni di sicurezza, avviso se il sito è giù, prova di ripristino di D1, librerie segnalate da `pnpm audit`, prova di carico.
- [ ] **Google**: `sitemap.xml` inviata il 2026-12-30, Search Console diceva "Impossibile recuperare": ricontrollare. Poi tedesco e francese (piano su R2 `strategy/visibility/`).
- [ ] **Fonti che non rispondono**: 9 Comuni della Valle d'Aosta (errore 522) e Arquata Scrivia (403) falliscono a ogni importazione. Regola di Leo: o danno eventi o passano ai siti da contattare.
- [ ] **Promozioni di lancio** (idee di Leo, da definire): premio ai primi 50 organizzatori, codice gratuito per i Comuni. Oggi il codice è uno solo.
- [ ] **Volantini con QR code** (Leo, 2026-12-27; dopo l'app installabile): il QR apre il sito, non uno store.
- [ ] **Comuni d'Italia e Svizzera in D1** al posto dei geocoder esterni per i nomi di paese.
- [ ] **Siti da contattare**: tabella D1 `source_contact` (`pnpm contacts`, [sources/README.md](sources/README.md#️-siti-da-contattare)).
  Mancano quasi tutti gli indirizzi email. Quando resteranno solo loro si fa il sistema di invio; ferme finché Leo non dà la conferma.
- [ ] **Nomi di Leo anche nel codice**: le classi degli importatori usano ancora i nomi vecchi (es. `PlaceLocatorJob`
  per il **Find event place locator**); allinearle alla tabella dei nomi nel README degli importatori.


## Idee da valutare (non decise)

- [ ] **Assistente AI che consiglia gli eventi** (Leo, 2026-12-22; passo successivo, non adesso): fa un paio di domande per
  capire gusti e requisiti della persona, poi propone gli eventi più adatti tra tutti quelli della zona. Da decidere: quali
  domande, costo per ricerca, se serve un account, quali dati sui gusti si conservano (privacy), se fa parte di un'offerta a pagamento.
- [ ] **Programma della giornata** (idea del fratello di Leo, 2026-12-15; Leo, 2026-12-21: sarà una funzione di Salvati, fase 16 della roadmap): una *timeline* minimale con gli eventi salvati,
  per organizzarsi e invogliare a salvare. Per ogni evento si sceglie da che ora a che ora ci si va e quando ricevere
  il promemoria. Esempio: evento A 9:00–12:00, evento B 14:00–18:00, ognuno con il suo avviso.
  Da decidere: pagina nuova o vista dentro Salvati; avviso via email o notifica sul telefono (fase 10 della
  [roadmap](roadmap.md)); cosa fare se due eventi si sovrappongono. Oggi un evento salvato ha solo il giorno, senza
  orari.

## Deciso, senza fretta

- [ ] **Pagina "le mie recensioni"** nel profilo di ogni persona (idea di Leo, 2026-12-18); oggi si ritrovano dall'evento o da Salvati.
- [ ] **Eventi per adulti, cosa resta** (la funzione c'è, vedi [architecture.md](architecture.md#eventi-per-adulti)):
  - chiedere al legale se basta l'età dichiarata dalla persona;
  - le fonti non dicono se un evento è per adulti: oggi lo segnano solo chi pubblica e il revisore;
  - una data di nascita sbagliata si corregge solo a mano, nella tabella `user`.
- [ ] **Tabella `area_coverage`**: il suo grafico è stato tolto; decidere se smettere di salvarla (Leo).
- [ ] **Pubblicare un evento, i passi dopo** (la pagina c'è, vedi [architecture.md](architecture.md#eventi-pubblicati-dalle-persone); decisioni di Leo, 2026-12-21):
  - **locandine in PDF** lette da un'AI (OCR) che compila da sola i campi del modulo: un extra, quando servirà;
  - tipo di evento **"Serata"**, da definire meglio: per ora vanno bene i tipi che ci sono;
  - **per il legale**: la dichiarazione sui diritti nel modulo aiuta, ma da sola non toglie ogni responsabilità a chi gestisce il sito. Un evento oggi si segnala via email.
    Da chiedere anche: Eventfrog vieta di usare i dati non più nella sua API, ma un evento salvato resta nei Salvati dell'utente;
    e le sue condizioni parlano di "sito web", quindi per l'app negli store va chiesta conferma.
    Da chiedere al legale (l'app è gestita dalla Svizzera e offerta in Italia): rappresentante nell'UE per GDPR art. 27 e
    DSA art. 13, legge svizzera sui dati, regola del "per adulti" (codice penale svizzero art. 197, AGCOM 96/25/CONS).

## Prove di Leo (quando vuole)

- [ ] Dal telefono: Salvati, "Ricordamelo" (calendario dell'iPhone, Outlook, email all'ora scelta) ed eventi
  per giorno (con 3–5 giorni scelti, toccare le date nel titolo).
- [ ] Accesso online con **Microsoft** (Google provato da Leo il 2026-12-14: funziona).

## Da tenere d'occhio

- [ ] Leo: tenere i segreti di Google e Stripe solo nel password manager.

## Configurazioni sulle piattaforme

Tutto ciò che è impostato **fuori dal codice**. Se manca qui, online qualcosa si rompe: ogni nuova configurazione va aggiunta.

| Dove | Cosa | Valore / stato |
|---|---|---|
| GitHub | Repository | `MarzoliLeo/app-factory`, pubblico, accesso SSH |
| GitHub | Branch | `main` = online, `dev` = lavoro |
| GitHub | Actions | controlli su `dev` e `main` (`.github/workflows/whats-around-me.yml`), nessun segreto |
| Cloudflare | Worker | `whats-around-me` (nome uguale a `name` in `wrangler.json`), su `https://whatsaroundme.app-factory.ch` (dominio personalizzato, `routes` in `wrangler.json`); il vecchio `https://whats-around-me.marzolileo.workers.dev` resta acceso e rimanda al nuovo (`server/canonical-address.ts`) |
| Cloudflare | Workers Builds | collegato al Worker `whats-around-me` (il vecchio Worker `app-factory` è stato eliminato il 2026-12-09); repo `app-factory`, branch di produzione `main`, root `apps/whats-around-me`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`, build degli altri branch disattivate |
| Cloudflare | Database D1 | `whats-around-me`, id `cbe7b3d8-5c9e-4450-af64-60eeeeef2e78`, regione EEUR, migrazioni applicate: `0000_create_accounts` (2026-11-30), `0001_saved_events` (2026-12-11), `0002_events_and_imports` (2026-12-13), `0003_reminder_moment_columns` e `0004_reminder_drop_send_on` (2026-12-14), `0005_event_duplicates` `0006_duplicate_index_only_hidden`, `0007_manual_tasks` e `0008_first_manual_tasks` (2026-12-18), `0009_fairs_archive_steps`, `0010_event_admission` `0011_event_submissions` e `0012_eventfrog_key_task` (2026-12-21), da `0013_event_illustration` a `0021_adults_only` (2026-12-22), `0022_northern_sources` (2026-12-22), `0023_town_websites` (2026-12-23) |
| Cloudflare | R2 | attivato da Leo il 2026-12-21; bucket privato `whats-around-me-sources` (Europa occidentale), binding `SOURCES` del Worker `whats-around-me-importers`: file delle fonti salvati a mano (oggi le fiere della Regione, vedi README di `whats-around-me-data`) e immagini illustrative ([event-images.md](event-images.md)); binding `EVENT_IMAGES` del Worker `whats-around-me` per leggerle |
| Cloudflare | R2, locandine | bucket privato `whats-around-me-event-pictures`, binding `EVENT_PICTURES` del Worker `whats-around-me`: immagini degli eventi pubblicati dalle persone e foto copiate dalle fonti (stesso binding nel Worker `whats-around-me-importers`). Creato il 2026-12-21, Europa occidentale |
| OpenStreetMap | Nominatim | nessun account; dal 2026-12-21 il Worker degli importatori cerca i luoghi scritti senza mappa, alle 05:00 UTC, una richiesta ogni 1,1 s, al massimo 300 al giorno (vedi `docs/sources.md` degli importatori) |
| Cloudflare | KV | `whats-around-me-event-pages`, id `7fad1275becc407cac59c4fd546c6539`: pagine dei Comuni già lette dagli importatori (Worker `whats-around-me-importers`) |
| Cloudflare | Segreti del Worker | `BETTER_AUTH_SECRET`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` (tutti caricati il 2026-12-09); `REVIEWER_EMAILS`: account che approvano gli eventi (solo l'account dell'app dal 2026-12-22); dal 2026-12-29 `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (Sandbox) e `PROMO_CODE_HASH` ([payments.md](payments.md)) |
| Cloudflare | Cron Trigger | `0 * * * *` (ogni ora) promemoria via email all'ora scelta da ognuno; alle 06:00 UTC pulizia del database e copertura del giorno; in `wrangler.json`, online dal 2026-12-14 |
| Cloudflare | Workers Logs | attivi (`observability` in `wrangler.json`): dashboard → Workers → whats-around-me → Observability, 3 giorni. Il login di Wrangler **non** può leggerli da terminale (manca il permesso "observability"): da terminale si usa `pnpm logs:live` (solo in tempo reale) |
| Cloudflare | Variabile `SITE_URL` | `https://whatsaroundme.app-factory.ch`, in `wrangler.json` (`vars`): indirizzo del sito nei link delle email e destinazione del rimando dal vecchio indirizzo |
| Swizzonic | Dominio `app-factory.ch` | registrato da Leo il 2026-12-12 (cliente LM2194-CH), offerta gratis 1 anno, **scade il 12/12/2027** con rinnovo automatico a prezzo pieno: prima della scadenza decidere se rinnovare o trasferire (codice di trasferimento). Nameserver da puntare su Cloudflare. Hosting, caselle email e WordPress dell'offerta: non usati |
| Cloudflare | Zona DNS `app-factory.ch` | piano gratuito, **attiva dal 2026-12-12**; nameserver `igor.ns.cloudflare.com` e `jen.ns.cloudflare.com` (impostati su Swizzonic). **DNSSEC attivo** (configurato da Leo, confermato il 2026-12-13). Record di `whatsaroundme` creato dalla pubblicazione (dominio personalizzato del Worker): non aggiungere record a mano. SSL/TLS → **Always Use HTTPS** attivo |
| Google | Account Gmail dell'app | `whatsaroundme.app@gmail.com`, verifica in due passaggi attiva, password per le app `whats-around-me` (usata per l'SMTP) |
| Google Cloud | Client OAuth | tipo "applicazione web"; indirizzi di ritorno `http://localhost:5173/api/auth/callback/google` e `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google`; `https://whatsaroundme.app-factory.ch/api/auth/callback/google` (aggiunto da Leo il 2026-12-14, verificato) |
| Microsoft | Account dell'app | account Microsoft dedicato a What's around me?, verifica in due passaggi attiva |
| Microsoft Azure / Entra | Tenant e app | Azure gratuito (nessun pagamento a consumo); app `whats-around-me`, account supportati: qualsiasi tenant Entra ID + account Microsoft personali; indirizzi di ritorno `localhost:5173` e `whats-around-me.marzolileo.workers.dev` (`/api/auth/callback/microsoft`) e `whatsaroundme.app-factory.ch` (aggiunto il 2026-12-12); **segreto client in scadenza l'8 dicembre 2028** (rinnovo: Certificati e segreti → nuovo segreto → aggiornare `MICROSOFT_CLIENT_SECRET` in `.dev.vars` e su Cloudflare) |
| Cloudflare | Piano | **Workers Paid** ($5/mese) attivo dal 2026-12-13 |
| GitHub | Repository dati | `MarzoliLeo/whats-around-me-data` (cartella `C:/Users/Admin/dev/whats-around-me-data`); Actions: typecheck e test a ogni push |
| npm | Pacchetto del contratto | `whats-around-me-event-contract`, pubblico, account npm `app-factory` (email dell'app, verifica in due passaggi); 1.0.0 pubblicata il 2026-12-13 |
| Cloudflare | Worker degli importatori | `whats-around-me-importers`, senza indirizzo web, pubblicato da Workers Builds (sotto); Cron `0 3 * * *` (import) e `0 5 * * *` (controllo fonti ferme); service binding `APP` → `whats-around-me` entrypoint `EventImport` |
| GitHub | Token degli allarmi | `whats-around-me-alerts`, fine-grained, solo `whats-around-me-data`, *Issues: Read and write*, **senza scadenza** (scelta di Leo, 2026-12-13): se trapela, revocarlo da Settings → Developer settings. Caricato come segreto `GITHUB_TOKEN` del Worker `whats-around-me-importers`. Email delle issue attive (*Include your own updates*, 2026-12-13) |
| Cloudflare | Workers Builds degli importatori | configurato da Leo il 2026-12-13: Worker `whats-around-me-importers`, repo `whats-around-me-data`, branch `main`, root `/`, deploy `pnpm exec wrangler deploy`. Un push su `main` del repository dati pubblica gli importatori |
| Cloudflare | Queues | `event-import` (lavoro: 3 tentativi a 5 minuti) e `event-import-failed` (dead letter), create il 2026-12-13 |
| PC di sviluppo | Wrangler | login fatto con `pnpm exec wrangler login` |
| Eventfrog | Chiave API | account di Leo, creata il 2026-12-21: tipo "API pubblica: Leggi", nome "whatsaroundme.app", tutti gli indirizzi IP, **scade il 31/12/2031** (rinnovo nella tabella `manual_task`, `eventfrog-api-key`). Nel `.dev.vars` del repository dati e nel segreto `EVENTFROG_API_KEY` del Worker `whats-around-me-importers`. Limiti: 30 richieste al minuto, 2000 al giorno |
| MySwitzerland | Chiave API | creata da Leo il 2026-12-21, solo nel `.dev.vars` del repository dati (`MYSWITZERLAND_API_KEY`): non usata, l'API non ha eventi |
| PC di sviluppo | `.dev.vars` | `BETTER_AUTH_SECRET` locale (diverso da quello online), `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `REVIEWER_EMAILS`; `STRIPE_SECRET_KEY` da aggiungere ([payments.md](payments.md)) |
